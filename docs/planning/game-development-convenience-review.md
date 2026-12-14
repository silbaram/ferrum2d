# 게임 개발 편의성 후보

Studio에서 장면을 만들고, 에셋을 가져오고, 게임을 반복 실행할 때의 미착수 후보다. 각 표의 조건에 맞는 제작 사례를 확보하면 범위를 정한다. Agent Workflow를 별도 예제로 공개할지는 제품 결정 대기다.

현재 제작 흐름은 [개발자 퀵스타트](../engine/developer-quickstart.md),
[Scene Authoring](../engine/data-scene-authoring.md), [Authoring API](../engine/public-api/authoring.md),
[Smoke Check](../development/quality/smoke-check.md)가 기준이다.
프로젝트별 runtime 입력과 `ferrum:check`/report 계약도 해당 문서를 따른다.

## Studio 작성 흐름 후보

프리팹(ObjectDefinition) 편집과, 사용자가 Studio에서 보고 AI agent에게 고쳐 달라고 요청하는 흐름의 남은 일이다(2026-12-13).
현재 동작은 [Authoring API](../engine/public-api/authoring.md)와
[Studio 안내](https://github.com/silbaram/ferrum2d/blob/main/apps/studio/README.md)를 따른다.

| 후보 | 지금 동작 | 착수 시 완료 조건 |
| --- | --- | --- |
| HD-2D 장면의 프리팹 편집 | Studio 앱은 평면 2D 장면에서만 프리팹을 고치고 이름을 바꾸고 지운다. HD-2D 장면에서는 만들 수만 있고, 고치려면 patch를 쓴다. | 공간 장면에서 고칠 항목(모델·빌보드·충돌체)과 공간 미리보기 갱신을 정하고, 평면과 같은 patch로 저장·되돌리기를 확인 |
| 템플릿 뷰어의 프리팹 편집 | 생성 프로젝트의 `npm run ferrum:studio` 뷰어는 프리팹을 더하기만 한다. 편집은 `ferrum:apply-placement-patch`로 한다. Studio의 **프리팹으로 만들기**는 본뜬 오브젝트를 새 프리팹으로 바꾸지만, 템플릿 뷰어는 바꾸지 않는다. | 편집 UI를 `@ferrum2d/studio-kit`으로 옮길지, Studio 앱 사용을 안내할지 결정. 옮기면 생성 뷰어 smoke에 편집·이름 변경·삭제를 더함 |
| AI가 고친 내용 비교 | 데스크톱 Studio는 밖에서 바뀐 장면 파일을 다시 읽고 읽었다고만 알린다. 무엇이 바뀌었는지는 보여 주지 않는다. 내 초안의 변경은 **내 변경** 목록이 보여 준다. | 다시 읽기 전후 문서의 차이를 같은 목록 형식으로 보여 주고, 바뀐 오브젝트를 캔버스에서 고를 수 있게 함. 되돌리기를 Studio가 맡을지는 따로 결정 |
| 장면 파일 변경 감지 | 창이 다시 활성화되거나 탭을 고를 때만 장면 파일을 확인한다. Studio 창을 앞에 둔 채로는 바뀐 것을 모른다. | 파일 감시가 필요한 사례를 확인. 필요하면 데스크톱 host의 감시 권한·쓰는 중인 파일·잦은 변경 묶기를 정함 |
| 다시 읽을 때 새 이미지 | 바뀐 장면이 Studio가 불러오지 않은 이미지를 가리키면 다시 읽기를 거절하고 열려 있던 장면을 유지한다. 프로젝트를 다시 열어야 한다. | 다시 읽기 전에 프로젝트 이미지 목록을 새로 고칠지 결정하고, 실패 시 기존 장면 유지를 검사로 고정 |
| id 없는 instance의 patch | patch는 instance를 `id`로 가리킨다. id 없는 instance를 Studio에서 고치면 내보낸 patch가 `unknown scene instance`로 병합되지 않는다. | 편집 전에 id를 붙이는 operation을 둘지, id 없는 instance의 편집을 미리 막고 이유를 알릴지 결정 |
| 프리팹 자식의 실행 중 연결 | 프리팹 자식은 작성 시점에 장면 instance로 펼쳐지고, 실행 중에는 부모와 독립된 개체다. 평면 2D에는 실행 중 부모 연결이 없다(HD-2D는 `spatial.attachments`). | 부모를 옮기면 자식이 따라가야 하는 실제 게임 사례를 확인한 뒤, 평면 2D 연결을 런타임에 둘지 정함 |
| 놓인 묶음별 자식 덮기 | 놓인 묶음의 자식은 장면에서 따로 옮기거나 고칠 수 없고, 프리팹 편집에서만 바꾼다. | 묶음마다 자식 하나를 다르게 두는 사례를 확인하고, 자식 단위 override의 형식과 patch를 정함 |

설치판의 새 장면 저장은 [검사·배포 후속 후보](feature-candidates.md#검사배포-후속-후보)에 둔다.
프리팹 variant 편집, 장면 사이의 프리팹 파일 공유, 항목 단위 override, 중첩 프리팹은 PR #149로 구현했다(2026-12-13). 현재 계약은 [Authoring API](../engine/public-api/authoring.md#프리팹-구성-api와-patch-v6)를 따른다.
Behavior Recipe 본문·FSM/action graph 편집으로 확대하지 않는다는 [실행 진단](#읽기-전용-실행-진단)의 경계는 여기에도 적용한다.

## Asset 반복 작업

Ferrum2D Studio의 읽기 전용 [에셋 사용처 조회](../engine/data-scene-authoring.md)는 씬 파일과 열린 작업공간 원본/draft의 근거를 제공한다.
코드·외부 매니페스트·GLB 내부·Undo 이력과 전체 디스크 검증은 포함하지 않는다.
데스크톱의 복구 가능한 관리 Catalog 정리는 [Scene Authoring](../engine/data-scene-authoring.md)의 현재 지원 범위를 따른다.

가져오기·세션 revision 정리·Import 진단의 현재 계약은 [Scene Authoring](../engine/data-scene-authoring.md#tiledldtk-타일-프레임-assets)을 따른다.

| 후보 | 착수 시 완료 조건 |
| --- | --- |
| 외부 맵 지원 범위 확대 | [현재 전체 맵](../engine/data-scene-authoring.md#tiledldtk-전체-맵-적용-개발-소스) 이후 실제 필요를 확인해 다중 PNG·2,048개 초과·flip/회전·TSX·외부 level·IntGrid 어댑터를 각각 설계. 좌표/게임 상태·실패 원자성·원본 저장을 검증 |
| Data Scene 대규모 타일 맵 | 기존 sprite instance 기반 맵의 규모·CPU/draw 비용을 먼저 측정하고 native 타일 렌더 연결 필요성을 판단. 슈터용 오토타일·애니메이션을 다시 구현하는 항목으로 취급하지 않으며 navigation·충돌·저장·메모리 상한을 함께 검증 |
| 외부 원본 변경의 자동 적용 | 기존 감지·명시적 재가져오기를 기준으로 자동 적용의 필요성 판단. 미저장 편집·Undo·clip ID·원본/catalog 관계·실패 복원과 오래된 결과 차단부터 설계 |
| 추가 문서의 host 저장 | 기본 문서 밖 저장 대상과 project-root allowlist·동시 수정·원본/catalog 관계를 정함. browser-only export 경계 유지 |
| Generated game 개발 reload | runtime 교체 시 asset/handle/input/오디오 수명과 stale 결과 차단을 정하고 실제 게임에서 재로딩 검증 |

작성 시점 오토타일, Tiled/이름별 타일 애니메이션, 명시적 외부 TSJ 선택과 단일 tileset 선택은 이미 지원한다.
전체 map import는 타일 프레임을 자동으로 gameplay/충돌로 해석하는 기능이 아니다.
새 source 형식을 추가하기 전에 기존 authoring/patch와 agent handoff의 변환 계약을 확정한다.
공식 desktop의 폴더 감지·texture/GLB 명시적 reimport와 기본 문서 저장은 다시 구현할 후보가 아니다.

## 도트 제작 후보

현재 지원 기능과 저장·복구 계약은 [Scene Authoring](../engine/data-scene-authoring.md#에디터-내장-도트-제작)을 따른다.
현재 선택한 제작 흐름은 웹에서 생성·다운로드한 PNG를 가져와 도트로 변환·편집하는 방식이다. 생성 서비스/API 직접 연결은 우선 개발 대상으로 두지 않는다.
완료된 도구 개발과 버그 수정 이력은 이 표에 누적하지 않는다. 아래 항목은 각각 별도 설계가 필요한 미착수 후보이며, 순서가 구현 승인을 뜻하지 않는다.

| 후보 | 착수 시 완료 조건 |
| --- | --- |
| AI 생성 서비스 직접 연결 (보류) | 외부 PNG 변환·편집 흐름으로 먼저 제작한다. 추후 실제 필요가 있으면 로컬 ComfyUI 또는 서비스의 실행 환경·품질·비용·출처·실패/취소 경계를 별도로 설계하며, 현재 구현된 기능으로 표기하지 않음 |

### 외부 도구 호환 후보 (보류)

| 후보 | 다시 검토할 조건 |
| --- | --- |
| `.ase` 바이너리 직접 읽기 | 기존 JSON+PNG 흐름으로 해결되지 않는 실제 제작 사례가 있을 때 검토. 파서·의존성 필요성, 압축 해제/파일 크기 상한, 손상 파일 진단과 원본 보존을 먼저 정의 |
| 외부 slice center의 명시적 적용 | 현재 slice metadata/pivot과 일반 2D 9-slice API를 재사용하되, center를 크기 설정으로 적용하는 UI의 필요성을 먼저 판단. 기존 origin/size·Undo·미지원 공간 조합 진단 유지 |
| 외부 도구용 JSON 내보내기 | 현재 원본 JSON·PNG·GIF/APNG로 부족한 연동 사례가 있을 때만 범위 결정. 프레임 시간·태그·원점·출력 상한과 실패 시 원본 보존 검증 |

## 읽기 전용 실행 진단

선택 entity의 variable/FSM state/timer/cooldown과 bounded 최근 gameplay event를 출발점으로 한다.

| 후보 | 착수 시 완료 조건 |
| --- | --- |
| Collision/effect event timeline | actor·event·frame의 상관관계와 기록 상한·비활성 비용을 정하고 실제 입력에 따른 이벤트로 검증 |
| Source와 실행 근거 연결 | JSON pointer·source diff에 behavior command의 실행/실패 근거를 연결. source를 고친 뒤 같은 검증으로 확인 |
| Replay mismatch 원인 표시 | 첫 불일치 frame·instance id·예상/실제 상태를 기존 replay report와 연결하고 실패 fixture로 검증 |

Rust가 simulation state를 소유하고 TS는 bulk telemetry나 낮은 빈도 query만 읽는다.
Behavior Recipe 본문·FSM/action graph를 UI에서 편집하는 기능으로 확대하지 않는다.

## Agent Workflow 추가 공개 판단

현재 생성·검증 흐름은 [개발자 퀵스타트](../engine/developer-quickstart.md)와
[Showcase Hub](../engine/showcase-hub.md)를 따른다.
`create-game` → consumer agent 설정 → `ferrum:check` → replay/report 흐름을
별도 조작형 예제나 report 페이지로 설명할 가치가 있는지 판단한다.

- 기존 안내만으로 해결하기 어려운 사용자 질문과 예제에서 조작할 입력·출력을 먼저 정한다.
- 필요하면 실제 공개·설치 가능한 package와 개발 소스의 차이를 표시하고, 재현 가능한 report·검증 명령을 연결한다.
- 기존 안내 보강으로 해결할 수 있는지 먼저 확인한다. 새 route는 브라우저 검증·Pages 용량·CI 비용을 정한 뒤 결정한다.
