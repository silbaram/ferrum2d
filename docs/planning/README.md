# 개발 계획과 개선 후보

기준일: 2026-12-13

엔진 개선을 먼저 검토하고 예제를 이어서 개발한다(2026-11-24 사용자 결정). 아래에는 개발을 시작하거나 검증을 마치는 데 필요한 결정만 둔다. 현재 사용법은 [엔진 문서](../README.md), 회귀 명령은 [Smoke Check](../development/quality/smoke-check.md)에서 확인한다.

## 다음에 착수할 후보

2026-12-13에 정리한 제안 순서다. 승인된 순서가 아니며, 착수할 때 범위와 완료 조건을 다시 정한다.
같은 날 먼저 하기로 정한 [프리팹 고도화](prefab-depth-plan.md)는 PR #149로 마쳤다(2026-12-13 머지). 다음 작업은 아래 후보와 [1.0.0 준비](v1-plan.md)에서 고른다.

| 순서 | 후보 | 고른 이유 | 필요한 결정 |
| --- | --- | --- | --- |
| 1 | [설치판 Studio 확인](feature-candidates.md#설치판과-업데이트-검증) | 프리팹 편집과 밖에서 바뀐 장면 다시 읽기는 설치판에서 확인한 적이 없다. | 시험 설치 파일을 빌드할 시점 |
| 2 | [설치판의 새 장면 저장](feature-candidates.md#검사배포-후속-후보) | 설치판은 파일 없는 새 장면으로 시작해, 프로젝트 폴더를 열기 전에는 만든 것을 저장할 수 없다. | 새 파일을 만들지, 폴더 열기를 먼저 요구할지 |
| 3 | [문서 먼저 묶음](feature-candidates.md#주제별-묶음) | SDK 후보 가운데 21건은 지금 동작을 공식 문서에 적으면 같은 함정을 피할 수 있다. 동작을 바꿀지는 그 뒤에 정한다. | 없음 |
| 4 | [Data Scene 실행 중 갱신](feature-candidates.md#주제별-묶음) | 실행 중 개체 하나를 바꾸려고 씬 문서 전체를 다시 적용하거나 우회한 후보가 7건이다. | 공개 API의 범위 |
| 5 | [프리팹 편집 범위](game-development-convenience-review.md#studio-작성-흐름-후보) | HD-2D 장면과 템플릿 뷰어에서는 프리팹을 만들 수만 있다. | HD-2D에서 고칠 항목, 템플릿 뷰어에 편집 UI를 둘지 |
| 6 | [AI가 고친 내용 비교](game-development-convenience-review.md#studio-작성-흐름-후보) | 밖에서 바뀐 장면은 다시 읽기만 하고 무엇이 바뀌었는지 보여 주지 않는다. | 표시 범위 |

## 개발과 제품 결정

| 계획 | 상태 | 다음 작업 |
| --- | --- | --- |
| [엔진 후속 기능](feature-candidates.md) | 설계 후보 | 예제에서 찾은 82건은 [주제별 묶음](feature-candidates.md#주제별-묶음)에서 함께 처리할 단위를 고르고, 재현 조건과 남은 결정은 [분야별 SDK 후보](feature-candidates.md#예제-작성에서-찾은-sdk-후보)에서 확인한다. |
| [예제 사이트](example-site-rebuild-plan.md) | 1~3차 예제 52개 구현. 보류 2개·조사 1개 | 외부 에셋 가져오기는 공개 SDK를 기다린다. 평면 적 AI는 적의 경로 탐색 범위를, 3D 물리 예제는 회전을 보여 줄 방식을 정한다. |
| [게임 개발 편의성](game-development-convenience-review.md) | 설계 후보 | Studio 작성 흐름은 [프리팹과 AI 요청 후보](game-development-convenience-review.md#studio-작성-흐름-후보)에서 고른다. 외부 맵·재가져오기·개발 중 reload·실행 진단은 실제 제작 사례가 있는 항목부터 범위를 정한다. |
| [프리팹 고도화](prefab-depth-plan.md) | 구현·검사·문서 완료, PR #149 머지(2026-12-13) | 설치판 확인은 [설치판과 업데이트 검증](feature-candidates.md#설치판과-업데이트-검증)을 따른다. 계속 쓰는 계약은 [Authoring API](../engine/public-api/authoring.md)에 있다. |
| [1.0.0 준비](v1-plan.md) | 설계 후보(2026-12-13) | 기본값·동작 결정 → 공개 API 경계 → 실행 중 개체 갱신 → 저장·문서 형식 버전 정책 → 실제 게임 한 편 → 릴리스 후보 검증 순서를 제안했다. 착수할 단계와 항목별 선택은 결정 대기다. |
| [공용 VFX 리소스](vfx-resource-system-plan.md) | 엔진 연동 미착수 | VX-00에서 외부 제작 도구의 출력 한 개를 실제 게임에 연결해 재생·해제한 뒤 공용 리소스 형식을 정한다. |

## 검증을 기다리는 일

| 대상 | 남은 조건 |
| --- | --- |
| [Shooter JSON 저장 검사](feature-candidates.md#검사배포-후속-후보) | 기본 통합 물리에서 실패하는 기존 검사다. 레거시 JSON 스냅샷과 Native 파일 각각의 저장 경로를 기준으로 검증한다. |
| [통합 물리](feature-candidates.md#통합-물리-수용-검증) | 같은 소스의 SDK·Wasm·Studio·설치 템플릿으로 통합 검증하고, 밀집 장면 비용과 캐릭터·발판·회전·지형을 실제 게임과 목표 기기에서 확인한다. |
| [조명](feature-candidates.md#조명-수용-검증)과 [실게임 품질](feature-candidates.md#실게임-품질-후속-검증) | 대상 씬·GPU·브라우저를 정하고 외형, 프레임 시간, 장시간 자원 사용을 비교한다. |
| [검사·배포](feature-candidates.md#검사배포-후속-후보) | 확장 smoke 이관과 실측, 실제 GPU 재검사, [설치판 GUI·서명·업데이트](feature-candidates.md#설치판과-업데이트-검증)를 각각 해당 환경에서 확인한다. Windows 설치판은 수동 확인을 시작했고 기록과 나머지 OS가 남았다. |

## 관리 규칙

- 후보에는 사용자 가치, 현재 한계, 착수 조건과 검증 기준을 기록한다. 승인 여부와 검증 상태를 구분한다.
- 일부가 끝나면 남은 범위만 유지한다. 완료한 계획은 삭제하고, 계속 쓰는 계약과 재현 명령은 공식 문서에 남긴다.
- 개발 소스 지원과 설치 버전 지원을 구분한다. 원격 배포·릴리스·CI 상태는 확인 후 기록한다.
- 게임 서버 설계 메모(`game-server-plan.md`)는 로컬 작업 자료로 관리한다.
- 문서 경로나 메뉴를 바꾸면 `pnpm validate:docs-links`, `pnpm build:pages`, `pnpm validate:pages-artifact`로 확인한다.
- Wasm threads, full visual editor, multiplayer, scripting/plugin runtime, skeletal animation, complex physics, 범용 3D는 별도 설계·승인 범위다.
