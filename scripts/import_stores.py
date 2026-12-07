#!/usr/bin/env python3
"""Normalize public business CSV and emit a transactional SQL import; standard library only.
Unknown businesses remain unknown. A region-code map is required: source->MOIS admin 10.
Usage: python3 scripts/import_stores.py input.csv --region-map region-map.json > import.sql
       docker compose exec -T db psql -v ON_ERROR_STOP=1 -U ons -d ons < import.sql
"""
import argparse, csv, json, sys, uuid, math
PROVIDER = 'sbiz-commercial-area'

def literal(value):
    if value is None or value == '': return 'NULL'
    return "'" + str(value).replace("'", "''") + "'"

def normalize(row, mapping):
    external = row.get('상가업소번호', '').strip()
    if not external: raise ValueError('상가업소번호 누락')
    lon, lat = float(row['경도']), float(row['위도'])
    if not (math.isfinite(lon) and math.isfinite(lat) and 124 <= lon <= 132 and 32 <= lat <= 40): raise ValueError('위경도 범위 오류')
    region = mapping.get(row.get('행정동코드','').strip())
    if not region: raise ValueError('행정동코드 매핑 없음')
    name = row.get('상호명','').strip()
    if not name: raise ValueError('상호명 누락')
    return dict(id=str(uuid.uuid5(uuid.NAMESPACE_URL,PROVIDER+':'+external)), external=external, region=region, name=name, category=row.get('상권업종소분류명','음식점'), address=row.get('도로명주소') or row.get('지번주소') or '', building=row.get('건물명'), floor=row.get('층정보'), unit=row.get('호정보'), lon=lon, lat=lat)

def sql_for(s,row):
    fields=['id','region_id','name','category','address','building','floor','unit','location','source']
    vals=[literal(s[k]) for k in ['id','region','name','category','address','building','floor','unit']]
    vals += [f"ST_SetSRID(ST_MakePoint({s['lon']},{s['lat']}),4326)",literal(PROVIDER)]
    # Never overwrite existing curated values, classification, reviews or identity on reimport.
    return ('INSERT INTO stores('+','.join(fields)+') VALUES('+','.join(vals)+') ON CONFLICT(id) DO NOTHING;\n'
      +f"INSERT INTO source_records(provider,external_id,store_id,payload) VALUES({literal(PROVIDER)},{literal(s['external'])},{literal(s['id'])},{literal(json.dumps(row,ensure_ascii=False))}::jsonb) ON CONFLICT(provider,external_id) DO UPDATE SET payload=EXCLUDED.payload,collected_at=now();")

def main():
    p=argparse.ArgumentParser();p.add_argument('csv_file');p.add_argument('--region-map',required=True);p.add_argument('--encoding',default='utf-8-sig');args=p.parse_args()
    mapping=json.load(open(args.region_map,encoding='utf-8'));count=0;skipped=0
    print('BEGIN;\nSET standard_conforming_strings=on;')
    with open(args.csv_file,encoding=args.encoding,newline='') as f:
        reader=csv.DictReader(f)
        required={'상가업소번호','상호명','경도','위도','행정동코드','상권업종대분류명'}
        if not required.issubset(reader.fieldnames or []): raise SystemExit('CSV 컬럼이 예상과 다릅니다. 스키마를 확인하세요.')
        for line,row in enumerate(reader,2):
            if row.get('상권업종대분류명') != '음식': continue
            try: s=normalize(row,mapping)
            except (ValueError,KeyError) as e:
                skipped+=1;print(f'{line}행 제외: {e}',file=sys.stderr);continue
            print(sql_for(s,row));count+=1
    print('COMMIT;');print(f'생성 {count}건 / 제외 {skipped}건',file=sys.stderr)
if __name__ == '__main__': main()
