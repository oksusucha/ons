#!/usr/bin/env python3
"""Download VWorld WFS metadata/GML using DIGITAL_TWIN_LAND, never exposing the key.
Raw GML is kept for explicit CRS-aware conversion with GDAL/QGIS.
"""
import argparse,datetime,json,os,sys
from pathlib import Path
import urllib.request,urllib.parse,urllib.error
import xml.etree.ElementTree as ET

ENDPOINT='https://api.vworld.kr/req/wfs'
LAYERS={'sido':'lt_c_adsido_info','sigungu':'lt_c_adsigg_info','eupmyeondong':'lt_c_ademd_info','ri':'lt_c_adri_info'}
class DataError(Exception):pass

def local_name(tag):return tag.rsplit('}',1)[-1]

def make_filter(field,value):
    if not field or not all(c.isalnum() or c=='_' for c in field):raise DataError('필드 이름은 영숫자와 밑줄만 허용됩니다.')
    root=ET.Element('Filter',xmlns='http://www.opengis.net/ogc');eq=ET.SubElement(root,'PropertyIsEqualTo');ET.SubElement(eq,'PropertyName').text=field;ET.SubElement(eq,'Literal').text=value
    return ET.tostring(root,encoding='unicode')

def params_for(key,mode,layer,srs='EPSG:5179',limit=1000,field=None,value=None,domain=None):
    params={'service':'WFS','version':'1.1.0','request':{'capabilities':'GetCapabilities','describe':'DescribeFeatureType','features':'GetFeature'}[mode],'key':key}
    if domain:params['domain']=domain
    if mode!='capabilities':params['typename']=layer
    if mode=='features':
        if not field or value is None:raise DataError('features에는 --where-field와 --where-value가 필요합니다. DescribeFeatureType으로 필드를 먼저 확인하세요.')
        params.update(srsname=srs,maxfeatures=limit,filter=make_filter(field,value))
    return params

def validate_response(data,mode,limit=1000):
    try:root=ET.fromstring(data)
    except ET.ParseError:raise DataError('XML 응답이 아닙니다. 인증과 제공 형식을 확인하세요.') from None
    if any(local_name(e.tag) in ('ExceptionReport','ServiceExceptionReport','Exception','ServiceException') for e in root.iter()):raise DataError('WFS 오류 응답입니다. 인증·도메인·레이어·필터·지원 CRS를 확인하세요. 원문은 로그에 출력하지 않습니다.')
    expected={'capabilities':'WFS_Capabilities','describe':'schema','features':'FeatureCollection'}[mode]
    if local_name(root.tag)!=expected:raise DataError('예상하지 못한 응답 구조입니다. 제공기관 문서를 확인하세요.')
    count=None
    if mode=='features':
        members=[e for e in root if local_name(e.tag) in ('featureMember','member')]
        count=len(members)+sum(len(e) for e in root if local_name(e.tag)=='featureMembers')
        if count>=limit:raise DataError('응답이 maxfeatures 한도에 도달했습니다. 불완전한 경계를 저장하지 않습니다. 필터를 좁혀 요청하세요.')
    return count

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('mode',choices=['capabilities','describe','features']);p.add_argument('--layer',choices=LAYERS,default='sigungu');p.add_argument('--srs',default='EPSG:5179');p.add_argument('--limit',type=int,default=1000);p.add_argument('--where-field');p.add_argument('--where-value');p.add_argument('--domain',default=os.environ.get('VWORLD_DOMAIN'));p.add_argument('--output',required=True);a=p.parse_args()
    key=os.environ.get('DIGITAL_TWIN_LAND','').strip()
    if not key:raise DataError('DIGITAL_TWIN_LAND 환경변수가 없습니다. 로컬 셸에 설정한 뒤 실행하세요.')
    if not 1<=a.limit<=1000:raise DataError('--limit은 1~1000으로 설정하세요.')
    params=params_for(key,a.mode,LAYERS[a.layer],a.srs,a.limit,a.where_field,a.where_value,a.domain)
    req=urllib.request.Request(ENDPOINT+'?'+urllib.parse.urlencode(params),headers={'Accept':'application/xml','User-Agent':'ons-data-collector/0.1'})
    try:
        with urllib.request.urlopen(req,timeout=30) as r:data=r.read()
    except urllib.error.HTTPError as e:raise DataError(f'HTTP {e.code}: 인증·API 권한·등록 도메인을 확인하세요.') from None
    except (urllib.error.URLError,TimeoutError,OSError):raise DataError('네트워크 요청에 실패했습니다.') from None
    count=validate_response(data,a.mode,a.limit)
    target=Path(a.output);target.parent.mkdir(parents=True,exist_ok=True)
    fd=os.open(target,os.O_WRONLY|os.O_CREAT|os.O_TRUNC|getattr(os,'O_NOFOLLOW',0),0o600);os.fchmod(fd,0o600)
    with os.fdopen(fd,'wb') as f:f.write(data)
    metadata={'endpoint':ENDPOINT,'mode':a.mode,'layer':LAYERS[a.layer] if a.mode!='capabilities' else None,'requestedSrs':a.srs if a.mode=='features' else None,'featureCount':count,'fetchedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'referenceDate':None,'boundaryTypeVerified':False}
    meta=Path(str(target)+'.meta.json');fd=os.open(meta,os.O_WRONLY|os.O_CREAT|os.O_TRUNC|getattr(os,'O_NOFOLLOW',0),0o600);os.fchmod(fd,0o600)
    with os.fdopen(fd,'w',encoding='utf-8') as f:json.dump(metadata,f,ensure_ascii=False,indent=2)
    print(f'저장 완료: {target}'+(f' / {count}개 피처' if count is not None else ''))
    print('경계의 행정동/법정동 종류와 기준일을 검증한 뒤 사용하세요. 기존 지도는 변경하지 않았습니다.')
if __name__=='__main__':
    try:main()
    except DataError as e:print(str(e),file=sys.stderr);sys.exit(1)
