# API 계약

기본 주소 `http://localhost:8080`. 프론트 개발 시 `/api` 프록시 사용.

| 메서드 | 경로                               | 내용                                                        |
| ------ | ---------------------------------- | ----------------------------------------------------------- |
| GET    | /api/regions/{MOIS_10_CODE}/stores | 활성 점포, 개인 가게 우선. 최대 5,000건                     |
| GET    | /api/stores/{UUID}/reviews         | 공개 리뷰 최신 100건                                        |
| POST   | /api/stores/{UUID}/reviews         | `{ "nickname": "이웃", "content": "5자 이상 방문 이야기" }` |
| POST   | /api/stores/{UUID}/requests        | `{ "kind": "correction", "content": "5자 이상 정정 내용" }` |
| GET    | /actuator/health                   | 서버 상태                                                   |

쓰기 성공 201, 미등록 점포 404, 잘못된 입력 400, 쓰기 비활성 403.

`kind`는 `correction`, `closed`, `classification`. 리뷰 별점/사진은 아직 구현하지 않았다. 닉네임 1~30자, 본문 trim 후 5~2,000자. 수정 요청은 pending으로만 저장하며 점포를 즉시 변경하지 않는다.

클라이언트 분류 모델:

- chainStatus: independent / chain / unknown
- operation: direct / franchise / unknown
- 비체인이면 operation은 unknown. 프론트 필터는 두 축을 조합한다.
- building/floor/unit/phone/hours/checkedAt은 nullable. 미확인 값은 추정하지 않는다.

## 운영 전 남은 부분

쓰기 API는 익명 로컬 테스트용이며 기본 차단된다. 인증·작성자 소유권·요청 제한·신고/모더레이션·계정 삭제·관리자 검수/감사 로그를 운영 전에 구현해야 한다. 현재 리뷰는 방문 인증이 없다. API 리스트 페이지네이션·원천 데이터 변경 검토 화면·이미지 업로드·분류 검증 자동화는 후속 범위다.
