# 개발 계획과 개선 후보

기준일: 2026-11-29

`docs/planning/`은 진행 중·미착수 개발, 환경 검증 대기와 제품 결정을 관리한다.
완료한 계획은 삭제하며, 사용 계약은 [엔진 문서](../README.md), 재현 명령은
[Smoke Check](../development/quality/smoke-check.md)에 남긴다.

## 다음 개선 추천

지금 진행 순서(2026-11-24 사용자 결정): 엔진 개선이 1순위, 예제가 2순위다. 엔진 개선의 런타임 시작·화면 맞춤과
이어진 PR CI 정리·Studio 배포 분리는 마쳤다(PR #113~#124). [예제 사이트](example-site-rebuild-plan.md)는 1차 목록의 예제 21개를
PR #127로 마치고 Pages에 배포했다(2026-11-29). 다음은 승인한 [2차 예제 목록](example-site-rebuild-plan.md#2차-예제-목록-2026-11-30-승인)을 묶음 단위로 진행하는 일이다(2026-11-30 승인).
두 계획의 남은 후속 항목은 [검사·배포 후속 후보](feature-candidates.md#검사배포-후속-후보)로 옮겼다.
그 밖의 후보는 실제 게임 요구와 완료 조건을 정한 뒤 선택한다. 아래 표의 나머지 순서는 착수 승인이 아니다.
조명 고도화의 남은 일은 실제 게임·목표 기기의 수용 검증이며 [조명 수용 검증](feature-candidates.md#조명-수용-검증)에서 관리한다.

| 문서 | 상태 | 다음 작업 또는 판단 |
| --- | --- | --- |
| [예제 사이트 다시 만들기](example-site-rebuild-plan.md) | 1차 목록 22개 중 21개 완료, 2차 목록 21개 중 17개 완료, 2개 구현 완료·실물 GPU 확인 대기 | [2차 목록](example-site-rebuild-plan.md#2차-예제-목록-2026-11-30-승인) 1묶음 예제 5개, 2묶음 예제 3개, 3묶음 예제 5개, 4묶음 예제 2개, 5묶음의 공간과 이동, 부모·자식 연결을 완료했다(실제 GPU의 WebGPU 화면 확인 포함). 조명과 그림자·화면 효과는 로컬 WebGL2와 오프스크린 WebGPU로 확인했다. 두 예제의 실물 GPU 화면 확인이 남았다. 외부 에셋 가져오기는 Aseprite trim·태그·slice 공개 API가 준비될 때까지 보류한다. 적 AI와 전투는 평면 우회 경로 결정까지 보류한다. 저장과 불러오기는 SDK 연결 API가 준비될 때까지 보류한다. |
| [통합 3D 물리](unified-3d-physics-plan.md) | 사용자 승인·구현 완료, 범주별 최종 수용 검증 남음 | 최신 빌드 통합 검증, 밀집 장면 비용, 결합·회전 수용, 실게임·실기기 검증. 구조와 규칙은 [통합 물리 백엔드](../development/architecture/physics-engine.md#통합-물리-백엔드)에 있다. 후속 후보(비율 관절 BVH 조회 등)는 [물리·탐색 후속 후보](feature-candidates.md#물리탐색-후속-후보)에서 관리한다. |
| [게임 개발 편의성](game-development-convenience-review.md) | 설계 후보·미착수 / 제품 결정 대기 | 외부 맵·실행 진단·reload의 실제 필요와 저장 경계 확정 |
| [공용 VFX 리소스와 실행 기능](vfx-resource-system-plan.md) | 엔진 연동 미착수 | VX-00 최소 출력·실게임 검증 후 공용 리소스화. 외부 VFX 제작 도구와 Ferrum2D Studio를 구분 |
| [엔진 후속 기능·검증 후보](feature-candidates.md) | 설계 후보 / 환경 검증·제품 결정 대기 | HD-2D·물리·조명은 대상 씬·GPU·브라우저·성능/외형 수용 조건 확보 후 검증 또는 확장 선택. 복원한 Engine의 Data Scene 도구 재연결, 실행 중 native world 재적용 결정 포함. [예제에서 찾은 SDK 후보](feature-candidates.md#예제-작성에서-찾은-sdk-후보) 26개. [검사·배포 후속](feature-candidates.md#검사배포-후속-후보): 확장 브라우저 검사 5단계, 소비자 smoke 실측, Aseprite 이어하기 조사, 설치판 새 장면 저장, CI Rust 1.100 전환, 실제 GPU 재측정 |
| [배포 후속 검증](deployment-roadmap.md) | 설치 환경 검증 / 운영 정책 결정 대기 | 실제 앱·기기·서명 자료를 확보한 뒤 설치·GUI·업데이트 검증 |
| [게임 서버](game-server-plan.md) | 설계 메모·미착수 / 제품 결정 대기 | 열린 결정 6개(시뮬레이션 실행 위치, 세션·월드 모델 등)를 먼저 정한다. 멀티플레이어는 별도 설계·승인 범위다 |

자동 라이트맵 베이크·IBL·캐스케이드 그림자는 별도 확장 후보다. 기존 조명 계획의 미완료 항목이나
현재 제품의 필수 기능으로 취급하지 않는다. AI 이미지 생성 서비스 직접 연결도
[보류 후보](game-development-convenience-review.md#도트-제작-후보)이며, 현재는 외부 PNG의 도트 변환·편집을 사용한다.

## 현재 기능의 기준 문서

- 씬·에셋 제작과 Studio 저장: [Scene Authoring](../engine/data-scene-authoring.md)
- 조명·그림자·HD-2D: [공간 계약](../engine/data-scene-spatial.md), [화면 표현](../engine/data-scene-presentation.md)
- 공개 API와 지원 수준: [Public API](../engine/public-api.md)
- 실물 GPU·장시간·LOD 외형: [후속 검증](feature-candidates.md#실게임-품질-후속-검증)

## 관리 규칙

- 후보마다 사용자 가치, 현재 한계, 착수 조건과 검증 기준을 기록한다.
- 기능 개발, 환경 검증, 제품 결정을 구분한다. 이미 제공하는 기능을 새 후보로 등록하지 않는다.
- 완료 단계의 로그·테스트 개수·임시 경로를 누적하지 않는다. 일부가 남으면 남은 범위만 유지하고, 전체가 끝나면 문서를 삭제한다.
- 배포·원격 이슈 상태는 확인 없이 완료로 바꾸지 않는다. 개발 소스 지원과 설치 버전 지원을 구분한다.
- 경로·메뉴 변경은 `pnpm validate:docs-links`, `pnpm build:pages`, `pnpm validate:pages-artifact`로 확인한다.
- Wasm threads, full visual editor, multiplayer, scripting/plugin runtime, skeletal animation, complex physics, 범용 3D는 별도 설계/승인 범위다.
