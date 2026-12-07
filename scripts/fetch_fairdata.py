#!/usr/bin/env python3
"""Download the supplied Fairdata direct-store endpoint. Never print the API key/URL query.
FAIRDATA must be set in the process environment. Raw downloads are gitignored.
"""
import argparse
import datetime
import json
import os
from pathlib import Path
import sys
import urllib.error
import urllib.parse
import urllib.request

ENDPOINT = 'https://www.fairdata.go.kr/ext/BrandRgnDmsListService/getBrandRgnDmsList.do'

class DataError(Exception): pass

def query_parameters(key, year, page, rows):
    return {'pageNo': page, 'numOfRows': rows, 'resultType': 'json', 'serviceKey': key, 'jngBizCrtraYr': year}

def parse_page(payload):
    if not isinstance(payload, dict): raise DataError('응답은 JSON 객체여야 합니다. 실제 응답 구조를 확인하세요.')
    response = payload.get('response', payload)
    if not isinstance(response,dict): raise DataError('response 객체 구조를 확인하세요.')
    header = response.get('header',{})
    if isinstance(header,dict) and 'resultCode' in header:
        if str(header['resultCode']) not in ('00','0','200','NORMAL_SERVICE','INFO-000'):
            raise DataError('API가 오류 결과를 반환했습니다. 인증과 요청 조건을 확인하세요. 응답 원문은 로그에 출력하지 않습니다.')
    body = response.get('body',response)
    if not isinstance(body,dict): raise DataError('body 객체 구조를 확인하세요.')
    total = body.get('totalCount')
    if total is not None:
        try: total=int(total)
        except (TypeError,ValueError): raise DataError('totalCount 형식을 확인하세요.')
        if total<0: raise DataError('totalCount가 유효하지 않습니다.')
    if 'items' not in body:
        if total==0:return [],0
        raise DataError('items 경로를 찾지 못했습니다. 실제 응답 구조에 맞춰 parse_page를 조정하세요.')
    items = body['items']
    if isinstance(items,dict) and 'item' in items:items=items['item']
    if items is None or items=='':items=[]
    if isinstance(items,dict):items=[items] if items else []
    if not isinstance(items,list) or not all(isinstance(x,dict) for x in items):raise DataError('items 형식이 예상과 다릅니다.')
    return items,total

def fetch_page(key,year,page,rows):
    url=ENDPOINT+'?'+urllib.parse.urlencode(query_parameters(key,year,page,rows))
    req=urllib.request.Request(url,headers={'Accept':'application/json','User-Agent':'ons-data-collector/0.1'})
    try:
        with urllib.request.urlopen(req,timeout=30) as r:
            try:text=r.read().decode('utf-8-sig')
            except UnicodeDecodeError:raise DataError('UTF-8 JSON 응답이 아닙니다. 제공 형식을 확인하세요.') from None
    except urllib.error.HTTPError as e:
        raise DataError(f'HTTP {e.code}: 인증키·API 승인·요청 조건을 확인하세요.') from None
    except (urllib.error.URLError,TimeoutError,OSError):
        raise DataError('네트워크 요청에 실패했습니다. 연결 상태를 확인하세요.') from None
    try:return json.loads(text)
    except (json.JSONDecodeError,UnicodeDecodeError):raise DataError('JSON 응답이 아닙니다. 인증 오류 또는 제공 형식 변경을 확인하세요.') from None

def collect(fetch,rows=100,max_pages=10000):
    records=[];pages=[];seen=set()
    for page in range(1,max_pages+1):
        payload=fetch(page,rows);items,total=parse_page(payload)
        signature=json.dumps(items,sort_keys=True,ensure_ascii=False)
        if items and signature in seen:raise DataError('동일 페이지가 반복되었습니다. 불완전한 결과를 저장하지 않습니다.')
        seen.add(signature);pages.append(payload);records.extend(items)
        if total is not None and len(records)>=total:return records,pages
        if not items:
            if total is not None and len(records)<total:raise DataError('전체 건수보다 적은 결과가 반환되었습니다.')
            return records,pages
        if total is None and len(items)<rows:return records,pages
    raise DataError('최대 페이지 수에 도달했습니다. --max-pages 설정을 확인하세요.')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--year',type=int,default=2024)
    p.add_argument('--rows',type=int,default=100)
    p.add_argument('--max-pages',type=int,default=10000)
    p.add_argument('--output')
    p.add_argument('--key-is-url-encoded',action='store_true',help='인코딩된 인증키를 환경변수에 넣은 경우에만 사용')
    args=p.parse_args()
    key=os.environ.get('FAIRDATA','').strip()
    if not key:raise DataError('FAIRDATA 환경변수가 없습니다. 로컬 셸에 설정한 뒤 다시 실행하세요. 키를 채팅·GitHub에 올리지 마세요.')
    if args.key_is_url_encoded:key=urllib.parse.unquote(key)
    if not 1<=args.rows<=100 or args.max_pages<1 or not 2000<=args.year<=2100:raise DataError('연도·행 수·최대 페이지 설정을 확인하세요.')
    records,pages=collect(lambda page,rows:fetch_page(key,args.year,page,rows),args.rows,args.max_pages)
    output=Path(args.output or f'data/raw/fairdata-direct-{args.year}.json');output.parent.mkdir(parents=True,exist_ok=True)
    # Open with restrictive mode from the beginning. Refuse symlink targets.
    flags=os.O_WRONLY|os.O_CREAT|os.O_TRUNC|getattr(os,'O_NOFOLLOW',0)
    fd=os.open(output,flags,0o600)
    os.fchmod(fd,0o600)
    with os.fdopen(fd,'w',encoding='utf-8') as f:
        json.dump({'provider':'fairdata-brand-regional-direct-stores','endpoint':ENDPOINT,'year':args.year,'fetchedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'records':records,'pages':pages},f,ensure_ascii=False,indent=2)
    print(f'{len(records)}건 / {len(pages)}페이지 저장 완료: {output}')
    print('응답 필드와 기준연도를 검토한 뒤 매장명·주소 매칭 단계로 진행하세요. 자동 분류는 수행하지 않았습니다.')

if __name__=='__main__':
    try:main()
    except DataError as e:print(str(e),file=sys.stderr);sys.exit(1)
