# 개발 계획과 개선 후보

기준일: 2026-12-07

엔진 개선을 먼저 검토하고 예제를 이어서 개발한다(2026-11-24 사용자 결정). 아래에는 개발을 시작하거나 검증을 마치는 데 필요한 결정만 둔다. 현재 사용법은 [엔진 문서](../README.md), 회귀 명령은 [Smoke Check](../development/quality/smoke-check.md)에서 확인한다.

## 개발과 제품 결정

| 계획 | 상태 | 다음 작업 |
| --- | --- | --- |
| [엔진 후속 기능](feature-candidates.md) | 설계 후보 | 입력 예제의 초점·키 재지정·게임패드 문제는 [입력과 UI](feature-candidates.md#입력과-ui), 다른 예제의 제약은 [분야별 SDK 후보](feature-candidates.md#예제-작성에서-찾은-sdk-후보)에서 재현 조건과 남은 결정을 확인한다. |
| [예제 사이트](example-site-rebuild-plan.md) | 1~3차 예제 52개 구현. 보류 2개·조사 1개 | 외부 에셋 가져오기는 공개 SDK를 기다린다. 평면 적 AI는 적의 경로 탐색 범위를, 3D 물리 예제는 회전을 보여 줄 방식을 정한다. |
| [게임 개발 편의성](game-development-convenience-review.md) | 설계 후보 | 외부 맵·재가져오기·개발 중 reload·실행 진단 중 실제 제작 사례가 있는 항목부터 범위를 정한다. |
| [공용 VFX 리소스](vfx-resource-system-plan.md) | 엔진 연동 미착수 | VX-00에서 외부 제작 도구의 출력 한 개를 실제 게임에 연결해 재생·해제한 뒤 공용 리소스 형식을 정한다. |

## 검증을 기다리는 일

| 대상 | 남은 조건 |
| --- | --- |
| [Shooter JSON 저장 검사](feature-candidates.md#검사배포-후속-후보) | 기본 통합 물리에서 실패하는 기존 검사다. 레거시 JSON 스냅샷과 Native 파일 각각의 저장 경로를 기준으로 검증한다. |
| [통합 물리](feature-candidates.md#통합-물리-수용-검증) | 같은 소스의 SDK·Wasm·Studio·설치 템플릿으로 통합 검증하고, 밀집 장면 비용과 캐릭터·발판·회전·지형을 실제 게임과 목표 기기에서 확인한다. |
| [조명](feature-candidates.md#조명-수용-검증)과 [실게임 품질](feature-candidates.md#실게임-품질-후속-검증) | 대상 씬·GPU·브라우저를 정하고 외형, 프레임 시간, 장시간 자원 사용을 비교한다. |
| [검사·배포](feature-candidates.md#검사배포-후속-후보) | 확장 smoke 이관과 실측, 실제 GPU 재검사, [설치판 GUI·서명·업데이트](feature-candidates.md#설치판과-업데이트-검증)를 각각 해당 환경에서 확인한다. |

## 관리 규칙

- 후보에는 사용자 가치, 현재 한계, 착수 조건과 검증 기준을 기록한다. 승인 여부와 검증 상태를 구분한다.
- 일부가 끝나면 남은 범위만 유지한다. 완료한 계획은 삭제하고, 계속 쓰는 계약과 재현 명령은 공식 문서에 남긴다.
- 개발 소스 지원과 설치 버전 지원을 구분한다. 원격 배포·릴리스·CI 상태는 확인 후 기록한다.
- 게임 서버 설계 메모(`game-server-plan.md`)는 로컬 작업 자료로 관리한다.
- 문서 경로나 메뉴를 바꾸면 `pnpm validate:docs-links`, `pnpm build:pages`, `pnpm validate:pages-artifact`로 확인한다.
- Wasm threads, full visual editor, multiplayer, scripting/plugin runtime, skeletal animation, complex physics, 범용 3D는 별도 설계·승인 범위다.
