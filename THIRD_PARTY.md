# 데이터와 외부 구성요소

## 경계

- `apps/web/public/data/goyang.geojson`: vuski/admdongkor 2026-10-01 가공본에서 고양시 덕양구 21개 동 추출. 좌표는 원본 그대로. https://github.com/vuski/admdongkor/tree/master/ver20261001
- SGIS 원자료: 공공누리 제1유형. 가공 부분: CC BY 4.0. 원문 조건은 `apps/web/public/data/LICENSE-DATA.txt`.
- 본 데이터는 통계청 통계지리정보서비스(SGIS, https://sgis.kostat.go.kr)에서 공공누리 제1유형으로 개방한 행정동 경계를 가공한 것이며(가공: vuski/admdongkor, https://github.com/vuski/admdongkor), CC BY 4.0으로 배포됩니다.
- `apps/web/public/data/korea.geojson`: southkorea/southkorea-maps의 KOSTAT 2013 시도 간략 경계. https://github.com/southkorea/southkorea-maps/blob/master/kostat/2013/json/skorea_provinces_geo_simple.json . SGIS 출처 표시를 유지하며 참고용 전국 개요에만 사용. 최신 경계가 아님.

## 코드·그림

React, React DOM, Vite, Vitest, TypeScript, Lucide의 라이선스는 각 패키지를 따릅니다. Gradle wrapper는 Gradle upstream 배포본(Apache 2.0)입니다. Spring Boot/Kotlin/PostGIS 등 서버 의존성은 각 프로젝트의 조건을 따릅니다.

묵란 생성기 코드는 포함하지 않았습니다. 수묵 풍경은 이 프로젝트에서 별도로 작성한 SVG 스타일 샘플이며 실제 동네 랜드마크를 나타내지 않습니다.

선택적 웹폰트: Google Fonts의 Noto Sans KR, Gowun Batang(SIL Open Font License). 폰트 로딩 실패 시 시스템 글꼴로 대체됩니다.
