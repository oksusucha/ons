# 우리동네가게 · ONS

실제 행정동 경계로 그린 SVG 지도에서 동네 음식점을 발견하는 서비스입니다.

## 빠르게 실행

Node.js 22 LTS 이상 권장. Mac 로컬 체크아웃 경로: `/Users/andy.lee/development/ons`.

```bash
cd /Users/andy.lee/development/ons
npm ci
npm run dev
```

터미널에 표시되는 Vite URL을 엽니다. 기본값은 **데모 모드**입니다. 점포명·주소·운영 형태는 모두 가상 예시이며 실제 영업점 정보가 아닙니다. 리뷰/수정 요청/즐겨찾기는 브라우저 localStorage에만 저장됩니다. 공공데이터포털에 로그인하거나 인증키를 발급한 상태가 아닙니다.

## 구현한 기능

- 대한민국 SVG 개요 지도 → 삼송1동·삼송2동·원신동 프리셋 선택 및 카메라 전환
- 실제 행정동 경계 강조, 얇은 옆면·떠오름·그림자, 주변 경계 흐림과 비활성화
- 75~90° 시야 조절, 확대·축소·배경 드래그·초기화
- 모든 점포 좌표와 경계에 동일한 Mercator 변환 적용
- 개인 가게 우선 정렬 및 체인/직영/가맹/미확인 필터, 업종·검색·저장 필터
- 같은 좌표에 있는 여러 층의 점포 묶음 선택
- 주소·건물·층·호수·출처를 보여주는 상세 패널과 모바일 하단 패널
- 리뷰 작성·조회, 정보 정정/폐업/분류 제보 (데모 또는 API 모드)
- 지도·점포 목록·리뷰 skeleton, 재시도·빈 결과·저장 실패 상태
- 키보드 탐색·네이티브 dialog 포커스 관리·reduced-motion
- 독자 제작한 수묵 풍경 SVG 토글. 실제 랜드마크를 나타내지 않는 스타일 샘플
- Kotlin/Spring Boot API, PostgreSQL/PostGIS 스키마, Flyway, CSV/경계 가져오기
- FAIRDATA 환경변수 기반 직영점 목록 수집기 (페이지 누적·안전한 오류 처리, 실제 호출 전)
- DIGITAL_TWIN_LAND 환경변수 기반 WFS 메타데이터·경계 GML 수집기 (실제 호출 전)

## 구성

```text
apps/web/src/
  components/map/       # 지도, 기울기/줌, 수묵 풍경
  components/stores/    # 필터, 목록, 분류 배지, 상세
  components/reviews/   # 리뷰 조회·작성
  components/requests/  # 정보 제보
  components/ui/        # Skeleton, 오류 상태, 모달
  hooks/                # 취소 가능한 비동기 로딩, 로컬 저장
  lib/                  # 좌표 변환, 경계, 필터링 순수 함수
  services/             # 데모/API 데이터 접근 경계
  types/                # 공통 도메인 타입
backend/                # Kotlin + Spring Boot + JDBC + PostGIS
scripts/                # 표준 라이브러리 기반 공공데이터 가져오기
```

## 다운로드한 상가정보로 준비

Mac의 `~/Download/소상공인시장진흥공단_상가(상권)정보_20260930` 또는 `~/Downloads/…` 폴더/ZIP/CSV를 자동으로 찾습니다. 한글 파일명이 NFC/NFD로 다른 경우도 처리합니다.

```bash
npm run data:prepare
# 다른 위치라면
npm run data:prepare -- --input "/실제/다운로드/경로"
```

기본 범위는 삼송1동·삼송2동·원신동입니다. `data/processed/`에 `stores.sql`, `stores.snapshot.json`, `report.json`이 생성됩니다. 실제 점포의 체인 분류는 모두 미확인으로 유지합니다. 경계와 좌표의 공간 대조는 후속 검증이며, 현재는 공급자 행정동 코드로 연결합니다. 파일 생성은 DB를 변경하지 않습니다.

## 실제 DB 연결

Docker Desktop이 필요합니다.

```bash
docker compose up --build -d
cp apps/web/.env.example apps/web/.env
```

`apps/web/.env`에서 `VITE_DATA_MODE=api`로 변경 후 `npm run dev`를 다시 실행합니다. Vite가 `/api`를 `localhost:8080`으로 프록시합니다. PostGIS 컨테이너는 Apple Silicon 호환을 위해 amd64 에뮬레이션을 명시했습니다. DB는 최초에 점포가 없는 정상 빈 상태입니다. 위에서 준비한 파일은 다음으로 적용합니다.

```bash
docker compose exec -T db psql -v ON_ERROR_STOP=1 -U ons -d ons < data/processed/stores.sql
```

아래 데이터 수집 문서대로 넣으면 표시됩니다. 데이터 실패 시 데모로 자동 대체하지 않습니다.

쓰기 API는 기본 비활성입니다. 로컬에서 익명 작성 흐름을 검증할 때만 루트 `.env`에 `ALLOW_USER_WRITES=true`를 설정하고 `docker compose up -d api`로 재생성하세요. 이 값은 인증을 제공하지 않습니다. 운영 공개 전에 인증·권한·요청 제한·신고/검토·개인정보 정책을 구현해야 합니다.

## 검증

```bash
npm test
npm run build
python3 -m unittest discover -s scripts -p 'test_*.py'
cd backend
bash gradlew test bootJar
```

GitHub Actions가 프론트·백엔드·가져오기 테스트를 실행합니다. API CI는 PostGIS 서비스에서 Flyway와 좌표 조회·리뷰 저장·정보 제보·입력 검증까지 확인합니다. 로컬 DB 통합 테스트는 DB를 실행한 뒤 `ONS_DB_TEST=true bash gradlew test`로 실행합니다. 이 작업 환경에서는 프론트 빌드, 7개 프론트 단위 테스트, 25개 수집/가져오기 테스트를 통과했습니다. 백엔드 로컬 검증은 Gradle 배포 다운로드의 네트워크 제한으로 실행되지 않았고, 브라우저 시각 QA는 아직 수행하지 않았습니다. [PostGIS 통합 CI](https://github.com/oksusucha/ons/actions/runs/47837203179)는 통과했습니다. 상세 범위는 [검증 결과](docs/verification.md)를 확인하세요.

## 경계 데이터

- 동 경계: [vuski/admdongkor](https://github.com/vuski/admdongkor), `ver20261001/HangJeongDong_ver20261001.geojson`에서 고양시 덕양구 21개 동을 추출. 좌표를 임의로 생성하지 않았습니다. SGIS 기반 가공본이며 최신 행안부 원본 대조 전입니다.
- 전국 개요: [southkorea/southkorea-maps](https://github.com/southkorea/southkorea-maps), KOSTAT 2013 시도 간략 경계. 현재 행정구역 판정에 사용하지 않으며 최신 전국 경계로 교체해야 합니다.
- 데이터 출처와 조건은 [THIRD_PARTY.md](THIRD_PARTY.md), `apps/web/public/data/LICENSE-DATA.txt`에 기록했습니다.

본 데이터는 통계청 통계지리정보서비스(SGIS, https://sgis.kostat.go.kr)에서 공공누리 제1유형으로 개방한 행정동 경계를 가공한 것이며(가공: vuski/admdongkor, https://github.com/vuski/admdongkor), CC BY 4.0으로 배포됩니다.

공공데이터 수집: [docs/data-ingestion.md](docs/data-ingestion.md). API: [docs/api.md](docs/api.md). 제품 설계: [docs/product-design.md](docs/product-design.md).
