# 공공데이터 수집과 갱신

## 확보할 자료

1. [소상공인시장진흥공단 상가(상권)정보 CSV](https://www.data.go.kr/data/15083033/fileData.do): 파일 다운로드. API 신청 없이 시작 가능.
2. [공정위 브랜드 지역별 직영점 목록](https://www.data.go.kr/data/15143693/openapi.do): 연결된 제공기관의 실제 신청/인증 절차 확인 필요.
3. [공정위 브랜드별 위치정보 학습데이터](https://www.data.go.kr/data/15143698/openapi.do): 신청/인증 및 가명 처리된 이름·주소·좌표의 실제 활용 범위 확인 필요. 실제 매장과 매칭된다고 아직 보장하지 않음.
4. [주소기반산업지원서비스](https://business.juso.go.kr/jst/jstAddressDetailsSearch): 구역의 도형 중 경기도 행정동 SHP. 법정동과 구분. SHP, SHX, DBF, PRJ 등을 함께 보관.

이 저장소에는 공정위 API 응답 구조를 추측한 자동 분류기를 넣지 않았다. 실제 샘플 확보 후 adapter를 추가한다. 직영점 목록 부재를 가맹점의 근거로 사용하지 않고, 브랜드 미매칭을 개인 가게의 근거로 사용하지 않는다.

## CSV → DB

공급자 버전에 따라 컬럼·업종 분류가 달라질 수 있으므로 먼저 헤더를 확인한다. 현재 importer는 한글 컬럼 `상가업소번호,상호명,행정동코드,경도,위도,상권업종대분류명`을 요구하고 대분류 `음식`만 포함한다. 층정보·호정보·건물명은 있으면 보존한다. 다른 스키마면 importer를 명시적으로 수정해야 한다.

```bash
python3 scripts/import_stores.py /path/to/stores.csv \
  --region-map scripts/region-map.example.json > /tmp/ons-import.sql
docker compose exec -T db psql -v ON_ERROR_STOP=1 -U ons -d ons < /tmp/ons-import.sql
```

CP949 자료는 `--encoding cp949`를 사용한다. 코드 매핑 파일은 **CSV의 원천 행정동코드 → DB의 MOIS 10자리 행정동코드**다. 예제는 이 세 동의 동일 코드 매핑만 포함한다. SGIS 8자리 코드를 10자리와 그대로 연결하면 안 된다. 다른 동을 수입하려면 먼저 regions에 해당 동을 추가해야 한다.

- 원천 식별자에서 UUIDv5를 생성하므로 동일 자료 재수입 시 점포 ID/리뷰 연결이 유지된다.
- 기존 점포의 서비스 확정 값은 `ON CONFLICT DO NOTHING`으로 보존한다.
- 원본은 `source_records.payload`에 갱신한다. 원천 변경 → 검토 → 서비스 값 반영 작업은 아직 수동이다.
- 운영 형태는 기본 `unknown`이며 자동으로 개인 가게를 추정하지 않는다.
- 잘못된 좌표·코드 매핑 누락 행은 stderr에 기록하고 제외한다. 행정동 일치와 원본 좌표 정확도는 현장·경계 대조가 필요하다.

## 경계 → DB와 SVG

QGIS 또는 GDAL로 **원본 PRJ에 맞춰** EPSG:4326 GeoJSON으로 변환한다. EPSG:5179/5186을 추측해서 지정하지 않는다. 예를 들어 QGIS ‘다른 이름으로 저장’에서 출력 CRS를 EPSG:4326으로 선택한다.

```bash
python3 scripts/import_boundaries.py /path/to/admin.geojson \
  --code-field adm_cd2 --name-field adm_nm \
  --source '원본 출처와 배포판' --date 2026-10-01 > /tmp/ons-boundaries.sql
docker compose exec -T db psql -v ON_ERROR_STOP=1 -U ons -d ons < /tmp/ons-boundaries.sql
```

필드명과 기준일은 실제 파일에 맞춰 바꾼다. 위 날짜는 예시다. 경계 importer는 MOIS 10자리 코드와 대한민국 위경도 범위를 검증한다. 공급자별 코드 변환은 별도 수행한다.

정밀 경계는 PostGIS의 소속 판별용으로 보존하고, 화면에는 위상 정합성을 유지해 간소화한 파일을 배포한다. 선택 지역의 경계와 `REGIONS` 프리셋도 같은 코드·기준일로 갱신한다. 현재 앱은 경계를 정적 파일에서 읽는다.

공간 검증 예시:

```sql
SELECT s.id, r.id
FROM stores s JOIN regions r ON ST_Covers(r.boundary,s.location)
WHERE s.region_id IS DISTINCT FROM r.id;
```

경계선에 위치한 점은 여러 지역과 매칭될 수 있으므로 자동 업데이트하지 않고 검토한다.

## 자격증명

API 키·로그인 쿠키·원본 사용자 개인정보를 GitHub에 커밋하지 않는다. 브라우저 공개 환경변수(VITE_*)에 공공 API 키를 넣지 않는다. 향후 수집 배치의 서버 환경변수로만 읽는다. 아직 포털 로그인/인증키 발급/공정위 API 호출은 수행하지 않았다.
