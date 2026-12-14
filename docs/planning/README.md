# 개발 계획과 개선 후보

기준일: 2026-12-14

2026-12-13 사용자 결정에 따라 [1.0.0 준비 계획](v1-plan.md)의 순서대로 개발한다. 다른 계획과 후보는 1.0 단계가 가져가거나 1.0 뒤로 둔다.
아래에는 개발을 시작하거나 검증을 마치는 데 필요한 결정만 둔다. 현재 사용법은 [엔진 문서](../README.md), 회귀 명령은 [Smoke Check](../development/quality/smoke-check.md)에서 확인한다.

## 지금 진행

| 계획 | 상태 | 다음 작업 |
| --- | --- | --- |
| [1.0.0 준비](v1-plan.md) | 승인(2026-12-13), V1-1~V1-5 완료(PR #150), V1-6은 자동으로 할 수 있는 일·Firefox 엔진 확인·정식 버전 정책과 도구 완료 | [V1-6 남은 일](v1-plan.md#v1-6-결정과-기록-2026-12-14): Safari·모바일 실기기와 실물 GPU, macOS·Linux 설치판 직접 확인, `1.0.0-beta.1` 공개(준비는 브랜치 `release/1.0.0-beta.1`에 완료, 공개는 승인 필요). |

## 1.0 단계가 가져간 후보

결정과 진행은 [1.0.0 준비](v1-plan.md)가 맡고, 재현 조건과 지금 동작은 원래 후보 문서에 남긴다.

| 후보 | 맡는 단계 |
| --- | --- |
| [문서 먼저 21건](feature-candidates.md#주제별-묶음), [관절 파손 판정](feature-candidates.md#주제별-묶음), 그 밖의 기본값·동작 후보 | V1-1 |
| 빠진 공개 타입, `/labs` 분류, `@deprecated` | V1-2 |
| Data Scene 실행 중 갱신, 런타임 시작 준비, 실행 중 입력 설정(완료, [결정표](v1-plan.md#v1-3-결정-2026-12-14)) | V1-3 |
| 저장·문서 형식의 버전 정책(완료, [결정표](v1-plan.md#v1-4-결정-2026-12-14)) | V1-4 |
| 실제 게임 한 편과 거기서 찾은 문제(완료, [기록](v1-plan.md#v1-5-기록-2026-12-14), [후보](feature-candidates.md#실제-게임에서-찾은-후보)) | V1-5 |
| [통합 물리](feature-candidates.md#통합-물리-수용-검증)·[조명](feature-candidates.md#조명-수용-검증)·[실게임 품질](feature-candidates.md#실게임-품질-후속-검증)의 실물 GPU 검증(V1-5의 게임은 이 기능을 쓰지 않는다), 실물 GPU, [설치판 GUI·서명·업데이트](feature-candidates.md#설치판과-업데이트-검증), [알려진 실패 검사](feature-candidates.md#검사배포-후속-후보), Windows 전용 코드의 PR 컴파일 | V1-6 |

## 1.0과 따로 고르는 계획과 후보

| 계획 | 상태 | 다음 작업 |
| --- | --- | --- |
| [엔진 후속 기능](feature-candidates.md) | 설계 후보 | 1.0 단계가 가져가지 않은 후보(슈터 장면 이벤트, 월드 텍스트, 엔진 확장 후보 등)는 착수 조건이 생기면 고른다. |
| [게임 개발 편의성](game-development-convenience-review.md) | 설계 후보 | [Studio 작성 흐름](game-development-convenience-review.md#studio-작성-흐름-후보)(HD-2D·템플릿 뷰어의 프리팹 편집, AI가 고친 내용 비교, 프리팹 자식 후속)과 [설치판의 새 장면 저장](feature-candidates.md#검사배포-후속-후보)은 제품 결정 후 고른다. 외부 맵·재가져오기·개발 중 reload·실행 진단은 실제 제작 사례가 있는 항목부터 범위를 정한다. |
| [예제 사이트](example-site-rebuild-plan.md) | 1~3차 예제 52개 구현. 보류 2개·조사 1개 | 외부 에셋 가져오기는 공개 SDK를 기다린다. 평면 적 AI는 적의 경로 탐색 범위를, 3D 물리 예제는 회전을 보여 줄 방식을 정한다. |
| [공용 VFX 리소스](vfx-resource-system-plan.md) | 미착수, 1.0 범위 밖 | VX-00에서 외부 제작 도구의 출력 한 개를 실제 게임에 연결해 재생·해제한 뒤 공용 리소스 형식을 정한다. |

## 관리 규칙

- 후보에는 사용자 가치, 현재 한계, 착수 조건과 검증 기준을 기록한다. 승인 여부와 검증 상태를 구분한다.
- 일부가 끝나면 남은 범위만 유지한다. 완료한 계획은 삭제하고, 계속 쓰는 계약과 재현 명령은 공식 문서에 남긴다.
- 1.0 단계가 후보를 가져가면 결정과 진행은 [1.0.0 준비](v1-plan.md)에, 재현 조건은 원래 후보 문서에 둔다. 단계가 끝나면 두 곳에서 함께 지운다.
- 개발 소스 지원과 설치 버전 지원을 구분한다. 원격 배포·릴리스·CI 상태는 확인 후 기록한다.
- 게임 서버 설계 메모(`game-server-plan.md`)와 예제 그림 요청 자료(`codex-art/`)는 로컬 작업 자료로 관리한다.
- `docs/planning/`의 새 문서는 `.gitignore`의 허용 목록에 더해야 저장소에 들어간다.
- 문서 경로나 메뉴를 바꾸면 `pnpm validate:docs-links`, `pnpm build:pages`, `pnpm validate:pages-artifact`로 확인한다.
- Wasm threads, full visual editor, multiplayer, scripting/plugin runtime, skeletal animation, complex physics, 범용 3D는 별도 설계·승인 범위다.
