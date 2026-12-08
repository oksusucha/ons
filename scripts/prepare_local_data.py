#!/usr/bin/env python3
"""Prepare the downloaded SBIZ CSV/folder/ZIP for the ONS database. No network required."""
import argparse
from collections import Counter
import csv
import io
import json
from pathlib import Path
import tempfile
import sys
import unicodedata
import zipfile
from import_stores import normalize, sql_for

ROOT=Path(__file__).resolve().parents[1]
DOWNLOAD_NAME='소상공인시장진흥공단_상가(상권)정보_20260930'
REQUIRED={'상가업소번호','상호명','경도','위도','행정동코드','상권업종대분류명'}
class PreparationError(Exception):pass

def nfc(s):return unicodedata.normalize('NFC',str(s))

def resolve_input(value=None,home=None):
    if value:
        path=Path(value).expanduser()
        if path.exists():return path
        if path.parent.exists():
            candidates=[p for p in path.parent.iterdir() if nfc(p.name)==nfc(path.name)]
            if len(candidates)==1:return candidates[0]
        raise PreparationError('입력 파일/폴더를 찾지 못했습니다. --input 경로를 확인하세요.')
    home=Path(home) if home else Path.home()
    candidates=[]
    for parent in [home/'Download',home/'Downloads']:
        if parent.exists():
            candidates += [p for p in parent.iterdir() if nfc(p.name).startswith(DOWNLOAD_NAME)]
    if len(candidates)==1:return candidates[0]
    if not candidates:raise PreparationError('상가정보 다운로드가 없습니다. --input으로 CSV, ZIP 또는 폴더 경로를 지정하세요.')
    raise PreparationError('같은 이름의 다운로드 후보가 여러 개입니다. --input으로 사용할 경로를 지정하세요.')

def detect_encoding(stream):
    sample=stream.read(131072);stream.seek(0)
    # An incomplete multibyte character at the sample boundary must not misclassify encoding.
    import codecs
    for encoding in ['utf-8-sig','cp949']:
        try:codecs.getincrementaldecoder(encoding)().decode(sample,final=False);return encoding
        except UnicodeDecodeError:pass
    raise PreparationError('UTF-8/CP949로 읽을 수 없습니다. 원본 인코딩을 확인하세요.')

def read_csv(stream,label):
    encoding=detect_encoding(stream)
    text=io.TextIOWrapper(stream,encoding=encoding,newline='')
    try:
        reader=csv.DictReader(text)
        reader.fieldnames=[nfc(x).strip() for x in (reader.fieldnames or [])]
        if not REQUIRED.issubset(reader.fieldnames):raise PreparationError(f'상가정보 필수 컬럼이 없습니다: {label}')
        for line,row in enumerate(reader,2):
            if None in row:raise PreparationError(f'CSV 열 개수가 일치하지 않습니다: {label}, {line}행')
            yield label,line,{k:(v or '').strip() for k,v in row.items()},encoding
    except UnicodeDecodeError:raise PreparationError(f'CSV 전체를 선택된 인코딩으로 읽지 못했습니다: {label}') from None
    finally:
        text.detach()

def rows_from(path):
    files=sorted(p for p in path.rglob('*') if p.is_file() and p.suffix.lower() in ('.csv','.zip')) if path.is_dir() else [path]
    found=False
    for file in files:
        if file.suffix.lower()=='.csv':
            found=True
            with file.open('rb') as stream:yield from read_csv(stream,str(file))
        elif file.suffix.lower()=='.zip':
            with zipfile.ZipFile(file) as archive:
                for entry in archive.infolist():
                    if entry.is_dir() or not entry.filename.lower().endswith('.csv') or '__MACOSX/' in entry.filename:continue
                    found=True
                    # Read in place; do not extract potentially unsafe ZIP entry paths.
                    with archive.open(entry) as stream:yield from read_csv(stream,f'{file.name}:{entry.filename}')
    if not found:raise PreparationError('입력 안에 CSV 파일이 없습니다.')

def snapshot(s,source):
    return dict(id=s['id'],regionId=s['region'],name=s['name'],category=s['category'],address=s['address'],building=s['building'] or None,floor=s['floor'] or None,unit=s['unit'] or None,longitude=s['lon'],latitude=s['lat'],chainStatus='unknown',operation='unknown',brand=None,phone=None,hours=None,description='',source=source,checkedAt=None,demo=False)

def prepare(path,mapping,output_dir,allow_empty=False):
    output_dir=Path(output_dir)
    if any(not str(v).isdigit() or len(str(v))!=10 for v in mapping.values()):raise PreparationError('매핑 대상은 MOIS 10자리 행정동 코드여야 합니다.')
    counts=Counter();regions=Counter();categories=Counter();encodings={};seen={};preview=[];issues=[]
    # Build in a temporary sibling directory. On any failure leave previous outputs intact.
    output_dir.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.ons-prepare-',dir=output_dir.parent) as temp:
        staged=Path(temp)
        with (staged/'stores.sql').open('w',encoding='utf-8') as sql:
            sql.write('BEGIN;\nSET standard_conforming_strings=on;\n')
            for label,line,row,encoding in rows_from(path):
                encodings[label]=encoding;counts['inputRows']+=1
                if row['상권업종대분류명']!='음식':counts['otherIndustries']+=1;continue
                counts['foodRows']+=1
                if row['행정동코드'] not in mapping:counts['outsideSelectedRegions']+=1;continue
                try:s=normalize(row,mapping)
                except (ValueError,KeyError):
                    counts['invalidRows']+=1
                    if len(issues)<100:issues.append({'file':label,'line':line,'reason':'식별자·상호·위경도 검증 실패'})
                    continue
                fingerprint=json.dumps(row,sort_keys=True,ensure_ascii=False)
                if s['id'] in seen:
                    if seen[s['id']]!=fingerprint:raise PreparationError(f'같은 점포 ID에 상충하는 값이 있습니다: {label}, {line}행. 서로 다른 기준일 자료가 섞였는지 확인하세요.')
                    counts['duplicateRows']+=1;continue
                seen[s['id']]=fingerprint
                sql.write(sql_for(s,row)+'\n');preview.append(snapshot(s,'소상공인시장진흥공단 상가(상권)정보 · 다운로드 CSV'))
                counts['acceptedRows']+=1;regions[s['region']]+=1;categories[s['category']]+=1
            sql.write('COMMIT;\n')
        if not preview and not allow_empty:raise PreparationError('선택한 행정동의 음식점이 0건입니다. 지역·코드 매핑·CSV 파일을 확인하세요. 기존 결과는 보존했습니다.')
        report={'status':'prepared','source':str(path),'counts':dict(counts),'regions':dict(regions),'categories':dict(categories),'files':encodings,'issues':issues,'classification':'all unknown; no brand inference','boundaryCheck':'not performed; provider admin code mapping only'}
        (staged/'stores.snapshot.json').write_text(json.dumps(preview,ensure_ascii=False,indent=2),encoding='utf-8')
        (staged/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        output_dir.mkdir(parents=True,exist_ok=True)
        for filename in ['stores.sql','stores.snapshot.json','report.json']:(staged/filename).replace(output_dir/filename)
    return report

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--input');p.add_argument('--region-map',default=str(ROOT/'scripts/region-map.example.json'));p.add_argument('--output-dir',default=str(ROOT/'data/processed'));p.add_argument('--allow-empty',action='store_true');a=p.parse_args()
    path=resolve_input(a.input)
    with open(a.region_map,encoding='utf-8') as f:mapping=json.load(f)
    report=prepare(path,mapping,a.output_dir,a.allow_empty)
    print(f"음식점 {report['counts'].get('acceptedRows',0)}건 준비 완료. DB에는 아직 적용하지 않았습니다.")
    print(f"결과 폴더: {Path(a.output_dir).resolve()}")
    print('stores.sql: DB 적재 / stores.snapshot.json: UI 계약 확인 / report.json: 제외·중복·지역별 건수')
    print('개인/체인/직영/가맹 분류는 모두 미확인입니다. 가맹 데이터와 대조 후 확정하세요.')
if __name__=='__main__':
    try:main()
    except (PreparationError,OSError,zipfile.BadZipFile,json.JSONDecodeError) as e:print(str(e),file=sys.stderr);sys.exit(1)
