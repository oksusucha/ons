#!/usr/bin/env python3
"""Import WGS84 GeoJSON admin boundaries, not SHP or projected coordinates."""
import argparse,json,sys
from import_stores import literal

def positions(value):
    if isinstance(value,list) and len(value)>=2 and all(isinstance(v,(int,float)) for v in value[:2]):yield value
    elif isinstance(value,list):
        for child in value:yield from positions(child)

def main():
    p=argparse.ArgumentParser();p.add_argument('geojson');p.add_argument('--code-field',required=True);p.add_argument('--name-field',required=True);p.add_argument('--source',required=True);p.add_argument('--date',required=True);a=p.parse_args()
    j=json.load(open(a.geojson,encoding='utf-8'));statements=[]
    for f in j['features']:
        props=f['properties'];code=str(props[a.code_field]);name=props[a.name_field];g=f['geometry']
        if not code.isdigit() or len(code)!=10:raise SystemExit('MOIS 10자리 행정동 코드가 필요합니다. 코드 매핑 후 실행하세요.')
        if g['type'] not in ['Polygon','MultiPolygon']:raise SystemExit('면 경계만 허용됩니다.')
        pts=list(positions(g['coordinates']))
        if not pts or any(not (124<=c[0]<=132 and 32<=c[1]<=40) for c in pts):raise SystemExit('WGS84 경위도 자료가 아닙니다. 원본 CRS를 확인하고 변환하세요.')
        geometry=literal(json.dumps(g))
        statements.append(f"INSERT INTO regions(id,name,code_system,boundary,reference_date,source) VALUES({literal(code)},{literal(name)},'MOIS_ADMIN_10',ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON({geometry}),4326)),{literal(a.date)}::date,{literal(a.source)}) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,boundary=EXCLUDED.boundary,reference_date=EXCLUDED.reference_date,source=EXCLUDED.source;")
    print('BEGIN;\nSET standard_conforming_strings=on;')
    print('\n'.join(statements));print('COMMIT;')
if __name__=='__main__':main()
