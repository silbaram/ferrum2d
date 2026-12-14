# 1.0.0 준비 계획

기준일: 2026-12-13

상태: 2026-12-13 사용자 승인. V1-1부터 순서대로 진행하며, 단계마다 착수할 때 범위와 완료 조건을 다시 정한다.
단계를 마치면 현재 동작은 공식 문서로 옮기고, 이 문서에는 남은 범위만 둔다.

## 1.0이 약속하는 것

1.0.0부터는 1.0에 넣은 공개 API, 파일 형식, 기본 동작을 1.x 동안 깨지 않는다. 기본값 하나를 바꾸는 것도 2.0이 된다.
그래서 1.0 준비의 중심은 기능 추가가 아니라, 지금 0.x에서만 할 수 있는 깨는 변경을 한 번에 결정하고 약속할 범위를 정하는 일이다.

지금 상태:

- 패키지 버전은 모두 `0.1.0`이다. GitHub에는 `0.1.0-beta.7`~`beta.10`이 pre-release로 공개되어 있고, `beta.11`은 초안이다(2026-12-13 확인).
- pre-release는 공개되어 있지만 이 엔진을 쓰는 사람과 진행 중인 게임 프로젝트는 없다([AGENTS.md](https://github.com/silbaram/ferrum2d/blob/main/AGENTS.md)).
  그래서 0.x 사이의 호환은 지키지 않아도 되고, V1-1·V1-2의 깨는 변경은 지금 비용이 가장 낮다.
  같은 이유로 공개 베타에서 사용 보고를 기대하기 어려워, 실제 사용 검증은 V1-5가 맡는다.

## 지금 구조에서 확인한 것

| 사실 | 근거 | 계획에 주는 영향 |
| --- | --- | --- |
| 저장 파일은 같은 Rust/SDK 빌드에서만 읽는다. 버전 간 마이그레이션이 없다. | [Native Game Files](../engine/public-api/native-game-files.md) | 이대로 1.0을 내면, 게임이 엔진을 올릴 때마다 플레이어 세이브를 읽지 못한다. |
| WebGPU 렌더러, 스프라이트 재질, 파티클 VFX, 픽셀 마스크 지형은 preview 진입점 `/labs`에 있다. | [Labs Public API](../engine/public-api/labs.md) | 1.0에 넣을 것과 약속 밖에 남길 것을 나눠야 한다. |
| 공개 진입점에서 빠진 타입이 있다. 예제가 `/labs` 타입이나 우회 코드로 메운다. | [엔진 후속 후보](feature-candidates.md#예제-작성에서-찾은-sdk-후보)의 파티클 프리셋 타입, 런타임 시작 시 공간 모델 등록, 런타임의 lit Data Scene 시작 | 타입을 1.0 전에 채워야 1.x에서 더하는 변경만으로 끝난다. |
| SDK에 `@deprecated` 표시가 11곳 있다(텍스처 아틀라스 helper, IndexedDB cache, worker clock, 프레임의 render command 객체 배열). | `packages/ferrum-web/src` | 1.0 전에 지우지 않으면 1.x 내내 유지해야 한다. |
| 적용한 Data Scene의 개체 하나를 바꾸는 공개 API가 없다. 예제들은 씬 문서 전체를 다시 적용해 우회한다. | [주제별 묶음](feature-candidates.md#주제별-묶음)의 Data Scene 실행 중 갱신 7건 | 실제 게임에서 비용과 handle 재생성 문제가 된다. 1.0의 실용 공백 가운데 가장 크다. |
| 알려진 실패·기준 미달 검사가 있다. | [검사·배포 후속 후보](feature-candidates.md#검사배포-후속-후보) | 1.0의 회귀 기준이 흔들린다. |
| 실물 GPU, 모바일, 장시간 실행과 3개 OS 설치판은 아직 검증하지 않았다. | [실게임 품질 후속 검증](feature-candidates.md#실게임-품질-후속-검증), [설치판과 업데이트 검증](feature-candidates.md#설치판과-업데이트-검증) | 소프트웨어 렌더링 smoke 결과를 1.0 수용으로 해석하지 않는다. |

## 단계

| 단계 | 내용 | 사용자에게 달라지는 것 |
| --- | --- | --- |
| V1-1 | 기본값과 동작 결정 | 1.0 뒤에 바뀌지 않을 기본 동작을 정하고, 그대로 둘 동작은 문서에 적는다. |
| V1-2 | 공개 API 경계 정리 | 어떤 import가 1.x 동안 안전한지 분명해진다. |
| V1-3 | 실행 중 개체 갱신과 런타임 시작 준비 | 씬 문서를 다시 적용하지 않고 개체 하나를 바꾼다. 런타임이 시작할 때 모델·텍스처·조명 준비를 끝낸다. |
| V1-4 | 저장·문서 형식의 버전 정책 | 엔진을 올려도 세이브와 씬 파일을 어떻게 읽는지 정해진다. |
| V1-5 | 실제 게임 한 편 | 실제 제작에서 막히는 곳을 1.0 전에 찾는다. |
| V1-6 | 릴리스 후보 검증 | 실물 환경과 설치판에서 확인한 1.0.0을 낸다. |

V1-1과 V1-2는 결정이 중심이라 먼저 한다. 깨는 변경을 V1-3의 새 API 설계와 한 번에 모으기 위해서다.
V1-5는 V1-3의 API가 생기면 바로 시작하고, 거기서 찾은 문제는 V1-1~V1-4로 되돌린다.

### V1-1 기본값과 동작 결정

1.0 뒤에 바꾸면 깨는 변경이 되는 후보다. 항목마다 "동작을 바꾼다"와 "지금 동작을 문서에 적고 고정한다" 가운데 하나를 고른다.

| 항목 | 지금 동작 | 고를 것 | 근거 |
| --- | --- | --- | --- |
| 충돌체 기본값 | `isTrigger`를 생략하면 트리거라서, body가 있어도 막지 않는다. | body가 있는 충돌체의 기본값을 solid로 바꿀지, body+트리거 조합에 진단을 낼지 | [씬 작성과 에셋](feature-candidates.md#씬-작성과-에셋) |
| 반투명 텍스처 | WebGL2 기본 업로드가 알파를 미리 곱하고 혼합이 한 번 더 곱해 어둡게 나온다. | 업로드와 혼합을 맞출지, `alphaMode: "straight"`를 문서로 안내할지 | [카메라와 그리기](feature-candidates.md#카메라와-그리기) |
| 발사체 색 | 엔진이 발사체 스프라이트에 늘 (1, 1, 0.2)를 곱한다. | 프로필에 색 항목(기본 흰색)을 두고 내장 슈터만 지금 색을 유지할지 | [캐릭터와 게임 동작](feature-candidates.md#캐릭터와-게임-동작) |
| 동적 몸체 속도 상한 | 문서에 없는 상한(`lengthUnit` 16에서 6400)으로 잘린다. | 문서에 적을지, 월드 설정으로 열지 | [물리와 관절](feature-candidates.md#물리와-관절) |
| reapply 뒤 런타임 설정 | `dataScene.reapply`가 충격 효과 프로필, 접촉 충격 설정, `maxStepsPerUpdate`를 지운다. | 설정을 유지할지, 문서에 적을지 | [씬 작성과 에셋](feature-candidates.md#씬-작성과-에셋) |
| 관절 파손 판정 | 씬 적용 직후와 충돌 틱의 반력이 튀어, 낮은 `breakForce`가 바로 끊어진다. | 판정 시작 시점이나 반력 거르기 기준 | [주제별 묶음](feature-candidates.md#주제별-묶음)의 관절 파손 판정 3건 |
| 통합 물리 접촉 충격 | 한 프레임에 틱이 둘 이상이면 마지막 틱의 접촉만 나온다. 문서는 "지난 업데이트 이후"라고 적는다. | 프레임 안의 틱을 모두 모을지, 문서를 고칠지 | [물리와 관절](feature-candidates.md#물리와-관절) |
| 프레임보다 짧은 키 입력 | 기본 스냅샷은 두 프레임 사이에 눌렀다 뗀 키를 놓친다. | 기본 경로에서도 한 프레임 동안 유지할지 | [입력과 UI](feature-candidates.md#입력과-ui) |
| 색 섞기와 flash 프리셋 | `colorMix`는 tint를 섞어, 색을 입히지 않은 스프라이트에는 `flash`가 아무 변화를 만들지 않는다. | 텍스처 색 쪽으로 섞는 방식을 더할지, 프리셋을 고칠지 | [카메라와 그리기](feature-candidates.md#카메라와-그리기) |
| 평면 발 위치 정렬 이름 | 평면 씬에서도 `visual.depthSort: "hd2d"`를 쓴다. | 평면용 별칭(예: `"feet"`)을 둘지 | [카메라와 그리기](feature-candidates.md#카메라와-그리기) |
| 런타임 결과 타입 | `dataScene`을 넘겨도 `runtime.dataScene`이 선택 타입이다. | 옵션에 따라 반환 타입을 좁힐지(TypeScript 사용자에게는 깨는 변경) | [씬 작성과 에셋](feature-candidates.md#씬-작성과-에셋) |

[주제별 묶음](feature-candidates.md#주제별-묶음)의 문서 먼저 21건도 이 단계에서 처리한다. 동작을 그대로 두기로 한 것은 공식 문서에 적어 1.0 약속에 넣는다.

완료 조건: 위 항목마다 결정과 근거를 남기고, 바꾸기로 한 동작은 구현·회귀·CHANGELOG의 깨는 변경 안내까지 마친다. 그대로 두기로 한 동작은 공식 문서에 적는다.

#### V1-1 결정 (2026-12-13)

| 항목 | 결정 | 근거 | 남긴 곳 |
| --- | --- | --- | --- |
| 충돌체 기본값 | 바꾼다. body가 있으면 막는 충돌체, 없으면 감지 영역 | 기본값에 기대는 장면은 schema 예시 둘뿐이었다. body가 있는데 지나가는 쪽이 놀라운 동작이다. | `dataSceneComponents.ts`, Data Scene 문서, CHANGELOG |
| 반투명 텍스처 | 바꾼다. WebGL2 legacy도 straight alpha로 올린다 | 스프라이트 혼합이 `SRC_ALPHA`라 미리 곱한 업로드는 늘 틀린 색이다. 텍스처 필터가 NEAREST라 가장자리 번짐 문제도 없다. | `textureManager.ts`, smoke 기대값, 문서, CHANGELOG |
| 발사체 색 | 문서에 적는다 | Data Scene 기본 탄환의 노란 4×4 점은 combat checkpoint가 확인하는 정해진 모양이다. 다른 색은 `projectilePrefabs`의 `color`(기본 흰색)로 이미 고른다. | Data Scene 작성 문서 |
| 동적 몸체 속도 상한 | 문서에 적는다 | 상한을 설정으로 열면 물리 snapshot의 integration parameter가 바뀐다. 400 × `lengthUnit`은 보통 게임 속도보다 훨씬 크다. | core 공개 API, Physics Spec |
| reapply 뒤 런타임 설정 | 문서에 적는다 | reapply는 월드를 다시 만든다. "적용하면 기본값으로 돌아간다"가 단순한 규칙이다. | core 공개 API |
| 관절 파손 판정 | 문서에 적는다 | 판정을 바꾸려면 관절마다 새 상태를 물리 snapshot에 저장해야 한다. 급등 크기와 우회(`linearSpring`, 더 높은 한계)를 적는다. | Physics Spec "통합 물리에서 알아 둘 동작" |
| 통합 물리 접촉 충격 | 지금 계약을 유지한다 | Rust는 고정·가변 간격 모두 프레임 안의 틱을 모은다. 가변 간격 회귀 테스트를 더했다. 예제에서 본 "마지막 틱만"은 core에서 재현되지 않았다. | `contact_impulse_tests.rs`, Physics Spec |
| 프레임보다 짧은 키 입력 | 바꾼다. 다음 snapshot이 한 번 눌린 것으로 알린다 | 짧은 점프·발사가 사라지는 것은 입력 버그다. 이미 본 키는 다시 알리지 않아 두 번 눌리지 않는다. | `inputManager.ts`, 입력 문서, CHANGELOG |
| 색 섞기와 flash 프리셋 | 문서에 적는다 | 스프라이트 재질은 labs이고, 텍스처 쪽 섞기는 두 백엔드 셰이더 작업이다. 1.0 안정 API 밖에서 다룬다. | labs 공개 API |
| 평면 발 위치 정렬 이름 | 문서에 적는다 | 별칭은 TS 타입·viewer 검증·Studio를 모두 건드리고 이름만 바뀐다. | Data Scene 실행 문서 |
| 런타임 결과 타입 | 지금 타입을 유지한다 | 옵션으로 좁히면 `inputTransform`·`onFrame`이 `runtime`을 참조할 때 타입이 순환한다(예제 3곳에서 TS7022). | core 공개 API |

문서 먼저 21건은 위 결정과 함께 공식 문서에 적었다. 반투명 텍스처는 동작을 바꿨고, 나머지는 Physics Spec의
"통합 물리에서 알아 둘 동작", core 공개 API(HUD 글꼴, 충격 효과 소리 id, 런타임 설정), Data Scene 표현 문서(그리기 명령 좌표),
공간 문서(그림자 전용 부피와 `receiveShadow: false`), 실행 문서(정렬 방식 섞기), authoring 공개 API(타일 명중 이벤트)에 있다.

### V1-2 공개 API 경계 정리

| 할 일 | 고를 것 |
| --- | --- |
| `/labs` 분류 | `WebGPURenderer`, 스프라이트 재질 helper와 `setSpriteMaterial` 타입, `ParticleVfxEmitter`, `createPixelMaskTerrain`을 각각 1.0 공개 API로 옮길지, 1.x 약속 밖의 preview로 남길지 |
| 빠진 타입 채우기 | `ParticlePresetConfig` export, `FerrumRuntimeRenderer`의 `preloadSpatialModels`·`prepareFlatLighting` |
| `@deprecated` 11곳 | 1.0에서 지울지, 폐기 표시를 풀고 약속에 넣을지 |
| root aggregate import | 호환용으로 남긴 `@ferrum2d/ferrum-web` root import를 1.0에서 없앨지([마이그레이션 안내](../engine/public-api/migration-guide.md)) |
| 약속 범위 표시 | [Public API surface manifest](../engine/public-api-surface.json)에 1.0 약속 대상과 preview를 구분해 적을지 |

완료 조건: 공개 진입점마다 1.0 약속 대상인지가 문서와 manifest에 적혀 있고, `pnpm validate:public-api-surface`가 그 목록을 지킨다.
create-game 템플릿, `@ferrum2d/agents` 템플릿, 예제가 약속 밖의 import를 쓰지 않는다.

#### V1-2 결정 (2026-12-13)

| 할 일 | 결정 | 근거 |
| --- | --- | --- |
| entrypoint tier | `core`·`authoring`·`quality`·`starter-scenes`는 stable, `labs`는 preview | 생성된 게임이 그대로 쓰는 템플릿이 앞의 넷을 import한다. 템플릿이 쓰는 것은 1.0 약속에 들어가야 한다. |
| `/labs` 분류 | `WebGPURenderer`, 스프라이트 재질, `ParticleVfxEmitter`, `createPixelMaskTerrain`, 2D 조명 helper는 preview로 남긴다 | WebGPU는 실물 GPU 확인 전이고(V1-6), 스프라이트 재질은 `colorMix` 한계가 있으며, VFX 리소스는 1.0 범위 밖이다. 템플릿이 쓰던 atlas packing만 `authoring`으로 승격했다. |
| 빠진 타입 | `ParticlePresetConfig`와 particle 설정 타입을 `core`에서 export, `FerrumRuntimeRenderer`에 `preloadSpatialModels`·`prepareFlatLighting` 선택 method | `engine.setParticlePreset`과 runtime renderer가 쓰는 타입을 core만으로 쓸 수 있게 한다. |
| `@deprecated` 11곳 | 5곳 삭제(`renderCommands`, `includeDeprecatedRenderCommands`, `useWorkerClock`, `createWorkerFrameClock`, `FrameClock`), 6곳은 표시를 푼다(atlas helper 5, `invalidateJsonCache`) | 지운 것은 hot path 함정이거나 늘 꺼진 no-op이다. 남긴 것은 atlas packing과 주입 cache의 짝으로 실제로 쓰인다. |
| root aggregate import | 지운다 | 쓰는 사람이 없어 지금이 가장 싸다. root에서만 가져올 수 있던 432개 이름은 모듈 기준으로 subpath에 옮겨, root를 지워도 잃는 이름이 없다. |
| 약속 범위 표시 | manifest의 tier와 `stableOnlyImportRoots`로 표시하고 `validate:public-api-surface`가 검사한다 | 템플릿이 preview를 import하면 검사가 실패한다(실제로 `ferrum-assets.mjs`의 labs import를 잡았다). |

### V1-3 실행 중 개체 갱신과 런타임 시작 준비

| 묶음 | 포함 후보 |
| --- | --- |
| Data Scene 실행 중 갱신 (7건) | 스프라이트 위치 바꾸기, 조각 단위 더하기·빼기, 스프라이트 숨기기, 스프라이트의 변환과 색, 타일 바꾸기, 애니메이션 재생 빠르기, 실행 중 재생 방향 |
| 런타임 시작 준비 (3건) | 런타임 시작 시 공간 모델 등록, 기본 도형 텍스처, 런타임의 lit Data Scene 시작 |
| 실행 중 입력 설정 (2건) | 실행 중 입력 설정 바꾸기, 게임패드의 물리 키 액션 |

각 후보의 지금 동작은 [주제별 묶음](feature-candidates.md#주제별-묶음)과 분야별 표를 따른다.
Rust가 게임 상태를 가진다는 원칙을 유지한다. 새 API는 entity handle로 개체를 가리키는 저빈도 명령이며, TypeScript가 개체 상태를 따로 들고 있지 않는다.

완료 조건: 예제 사이트에서 씬 문서를 다시 적용해 우회하던 예제를 새 API로 바꾸고, 같은 화면과 handle 유지를 확인한다. 저장·복원과 replay가 새 명령을 포함해 일치한다.

#### V1-3 결정 (2026-12-14)

| 할 일 | 결정 | 근거 |
| --- | --- | --- |
| 스프라이트 위치·보이기·변환·색 | Rust의 handle 단위 원자 batch(`updateDataSceneSprites`)로 바꾼다. 몸체가 있는 개체의 위치는 거절한다 | 위치를 가진 쪽은 하나여야 한다. 몸체는 `setPhysicsBodyPosition`이 맡는다. 숨기기는 그리기 경로 한 곳(`renderable_sprite_at_index`)에서 거르고 개체·몸체·재생은 그대로 둔다. |
| 조각 단위 더하기·빼기 | 그림만 있는 인스턴스만 `runtime.dataScene.addInstances`·`removeInstances`로 받는다. 지연 텍스처 참조는 만들지 않는다 | 물리 월드·동작 레시피·상호작용·길 찾기 연결은 적용 때 한 번에 만든다. 부분 갱신은 별도 설계라 [후보](feature-candidates.md#씬-작성과-에셋)로 남겼다. 레벨 스트리밍은 그림 조각만 들고 나므로 이것으로 충분하다. |
| 타일 바꾸기 | 사각형 단위 `setDataSceneCollisionTiles`. 전체 교체와 같은 native 검사를 거친다 | 실패한 칸이 격자를 반쯤 바꾸지 않는다. 애니메이션 타일 정의는 더하지 않았다. 타일맵 예제의 물결은 초당 3번 칸을 바꾸는 것으로 충분하다. |
| 재생 빠르기와 방향 | 개체마다 `speed`(0..64)와 `direction`. 방향은 그 개체의 clip 사본에만 적용한다 | clip 목록은 개체 사이에 공유된다. 바꿀 때만 사본을 만들어 다른 개체는 문서 방향을 유지한다. 저장 파일의 방향과 프레임 시간은 timeline과 맞는지 admission이 검사한다. |
| Wasm 경계 | `update_data_scene_sprite_animations` export를 `update_data_scene_sprite_playback`(9칸 + 배율 배열)으로 바꾼다 | Wasm export는 공개 약속 밖이고 SDK의 `updateDataSceneSpriteAnimations`는 그대로다. |
| 저장과 replay | native checkpoint·게임 파일은 모두 담고 JSON 진행은 담지 않는다 | JSON 진행은 문서가 정한 진행의 약속이다. 표현 갱신을 넣으면 Data Scene 진행 형식이 바뀌므로 V1-4 정책과 함께 본다. 더하기·빼기 뒤에는 편집된 문서(`authoringDocument()`)가 진행의 기준이다. gameplay replay는 JSON 진행을 비교해 이 갱신으로 어긋나지 않는다. |
| 런타임 시작 준비 | primitive 텍스처는 초기 문서가 쓸 때만 만들고, `spatialModels`로 모델을 등록·GPU 준비하며, `flatLightingPreparer`는 렌더러가 기본값이다. `spatialModelPreparer`는 기본값을 두지 않는다 | 쓰지 않는 자원은 만들지 않는다. 공간 모델 검증은 WebGPU 공간 씬에서 비용과 실패 조건이 달라 호출자가 고른다. |
| 실행 중 입력 설정 | `InputManager.configure`는 모두 검증한 뒤 한 번에 바꾸고 입력을 비운다. `gamepadButton` 바인딩과 `gamepadAxis` 아날로그 축을 더한다. 0이 아닌 아날로그 값이 action 값보다 먼저다 | 기본 게임패드 연결이 스틱을 w·a·s·d에도 보내, action 값이 먼저면 기울기가 사라진다. 예제를 바꾸다 찾은 버그도 고쳤다. 빈 버튼 목록이 기본 버튼으로 돌아가던 것을 "버튼 없음"으로 바꿨다. |

예제 9개(길 찾기, 레벨 스트리밍, 레이어, 스프라이트 그리기, 타일맵, 스프라이트 애니메이션, 부모·자식 연결, 조명, 입력)를 새 API로 바꿨다.
남은 다시 적용은 후보로 옮겼다: 레이어의 그리기 순서, 스프라이트의 시트 칸과 9-slice, 부모·자식 연결의 몸체 회전(기존 [공간 부모의 초기 바디 회전](feature-candidates.md#카메라와-그리기)).

### V1-4 저장·문서 형식의 버전 정책

| 형식 | 지금 | 정할 것 |
| --- | --- | --- |
| Native 게임 저장 파일(F2DFILE) | 같은 빌드에서만 읽는다([버전 간 저장 이전](feature-candidates.md#물리탐색-후속-후보)). | 버전 간 이전을 지원할지, 같은 빌드 전용을 유지하고 게임 업데이트 때 세이브를 버린다고 문서로 약속할지 |
| 씬 문서(`ferrum2d.consumer.scene-authoring`), 프리팹 라이브러리(`ferrum2d.consumer.prefab-library`) | 형식 이름과 버전이 있다. | 1.0 기준 버전, 이전 버전 문서를 읽는 규칙, 이전 도구를 둘지 |
| placement patch(`ferrum2d.scene-placement.patch`), spatial patch(`ferrum2d.scene-spatial.patch`) | placement patch는 작업에 따라 버전 2·5·6을 요구한다(1은 구형). | 1.0에서 버전을 다시 매길지, 지금 번호를 이어 갈지 |
| JSON schema(`schemas/*.schema.json`) | Game Spec, 물리 작성, Data Scene 물리 등 | 1.0 약속 대상인 schema와 버전 표기 |
| Studio handoff, replay 보고서 | 도구 사이에서 쓰는 형식 | 1.0 약속 대상인지, 내부 형식으로 둘지 |

규칙의 출발점: 형식마다 버전을 올리는 기준, 이전 버전을 읽거나 옮기는 경로, 읽을 수 없는 버전의 거절 진단을 정한다.

완료 조건: 약속 대상 형식마다 정책이 공식 문서에 있고, 이전 버전 fixture를 읽거나 거절하는 회귀가 있다.

#### V1-4 결정 (2026-12-14)

정책은 [저장과 문서 형식의 버전](../engine/public-api/format-versions.md)에 있다.

| 할 일 | 결정 | 근거 |
| --- | --- | --- |
| Native 게임 파일 | 같은 빌드 전용을 유지한다. 다른 빌드·파일 버전은 `NativeGameFileError`의 새 code `VERSION`으로 거절하고 손상(`DATA`)과 나눈다 | 파일은 World 전체를 메모리 배치 그대로 담는다. 빌드 사이 이전은 모든 native 상태마다 이전 코드가 필요해 1.0 범위를 넘는다. code가 나뉘어 게임이 "이전 버전의 세이브"라고 알릴 수 있다. |
| JSON 게임 상태 | 버전 사이에 이어지는 세이브 경로로 정한다. 1.x는 1.0이 읽는 버전(snapshot 2, Data Scene 상태 2~18, 내장 슈터 19, 물리 world 1~2)을 모두 읽는다 | 이미 이전 버전을 읽는 구조이고, 문서가 정한 진행만 담아 빌드의 메모리 배치와 무관하다. |
| 씬 문서·프리팹 라이브러리 | 버전 1이 1.0 기준이다. 생략할 수 있는 필드를 더하면 버전을 유지하고, 뜻이 바뀌면 버전을 올리고 이전 버전을 계속 읽는다 | 이미 1이라 다시 매길 것이 없다. 쓰는 사람이 없는 지금 기준을 정하는 비용이 가장 낮다. |
| patch 번호 | 배치 patch 1~6, 공간 patch 1~16 번호를 이어 간다. 쓰는 쪽은 필요한 최소 번호를 쓴다 | 다시 매기면 이미 만든 patch와 Studio 출력이 모두 바뀐다. 최소 번호 규칙 덕분에 새 작업을 쓰지 않은 patch는 이전 SDK에서도 열린다. |
| 새 버전 거절 | 약속 대상 형식은 더 새로운 버전을 거절하면서 `comes from a newer Ferrum2D` 안내를 붙인다 | 손상된 파일과 엔진 업데이트가 필요한 파일을 구별한다. |
| JSON Schema | 약속 대상이 아니다. 저장소의 작성 보조 자료다 | npm 패키지에 없고 SDK 검증 함수가 읽는 범위를 정한다. |
| 도구 자료 | Studio handoff, binding 이전 미리보기, replay run, 물리 replay 입력, 보고서 JSON, create-game replay fixture는 약속 밖이다 | 만든 엔진의 결과를 기록하는 자료라 업데이트 때 다시 만든다. |
| 표현 갱신과 JSON 진행 | V1-3대로 JSON 진행에 담지 않는다 | 담으면 Data Scene 상태 19가 생긴다. 게임이 이어 가야 하는 표현은 `customState`로 담는다. |
| 회귀 | `test/fixtures/formats/`에 1.0 파일을 고정하고 읽기, 복원 뒤 다시 저장한 파일의 일치, 새 버전 거절을 검사한다 | fixture를 다시 만들지 않는 규칙을 정책 문서에 적었다. |

남은 일: 기본 런타임의 통합 물리 Engine은 JSON 진행 저장을 거절한다. 그래서 기본 런타임으로 만든 게임은 업데이트하면
세이브가 이어지지 않는다. native 물리 상태를 JSON 진행에 담는 일은 크기가 커서 [후보](feature-candidates.md#물리탐색-후속-후보)로 옮겼다.

### V1-5 실제 게임 한 편

create-game으로 시작해 Studio와 AI agent 흐름으로 게임 한 편을 처음부터 배포 빌드까지 만든다.
지금 남은 검증 상당수가 "실제 게임에서 확인"을 조건으로 건다([통합 물리 수용 검증](feature-candidates.md#통합-물리-수용-검증), [조명 수용 검증](feature-candidates.md#조명-수용-검증), [실게임 품질 후속 검증](feature-candidates.md#실게임-품질-후속-검증)).

필요한 결정: 장르와 규모. 기존 템플릿 4종보다 큰 규모여야 의미가 있다.

완료 조건: 게임을 배포 빌드까지 만들고, 막힌 곳과 우회한 곳을 기록해 V1-1~V1-4나 [엔진 후속 후보](feature-candidates.md)로 옮긴다.

#### V1-5 기록 (2026-12-14)

게임은 [Lantern Keep](https://github.com/silbaram/ferrum2d/blob/main/examples/lantern-keep/README.md)이다. 방 세 개를 오가는 탑다운 탐험으로, 대화와 선택지,
레버, 줍기, 쫓아오는 적, 하트, Native 파일 저장·불러오기, 효과음, 엔딩이 있다. create-game minimal에서 시작해
공개 API만 썼고, 게임 코드 약 850줄, 방·그림 생성 스크립트 약 600줄이다.

| 할 일 | 결정·결과 | 근거 |
| --- | --- | --- |
| 장르와 규모 | 템플릿 4종에 없는 Data Scene 게임으로, 장면 전환·대화·상호작용·저장을 한 게임에서 엮는다 | 템플릿 4종은 내장 슈터나 한 화면 게임이다. 1.0이 약속하는 범용 씬 경로를 처음부터 끝까지 지나가는 게임이 없었다. |
| 완료 확인 | `ferrum:check` 6단계, `ferrum:deploy-report`(정적 웹, 상대 base), 배치 patch CLI(정상 patch 적용, 틀린 instance id 거절), 웹 Studio에서 방 열기, 브라우저 플레이테스트 18단계(타이틀→엔딩, 저장·불러오기, 손상 저장 거절, 게임 오버 뒤 불러오기)를 통과했다 | 플레이테스트는 게임 폴더의 `tests/playtest/`에 있다. |
| 쓰지 않은 기능 | 물리 장치, 조명, HD-2D, 타일맵을 쓰지 않아 [통합 물리](feature-candidates.md#통합-물리-수용-검증)·[조명](feature-candidates.md#조명-수용-검증) 수용 검증은 이 게임으로 채우지 않는다 | 그 둘은 실물 GPU에서 재야 하고(V1-6), 이 환경은 software WebGL이다. |

이번 단계에서 고친 것:

- create-game 템플릿: Studio 화면의 형 오류 2건, `ferrum:validate`가 실패 위치(path)를 빼고 출력하던 문제,
  배치 화면이 목록 길이만큼 늘어나 장면이 화면 밖에 그려지던 문제를 고쳤다. harness 설정에
  `missingSceneBehavior`(행동 없는 벽·마커 허용)를, runtime replay에 `setupFiles`(texture resolver 같은 파일 callback
  등록)를 더했다. 둘 다 생략하면 지금 동작과 같다.
- [Native 게임 파일 문서](../engine/public-api/native-game-files.md): 저장·불러오기 중에는 원본 Engine을 조회하지 말라는
  규칙을 적었다. `getPhysicsEntity()` 같은 조회도 출력 buffer를 바꾸고 그 buffer가 파일에 들어가 `STALE`로 거절된다.
  플레이테스트가 저장 중에 상태를 읽어 이 문제로 불러오기가 실패했다.
- 소비자 agent 안내: 프리팹 일부만 바꿀 때 `props.componentOverrides`를 쓰고, 행동 없는 벽·마커는 행동을 적지 않아도
  된다고 적었다. 처음에는 instance마다 `props.components` 전체를 적었다.
- CI: Studio Kit을 쓰는 예제가 생겨, 나머지 패키지 빌드 전에 Studio Kit을 먼저 빌드한다.

막힌 곳과 우회는 [실제 게임에서 찾은 후보](feature-candidates.md#실제-게임에서-찾은-후보)로 옮겼다. V1-1~V1-4로 되돌릴 결정은 없다.
조회 buffer가 저장에 들어가는 문제는 Native 파일이 같은 빌드 전용이라(V1-4) 1.x에서 고쳐도 형식 약속에 걸리지 않는다.

### V1-6 릴리스 후보 검증

| 범주 | 완료 조건 |
| --- | --- |
| 실물 환경 | 대상 기기·브라우저를 정하고 실물 GPU, 모바일, 장시간 실행의 프레임 분포와 메모리를 기록한다([실게임 품질 후속 검증](feature-candidates.md#실게임-품질-후속-검증)). |
| 설치판 | Windows·macOS·Linux 설치 파일로 저장·재열기·업데이트를 확인하고, 서명·공증 정책을 정한다([설치판과 업데이트 검증](feature-candidates.md#설치판과-업데이트-검증)). |
| 알려진 실패 검사 0건 | `smoke:topdown-save-load`의 기본 통합 물리 실패, Aseprite HD-2D 이어하기 대기 초과, 소프트웨어 렌더링에서 기준 미달인 `smoke:hd2d-combat`·`smoke:spatial-webgpu`를 고치거나 실제 GPU에서 다시 기록한다. 간헐 실패(2026-12-13 `smoke:example-site`의 catapult 예제 1회)는 재현해 원인을 찾는다. |
| Windows 전용 코드 | PR CI가 `#[cfg(windows)]` 코드를 컴파일하게 할지 실행 비용과 함께 정한다. |
| 1.0 후보 공개 | 쓰는 사람이 없어 공개 베타로 사용 보고를 받기는 어렵다. V1-5의 게임과 위 설치판 확인을 사용 검증으로 삼고, 1.0 후보를 pre-release로 먼저 낼지는 이때 정한다. |

릴리스, Git tag, GitHub Release, npm publish, 원격 Pages 배포는 실행 직전에 사용자 승인을 받는다([릴리스 절차](../development/operations/github-release.md)).

#### V1-6 결정과 기록 (2026-12-14)

| 할 일 | 결정·결과 | 근거 |
| --- | --- | --- |
| 대상 기기·브라우저 | 1.0은 WebGL2 브라우저를 대상으로 한다. 데스크톱 Chrome·Edge 최신 버전을 자동 검사로 보고, Firefox·Safari 최신 버전과 모바일 Chrome(Android)·Safari(iOS) 각 한 대를 공개 전에 직접 확인한다. WebGPU는 `/labs` preview로 남는다(V1-2) | 자동 검사는 Chromium만 돌린다. 직접 확인하지 않은 브라우저는 약속하지 않는다. |
| Firefox 엔진 확인 | Firefox 150(Playwright, software WebGL)에서 Lantern Keep 18단계(`PLAYTEST_BROWSER=firefox`)와 예제 사이트 52개(실행 상태, 페이지 오류 없음, 그림 있음)가 모두 통과했다. 처음에는 SDK 문제 두 개로 멈췄다(고침): 오디오를 시작하지 못하는 브라우저에서 `AudioManager.unlock()`이 끝나지 않았고, Firefox의 `document.fonts.values()` 반복자를 펼칠 수 없어 Native game file 저장이 모두 `CAPABILITY`로 실패했다 | Chromium만 보던 검사로는 둘 다 보이지 않았다. 실물 Firefox의 확인은 남지만 엔진 쪽 차이는 여기서 먼저 걸렀다. |
| WebKit·모바일 | WebKit(Safari 엔진)은 돌리지 못했다: Playwright가 이 OS(Ubuntu 26.04)용 빌드를 내지 않고, 24.04용 빌드는 GTK 4·GStreamer 라이브러리가 없어 실행되지 않는다(설치 권한 없음). 24.04 패키지를 받아 따로 풀어 쓰는 방법은 내려받은 라이브러리를 실행하는 일이라, 사용자가 허가하지 않기로 했다(2026-12-14). WebKit 확인은 실제 Safari에서 한다. 모바일은 예제 사이트 smoke가 Chromium 터치 에뮬레이션(390·320 폭)으로 platformer 점프, HD-2D 이동 stick, shooter 발사를 확인한다(PR 때 실행). Lantern Keep은 키보드 게임이라 모바일 조작을 약속하지 않는다 | Safari·iOS·Android 실기기 확인은 사람이 해야 한다. |
| 실물 GPU·장시간 기록 | 하지 못했다. 위 기기에서 Lantern Keep, 예제 사이트의 게임 데모, `smoke:hd2d-combat`·`smoke:spatial-webgpu`를 돌려 프레임 분포와 메모리를 남긴다 | 이 환경은 GPU 없는 WSL이다. software WebGL 결과로 실물 기록을 대신하지 않는다. |
| 설치판 | Windows 설치판은 사용자가 시험 설치 파일로 확인해 왔다(2026-12-08부터, PR #143·#144·#146). macOS·Linux 설치판과 이전 설치판에서의 업데이트는 확인하지 못했다. 이 환경에서는 Linux 설치판도 만들 수 없다: `release:distribution:prepare --plan`이 요구하는 GTK 3·WebKitGTK 4.1·dbus 개발 라이브러리가 없다 | 이 환경에 macOS가 없고, Linux 설치판의 창은 WSL에서 확인할 수 없다. |
| 서명·공증 | 1.0 후보와 정식 1.0.0 모두 OS 코드 서명 없이 내고 Tauri updater 서명은 유지한다. README에 Windows SmartScreen과 macOS "그래도 열기" 안내를 넣었다. 인증서를 마련하면 1.x에서 붙인다 | 인증서에는 비용과 신원 확인이 들고 사람이 마련해야 한다. 서명은 설치 파일만 바꾸고 게임·API·저장 형식에는 영향이 없어 나중에 붙여도 호환성을 깨지 않는다. 쓰는 사람이 없는 지금은 설치 안내로 충분하다. |
| Windows 전용 코드 | Windows runner를 더하지 않고, Linux의 `validate-studio-desktop` job이 desktop feature 없이 `x86_64-pc-windows-msvc` target으로 Clippy를 돌린다 | feature를 끄면 순수 Rust 의존성만 남아 Linux에서 몇 초에 끝난다. 처음 돌리자 Windows에서만 나는 `unused_mut`를 찾았다(고침). `#[cfg(windows)]` 코드는 이 범위에만 있다. |
| 알려진 실패 검사 | `smoke:topdown-save-load`는 호환 물리로 실행하게 고쳐 통과했다. Aseprite HD-2D 이어하기는 두 번 실행해 모두 통과해 재현되지 않는다. catapult 간헐 실패는 원인을 찾아 고쳤다. `smoke:hd2d-combat`·`smoke:spatial-webgpu`는 실물 GPU에서 다시 기록한다 | catapult: 다음 돌이 탑이 자리 잡기 전에 장전돼, 두 번째 던지기가 smoke의 타이밍에 따라 다른 더미에 맞았다(최대 충격이 지연마다 달랐다). 남은 탑 몸체 13개가 모두 잠든 뒤 던지면 세 번 모두 같은 결과였다. |
| 그 밖에 찾은 것 | 태그·수동 실행에서만 도는 소비자 smoke가 V1-2 뒤 root entry로 Wasm 위치를 찾다 실패했다(고침, minimal 템플릿 브라우저 검사까지 통과). 공개 API 문서 여섯 곳에 root entry 언급이 남아 있었다(고침). 프로젝트 엔진 업데이트가 npm 12에서 `EALLOWSCRIPTS`로 실패했다: 상위 `pnpm run`이 넘긴 `npm_config_allow_scripts`를 npm이 거부했다(고침, Studio의 프로젝트 갱신도 같은 파일을 쓴다). 같은 이유로 `pnpm smoke:github-release-install`도 npm 12에서 실패했다(고침). PR 때만 도는 `smoke:example-site`에 V1-3에서 바꾼 애니메이션·입력 예제를 옛 동작으로 보는 검사 두 개가 남아 있었다(고침, 입력 예제의 실행 중 키 재지정도 검사한다). 고친 뒤 전체가 통과했다. 되감기 예제의 종 시각 확인이 한 번 시간 초과됐지만 다시 돌린 smoke와 따로 확인에서 모두 통과했다(종 시각은 틱 기준이라 결과는 같다) | PR CI 밖의 검사는 큰 변경 뒤 한 번씩 직접 돌린다. CI는 아직 npm 11이라 npm 12 문제는 로컬에서만 보였다. |
| 1.0 후보 공개 | 후보는 `1.0.0-beta.1`로 GitHub pre-release에 낸다. 정식 `1.0.0`은 위 직접 확인을 마친 뒤 일반 GitHub release로 낸다 | 직접 확인을 마칠 때까지 정식 버전을 약속하지 않는다. |
| `1.0.0-beta.1` 준비 | 브랜치 `release/1.0.0-beta.1`에 릴리스 준비만 커밋했다: base 버전 1.0.0(네 설치 package, root, Studio desktop의 package·Tauri·Cargo), 소비자 안내서 세 곳의 기준과 tag 고정, CHANGELOG 버전 절, 바뀐 SDK 빌드 식별값. 그 commit(깨끗한 소스)에서 후보 검사, `pnpm test`(SDK 2176개, Core Rust 3281개), lint, 로컬 SDK 묶음 준비, 설치 smoke(로컬 mirror), 네 템플릿 소비자 smoke와 report 검증, Lantern Keep 검사가 통과했다. `smoke:browser-local`은 GPU 없는 WSL에서 몇 시간 걸려 돌리지 않았다 | 릴리스 절차는 릴리스 준비를 기능 변경과 섞지 않는다. V1 작업(PR #150)이 main에 들어간 뒤 main 위로 옮겨 따로 PR로 낸다. 옮긴 뒤 달라진 것은 계획 문서와 예제 사이트 smoke뿐이라 SDK·Core 코드는 검사한 그대로다. 공개 workflow는 묶음과 설치판을 다시 만든다. |
| 정식 버전 정책과 도구 | 릴리스 버전은 beta `x.y.z-beta.N`이거나 1.0.0부터 정식 `x.y.z`다(`rc` 등은 받지 않는다). 생성기 `--github-release`, `ferrum-update-game`, Studio 버전 확인·앱 업데이트, 후보 검사, 설치판 수집, draft 생성이 정식 버전을 받고, 정식은 같은 base의 beta보다 새 버전이다. 정식 tag는 pre-release가 아닌 release로 만든다. npm은 계속 beta만 다루고 `latest`는 별도 승인 범위로 둔다. 정책은 [GitHub Release 문서](../development/operations/github-release.md#버전-형식)에 있다 | 이전에는 도구와 이미 배포한 앱 모두 beta만 받아, 정식 1.0.0을 내도 아무 도구도 보지 못했다. 정식 버전을 이해하는 도구를 `1.0.0-beta.1`에 먼저 실어 보내면 beta.10·11 사용자는 beta.1로 한 번 업데이트한 뒤 정식으로 간다. npm은 공개 경로로 쓰지 않으므로 지금 정책을 늘리지 않는다. |

남은 일(사람의 확인이나 승인이 필요하다):

- Safari·iOS·Android 실기기와 실물 Firefox 확인, 실물 GPU에서 `smoke:hd2d-combat`·`smoke:spatial-webgpu`와 프레임·메모리 기록
- macOS 설치판 실행과 이전 설치판에서의 업데이트 확인. `1.0.0-beta.1`은 macOS 실행 확인 없이 공개하고 릴리스 노트의 알려진 제한에 남긴다(2026-12-14 결정). Linux 설치판은 싣지 않는다(PR #154)
- `1.0.0-beta.1` 공개. 릴리스 준비는 PR #151로 main에 들어갔다(2026-12-14). 공개 workflow("Prepare GitHub Release assets"), tag, GitHub Release는 실행 직전에 승인을 받는다. Studio 설치판은 workflow가 OS마다 만들고, 공개 전에 OS별 수동 확인(파일 선택, 저장, 이미지, handoff, 캔버스)을 거친다. 공개 전 dogfood 게임이 찾은 AI 사용성 문제 다섯 가지(물리 상태·충돌 읽기 helper, 평면 자세, 씬의 충돌 이벤트 설정, 첫 게임 레시피, 플레이 검증)는 공개 전에 고치고 draft를 다시 만든다
- 코드 서명 인증서(선택, 1.x)

## 1.0 범위에서 빼는 것

아래는 1.0을 막지 않는다. 필요해지면 1.x의 더하는 변경이나 별도 승인 범위로 다룬다.

- 라이트맵·간접광 프로브 베이크, IBL, 캐스케이드 그림자([추가 시각 효과와 제품 경계](feature-candidates.md#추가-시각-효과와-제품-경계))
- 네트워크 지오메트리 스트리밍, 추가 모델 형식·재질·압축([엔진 확장 후보](feature-candidates.md#엔진-확장-후보))
- AI 생성 서비스 직접 연결, `.ase` 바이너리 읽기([게임 개발 편의성](game-development-convenience-review.md))
- [공용 VFX 리소스](vfx-resource-system-plan.md): 외부 제작 도구의 출력 계약을 먼저 정해야 한다. 1.x의 더하는 변경으로 넣을 수 있다.
- Wasm threads, full visual editor, multiplayer, scripting/plugin runtime, skeletal animation, 범용 3D(별도 설계·승인 범위)

## 진행 상태

| 단계 | 상태 | 남은 결정 |
| --- | --- | --- |
| V1-1 기본값과 동작 결정 | 결정과 구현 완료(PR #150, 2026-12-14 merge) | 없음 |
| V1-2 공개 API 경계 정리 | 결정과 구현 완료(PR #150, 2026-12-14 merge) | 없음 |
| V1-3 실행 중 개체 갱신과 런타임 시작 준비 | 결정과 구현 완료(PR #150, 2026-12-14 merge) | 없음 |
| V1-4 저장·문서 형식의 버전 정책 | 결정과 구현 완료(PR #150, 2026-12-14 merge) | 없음 |
| V1-5 실제 게임 한 편 | 게임과 기록 완료(PR #150, 2026-12-14 merge) | 없음 |
| V1-6 릴리스 후보 검증 | 자동으로 할 수 있는 검사, Firefox 엔진 확인, 정식 버전 도구와 결정 완료(PR #150, 2026-12-14 merge). `1.0.0-beta.1` 준비는 PR #151로 main에 merge(2026-12-14). 그 앞 단계인 `0.1.0-beta.11`은 2026-12-14에 공개했다. 실기기·실물 GPU·macOS·Linux 확인과 공개가 남음 | 없음(공개 승인만 남음) |
