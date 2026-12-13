# Authoring Public API

`@ferrum2d/ferrum-web/authoring`은 preview authoring entrypoint다. AI agent와
template이 scene, behavior, projectile/weapon, FSM, physics authoring data를 검증하고
낮은 빈도로 runtime command를 적용할 때 사용한다.

```ts
import {
  resolveSceneCompositionSpec,
  resolveDataSceneComponentsSpec,
  DATA_SCENE_PRIMITIVE_TEXTURES,
  dataSceneObjectVisualBounds,
  applyBuiltInSceneAuthoringDocument,
  applyDataSceneAuthoringDocument,
  attachDataSceneVariableRuntimeEngineAdapter,
  compileDataSceneVariableRuntimeIds,
  createDataSceneRuntimeTarget,
  createSceneInstanceHandleRegistry,
  createScenePlacementAssetProvider,
  createScenePlacementAssetProviderFromProjectAssets,
  createScenePlacementAgentHandoff,
  createScenePlacementViewport,
  createScenePlacementViewer,
  createScenePlacementPatchStore,
  mergeScenePlacementPatch,
  previewScenePlacementBindingMigration,
  saveScenePlacementPatch,
  SCENE_PLACEMENT_AGENT_HANDOFF_FORMAT,
  screenToSceneWorld,
  worldToSceneScreen,
  sceneScreenToBackbuffer,
  sceneBackbufferToScreen,
  snapSceneWorldPoint,
  classifySceneInstance,
  resolveBehaviorRecipeDocument,
  compileWeaponProfiles,
  applyGameplayBehaviorCommands,
  resolvePhysicsSpec,
} from "@ferrum2d/ferrum-web/authoring";
```

## Aseprite Atlas Import

기존 compatibility root의 `importAsepriteAtlas`, `importAsepriteAtlasFrames`를 authoring subpath에서도 제공한다.
동일 함수의 재노출이며 기존 입력·정규화·오류 동작은 바꾸지 않는다.

```ts
import { importAsepriteAtlas, type AsepriteAtlasImportOptions } from "@ferrum2d/ferrum-web/authoring";
const options: AsepriteAtlasImportOptions = { texture: "hero", stripFrameExtension: false };
const imported = importAsepriteAtlas(json, options);
```

`AsepriteAtlasFrameSizeSource`, `AsepriteAtlasImportOptions`, `AsepriteAtlasImportResult`도 같은 경로에 재노출한다.
함수는 atlas metadata를 변환하며 파일 읽기·GPU 업로드·씬 변경·프로젝트 저장은 수행하지 않는다.
공식 app의 PNG 확인/trim 거절·revision·재import·export는 [Aseprite Assets 흐름](../data-scene-authoring.md#aseprite-assets-가져오기재import)의 별도 host 정책이다.

## Sprite Normal Asset Binding

생성된 paired atlas를 project 이름으로 저장하고 기존 scene patch·agent handoff로 전달한다.
상세 예제와 진단 계약은 [노멀맵 binding](../data-scene-spatial.md#생성-에셋-binding과-패치handoff)을 따른다.

| API | 계약 |
| --- | --- |
| `createSpriteNormalAssetBinding(options)` | 완료 CLI/Worker report·선택형 descriptor/실제 descriptorSha256과 colorAsset/normalAsset에서 binding v1을 만든다. |
| `resolveSpriteNormalAssetBinding(value)` | 저장한 binding의 이름·hash·색 공간·UV·clip·provenance를 검증하고 복사한다. |
| `diagnoseSpriteNormalAssetBinding(binding, assets)` | host가 측정한 실제 texture metadata의 누락·중복·색 공간·크기·hash·선택형 UV layout을 진단한다. |
| `createSceneSpriteNormalPatch(document, binding, options)` | instanceId와 검증한 assets에서 deterministic combined patch와 evidence를 만든다. source·파일·GPU는 수정하지 않는다. |

일반 2D sprite에는 component-only v2 patch로 `visual.normalTexture`를 설정한다.
HD-2D billboard에는 기존 v3 combined patch와 spatial v4 normal operation을 사용한다.
두 경로 모두 직접 편집 가능한 sprite 대상·asset provenance를 검증하며 한 번의 Undo로 적용한다.

공개 타입은 `SpriteNormalAssetBinding`, `SpriteNormalTextureReference`, `SpriteNormalTextureAsset`,
`SpriteNormalBindingDiagnostic`, `CreateSpriteNormalAssetBindingOptions`, `CreateSceneSpriteNormalPatchOptions`,
`SceneSpriteNormalBindingEvidence`다. binding 자체에는 runtime numeric ID가 없다.
`createScenePlacementAgentHandoff`의 선택형 `normalBindings`는 최종 문서와 참조·clip·초기 frame이 일치해야 하며,
`normalAssetDiagnostics`는 적용하지 않은 후보의 진단을 보관한다. generation 설정과 input/output hash를 복사한다.

## Sprite Normal Worker

선택형 asset 생성 API다. generator binary는 별도 build/hosting하며 첫 요청에서만 검증·로드한다.
[브라우저 Worker 계약](../data-scene-spatial.md#선택형-브라우저-노멀맵-worker)에 bundle 준비와 예제가 있다.

| API | 계약 |
| --- | --- |
| `createSpriteNormalWorkerClient(options)` | pinned manifest에서 module Worker client를 만든다. caller 입력을 복사하며 게임 상태·파일·GPU는 수정하지 않는다. |
| `SPRITE_NORMAL_WORKER_LIMITS` | 입력 16 MiB·4M pixel·256 source frame·256 MiB Wasm memory, 결과 40 MiB·metadata 256 KiB와 cache/timeout 상한이다. |
| `SpriteNormalWorkerError` | `code: SpriteNormalWorkerErrorCode`로 설정·환경·취소·timeout·generator/result 오류를 구분한다. |

`SpriteNormalGeneratorSource`는 HTTP(S) `manifestUrl`과 빌드 시 고정한 `manifestSha256`이다.
`CreateSpriteNormalWorkerClientOptions`는 필수 `generator`, 선택형 `cacheBytes`(0..8 MiB)와 `workerFactory`를 받는다.
`SpriteNormalWorkerPort`는 message/error/messageerror listener·postMessage·terminate 계약이며 반환 Worker는 client 소유다.
`SpriteNormalGenerationSettings`는 CLI와 같은 7개 설정과 균일 `frameSize`다.
`SpriteNormalWorkerInput`은 basename `name`, owned `bytes: Uint8Array`, 선택형 settings와 `animation: {loop, clipId?}`다.
브라우저 v1은 원본 color/normal frame grid를 공유하며 별도 packing/padding/rotation 설정은 거절한다.
`SpriteNormalWorkerGenerateOptions`는 `signal?: AbortSignal`, `timeoutMs?`(1..120000, 기본 30000)를 받는다.

`SpriteNormalWorkerClient.generate`는 최신 유효 요청만 유지한다. `cancel()`/abort/timeout은 Worker를 종료하며
`clearCache()`는 진행 중 요청과 compiled/result cache를 버린다. `destroy()`는 영구 종료하고 반복 호출할 수 있다.
실패 후 다음 요청은 새 Worker를 만들며 오래된 응답을 적용하지 않는다. main-thread 동기 fallback은 없다.
`SpriteNormalWorkerResult`는 owned `colorPng`/`normalPng` ArrayBuffer, `metadataJson`, CLI 호환 `report`,
선택형 `descriptor`/`descriptorSha256`, `elapsedMs`와 `stats`다. 기존 binding API로 명시적으로 연결한다.
`SpriteNormalWorkerStats`는 cacheHit/cacheEntries/cacheBytes, wasmMemoryBytes, generatorCalls/freedResults다.
정상 결과는 free 후 반환하고 cache에 보관한 bytes는 transfer하지 않는다. linear memory 용량은 전체 JS heap 측정값이 아니다.
`SpriteNormalWorkerErrorCode`는 invalidInput/unavailable/aborted/superseded/timeout/destroyed/
generatorInvalid/generationFailed/resultInvalid를 지원한다. CSP·Wasm/Worker 요구 사항과 자원 상한은 상세 계약을 따른다.

## Scene And Behavior

| API | 계약 |
| --- | --- |
| `resolveSceneAuthoringDocument(...)` | data scene authoring envelope를 검증한다. |
| `loadSceneAuthoringDocument(...)`, `mergeScenePrefabLibraries(...)`, `splitScenePrefabLibraries(...)` | 장면과 공유 프리팹 파일을 읽어 합치고, 쓸 때 다시 나눈다. [프리팹 구성 API](#프리팹-구성-api와-patch-v6) |
| `resolveSceneCompositionSpec(...)` | prefab, fragment, instance 배치를 정규화한다. |
| `instantiateSceneFragment(...)` | fragment를 deterministic instance list로 펼친다. 프리팹 자식은 놓은 instance 바로 뒤에 온다. |
| `applyDataSceneComponentOverrides(...)`, `diffDataSceneComponents(...)` | `props.componentOverrides` 항목 단위 덮기를 적용하거나 두 component set의 차이로 만든다. |
| `resolveDataSceneComponentsSpec(...)` | `props.components` v1 `visual` 또는 legacy `sprite`, collider, layer, template descriptor를 검증하고 정규화한다. |
| `DATA_SCENE_PRIMITIVE_TEXTURES`, `dataSceneObjectVisualBounds(...)` | primitive visual fallback texture id와 placement/picking용 resolved visual bounds를 노출한다. |
| `applyDataSceneAuthoringDocument(...)` | scene-authoring envelope와 optional 변수 선언을 검증하고 Data Scene runtime target으로 spawn한 뒤 behavior recipe command를 적용한다. 결과의 `variables`로 선언된 값을 접근한다. |
| `applyBuiltInSceneAuthoringDocument(...)` | 활성 Shooter/Platformer/Breakout scene이 소유한 기존 entity handle에 위치와 Behavior Recipe를 적용한다. generic Data Scene spawn과 분리된 저빈도 adapter다. |
| `createDataSceneRuntimeTarget(...)` | `FerrumEngine`을 Data Scene spawn target으로 감싸 `applySceneBehaviorRecipes(...)`에 넘길 수 있게 한다. |
| `compileDataSceneVariableRuntimeIds(...)` | 선언 이름을 고유한 `1..64` numeric slot으로 컴파일한다. 명시적 `ids.variables`도 같은 범위와 완전성을 검증한다. |
| `attachDataSceneVariableRuntimeEngineAdapter(...)` | custom `FerrumEngine` host에 낮은 빈도 Rust variable slab `clear/configure/get/set` adapter를 연결한다. `createEngine(...)` 결과에는 이미 연결돼 있다. |
| `DATA_SCENE_RUNTIME_MAX_VARIABLES` | Rust gameplay variable slab과 authoring compiler가 공유하는 최대 slot 수 `64`를 노출한다. |
| `createSceneInstanceHandleRegistry(...)` | scene apply/reload 뒤 `instance.id`와 live entity handle을 양방향으로 조회한다. |
| `createScenePlacementAssetProvider(...)` | placement viewer/agent용 sprite asset id, atlas frame, 기본 size, thumbnail, missing reference diagnostic provider를 만든다. |
| `createScenePlacementAssetProviderFromProjectAssets(...)` | project `AssetManifest.textures`, loaded `TextureRegistry.entries()`, Game Spec `atlas.frames`를 placement asset provider로 변환한다. |
| `createScenePlacementAgentHandoff(...)` | viewer state, draft patch, binding migration preview, asset diagnostic을 agent handoff envelope로 묶는다. |
| `createScenePlacementViewport(...)` | Scene Placement Authoring Viewer의 CSS/backbuffer/camera/zoom 좌표계를 만든다. |
| `createScenePlacementViewer(...)` | scene-authoring 문서를 read-only viewer state로 감싸 선택/호버 객체, role, entity handle, pointer world 좌표와 screen-coordinate picking method를 노출한다. |
| `createScenePlacementPatchStore(...)` | viewer가 만든 `ScenePlacementPatch`를 export-only 상태로 보관한다. |
| `mergeScenePlacementPatch(...)` | placement patch를 scene-authoring document clone에 병합하고 원본 문서는 수정하지 않는다. |
| `previewScenePlacementBindingMigration(...)` | rename/remove patch가 agent-owned behavior recipe 참조에 미칠 수 있는 migration 후보를 보고한다. |
| `saveScenePlacementPatch(...)` | host가 명시적으로 허용한 save adapter로 placement patch merge 결과를 전달한다. |
| `screenToSceneWorld(...)`, `worldToSceneScreen(...)` | pointer/screen 좌표와 scene world 좌표를 상호 변환한다. |
| `snapSceneWorldPoint(...)` | grid origin과 snap mode에 맞춰 world 좌표를 정렬한다. |
| `classifySceneInstance(...)` | resolved instance를 저장 필드 없이 `worldObject` 또는 `actor` authoring role로 파생한다. |
| `resolveBehaviorRecipeDocument(...)` | entity behavior recipe를 검증하고 정규화한다. |
| `behaviorRecipeCommandsForEntity(...)` | 특정 entity에 적용할 `BehaviorRecipeCommand[]`를 만든다. |
| `applyGameplayBehaviorCommands(...)` | command를 `FerrumEngine` gameplay facade로 낮은 빈도 적용한다. |

Behavior recipe는 health, damage, faction, pickup, interaction, projectile action,
dash/melee/spawn action, timer, collision reaction, movement 같은 데이터를 표현한다.
매 frame TypeScript callback을 등록하는 API가 아니다.
movement recipe의 새 target canonical 값은 `primaryActor` / `nearestPrimaryActor`다.
`chase`와 `seekTarget`에서 `target`을 생략하면 `primaryActor`로 정규화된다. `player` /
`nearestPlayer`는 1.x 동안 기존 authoring data 호환 alias로 유지하지만 신규 문서, 예제,
agent-generated behavior data의 canonical target으로 쓰지 않는다. 이 정책은 movement target 이름에만
적용되며 Shooter Game Spec의 `player` key, layer/faction `player`, texture id `player` 같은
starter-scene 표면은 별도 호환 계약으로 유지한다.

`applyDataSceneAuthoringDocument(engine, document, options?)`는 full `ferrum2d.consumer.scene-authoring`
문서를 Data Scene runtime에 적용하는 package-facing 조립 경로다. 기본값은
`validateBindings: true`, `validateComponents: true`이며, 문서 root 또는 options에 `componentTemplates`를 제공하면
`allowComponentTemplates`도 기본 활성화된다. resolver/component validation은 runtime activation 전에
끝나므로 검증 실패만으로 기존 scene을 비우지 않는다. 적용 시에는 문서의 `ids`를 behavior command id
해석에 사용하고, `options.ids`가 있으면 caller override를 우선한다.
문서 root의 선택형 `componentTemplates`는 strict inline `DataSceneComponentsSpec` JSON map이다.
외부 `options.componentTemplates`의 같은 이름 entry가 우선하며, 외부 resolver가 `undefined`를 반환하면 local entry를 사용한다.
참조한 외부 entry는 이름별 한 번 읽어 detached cold snapshot을 검증/preflight/spawn에서 재사용한다.
local entry는 미사용 항목도 검증하며 nested template를 허용하지 않는다. 누락과 잘못된 template는 활성화 전에 거절한다.
반환 `ResolvedSceneAuthoringDocument.componentTemplates`는 authored local JSON이며 instance reference를 inline으로 바꾸지 않는다.
`resolveDataSceneComponentsSpec`/`resolveDataSceneInstanceComponents`의 선택형 `componentTemplates` 옵션은
bounds·진단 도구가 해석된 component를 읽을 때 사용한다. `allowTemplate: false`는 여전히 template를 거절한다.

`CreateScenePlacementViewerOptions`, `MergeScenePlacementPatchOptions`(save 포함),
`CreateScenePlacementAgentHandoffOptions`도 선택형 외부 `componentTemplates`를 받는다.
viewer instance/ObjectDefinition summary의 `componentTemplate`는 공유 소유권을 표시한다.
공유 component 변경은 read-only diagnostic으로 거절하며 transform과 독립 render layer patch는 raw reference를 보존한다.
handoff의 선택형 `componentTemplates`는 authored local catalog의 복사본이며 외부 callback/override를 직렬화하지 않는다.
세부 호환성과 Studio 경계는 [component template 계약](../data-scene-authoring.md)을 따른다.

validation이 성공한 full apply는 initial fragment의 instance가 0개여도 `useDataScene()`을 호출한다.
따라서 빈 문서는 이전 scene의 runtime state를 정리하는 유효한 전환이며 `activateDataScene: false`에서만
자동 activation을 생략한다.

optional `variables` 선언은 `name`, `scope: "global" | "scene"`,
`type: "integer" | "real" | "bool"`, 타입에 맞는 `default`를 가진다.
적용 결과의 `DataSceneVariableStore`는 선언된 이름만 `get`/`set`할 수 있다. 같은 엔진에 다음 문서를
apply하면 동일 이름·동일 타입의 global 값만 유지하고 scene 값은 항상 다음 선언의 default로
초기화한다. 이름과 declaration metadata는 낮은 빈도 TypeScript authoring 경계에 남고 실제 값은
Rust `World`의 고정 64-slot slab에 저장된다. `setVariable`/`incrementVariable` recipe, collision·interaction·timer
guard, FSM `variableComparison`은 load 시 컴파일된 numeric slot만 Rust frame 안에서 읽고 쓰며
entity별 TypeScript callback이나 frame hot-path 문자열 조회를 추가하지 않는다.

`createDataSceneRuntimeTarget(engine)`은 기본적으로 첫 번째 유효한 spawn 직전에 `engine.useDataScene()`을
한 번 호출해 Data Scene runtime을 활성화한 뒤, 각
`ResolvedSceneCompositionInstance.props.components` inline descriptor를 raw Wasm
`spawn_data_scene_entity(...)`로 컴파일한다. authoring validation 실패나 target 생성만으로 기존 scene을
비우지 않는다. asset texture id는 `engine.textureId(name)` 또는 `options.textureId(name)`으로 해석한다.
consumer는 generated Wasm `pkg/*`, `dist/*`, `src/*` 내부 경로를 직접 import하지 않는다.

`applyBuiltInSceneAuthoringDocument(engine, scene, document, options?)`는 새 entity를 spawn하지 않는다.
`props.runtimeEntity`를 `builtinShooterPlayer`, `builtinPlatformerPlayer`,
`builtinBreakoutPaddle`, `builtinBreakoutBall` 중 scene에 허용된 값으로 preflight한 뒤
`builtIn*Handle()`과 `setBuiltInSceneEntityPosition(...)`을 사용하고 behavior command를 같은 handle에 적용한다.
같은 runtime entity의 중복 binding, 비활성 scene handle, Data Scene 변수/component, 0이 아닌 회전·layer,
1이 아닌 scale은 mutation 전에 diagnostic으로 거부한다. built-in scene이 소유한 entity 수명을 보호하기
위해 health, `lifetime`, pickup-despawn, collision-despawn command도 preflight에서 거부한다. 생성
프로젝트는 첫 Playing frame과 명시적 reset 뒤에만 이 adapter를 호출하므로 frame loop에 entity별
JS/Wasm 왕복을 추가하지 않는다.

default target은 `components.visual` 또는 legacy `components.sprite`, `collider`, `layer` inline descriptor를 spawn한다.
`visual.kind: "primitive"`는 resolved visual 의미를 유지하면서 WebGL2 runtime path에는
`DATA_SCENE_PRIMITIVE_TEXTURES.rect|circle|point` fallback sprite로 컴파일된다.
`visual.kind: "sprite"`는 `texture` 또는 `asset` texture reference를 같은 runtime sprite path로 컴파일한다.
`options.componentTemplates`를 제공하면 `components.template` catalog reference도 inline descriptor로 해소해
spawn한다. catalog entry는 다시 template을 가리킬 수 없고, 최종적으로 `visual` 또는 legacy `sprite`, `collider`, `layer`를
제공해야 한다. instance `rotationRadians`는 visible sprite rotation과 collider geometry/offset에 반영된다.
instance `layer`는 Data Scene entity render band의 sort layer로 전달된다. 이 값은 render/sort layer이며,
`components.layer` collision layer와 별도다.

`classifySceneInstance(instance)`는 `props.behaviorRecipes` 바인딩 존재 여부로 authoring role만
파생한다. behavior binding이 없으면 `worldObject`, 하나 이상 있으면 `actor`다. 이 값은 저장되는
schema 필드나 Rust runtime class가 아니며, UI/agent가 배치 객체와 기능 객체를 설명할 때 쓰는
낮은 빈도 authoring helper다. `props.components`가 있는지 여부는 `hasDataSceneComponents`로
함께 확인할 수 있다.

`createSceneInstanceHandleRegistry({ entityExists })`는
`applySceneBehaviorRecipes(..., { instanceHandleRegistry })`와 함께 사용한다.
scene apply 결과의 `ResolvedSceneCompositionInstance.id`와
`GameplayEntityHandle`을 동기화하고, `get(id)`, `require(id)`, `instanceIdForHandle(handle)`로
양방향 조회를 제공한다. `entityExists`를 넘기면 `validateLive: true` 조회나 `sync(...)` 시 stale
handle을 제거한다. 이 registry는 scene load, reload, reapply, agent patch 같은 낮은 빈도 경로용이며,
frame loop에서 entity별 JS/Wasm 호출을 추가하지 않는다. 배치 UI나 agent 타겟팅처럼 안정 id가 필요한
경로는 `requireExplicitInstanceIds: true`로 fallback id 의존을 막을 수 있다.

Entity handle의 `entityId`/`entityGeneration`은 0..4,294,967,295의 정수여야 한다.
`resolveGameplayBehaviorRuntimeIds(...)`와 직접 behavior command에 넣는 action/prefab/timer ID는
1..4,294,967,295의 정수이며, 범위를 벗어나면 Wasm 호출 전에 진단 오류로 거부한다.
이전의 범위 초과 숫자 변환에 의존하던 입력은 유효한 ID로 수정해야 한다.
직접 command의 점수 보상도 0..4,294,967,295, 충돌 효과음 ID는 1..4,294,967,295로 제한한다.
슈터 장면 `tileImpact` 이벤트의 법선은 탄이 타일로 들어간 방향이다. 모양 이동 조회의 바깥 법선과 반대다.
이벤트는 명중 지점을 싣지 않고, 멈춘 탄은 이미 지워져 위치를 읽을 수 없다. 지점이 필요하면 직전 프레임의 탄 위치를 기록해 둔다.
타일 충돌 이벤트의 `tileImpactCode`는 0(despawn) 또는 2(bounce)이며, 이름과 코드를 함께
지정하면 서로 일치해야 한다. 알 수 없는 이벤트 이름·비교 연산자·진영/관계 이름도 거부한다.
이름 기반 runtime ID와 record형 entity handle은 명시한 own property만 사용한다.
`__proto__`, `constructor`, `toString`도 명시적으로 선언하면 일반 이름처럼 보존하지만,
동명의 상속 속성을 선언으로 간주하지 않는다. `ReadonlyMap`형 handle 조회도 계속 지원한다.

Scene Placement Authoring Viewer의 viewport helper는 TypeScript authoring layer의 순수 좌표 변환
도구다. `createScenePlacementViewport(...)`는 CSS logical canvas 크기, optional DPR/backbuffer
크기, camera center, zoom을 정규화한다. `screenToSceneWorld(...)`는 pointer 좌표를 Rust camera와
같은 center-based world 좌표로 바꾸고, `worldToSceneScreen(...)`은 overlay 위치 계산에 사용한다.
`sceneScreenToBackbuffer(...)`와 `sceneBackbufferToScreen(...)`은 WebGL backbuffer smoke나 DPR
검증에서만 필요한 변환이다. 이 helper들은 picking/selection의 낮은 빈도 authoring 경로용이며,
frame hot path에 Wasm entity query를 추가하지 않는다.

`createScenePlacementViewer(...)`는 ObjectDefinition/Prefab catalog summary, resolved scene instance 목록,
선택/호버 id, pointer world 좌표,
`classifySceneInstance(...)` role, optional `SceneInstanceHandleRegistry` entity handle, resolved
`visual`/`collider`/collision `componentLayer` summary를 하나의 read-only state로 노출한다.
`validateLiveHandles` 기본값은 `false`라 `state()` 호출만으로 stale
handle 검증용 entity query가 돌지 않는다. `pointerAtScreen(point)`는 pointer world 좌표만 갱신하고,
`pickInstanceAtScreen(point)`, `hoverInstanceAtScreen(point)`, `selectInstanceAtScreen(point)`는
resolved `visual.bounds`, sprite origin, transform scale/rotation을 반영한 회전 사각형 cache로 screen coordinate 기반 instance id를 찾는다. 원점은 sprite pivot이며 primitive는 중심을 사용한다. 이 picking
경로는 pointer/click 같은 낮은 빈도 authoring interaction용이며 frame loop에 entity별 Wasm query를
추가하지 않는다.

`state().selectedInstanceIds`는 중복 없는 ordered selection이며 마지막 ID가 기존
`selectedInstanceId`/`selected`의 대표 객체다. `selectInstances(ids)`는 전체 ID를 검증한 뒤 집합을 교체하고,
기존 `selectInstance(id?)`는 한 객체 또는 빈 집합을 선택한다. 반환 배열은 독립 복사본이다.
선택 집합은 문서/patch에 쓰지 않고 이력을 만들지 않는다.

`updateInstanceTransforms([{ instanceId, transform }, ...])`와 `removeInstances(ids)`는 모든 대상·중복·잠금과
값/작성 제약을 먼저 검증하고 한 번에 적용한다. 기존 operation 배열과 composition 순서로 export하며 patch version은 유지한다.
transaction 밖에서는 집합 전체를 한 건의 Undo로 기록한다. 중간 항목이 잘못돼도 앞 항목만 적용하지 않는다.
포함 인스턴스의 transform은 기존 `updateResolvedTransform`을 사용하며 포함 인스턴스 삭제는 집합 전체를 거부한다.
빈 batch와 patch가 바뀌지 않는 호출은 이력을 만들지 않는다. 기존 단일 transform/remove API는 같은 경로를 사용한다.

`setInstancesLocked(ids, locked)`는 viewer 안의 일시적 편집 잠금을 변경하고 `state().lockedInstanceIds`로 노출한다.
진행 중인 edit transaction은 먼저 commit/cancel해야 한다. 잠긴 객체는 canvas picking/hover에서 건너뛰지만,
명시적 `selectInstance(s)`로 검사할 수 있다. 직접 instance transform/components/binding/rename/remove는 잠금을
해제하기 전까지 거부하며, 잠긴 항목이 섞인 batch도 전부 거부한다. ObjectDefinition 변경·전체 Revert·Undo/Redo나
외부 JSON writer를 통제하는 권한 경계는 아니다.
잠금은 문서/patch/history에 저장하지 않는다. 원본 객체와 추가 초안의 내부 identity를 사용해 rename Undo/Redo를 따라가며,
사라진 객체의 잠금은 정리한다. 과거 문서를 Undo로 복원할 수 있지만 그때 폐기된 UI 잠금까지 복원하지는 않는다.
기존 factory 호출과 단일 선택 사용법은 유지한다. `ScenePlacementViewer` wrapper를 직접 구현하거나 state fixture를
구성하는 consumer는 새 메서드 위임과 두 배열 필드를 추가해야 한다. module export 이름은 바뀌지 않는다.

`setLayerEditing({ hiddenLayers, lockedLayers })`는 별도의 2D 편집 레이어 정책을 설정한다.
배열은 각각 최대 1,024개의 유효 정수 render layer를 받는다. `state().layerEditing`은 정책을,
`individuallyLockedInstanceIds`는 개별 잠금만, `lockedInstanceIds`는 개별/레이어 잠금의 합집합을 노출한다.
숨긴 레이어는 피킹·명시적 선택·편집에서 제외하고 선택 집합을 정리한다.
`updateSpatial`의 instance 대상 변경에도 같은 정책을 적용한다. 지형·카메라·환경 같은 씬 전체 설정은 제외한다.
정책은 history/patch/scene JSON에 직렬화하지 않는다. 호스트는 저장 rebase 시 개별 잠금과 레이어 정책을 따로 복원해야 한다.

`updateInstanceRenderLayers([{ instanceId, layer?, sortOrder?, depthSort? }])`는 전체 ID·잠금·대상 레이어·값을 검증하고
transform의 layer와 명시적 visual/sprite layer override를 함께 갱신한다. `sortOrder`/`depthSort`는 스프라이트에만
적용하며 원래 component set의 collider/body/animation/shadow 등은 보존한다. 변경 전체가 단일 Undo 단위이며
실패 시 부분 변경을 남기지 않는다. `layer`를 생략한 정렬 설정 변경은 기존 instance/visual layer 값을 유지한다.
nested component 변경은 기존 flat-target 제한을 그대로 적용한다.
일괄 변경은 객체마다 전체 pick bounds를 재생성하지 않고 편집 완료 시 한 번 갱신한다.
2D 피킹은 render layer 우선이며 같은 레이어의 `hd2d` 스프라이트는 floor/elevation/발 위치/`sortOrder` 순서를 따른다.
비교 키는 native f32 정밀도와 부호 있는 0의 순서를 따른다. 키가 모두 같으면 삽입 순서를 유지해 마지막으로 그린 객체를 먼저 선택한다.
정책 변경은 열린 transaction 중 거부한다. [Ferrum2D Studio 사용법](../data-scene-authoring.md#2d-레이어-관리)을 참고한다.

`scenePlacementVisualGeometry(visual, transform)`는 같은 visual 사각형의 world 중심 `x/y`,
scale 적용 `width/height`, `rotationRadians`를 반환한다. Ferrum2D Studio와 생성 프로젝트의
selection/draft 표시는 이 helper를 사용한다. picking은 회전 사각형 내부를 검사하며
collider 형태나 텍스처 투명도는 검사하지 않는다.

`updateInstanceTransform(instanceId, transform)`, `updateInstanceComponents(instanceId, components)`,
`updateBehaviorBinding(target, behaviorRecipes)`, `renameInstance(instanceId, nextInstanceId)`,
`addObjectDefinition(id, definition)`, `addInstance(fragment, instance)`,
`removeInstance(instanceId)`는 원본 scene-authoring 문서를 직접 수정하지 않고 viewer 내부 draft
overlay만 갱신한다. `state().instances`, `state().selected`, screen-coordinate picking bounds,
`state().draftPatch`, `exportPatch()`는 이 draft를 반영한다. transform draft가 원본 transform과
같아지면 해당 operation은 자동 제거된다. component draft는 자기 `props.components`를 가진 instance에서는 그 전체를
교체하고, 프리팹을 따르는 평면 instance에서는 받은 전체 set과 물려받은 값의 차이만 `props.componentOverrides`로 남기는
낮은 빈도 authoring patch다. draft add instance의 component edit은 해당 `addInstance`
operation 안으로 접힌다. object definition draft도 UI-owned `props.components`만 쓸 수 있고,
같은 draft 안에서 새 ObjectDefinition/Prefab을 참조하는 instance를 추가할 수 있다.
behavior binding draft는 `props.behaviorRecipes` 참조만 attach/detach하고 `behaviorRecipes.entities`
본문은 수정하지 않는다. target은 instance 또는 ObjectDefinition이며, `null`은 effective binding
해제를 뜻한다. `clearDraftPatch()`는 draft를 모두 버린다.

ObjectDefinition은 추가한 뒤에도 고칠 수 있다.

| 메서드 | 동작 |
| --- | --- |
| `updateObjectDefinition(id, components)` | definition의 `props.components` 전체를 교체한다. 다른 props와 variant는 유지한다. |
| `renameObjectDefinition(id, nextId)` | definition id를 바꾼다. 이 definition을 쓰는 모든 fragment instance와 draft instance가 새 id를 따른다. |
| `removeObjectDefinition(id)` | definition을 지운다. 문서의 어느 fragment에서든 쓰는 instance가 남아 있으면 그 id를 알리고 거부한다. |
| `resetInstanceComponents(instanceId)` | instance가 직접 가진 `props.components`나 `props.componentOverrides`를 버리고 definition의 값을 다시 따른다. |
| `addObjectDefinition(id, definition, { instanceId })` | 같은 편집에서 그 instance가 새 definition을 쓰고, definition은 instance가 물려받던 behavior binding을 이어받는다. |

공유 파일 이동, 항목 하나 되돌리기, 변형과 자식 편집은 [프리팹 구성 API와 patch v6](#프리팹-구성-api와-patch-v6)에 있다.

- `props.components`는 부분 병합하지 않는다. instance가 `props.components`를 직접 가지면 definition의 값을 쓰지 않으므로,
  definition을 고쳐도 그 instance는 바뀌지 않는다. `state().instances[].ownsComponents`가 이 상태를 알려 준다.
  `props.componentOverrides`만 가진 instance는 덮은 항목 외에는 definition을 따른다.
- `state().objectDefinitions[].instanceCount`는 문서 전체에서 그 definition을 쓰는 fragment instance 수다. draft의 추가·삭제를 반영한다.
- `state().objectDefinitions[].ownComponentsCount`는 그중 `props.components`를 직접 가진 instance 수다. definition을 고쳐도
  바뀌지 않는 instance가 몇인지 알려 준다. 편집 중인 fragment는 draft를 반영하고, 나머지 fragment는 저장된 값으로 센다.
- components를 받는 편집(`updateInstanceComponents`, `updateObjectDefinition`)에 `visual`·`collider`·`layer` 중 일부만 넘기면
  빠진 필드를 모두 알리고 거부한다. components는 전체를 교체하기 때문이다.
- `updateObjectDefinition`은 `props.components`가 있는 definition만 받는다. shared component template을 가리키는 definition은 읽기 전용이다.
- 원본 문서에 있던 definition id는 저장 전까지 예약된다. 이름을 바꾸거나 지운 뒤에도 같은 draft에서 그 id를 다시 쓸 수 없다.
- `ownsComponents`는 id가 없는 instance와 여러 단계 include 안의 instance에도 맞게 나온다.
- 되돌린 instance에 definition과 같은 값을 `updateInstanceComponents`로 다시 써도 그 instance는 계속 definition을 따른다.
- 같은 draft에서 추가한 definition을 고치거나 이름을 바꾸거나 지우면 해당 `addObjectDefinition`/`addInstance` operation 안으로 접힌다.
- instance를 복제하면 원본이 definition을 따르는 경우 복제본도 따른다. 직접 가진 components나 항목 덮기만 복사한다.
- viewer는 생성할 때 받은 문서를 다시 resolve해 draft를 반영한다. variant까지 정확히 따르려면 resolve 전의 authored 문서를 넘긴다.
`createScenePlacementPatchStore(...)`는 이 patch를 JSON export용으로 보관하는 export-only store다.

`ScenePlacementViewer`는 문서 인스턴스마다 독립적인 Undo/Redo 이력을 유지한다.
`historyState(): ScenePlacementHistoryState`는 `undoCount`, `redoCount`, 직렬화 snapshot의 `bytes`,
진행 중인 `transactionLabel?`을 반환한다. `beginEdit(label)` → 여러 draft 변경 → `commitEdit()`는
한 건으로 기록하고, `cancelEdit()`는 시작 초안을 복원한다. 중첩 transaction과 빈 label은 거부한다.
transaction 안의 draft 변경이 실패하면 전체 transaction을 취소한다. host가 취소까지 거절하면
직전 정상 초안과 열린 transaction을 유지한다. 열린 transaction에서 `undo()`는
현재 작업만 취소하며 이전 이력을 추가로 되돌리지 않는다. `redo()`는 열린 transaction 중에는 변경하지 않는다.
`commitEdit()`, `cancelEdit()`, `undo()`, `redo()`는 복원된 `ScenePlacementViewerState`를 반환한다.

`retainsAssetReference(assetId, textureId?): boolean`은 원본 문서/구성, 현재 초안, Undo/Redo와 진행 중 transaction이
해당 문자열 ID를 보존하는지 검사하는 저빈도 자원 수명 query다. 비어 있는 ID는 거절한다.
선택 `textureId`는 현재 runtime의 u32 texture alias이며 숫자로 작성한 texture/normal reference도 보존한다.
숫자는 해당 reference 필드의 전체 값만 비교하므로 크기·좌표나 다른 ID의 숫자 접두사와 혼동하지 않는다.
ID와 같은 다른 문자열도 보수적으로 참조로 취급하므로 `true`는 실제 사용 중이라는 판정이 아니라 정리 금지 근거다.
이력이 반환하는 snapshot을 외부로 노출하거나 이력을 변경하지 않는다. 자산 정리 host는 다른 열린 viewer와
저장 문서·Import 후보도 함께 확인해야 하며 이 method만으로 프로젝트 파일 삭제 여부를 결정하면 안 된다.

선택 `CreateScenePlacementViewerOptions.validateDraft(state)`는 저빈도 host 검증 callback이다.
최종 문서 계약 검사 뒤 편집을 기록하기 전과 Undo/Redo/취소 snapshot 복원 시 호출한다.
예외를 던지면 변경을 거절하고, 이력 위치와 정상 초안을 복구한다. 복구도 실패하면 그 오류를 전달하며
거절된 후보를 새 정상 초안으로 다시 적용하지 않는다. callback은 실패 시 외부 preview를 마지막 정상 상태로
복구해야 한다. 반환 뒤 native handle이 갱신될 수 있어 편집 결과는 최신 registry를 반영한다.
callback 안에서 draft 편집 또는 begin/commit/cancel/undo/redo를 다시 호출하면 거절한다.
이 callback은 runtime frame hook이나 게임 상태 snapshot이 아니다.

transaction 밖의 transform/components/binding/rename/add/remove/ObjectDefinition/revert는 각각 한 건이다.
선택·hover·viewport 탐색과 patch가 바뀌지 않는 호출은 이력을 만들거나 redo를 지우지 않는다.
새 변경은 redo 분기를 제거한다. 각 snapshot은 draft와 복원에 필요한 선택 ID를 복사하므로
삭제 취소 시 안정 ID·component·binding이 함께 돌아온다. camera와 runtime 상태는 복원하지 않는다.
최대 100건 또는 snapshot 합계 8 MiB까지 오래된 이력을 유지한다. 단일 변경이 8 MiB를 넘으면
변경은 적용하되 이전 이력도 비워 불연속 복원을 막는다. asset binary·원본 문서·게임 상태의 보관 예산이 아니다.

fragment include의 resolved instance transform은 patch version 2의 `updateResolvedTransform`을 사용한다.
operation target에는 root fragment, include index, included fragment와 include 내부 상대 instance id가
들어가며 world transform을 include parent-local transform으로 역변환해
`include[].instanceTransforms[relativeInstanceId]`에 저장한다. 같은 fragment를 여러 번 include해도 선택한
occurrence만 바뀐다. patch version 1의 flat `updateTransform`은 계속 merge할 수 있으며, nested instance의
component/binding/rename/remove patch는 잘못된 flat target을 만들지 않도록 명시적으로 거부한다.

`addInstance(...)`는 명시 `instance.id`를 요구하고 invalid/duplicate id를 거절한다. Core viewer API는
id를 자동 생성하지 않으며, 공식 host가 사용자 입력이 비어 있을 때 deterministic id를 채운 뒤 호출한다.
`addInstances(fragment, instances)`는 평면 2D 문서의 최대 2,048개 추가를 한 번에 검증하고
선택·pick bounds·history를 한 번 갱신한다. 실패하면 전체 batch를 되돌리며, 기존 편집 transaction 안에서는
그 transaction의 Undo 단위를 따른다. 명시 ID·prefab·삭제된 ID 예약 규칙은 단건 추가와 같다.
초기 입력/용량 검사도 같은 실패 원복 경로를 거치므로 열린 transaction의 이전 편집을 남기지 않는다.
공간 문서는 별도 billboard/model 연결이 필요하므로 이 batch API를 거절한다.
`apps/studio`는 primitive/prefab/sprite prefix 기반 id를 만들고, generated create-game
viewer는 `sprite-*`/`object-*` prefix helper를 사용한다. `renameInstance(...)`와
`removeInstance(...)`는 behavior recipe 본문을 직접 갱신하지 않고 draft patch만 만든다. 저장 host는
`previewScenePlacementBindingMigration(...)` reference report를 표시하고, agent-owned reference가 남아
있으면 save를 막거나 handoff evidence로 넘긴다.

`createScenePlacementAssetProvider(...)`는 sprite asset 목록을 정규화하고 `listSpriteAssets()`,
`resolveSpriteAsset(id)`, `listSpriteFrames(assetId)`, `resolveSpriteFrame(assetId, frameId)`,
`diagnoseSpriteAssetReference(...)`를 제공한다. frame metadata는 atlas picker가 선택한 UV rect와
frame별 기본 size/thumbnail을 전달하기 위한 authoring 계약이다. missing asset/frame diagnostic은
저장 전 UI와 agent handoff에서 보고하며, PNG import나 atlas packing 자체를 수행하지 않는다.

`createScenePlacementAssetProviderFromProjectAssets(...)`는 host adapter용 helper다. Consumer host는
`AssetManifest.textures`, runtime `TextureRegistry.entries()`, 또는 Game Spec `atlas.frames`를 넘겨
같은 provider contract를 만들 수 있다. atlas frame의 `texture`가 string이면 해당 texture asset 아래
frame으로 묶고, numeric texture frame은 기본적으로 건너뛴다. 이미지 decode나 파일 import를 수행하지
않으며, width/height는 texture metadata나 atlas frame size에 명시된 값만 사용한다.
create-game 공유 placement viewer는 이 helper로 optional `public/game.json` atlas와
`public/assets/texture-atlas.input.json`을 Project Assets 패널에 노출하고, `object` prefab 기반 Add
Sprite draft patch를 생성한다.

`createScenePlacementAgentHandoff(...)`는 `SCENE_PLACEMENT_AGENT_HANDOFF_FORMAT` envelope를 생성한다.
envelope에는 선택 instance, pointer world 좌표, draft patch, rename/remove binding migration preview,
asset folder evidence, asset diagnostics가 포함된다. `assetFolder`는 desktop host가 지정한
asset folder path, 이미지 파일 목록, `texture-atlas.input.json` 경로, missing/not-directory diagnostic을
전달하는 선택 필드다. desktop host가 local image를 viewer preview에 노출할 수 있으면
`assetFolder.images[].runtimeUrl`에 `ferrum-asset://...` virtual URL을 함께 남긴다. 이 값은 WebView
preview/custom protocol evidence이며, absolute file path 대신 runtime fetch URL을 agent가 확인할 수
있게 하는 보조 필드다. official viewer의 TypeScript browser platform layer는 이 URL을 저빈도
asset-folder load 경로에서 `createImageBitmap(...)`으로 decode하고 실제 pixel `width`/`height`를
같은 image evidence에 추가한다.
UI는 이 handoff를 agent가 behavior recipe 본문, prefab binding, schema
migration이나 asset reference를 수정할 때 참고하도록 노출하지만, handoff 생성 자체가 scene-authoring
문서를 수정하지는 않는다.
agent co-authoring 검증에서는 이 envelope의 `selectedInstanceId`를 기존 gameplay authoring dry-run report의
`agentAttachment`와 비교해, 선택된 배치 object가 실제 behavior profile/command로 해석되는지 확인할 수 있다.
기본 `pnpm validate:gameplay-authoring:report`는 committed placement handoff fixture를 읽어 이 연결을 검증하고,
다른 scene에서는 `--placement-handoff <path>`로 같은 `SceneComposition`에서 export한 handoff를 넘긴다.

대표 public type surface는 다음 범위다. 이 타입들은 `@ferrum2d/ferrum-web/authoring`과 root
compatibility aggregate에서 명시 export되며, consumer는 내부 `src/*` 경로를 import하지 않는다.

| Type | 계약 |
| --- | --- |
| `ScenePlacementAssetProvider` | placement viewer/agent가 sprite asset과 atlas frame을 조회하는 host adapter 계약이다. |
| `ScenePlacementSpriteAsset`, `ScenePlacementSpriteFrameAsset` | sprite asset id, 기본 size, thumbnail, frame UV/size metadata를 표현한다. |
| `ScenePlacementSpriteAssetReference` | scene component가 참조한 sprite asset/frame 위치를 diagnostic path와 함께 표현한다. |
| `ScenePlacementAssetDiagnostic`, `ScenePlacementAssetDiagnosticCode` | missing asset/frame 같은 저장 전 diagnostic을 UI와 handoff에 전달한다. |
| `CreateScenePlacementAssetProviderOptions` | 직접 asset provider를 만들 때 diagnostic path 같은 authoring option을 전달한다. |
| `CreateScenePlacementProjectAssetProviderOptions` | project manifest, texture registry, atlas frame metadata를 provider로 변환하는 host adapter option이다. |
| `ScenePlacementAgentHandoff`, `CreateScenePlacementAgentHandoffOptions` | 선택/draft/migration/asset diagnostic을 agent용 envelope로 만드는 계약이다. |
| `ScenePlacementAgentHandoffAssetFolder`, `ScenePlacementAgentHandoffAssetFile`, `ScenePlacementAgentHandoffAssetFolderDiagnostic` | desktop/local host가 선택한 asset folder 상태와 이미지 파일의 runtime URL·pixel size evidence를 handoff에 전달하는 계약이다. |

공식 `apps/studio` host는 이 public surface 위에 numeric x/y/scale/rotation/layer input,
snap toggle/grid, arrow-key nudge, pointer drag, draft revert, Add Rect/Circle/Point/Sprite/Prefab
palette, asset provider 기반 sprite/frame select/thumbnail, Behavior Binding inspector,
Visual/Collider/Layer inspector control,
ObjectDefinition 생성 action, collider overlay를 붙인다. Add Rect/Circle/Point/Sprite는 `object`
prefab instance에 inline `props.components.visual`을 넣고, Add Prefab은 기존 prefab reference를
추가한다. 선택 instance에서 Create Definition을 실행하면 resolved visual/collider/layer를 새
ObjectDefinition/Prefab `props.components`로 추출하고 `addObjectDefinition` patch를 만든다. Add 버튼은 pending mode를 켜고 canvas hover preview를 표시한 뒤 click 위치에 자동 id 또는
`new id` 입력값으로 instance를 만든다. 선택 overlay의 resize handle은 primitive rect/circle visual과
기본 aabb/circle collider size를 `props.components` patch로 기록한다. Collider inspector는
`none`/`aabb`/`circle`/`capsule`/`orientedBox`/`convexPolygon` descriptor를 numeric/JSON field로
수정하고, collider overlay offset handle은 offset X/Y를
`props.components.collider.offsetX/offsetY` patch로 기록한다. Behavior Binding inspector는
이미 정의된 recipe id 목록을 선택 instance에 attach/detach하는 `updateBehaviorBinding` patch만
만들며, recipe command/FSM/script 본문을 편집하지 않는다.
Tauri desktop host가 제공하는 `ScenePlacementAgentHandoffAssetFile.runtimeUrl`은 Add Sprite thumbnail과
handoff evidence에 쓰이며, project open 초기에는 같은 image list에서 파생한 texture manifest를
`runtime.engine.loadAssets(...)`에 병합한다. 따라서 scene-authoring의 `visual.kind: "sprite"` asset
reference가 local asset id를 가리키면 Rust/Wasm render command 생성 전 기존 TypeScript asset loader
경로로 texture id가 등록된다. `width`/`height`가 확인된 local asset의 Add Sprite draft는 실제 pixel 크기를
visual 기본 크기로 사용하고 AABB collider half-size를 함께 계산한다. WebView가 metadata decode API를
지원하지 않거나 URL fetch/decode가 실패하면 기존 default object size로 fallback한다. Add Sprite pending/draft marker와 draft handoff는
같은 local asset thumbnail/size/id를 사용하지만, 저장 전 원본 scene-authoring 문서를 자동 수정하지 않는다. app bootstrap
이후 asset folder를 교체하면 official host는 새 image manifest를 낮은 빈도
`runtime.engine.loadAssets(...)` refresh로 등록하고 handoff/Inspector 상태를 갱신한다. refresh 실패는
`ScenePlacementAgentHandoffAssetFolderDiagnostic.code: "runtimeTextureLoadFailed"`로 남기며 frame loop는
계속 유지한다.
Transform 조작은 `updateInstanceTransform(...)`, Visual/Collider
조작은 `updateInstanceComponents(...)`, behavior binding 조작은 `updateBehaviorBinding(...)`,
palette 추가는 `addInstance(...)`, rename/remove는 각각
`renameInstance(...)`/`removeInstance(...)`로 draft patch를 만들며 Rust runtime entity를 직접 수정하지
않는다. 따라서 authoring preview/picking/export 경로는 낮은 빈도 TS tooling state에 머물고, runtime frame
loop나 Wasm ABI에는 새 per-entity mutation 경로를 추가하지 않는다.

`mergeScenePlacementPatch(document, patch, options?)`는 `ScenePlacementPatch`의
`updateTransform`, `updateResolvedTransform`, `updateComponents`, `updateBehaviorBinding`, `renameInstance`, `addObjectDefinition`,
`updateObjectDefinition`, `renameObjectDefinition`, `removeObjectDefinition`, `addInstance`, `removeInstance` operation과
[patch v6](#프리팹-구성-api와-patch-v6)의 프리팹 operation을 scene-authoring document clone에 적용한다. 원본 문서는 수정하지 않고, `behaviorRecipes`, prefab
catalog의 agent-owned props 같은 영역은 그대로 보존한다. `updateBehaviorBinding`은
instance/ObjectDefinition의 `props.behaviorRecipes` 참조만 바꾸고 `behaviorRecipes.entities` 본문은
보존한다. `addObjectDefinition`은 `props.components`
기반 ObjectDefinition/Prefab 추가만 허용하고, patch 순서상 뒤따르는 `addInstance`가 새 definition을
참조할 수 있다. `updateComponents`는 대상 instance의
`props.components` 전체를 교체하므로 legacy `components.sprite`와 신규 `components.visual`이
부분 merge로 섞이는 상태를 만들지 않는다. `allowedFragments`를 넘기면 host가 허용한 fragment 외의
수정도 거절한다.

ObjectDefinition 편집은 patch v5(`SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION`)를 쓴다.

| operation | 병합 규칙 |
| --- | --- |
| `updateObjectDefinition { id, components }` | `prefabs[id].props.components`를 교체한다. components가 없거나 template을 가리키는 definition은 거부한다. |
| `renameObjectDefinition { id, nextId }` | catalog 순서를 유지한 채 key를 바꾸고 모든 fragment instance의 `prefab`을 고친다. 이미 있는 id는 거부한다. |
| `removeObjectDefinition { id }` | 쓰는 fragment instance가 하나라도 있으면 거부한다. 같은 patch의 앞선 `removeInstance`는 반영한다. |
| `updateComponents { instanceId, components: null }` | instance의 `props.components`를 지운다. 직접 가진 값이 없거나 definition에 따를 components가 없으면 거부한다. |

- 위 네 가지는 v5와 v6에서 받는다. v1~v4 patch에 들어 있으면 병합을 거부한다.
- v5는 `spatial` 또는 `lighting` envelope 중 하나를 함께 실을 수 있고, 둘을 함께 싣지는 못한다.
- viewer는 위 편집이 있을 때만 v5로 export한다. v6 편집이 함께 있으면 v6다. 그 밖의 patch는 지금처럼 v2·v3·v4다.
- 이전 reader는 v5를 거절한다. 모르는 operation kind는 이제 건너뛰지 않고 진단과 함께 거부한다.
- definition 편집은 문서 전체에 영향을 주므로 `allowedFragments`를 넘긴 병합에서는 거부한다.
- `changedInstanceIds`에는 고치거나 이름을 바꾼 definition을 쓰는 instance 중 `id`가 있는 것이 들어간다.
- `updateComponents`와 `updateObjectDefinition`의 components가 `visual`·`collider`·`layer` 중 일부만 가지면
  `is missing <필드>: components replace the whole set` 진단으로 거부한다. 빠진 `visual`은 legacy `sprite`가 아니라
  `components.visual`로 알리고, 잘못된 visual은 다음 빠진 필드보다 먼저 알린다.
- 모르는 operation kind 진단은 지원하는 kind 목록을 함께 싣는다.
조명 patch를 병합하면 lighting에 따라 달라지는 component 규칙을 다시 검증한다. `spatial`, `physics`,
`componentTemplates`가 없는 flat 문서에서는 `props.components`가 없는 위치 전용 instance를 건너뛰고
나머지 instance의 components만 검증한다.

`resolveSceneAuthoringDocument(document, options?)`에 `validateComponents: true`와 함께
`allowInstancesWithoutComponents: true`를 넘기면 `props.components`가 없는 instance를 허용하고
나머지 instance의 components는 그대로 검증한다. 이런 instance는 게임이 직접 읽는 위치 표시이며
Data Scene runtime은 spawn하지 못한다. navigation obstacle과 spatial 참조 대상은 여전히 components가 필요하다.

`previewScenePlacementBindingMigration(document, patch)`는 `renameInstance`와 `removeInstance`가
`behaviorRecipes` 내부 string value 또는 object key와 정확히 일치하는 경우를 agent-owned migration
후보로 보고한다. viewer/save helper가 behavior recipe 본문을 직접 수정하지 않도록 분리한 preview이며,
Ferrum2D Studio host는 이 reference report를 inspector에 표시하고 reference가 남아 있는 동안
Save를 비활성화한다. agent는 이 결과를 보고 필요한 behavior target/profile rename을 별도 patch로 처리한다.

`saveScenePlacementPatch(document, patch, options)`는 engine package가 직접 파일 시스템 권한을 갖는 API가
아니다. 저장은 `allowSave: true`, host-owned `ScenePlacementSaveAdapter`, optional
`allowedAdapterIds` allowlist가 모두 통과한 낮은 빈도 authoring 경로에서만 실행된다. 공식 placement
viewer host는 dev server 또는 `VITE_FERRUM_STUDIO_SAVE=true` opt-in build에서만 host-owned save
endpoint를 호출하며, 기본 production 실행은 patch export와 disabled save gate만 제공한다.
공식 app chrome은 이 상태를 `Export Only`로 표시하며 Clean/Changes 초안 상태와 구분한다.
공유 viewer의 기존 `labels.readOnly` override와 `data-status="readonly"`는 호환성을 위해 유지한다.

공식 app의 웹 endpoint와 Tauri `save_placement_scene_document`는 병합된 `document`와 마지막으로 읽은
`expectedDocument`를 필수로 받는다. host는 현재 디스크 JSON과 기준 JSON의 의미를 비교하고 다르면 거부한다.
웹 충돌 응답은 HTTP 409이며 초안·이력·외부 파일을 유지한다. 공백과 object key 순서만 달라도 저장할 수 있다.
Rust host는 브라우저가 `1.0`을 `1`로 보내는 숫자 정규화도 허용하며, 큰 정수 비교를 일괄 f64 변환하지 않는다.
같은 host의 저장은 직렬화하고 같은 디렉터리의 임시 파일을 sync한 뒤 기준을 재확인하고 교체한다.
기존 파일 권한을 유지한다. 독립 외부 writer와 비교/교체 사이의 경쟁까지 원자적으로 잠그는 계약은 아니다.
`ScenePlacementSaveAdapter` 공용 인터페이스는 유지되며 다른 host는 자체 정합성 정책을 구현한다.

### 프리팹 구성 API와 patch v6

공유 프리팹 파일, 항목 단위 덮기, 변형, 프리팹 자식의 문서 형식과 합성 규칙은
[프리팹 구성](../data-scene-authoring.md#프리팹-구성)을 따른다. 이 절은 그 형식을 읽고 쓰는 SDK 함수,
viewer 편집, patch operation을 정리한다. 모두 낮은 빈도 authoring 경로이며 Rust/Wasm ABI를 바꾸지 않는다.

| API | 계약 |
| --- | --- |
| `loadSceneAuthoringDocument(url, options?)` | 장면 JSON과 그 `sceneComposition.prefabLibraries` 파일을 읽어 합친 문서를 반환한다. 목록이 없으면 읽은 그대로다. |
| `mergeScenePrefabLibraries(document, libraries, options?)` | 경로→공유 파일 JSON map을 장면에 합친다. 합친 프리팹은 `library`를 가진다. 중복 id, 읽지 않은 파일, 잘못된 파일, 같은 파일에 없는 프리팹을 자식으로 가리키는 파일은 거절한다. |
| `splitScenePrefabLibraries(document, options?)` | `{ document, libraries }`로 나눈다. `libraries`는 목록의 모든 파일을 비어 있어도 파일 전체 형태로 담는다. |
| `scenePrefabLibraryPaths(document, options?)`, `validateScenePrefabLibraryPath(value, path)` | 장면의 공유 파일 목록과 경로 하나를 검사한다. |
| `resolveScenePrefabLibraryUrl(sceneUrl, libraryPath)` | 장면 URL의 폴더 기준으로 공유 파일 URL을 만든다. query와 hash는 버린다. |
| `SCENE_PREFAB_LIBRARY_FORMAT`, `SCENE_PREFAB_LIBRARY_VERSION` | `"ferrum2d.consumer.prefab-library"`와 `1`이다. |
| `applyDataSceneComponentOverrides(components, overrides)` | 항목 단위 덮기 규칙으로 덮은 새 component set을 반환한다. |
| `diffDataSceneComponents(inherited, components)` | `inherited`를 `components`로 만드는 덮기를 반환한다. 둘이 같으면 빈 object다. |
| `dataSceneComponentOverridePaths(overrides, inherited?)` | 덮기가 바꾸는 항목을 `visual.color` 같은 경로로 반환한다. 모양을 바꿔 통째로 교체하는 object는 경로 하나다. |
| `removeDataSceneComponentOverride(overrides, path)` | 한 항목을 뺀 덮기를 반환한다. 마지막 항목이었으면 `undefined`다. |
| `DATA_SCENE_COMPONENT_OVERRIDES_PROP` | 예약 props key `"componentOverrides"`다. |

`loadSceneAuthoringDocument`는 `options.fetch`·`init`을 받고 기본으로 `cache: "no-cache"`로 읽는다. 응답이 실패하면 그 URL과
HTTP 상태를 담아 거절한다. `ResolvedSceneCompositionPrefab`는 선택 `library`와 `children`을, resolved spec은 선택
`prefabLibraries`를 가진다. `ResolvedSceneCompositionInstance`는 자기 `componentOverrides`가 있으면 그 값과 덮기 전의
`inheritedComponents`를 함께 가지며, 변형이 덮은 값은 이미 합친 `props.components`에만 반영된다.

Viewer는 합친 문서를 받는다. 아래 편집은 다른 draft 편집처럼 Undo 한 건이며, 하나라도 있으면 `exportPatch()`가 v6 patch를 만든다.

| 메서드 | 동작 |
| --- | --- |
| `moveObjectDefinition(id, library)` | definition을 공유 파일 경로로 옮기거나 `null`로 장면 파일에 되돌린다. 목록에 없는 경로는 저장할 때 목록에 더해진다. |
| `resetInstanceComponentOverride(instanceId, path)` | `overriddenComponentPaths`의 한 항목을 definition 값으로 되돌린다. 마지막 항목이면 instance가 definition을 그대로 따른다. |
| `addObjectDefinitionVariant(id, variantId, variant?)` | definition 또는 `variant.extends` 변형과 같은 상태로 시작하는 변형을 더한다. |
| `updateObjectDefinitionVariant(id, variantId, components)` | 받은 전체 set과 물려받은 값의 차이를 변형의 `componentOverrides`로 저장한다. 통째 `components`를 가진 변형은 그 set을 교체한다. |
| `resetObjectDefinitionVariantOverride(id, variantId, path?)` | 변형이 바꾼 항목 하나를, `path`가 없으면 변형이 정한 값 전체를 물려받은 값으로 되돌린다. |
| `renameObjectDefinitionVariant(id, variantId, nextVariantId)` | 그 변형을 쓰는 instance, 그 변형을 `extends`하는 변형, 프리팹 자식이 새 이름을 따른다. |
| `removeObjectDefinitionVariant(id, variantId)` | instance, 다른 변형의 `extends`, 프리팹 자식이 그 변형을 쓰면 거절한다. |
| `updateInstanceVariant(instanceId, variant)` | 현재 fragment에 직접 적힌 instance의 변형을 바꾸거나 `null`로 뺀다. instance의 항목 덮기는 그대로 둔다. |
| `updateInstancePrefab(instanceId, prefab)` | 다른 definition(저장 전 것 포함)을 쓰게 한다. 변형·자기 components·항목 덮기는 버리고, 그 definition의 편집과 이름 변경을 따른다. |
| `addObjectDefinitionChild(id, child)` | 저장된 definition에 저장된 definition을 자식으로 더한다. 그 definition의 모든 instance에 `<instance id>/<child id>`로 나타난다. |
| `updateObjectDefinitionChild(id, childId, changes)` | 자식의 `x`·`y`·`rotationRadians`·`scale`·`layer`나 `variant`(`null`이면 뺀다)를 바꾼다. |
| `removeObjectDefinitionChild(id, childId)` | 자식을 빼며 그 definition의 모든 instance에서도 사라진다. |

- `addObjectDefinition`의 `instanceId`는 instance가 물려받던 것을 잃을 때 거절한다. 원래 definition에 자식이 있거나
  components·behavior binding 밖의 props가 있을 때다. 잠긴 instance도 거절한다.
- 이번 draft에서 추가한 definition에는 자식을 줄 수 없고 자식으로도 쓸 수 없다. 저장한 뒤 편집한다.
  `addObjectDefinition`에 `children`을 주면 거절한다.
- 공유 파일에 든 definition의 자식은 같은 파일의 definition만 가리킨다. 이를 깨는 `moveObjectDefinition`과
  `addObjectDefinitionChild`는 거절하며, `mergeScenePlacementPatch`도 병합 결과에서 같은 규칙을 검사한다.
- draft로 추가한 instance의 자식도 저장된 instance의 자식처럼 state에 나오고, 고르면 그 instance가 선택되며 따로 고칠 수 없다.
- 저장된 변형 이름은 저장할 때까지 예약된다. 지우거나 이름을 바꾼 이름을 같은 draft에서 다시 쓸 수 없다.
- 항목 되돌리기와 변형 바꾸기는 평면 fragment instance만 받는다. include 안의 instance는 그것이 적힌 곳에서 고친다.
- 프리팹 자식은 따로 옮기거나 고치거나 지울 수 없다. 자식을 고르면 그 자식을 놓은 장면 instance가 선택된다.

| state 필드 | 뜻 |
| --- | --- |
| `prefabLibraries` | 장면이 쓰는 공유 파일 경로. draft 이동으로 더해질 경로를 포함한다. 없으면 생략한다. |
| `instances[].overriddenComponentPaths` | instance가 덮은 항목 경로. 없으면 생략한다. |
| `instances[].prefabChild` | 프리팹 자식이면 `{ instanceId, prefab, childId }`. `instanceId`는 가장 바깥 프리팹을 놓은 장면 instance다. |
| `objectDefinitions[].library` | definition이 들어 있는 공유 파일. 장면 파일이면 생략한다. |
| `objectDefinitions[].overriddenComponentsCount` | 항목 덮기로 일부만 따로 둔 instance 수. `ownComponentsCount`와 겹치지 않는다. |
| `objectDefinitions[].variantDetails[]` | 변형별 `id`, `extends?`, `instanceCount`, `ownsComponents`, `overriddenComponentPaths?`와 해석된 `visual`·`collider`·`componentLayer`·`body`. |
| `objectDefinitions[].children[]` | 자식별 `id`, `prefab`, `variant?`, definition 기준 `transform`. |
| `objectDefinitions[].childUseCount` | 다른 definition의 자식으로 쓰인 횟수. 0이 아니면 지울 수 없다. |

`mergeScenePlacementPatch`가 받는 v6(`SCENE_PLACEMENT_PATCH_PREFAB_VERSION`) operation은 다음과 같다. v6는 v5의 모든 operation을 함께 받는다.

| operation | 병합 규칙 |
| --- | --- |
| `updateComponentOverrides { instanceId, overrides }` | instance의 `props.componentOverrides`를 바꾼다. `null`이면 지워 definition을 그대로 따른다. 자기 `props.components`가 있으면 거부한다. |
| `moveObjectDefinition { id, library }` | definition을 공유 파일로 옮기거나 `null`로 장면 파일에 되돌린다. 목록에 없는 경로는 목록에 더한다. |
| `addPrefabLibrary { path }` | 공유 파일을 목록에 더한다. `options.prefabLibraries[path]`가 있으면 그 프리팹을 합치고, 없으면 빈 파일로 시작한다. 이미 있는 경로는 거부한다. |
| `removePrefabLibrary { path }` | 목록에서 빼고 그 파일의 프리팹을 문서에서 뺀다. 그 프리팹을 쓰는 instance가 있으면 거부한다. 파일은 지우지 않는다. |
| `addObjectDefinitionVariant { id, variantId, variant }` | `variant`는 `extends?`와 `props?`만 받는다. 이미 있는 이름과 없는 `extends`는 거부한다. |
| `updateObjectDefinitionVariant { id, variantId, components?, componentOverrides? }` | 둘 중 하나 이상이 필요하다. 값은 교체하고 `null`은 지운다. `components`를 주면 변형의 `componentOverrides`는 지운다. |
| `renameObjectDefinitionVariant { id, variantId, nextVariantId }` | 그 변형을 쓰는 instance, `extends`, 프리팹 자식이 새 이름을 따른다. |
| `removeObjectDefinitionVariant { id, variantId }` | instance, 다른 변형의 `extends`, 프리팹 자식이 쓰면 거부한다. |
| `updateInstanceVariant { instanceId, variant }` | instance의 변형을 바꾸거나 `null`로 뺀다. instance의 항목 덮기는 유지한다. |
| `updateInstancePrefab { instanceId, prefab }` | `prefab`을 바꾸고 `variant`·`props.components`·`props.componentOverrides`를 지운다. 나머지 props는 유지한다. 없는 definition은 거부한다. |
| `addObjectDefinitionChild { id, child }` | `child`는 `id`, `prefab`, `variant`, `x`, `y`, `rotationRadians`, `scale`, `layer`, `props`만 받는다. 같은 자식 id는 거부한다. |
| `updateObjectDefinitionChild { id, childId, changes }` | `changes`는 `x`, `y`, `rotationRadians`, `scale`, `layer`, `variant`만 받는다. `variant: null`은 변형을 뺀다. |
| `removeObjectDefinitionChild { id, childId }` | definition의 자식을 뺀다. |

- 위 operation은 v6에서만 받는다. v1~v5 patch에 들어 있으면 `requires scene placement patch version 6`으로 거부한다.
  `addObjectDefinition`의 `definition.library`·`children`이나 변형 `componentOverrides`, `addInstance`의 `props.componentOverrides`도 v6가 필요하다.
- `updateComponents`로 전체 components를 주면 그 instance의 `componentOverrides`는 지운다. 덮기만 가지려면 먼저
  `updateComponents { components: null }`로 자기 components를 버린 뒤 `updateComponentOverrides`를 보낸다.
- `renameObjectDefinition`은 그 definition을 가리키는 프리팹 자식도 함께 고친다. `removeObjectDefinition`은 다른 definition의 자식으로
  쓰이는 definition을 거부한다.
- definition, 변형, 자식, 공유 파일 편집은 문서 전체에 영향을 주므로 `allowedFragments`를 넘긴 병합에서는 거부한다.
- 자식이 가리키는 프리팹·변형의 존재, 프리팹 순환, 항목 덮기 결과의 component 검증은 모든 operation을 적용한 뒤 한 번에 검사한다.
- `addInstance`와 `renameInstance`는 `/`가 들어간 새 instance id를 거부한다. `/`는 프리팹 자식 id의 구분자다.
- `MergeScenePlacementPatchOptions.prefabLibraries`는 patch가 처음 목록에 더하는 공유 파일의 내용이다. 경로를 key로 한다.
- 병합은 합친 문서를 받고 합친 문서를 돌려준다. 디스크에 쓸 때는 `splitScenePrefabLibraries`로 나눠 바뀐 파일만 쓴다.

### 2D scene lighting placement patch

Scene Authoring 문서의 선택 `lighting`은 world 좌표의 `LightingScene2D`다. 기존 문서는 조명 없이 유지된다.
공간 문서와 함께 사용하면 거절하며 HD-2D는 `spatial.environment.lighting`을 사용한다.
HD-2D의 반구광과 point/sun `shadows.normalBias`도 기존 environment 교체 patch와 문서 이력에 포함한다.
Ferrum2D Studio의 **보기 → 조명**은 하늘색·지면색·세기와 그림자 표면 보정을 제공하며 추가 toolbar를 만들지 않는다.
점광원은 최대 32개, 차폐 사각형은 최대 1024개, 위치는 ±1,000,000, 크기는 0.001..1,000,000,
점광원 밝기는 0..64, falloff는 0.001..64로 제한한다. RGB(A)와 태양/그림자는 renderer 계약을 따른다.
flat `shadows.color`는 해당 점광원의 RGB 투과 필터와 alpha 차폐율이다. 겹침은 MAX union이며
주변광·다른 광원은 유지한다. [합성·비용 계약](../data-scene-presentation.md#flat-점광원의-차폐-합성)을 따른다.
꺼진 조명과 그림자 설정도 검증하고 보존한다. 문서를 적용하는 host는 `DataSceneView.lighting`으로
world 광원을 화면 좌표로 바꾸고 `setSun`으로 native 지면 그림자를 연결한다. 문서 resolver가 renderer를 직접 변경하지 않는다.

`viewer.updateLighting(lighting | null)`은 전체 flat 조명을 교체/제거한다. `state().lighting`은 복사본이다.
조명 변경을 포함하는 placement patch만 v4를 사용하고 `{ lighting: LightingScene2D | null }`을 추가한다.
v4는 lighting 필수·spatial 불허다. 기존 객체 operation과 함께 병합할 수 있으며 이전 reader는 v4를 거절한다.
조명-only patch는 operationCount 1, changedInstanceIds 빈 배열이며 객체 잠금과 독립적이다.
fragment 제한 저장은 거절한다. Undo/Redo/clearDraftPatch, patch store, JSON 왕복과 저장 병합은 같은 설정을 보존한다.
조명 변경이 없는 flat patch는 기존 v2를 유지한다.

### HD-2D spatial placement patch

`createScenePlacementViewer({ document, viewport })`는 spatial 원본도 보관한다.
`state().spatial`은 base와 draft를 합친 복사본이다. composition만 전달한 viewer에는 spatial 변경을 적용할 수 없다.
`updateSpatial(operations)`는 대상 ID·필드를 검사하고 전체 batch의 최종 문서를 검증한 뒤
기존 history에 한 번 기록한다. 실패 시 열린 gesture 전체를 복원한다.

조명 변경이 없는 flat patch는 계속 v2로 export하며 v1/v2를 merge한다. spatial 변경을 포함한 patch만 v3이고
`spatial: { format: "ferrum2d.scene-spatial.patch", version: 1 | 2 | 3 | 4 | 5 | 6 | 7, operations: [...] }`를 추가한다.
spatial v1은 기존 대상 갱신, v2는 billboard/model 참조 추가도 허용한다. 갱신만 있는 export는 v1을 유지한다.
새 참조가 포함된 export만 v2를 사용하며 이전 spatial reader는 이를 거절한다.
이전 reader는 v3를 거절하므로 spatial 변경을 무시하고 일부만 저장하지 않는다.
공개 타입은 `SceneSpatialPatch`, `SceneSpatialPatchOperation`이다.

| operation | 허용 changes |
| --- | --- |
| updateTerrainSurface | x, y, width, depth, elevation, endElevation, baseElevation, floorId |
| updateBillboard | elevation, unitsPerPixel, castShadow, receiveShadow |
| updateModel | elevation, yawDegrees, scale, castShadow, receiveShadow, shadowOnly(v7) |
| addBillboard (spatial v2) | elevation, unitsPerPixel, castShadow, receiveShadow. 빈 `{}` 허용 |
| addModel (spatial v2) | 필수 asset/contentId와 선택 elevation, yawDegrees, scale, castShadow, receiveShadow, shadowOnly(v7) |
| setBillboardNormalTexture (spatial v4) | normalTexture: stable project 이름 또는 null(참조 해제). 기존 numeric ID도 제거 |
| setCamera (spatial v5) | camera: 전체 SpatialCameraSpec. 씬 수준 작업으로 id 필드를 받지 않음 |
| setEnvironment (spatial v6) | environment: 전체 SpatialEnvironmentSpec 또는 null(환경 제거). 씬 수준 작업으로 id 필드를 받지 않음 |

Add는 같은 ID의 billboard/model 중 어느 참조라도 이미 있으면 거절하며 upsert로 처리하지 않는다.
spatial v3는 아래 identity/reimport operation을 추가한다. 이전 reader는 v3를 거절한다.
spatial v4는 normal 이름 교체/해제를 추가하고 v1~v3 operation도 받는다. 이전 reader는 v4를 거절한다.
`viewer.updateSpatial`은 normal 변경의 Undo/Redo와 v4 sparse export를 지원한다.

spatial v7은 addModel/updateModel의 boolean `shadowOnly`를 추가한다. true/false를 명시한 변경만
최소 v7로 export하며 이전 reader는 이를 거절한다. 다른 변경의 최소 버전과 바깥 v3 envelope는 유지한다.
Undo/Redo·저장 병합은 이 값을 보존하며 모델의 collider·body·attachment를 변경하지 않는다.

spatial v6는 전체 환경을 교체/제거하는 `setEnvironment`를 추가한다. 바깥 placement envelope는 v3를 유지하며
환경 변경이 없는 export의 최소 버전은 유지한다. 이전 reader는 v6를 거절해 환경 변경을 조용히 누락하지 않는다.
환경-only patch의 `changedInstanceIds`는 비어 있고 오브젝트 잠금과 독립적이다. fragment 제한 저장은 거절한다.
기존 `pixelArt`·fog·색 보정 등을 보존하려면 현재 환경을 복사한 뒤 조명 필드만 수정한다.
`lighting.enabled: false`는 광원 설정을 보존하고 렌더의 조명/그림자 pass만 끈다. 생략/true는 활성화이며
잘못된 광원 값은 OFF 상태에서도 거절한다. Undo/Redo와 저장/병합은 전체 환경 변경을 원자적으로 처리한다.

spatial v5는 씬의 게임 카메라를 교체하는 `setCamera`를 추가한다. 기존 v1~v4 입력과 카메라 변경이 없는
export의 최소 버전은 유지한다. 카메라 변경을 포함한 export만 v5를 사용하며 이전 reader는 v5를 거절한다.
바깥 placement envelope는 계속 v3다. `changes`는 `{ camera: SpatialCameraSpec }`만 받고,
직교/원근 lens·position/target·near/far는 기존 `resolveSpatialCameraSpec` 계약으로 검증·정규화한다.
기본값만 명시하는 변경은 dirty 상태를 만들지 않는다. 카메라-only patch의 `changedInstanceIds`는 빈 배열이며,
오브젝트 잠금과 독립적이다. fragment 제한 저장은 다른 spatial 편집과 같이 거절한다.

```ts
viewer.updateSpatial([{
  kind: "setCamera",
  changes: { camera: {
    projection: "orthographic",
    position: { x: 160, y: -240, elevation: 220 },
    target: { x: 0, y: 25, elevation: 0 },
    height: 200, near: 0.1, far: 2000,
  } },
}]);
```

공개 TypeScript union에 씬 수준 operation이 추가됐으므로 소비자는 모든 operation에서 `.id`를 읽는 대신
`operation.kind` 또는 `"id" in operation`으로 분기해야 한다. 기존 ID 대상 operation의 입력 규칙은 바뀌지 않는다.
카메라 변경도 기존 Undo/Redo·merge·저장·다시 열기 경로를 사용하며, native 준비 실패 시 초안과 이력을 복원한다.

| operation (spatial v3) | changes / 경계 |
| --- | --- |
| renameReference | target: billboard/model, nextId. 같은 outer renameInstance와 정확히 대응 |
| removeReference | target: billboard/model. 같은 outer removeInstance와 정확히 대응 |
| copyReference | target: billboard/model, sourceId. 같은 outer addInstance와 정확히 대응 |
| replaceModelAsset | asset, contentId. 기존 asset ID와 LOD 구조를 유지하고 일치하는 root/LOD SHA만 교체 |

identity 변경은 normal/alpha/chunk/LOD 등 기존 visual metadata 전체를 보존한다.
`duplicateInstances(ids, offset?)`는 기본 XY +16/+16으로 같은 fragment에 복제하고 한 번의 검증·Undo를 사용한다.
복제 원본 identity를 명시적으로 추적하며 metadata가 비슷한 다른 객체를 추정하지 않는다.
UI 소유 component/binding 외의 custom instance props override는 조용히 생략하지 않고 agent-owned 복제로 거절한다. prefab/variant 기본 props는 같은 reference로 유지한다.
삭제·rename한 원본 ID는 저장 전까지 예약하며 새 instance에 재사용할 수 없다. 자동 복제 ID는 예약명을 건너뛴다.
chunk/LOD 구조·attachment·camera/environment의 임의 변경은 placement patch 범위 밖이다.
`addInstance(fragment, instance, spatial?)`의 선택 세 번째 인자는 `{ kind: "addBillboard", changes: {...} }` 또는
`{ kind: "addModel", changes: {...} }`다. ID는 새 instance에서 가져온다. composition instance와 spatial 참조를
하나의 edit에서 만들고 전체 문서/host 검증을 거친 뒤 한 번 기록한다. 실패하면 둘 다 복원한다.
기존 두 인자 호출은 유지한다. `updateSpatial`로 참조만 추가할 때도 적용 fragment에 해당 instance가 있어야 한다.
XY는 기존 composition transform, 물리 높이·층은 `props.components.body.heightSpan`,
spatial elevation은 추가 시각 offset이 소유한다. 모델 pose는 collider/proxy를 자동 변형하지 않는다.
공식 app의 Collision Proxy 입력은 같은 객체의 Undo/Redo·component 변경에도 실제 설정으로 갱신한다.
설정이 바뀌지 않은 잠금 등 UI 갱신에서는 미적용 입력을 보존한다. Apply는 유효한 치수·층을 요구하며,
Remove Proxy는 미적용 입력 오류와 독립적으로 기존 collider/body를 제거하고 시각 높이를 유지한다.
잠금·attachment 편집 제한은 삭제에도 적용된다.
Terrain 높이 전체 이동은 top/end/base를 명시적으로 함께 변경한다.
visual-only billboard/model map의 rename/remove/copy는 composition과 함께 원자 처리한다.
behaviorRecipes/gameplay/navigation/actor/attachment에 agent-owned ID 참조가 있으면 명시적 agent migration을 요구한다.
imported patch가 spatial envelope를 생략해도 outer identity 변경 보호를 적용한다. 기존 flat recipe migration preview는 유지한다.
Spatial patch에 `allowedFragments`를 지정하면 전역 spatial 데이터의 fragment 권한을 추정하지 않고 거절한다.
Merge/save는 composition과 spatial을 복제 문서에 적용하고 전체 문서를 검증한다.
수정하지 않은 원문 필드는 정규화 기본값으로 덮어쓰지 않는다.

Handoff의 optional `authoringEvidence`는 선택 원본 JSON pointer 경로와 before/after 변경 evidence,
`changeCount`·`truncated`를 제공한다. 공식 app은 `sceneComposition` fragment의 인스턴스 배열을 고유 id로 짝지어 비교한다.
변경 경로는 이후 문서의 index를, 삭제는 이전 문서의 index를 가리킨다. id가 없거나 겹치는 배열은 index로 비교한다.
공식 app은 화면에 최대 200건, handoff evidence에는 최대 512건을 담고
전체 변경은 기존 `draftPatch`에 유지한다. 런타임 진행 상태는 저장/patch에 복제하지 않는다.
공식 app의 Selected Runtime은 펼친 동안 선택 entity의 FSM state ID·health·timer/action cooldown을
`gameplayEntityDiagnostics`로 최대 4 Hz 조회한다. global/scene 변수는 32개, action은 16개,
최근 gameplay event는 64개로 제한한다. timer event도 포함하며 선택·문서·모드·native 적용 문맥이 바뀌면 비운다.
기록은 owned copy이며 저장/patch에 넣지 않는다. recipe/FSM 본문은 편집하지 않는다.
표시는 주요 값 요약을 우선하며 변수·event 목록과 Raw JSON은 접어서 제공한다. 요약을 위한 추가 native query는 없다.

`assetFolder.images[].contentRevision`과 `models[].contentRevision`은 host session cache fingerprint이며 모델 SHA-256 contentId나 보안 digest가 아니다.

세부 primitive와 검증 기준은 [Runtime Extensibility](../runtime-extensibility.md)와
[Data Scene Authoring](../data-scene-authoring.md)을 따른다.

## Projectile And Weapon

| API | 계약 |
| --- | --- |
| `projectile(id)` | projectile speed, damage, lifetime, aim, collision target, tile impact를 정의한다. |
| `weapon(id)` | action id, cooldown, projectile fire rule을 묶는다. |
| `compileWeaponProfiles(...)` | weapon/projectile definition을 behavior recipe document로 컴파일한다. |

`compileWeaponProfiles(...)` 결과는 runtime simulation object가 아니다. agent나
template이 생성한 data를 검증하고, scene load 또는 profile 변경 같은 낮은 빈도
타이밍에 command로 적용한다.

## Gameplay Runtime Apply

`FerrumEngine`은 authoring apply용 gameplay facade를 제공한다.

| Method | 계약 |
| --- | --- |
| `registerGameplayPrefabs(...)` | runtime prefab id와 component source를 등록한다. |
| `applyGameplayBehaviorCommands(...)` | resolved command를 Rust-owned gameplay component에 적용한다. |
| `applyFactionRelationTable(...)` | session 단위 faction relation table을 적용한다. |
| `installBehaviorStateMachineRuntime(...)` | FSM document를 numeric runtime plan으로 설치한다. |
| `preflightBehaviorStateMachineStateCommands(...)` | state command apply 가능성을 mutation 없이 검사한다. |
| `applyBehaviorStateMachineStateCommands(...)` | 검증된 state command subset을 적용한다. |

이 API들은 scene load, agent patch, replay setup 같은 낮은 빈도 경로용이다. frame hot path에
entity별 JS/Wasm callback을 추가하지 않는다.

## Atomic Apply And Rollback

단일 command가 Rust에서 atomic setter를 제공하는 경우, 해당 component와 reaction은 한 번의
검증 결과로 반영된다. 예를 들어 `configureDamage`는 damage component와 damage collision
reaction을 같은 setter 결과로 적용한다.

전체 `BehaviorRecipeCommand[]` batch는 full engine transaction이 아니다. 실패 시 facade는
JSON path와 원인 후보를 포함한 diagnostic을 반환하거나 throw한다. agent loop에서는
`dryRunSceneBehaviorRecipes(...)`, preflight helper, replay/smoke를 먼저 통과한 plan을
runtime에 적용한다.

## Raw Wasm Boundary

raw Wasm `set_gameplay_*` setter는 public API가 아니다. 테스트 harness나 내부 bridge 검증에
필요한 구현 detail이며, consumer는 `FerrumEngine` gameplay facade와 authoring helper를
사용한다.

이 경계는 Rust/Wasm bulk buffer 원칙을 지키기 위한 것이다. TypeScript는 authoring data를
숫자형 command로 컴파일하고, Rust core가 frame update와 gameplay state mutation을 수행한다.

## Physics Authoring Facade

Authoring subpath는 Physics Spec helper도 노출한다.
`createPhysicsWorldFromSpec`은 기본적으로 전역 runtime도 설정하며 `rigid`는 native planar world를 사용한다.
`PhysicsWorldApplyOptions.configureRuntime: false`는 기존 runtime 아래 geometry만 추가한다.
`applyPhysicsSceneProfile`은 이 옵션을 받지 않고 전역 설정과 자동·수동 step을 소유한다.

| API | 계약 |
| --- | --- |
| `resolvePhysicsSpec(...)` | physics namespace를 resolved spec으로 정규화한다. |
| `compilePhysicsAuthoringDocument(...)` | editor/AI metadata를 runtime spec으로 변환한다. |
| `createRigidBody(...)`, `createCollider(...)`, `createJoint(...)` | TypeScript authoring helper다. |
| `createVehicleRig(...)` | body/joint 조합을 빠르게 만들기 위한 helper다. |
| `validatePhysicsAuthoringDocument(...)` | authoring document 구조를 검증한다. |

Physics solver와 runtime query 계약은 [Core Runtime](core.md)과
[Physics Spec](../physics-spec.md)을 기준으로 한다.


## Data Scene native runtime

`createDataSceneView`, `DataSceneView`, `DataSceneViewOptions`, `DataSceneViewSnapshot`,
`DataSceneCameraOptions`는 `/core`에서 제공한다. `CameraRigController`, `resolveCameraRigSpec`,
`clampCameraToBounds`도 `/core`에서 사용할 수 있다. `/authoring`의 `DataSceneBodySpec`은 optional
static/kinematic body와 sprite의 같은 핸들 연결을 정의한다.
[Data Scene native runtime](../data-scene-native-runtime.md)에서 정렬·원점·색 공간·카메라·좌표·조명 계약을 확인한다.

## Data Scene 표현 확장 (#68~#70, 0.1.0-beta.3)

`/core`, `/authoring`은 `DataSceneSpriteAnimationSetSpec`, `DataSceneSpriteAnimationUpdate`,
`DataSceneSpriteAnimationState`, `DataSceneSpriteAnimationDirection`, `resolveDataSceneSpriteAnimationSet`, `DirectionalLight2D`,
`resolveDirectionalLight2D`, `DataSceneGroundShadowSpec`, `DataSceneGroundShadowStats`를 제공한다.
`FerrumEngine.configureDataSceneSpriteAnimation`, `updateDataSceneSpriteAnimations`,
`dataSceneSpriteAnimationState`, `setDataSceneGroundYScale`, `cameraGroundYScale`, `setDataSceneSun`,
`dataSceneGroundShadowStats`와 `view.setGroundYScale/setSun`의 사용법은
[애니메이션·투영·태양 그림자](../data-scene-presentation.md)에 정리했다.
현재 소스의 `animationSet`은 fps 또는 `frameDurationsMs`, optional `direction`·`emitEvents`를 보존한다.
명시적 clip 256프레임/64클립/합계 4096 한도와 기존 v1 문서 호환은 [클립 계약](../data-scene-presentation.md#캐릭터별-atlas-클립)을 따른다.

#73 B2는 optional `visual.shadow.shape`에 `"alpha"`를 추가한다. width/height/opacity/layer의
기존 기본값과 instance scale 적용은 유지하며 새로운 texture나 collider 정의는 필요 없다.
ellipse/box authoring은 변경 없이 동작한다. alpha는 `0.1.0-beta.5`부터 제공한다.


## 탐험 gameplay / navigation 설정 (beta.7부터)

`SceneAuthoringDocumentSpec`의 optional `gameplay` / `navigation`과
`resolveDataSceneGameplaySpec`, `resolveDataSceneNavigationSpec`은
[Data Scene 계약](../data-scene-authoring.md)의 주인공·조사·수집·단일 평면 경로 설정을 검증한다.
`applyDataSceneAuthoringDocument`는 새 instance handle에 gameplay를 연결하고 navigation을 설치한다.
`gameplay`가 명시된 문서의 미지원 executor 및 actor/grid 오류는 activation 전에 거절한다.
`applyBuiltInSceneAuthoringDocument`는 Data Scene 전용 gameplay/navigation 필드를 거절한다.
`0.1.0-beta.7`부터 제공한다. beta.6 이하에는 이 필드만 추가해도 기능이 설치되지 않는다.

## 공간 지형·카메라·빌보드 (개발 소스)

Ferrum2D Studio의 기본 HD-2D 편집 구도와 `Fit Scene`은 창/패널 크기가 바뀌면 보이는 geometry를 다시 맞춘다.
직접 카메라를 이동·회전·확대하거나 선택 객체만 맞추면 그 구도를 유지한다. `Reset Camera`/`Fit Scene`은 자동 맞춤을 재개한다.
이 편집 카메라는 작성된 게임 카메라와 Undo 이력을 바꾸지 않는다. `View → Game Camera Guide`는 작성 카메라의
near/far 경계와 방향을 편집 화면에 표시한다. pixel-art 출력은 해당 가로세로 비율을 사용하며 게임 실행 중에는 가이드를 숨긴다.

선택 객체 옆 조작부는 평면 이동 축 `World XY`/`World X`/`World Y`, 높이와 yaw 값을 표시한다.
객체 드래그는 선택한 월드 축에 제한되며 높이/회전은 기존 명시적 authoring patch로 작성한다.
격자 정렬 또는 Shift 드래그는 yaw를 15° 단위로 정렬한다. 드래그당 한 Undo이며 Escape·pointer cancel은 초안을 복원한다.
모델 클릭은 원본 GLB 삼각형과 MASK 투명 영역을 검사하고, 기존 층·잠금·깊이·겹침 선택 정책을 유지한다.

`View`의 충돌 표시 아래에서 접촉·층 번호·가려진 선을 켤 수 있다. 초록은 고체, 주황은 센서, 빨강은 native 접촉,
자홍은 높이 범위다. `Runtime → Selected Runtime`에는 선택 바디의 실제 층/높이/속도와 최대 32개 충돌체의 활성·센서·범주/마스크를
4 Hz로 표시한다. 접촉선은 마지막 native sweep/solver 근거이며 화면에서 충돌 원인을 새로 계산하지 않는다.
가려진 선 표시는 깊이를 무시하므로 기존 뷰어의 참조 격자를 함께 그리지 않는다. 옵션을 끄면 격자가 복원된다.

모델/텍스처 로딩에는 진행 수와 파일 이름, 실패/재시도·취소를 표시한다. HTTP/network 모델 오류의 재시도는 대기 중인 열기 작업을 이어간다.
contentId/용량/지원 형식 오류는 기존 오류 경로로 즉시 전달하며 원본 수정 후 다시 열어야 한다. 취소·교체·종료된 작업은 늦게 완료돼도 씬을 활성화하지 않는다.
로딩 안내에 포커스가 있을 때 Escape는 취소/닫기이며 Enter·Space는 버튼의 기본 동작을 사용한다.
`Runtime → Rendering and Resources`는 열린 패널에서만 2 Hz로 그리기 호출·공간 삼각형/업로드·렌더 자원·CPU 모델 캐시를 표시한다.
미계측은 0으로 표시하지 않는다. GPU 시간 계측은 이 패널을 펼쳐 보는 동안만 활성화한다.
메모리는 할당 추정치이며 GPU 시간은 발행 프레임과 함께 지연 결과로 표시한다.

`SceneAuthoringDocumentSpec.spatial`은 `DataSceneSpatialSpec`이다. `/authoring`은
`resolveDataSceneSpatialSpec`, `resolveSpatialCameraSpec`, `createDataSceneSpatialView`와
`SpatialCameraSpec`, `SpatialPoint`, `SpatialTerrainSurface`, `SpatialSurfaceConnection`, `SpatialBillboardSpec`,
`SpatialMoveOptions`, `SpatialMoveStats`, `SpatialRenderBufferView`, `SpatialSurfaceHit`, `FerrumSpatialApi` 타입도 제공한다.
선택 fragment의 billboard 참조를 검증한다. 기존 경로의 actor는 enabled kinematic/AABB/heightSpan,
통합 spatial physics의 actor는 Y-up position-kinematic capsule controller가 필요하다.
`applyBuiltInSceneAuthoringDocument`는 spatial을 명시 거절한다.
[공간 계약](../data-scene-spatial.md)의 WebGL2 지원 범위·저장 제한을 확인한다.
선택 `spatial.connections`는 서로 다른 floor의 walkable surface를 shared edge로 양방향 연결한다.
unknown ID/겹침/간격/모서리만 접촉/중복/모호한 연결은 activation 전에 경로 diagnostic으로 거절한다.
생략/빈 배열은 기존 연결 없음이며 연결은 authoring JSON과 함께 저장된다.
`moveDataSceneSpatialActorTo`는 runtime 목적지 요청이며 새 authoring 필드를 추가하지 않는다.
x/y/floorId/speed와 선택 cellSize/arrivalRadius/cancelOnInput을 받는다. 기존 경로는 명시적 연결,
통합 physics 경로는 [실제 3D 캡슐 이동](../data-scene-spatial.md#통합-3d-물리의-캐릭터-이동)으로 다층 경로를 탐색한다.
상태/취소/통계·예산·장애물 정지 계약은 [core 공간 API](core.md)의 대응 메서드를 따른다.
route 자체는 저장하지 않고 공간 v6의 pose만 복원한 뒤 idle로 시작한다.
`DataSceneSpatialPoseSnapshot`, `DataSceneSpatialProgressSnapshot`은 `/authoring`과 `/core`에서 제공한다.
공간 진행 v6는 native camera와 live authored billboard XY/heightSpan을 stable ID로 저장하며
일반 capture v5와 기존 v2~v5 해시/읽기를 유지한다.

선택 `spatial.environment`는 `SpatialEnvironmentSpec`이며 `resolveSpatialEnvironmentSpec`으로 검증한다.
관련 공개 타입은 `SpatialRgb`, `SpatialPointLightSpec`, `SpatialDirectionalLightSpec`, `SpatialHemisphereLightSpec`, `SpatialLightingSpec`, `SpatialDepthOfFieldSpec`,
`SpatialColorGradingSpec`, `SpatialFogSpec`, `SpatialEnvironmentBufferView`다.
`SpatialSunPcssSpec`은 `spatial.environment.lighting.directional.shadows.pcss`의 선택형 태양 소프트 그림자 설정이다.
환경v11/600·patch12/state14를 사용하며 Undo/Redo·진행 override·OFF source를 보존한다.
필드와 비용 상한은 [태양 PCSS 계약](../data-scene-spatial.md#선택형-태양광-pcss)을 따른다.
최대 4개 점광원과 1개 태양 방향광·하늘/지면 반구광, hard/PCF 그림자, 고정 내부 해상도·표시 스냅, normal atlas와
개체별 cast/receive, 실제 view depth DOF·actor 초점·HDR 색 보정·안개를 작성한다.
품질 설정은 환경 v2 numeric112이며 반구광·normalBias를 함께 사용하면 v3 numeric128이다. 기존 v1 numeric80과 저장 v7 계약을 유지한다.
field/default/range와 WebGL2 capability·caster/draw/메모리 상한은 [공간 계약](../data-scene-spatial.md)을 따른다.
runtime setter로 바꾼 효과도 native progress에 저장하며 environment 진행이 있는 capture만 v7이다.
null은 authored 효과의 해제, 생략은 authored 기본값 유지다. 기존 flat v5·공간 pose/camera v6 해시는 유지한다.
잘못된 environment는 activation 전 거절하고 native도 전체 scene/progress batch 검증 후 commit한다.

`ApplyDataSceneAuthoringDocumentOptions.spatialModelPreparer`는 선택 `SpatialModelPreparer`다.
반환 `SpatialModelPreparation`을 native 적용 전에 준비하고 성공 뒤 commit하며 finally dispose한다.
[모델 GPU 준비 계약](../data-scene-spatial.md#모델-gpu-준비-후-활성화)에 따라 실패 시 기존 씬을 보존한다.
옵션은 문서/저장 JSON에 직렬화하지 않는다.

`ApplyDataSceneAuthoringDocumentOptions.preserveAnimationAndLod`는 기본 false인 cold preview reapply 옵션이다.
이전의 완전한 기본 apply 문맥과 compatible Wasm이 있을 때 같은 authored ID의 호환 애니메이션 재생 단계와
native LOD 선택을 유지한다. 초기 clip/asset/LOD policy 변경은 새 설정을 우선하며, physics/FSM/경로·scene pause는
보존하지 않는다. runtime 값은 Rust에만 머물며 기존 game-state 저장 형식을 바꾸지 않는다.
`activateDataScene: false`와 함께 사용할 수 없다. [상세 조건](../data-scene-authoring.md)을 따른다.
`componentTemplates`로 해석한 component도 inline과 같은 animation/LOD 비교를 사용한다. 이전 설정은
별도의 cold metadata snapshot에 보관하므로 이전 catalog resolver를 재호출하지 않는다. 이 문맥도
실패한 canonical apply에서 복원하고 native epoch가 바뀌면 사용하지 않는다. Catalog의 JSON 진행 저장 제한은 유지한다.

`addSpatialModelAssembly(document, assembly)`와 `SpatialModelAssemblySpec`, `SpatialModelColliderProxy`는
정적 모델의 로컬 AABB·보행면·층 연결을 한 번의 위치/높이/90도 yaw/균일 scale로 생성한다.
결과는 기존 authoring JSON이며 입력을 변경하지 않는다. 생성 ID·지원 변환·전역 floorId·최대 개수와
runtime 이동 시 proxy가 따라가지 않는 제한은 [모델 묶음 배치 계약](../data-scene-spatial.md#정적-모델-로컬-proxy-묶음-배치)을 따른다.
선택 `children?: readonly SpatialModelAssemblySpec[]`은 부모 기준 위치·높이·cardinal yaw·균일 scale을
정적 합성한다. 자식 ID는 `parentId/children/localId`이며 root 포함 최대 64개·깊이 8을 검증한다.
생략한 기존 호출 결과와 저장 버전은 유지하며 원본 계층은 runtime/저장 데이터로 전달하지 않는다.
proxy 배열의 null·빈 칸과 f32에서 퇴화/overflow하는 월드 collider 경계·높이는 반환 전에 거절한다.
`SpatialTerrainSurface.rampAxis`는 ramp에만 허용하는 선택 X/Y 축이며 생략 기본은 Y다.

`addSpatialModelAssembly`는 `motion:"kinematic"`으로 native root와 부착 child model/collider를 생성한다.
일반 각도 collider는 OBB이며 보행면이 있는 묶음의 최종 world yaw는 90도 배수다.
움직이는 terrain/connection은 거절한다. model 옵션에 chunk/lods를 함께 작성할 수 있다.
[공간 authoring의 지원 범위](../data-scene-spatial.md)를 따른다.


### Data Scene 전투 opt-in (개발 소스)

`DataSceneGameplaySpec.combat` / `DataSceneGameplayOptions.combat`은 기본 false인 optional boolean이다.
true이면 primaryActor를 지정하고 새 combat Wasm을 사용한다. `configureDataSceneGameplay`가 원자적으로 설정한다.
`dataSceneCombatEnabled()`와 저빈도 `dataSceneCombatStats(): DataSceneCombatStats | undefined`로 실행 여부와
AI/발사/명중/사망/상한을 확인한다. 구형 Wasm의 stats는 undefined이며 authoring은 사전에 거절한다.
`supportsDataSceneInputProjectiles(): boolean`은 별도 native v1 기능을 검사한다. 이전 combat Wasm에서는
false이며 primaryActor의 input/enemies projectile 문서를 적용하기 전에 필요하다.
같은 action ID의 `setInputActionBinding`으로 pressed/down 발사를 연결한다.
`supportsDataSceneCombatActions(): boolean`은 native melee/dash v1 실행·checkpoint 기능 검사다.
primaryActor의 enemies melee/input dash와 targetPlayer dash/player melee timer를 지원한다.
타이머와 프리팹 참조·저장 검증은 같은 entity/action ID의 마지막 액션 종류를 따른다.
dash는 부착되지 않은 회전0 enabled kinematic AABB, 공간 문서는 body.heightSpan을 요구한다.
`supportsDataSceneSpawnPrefabs()`는 별도 actor catalog v1 + checkpoint codec v3/v4 + native v7 설정을 검사한다.
`supportsDataSceneCombatProgress(): boolean`은 별도 checkpoint codec v1/v2/v3/v4 지원 여부다. 전투 저장은
`includeDataSceneState`·`includeDataSceneProgress`·동일 전체 문서를 요구하며 nested v9 `progress.combat`으로 기록한다.
기존 v1/v2의 `DataSceneCombatActorSnapshot`/`DataSceneCombatProjectileSnapshot`은
고정 instance ID를 사용한다. 입력/통계/VFX와 fixed-step 잔여시간은 재설정하는 checkpoint이며 replay는 아니다.
지원 action/collision subset, 반복 timer, 공간 높이, 저장 제한은 [전투 계약](../data-scene-authoring.md#선택적-hd-2d-전투-실행-개발-소스)을 따른다.

`DataSceneSpawnPrefabSpec`/`DataSceneSpawnPrefabBinding`은 `/authoring` 및 `/core`의 공개 타입이다.
`gameplay.spawnPrefabs`는 기존 독립 instance를 원본으로 지정하고 `ids.prefabs`에 고유 positive uint32 ID를 선언한다.
입력/타이머 `spawnPrefabAction`은 원본 제거 후에도 생성하며 부착물·모델 트리 복제는 지원하지 않는다.
Native backend는 독립 capability v1의 `supportsDataSceneSpawnPrefabPhysics()`를 요구한다.
Static/kinematic body의 충돌체·설정과 자동 controller/native capsule 설정을 독립 복제하며,
대기 입력·외력·impulse·접촉 핸들은 상속하지 않는다. 구형 코어는 씬·catalog 변경 전에 거절한다.
`DataSceneCombatProgressSnapshot`은 version으로 구분하는 기존 v1/v2와 새 `DataSceneCombatSpawnProgressSnapshot` v3 및 `DataSceneCombatVisualProgressSnapshot` v4의 union이다.
`DataSceneCombatLegacyProgressSnapshot`은 `/core`에서 기존 저장 타입을 명시할 때 사용한다.
v3 공개 타입 `DataSceneCombatActorReference`, `DataSceneCombatSpawnedActorSnapshot`, `DataSceneCombatSpawnedActorState`,
`DataSceneCombatSpawnProjectileSnapshot`은 stable instance ID 또는 spawn serial과 prefab 이름으로 저장한다.
원본 생존/제거, 상한, 지원 컴포넌트와 필드는 [생성 actor 계약](../data-scene-authoring.md#생성-actor-프리팹-개발-소스)을 따른다.

`DataSceneProjectilePrefabSpec`과 `DataSceneProjectilePrefabBinding`은 `/authoring` 및 `/core`에서 import한다.
`DataSceneGameplaySpec.projectilePrefabs`와 `projectileAction.projectilePrefab`으로 이름 기반 정적 외형을 공유한다.
`supportsDataSceneProjectilePrefabs()`는 native catalog v1 + progress v2/v3/v4를 검사한다. 새 catalog는 combat을 요구하며,
미지원 Wasm·누락 asset·잘못된 UV/크기/참조는 activation 전에 거절한다. 기본 문서와 이전 v1 저장은 유지한다.
`DataSceneGameplayOptions`의 `projectilePrefabs`/`projectileBindings`/`colorManagement`는 직접 runtime 설정에도 사용한다.
숫자 slot 대신 이름을 저장하는 checkpoint v2, collider world unit과 지원 범위는
[탄환 외형 계약](../data-scene-authoring.md#탄환-프리팹외형-개발-소스)을 따른다.


`DataSceneCombatNavigationSpec.movementPatterns?: "chase" | "all"`은 생략/`"chase"`일 때
기존 Chase 경로 소유권을 유지한다. `"all"`은 final Chase/SeekTarget/Accelerate를 함께 검증하고
`supportsDataSceneCombatMovement()`가 있는 native v6 설정으로 적용한다. 선택 crowd 회피와
전체 agent/frame 예산을 공유하며 SeekTarget의 turnRate와 Accelerate의 substep 가속 의미를 유지한다.
[이동·저장 계약](../data-scene-authoring.md#seektargetaccelerate-공간-이동-개발-소스)을 따른다.

`DataSceneProjectileAnimationSpec`은 `/authoring`·`/core`에서 import하며 선택적 `sprite.animation`에 사용한다.
1..32 UV frame·fps 0.001..1000·기본 반복 재생과 별도 `rotateToVelocity`(기본 false)를 제공한다.
`supportsDataSceneProjectileVisuals()`는 visual v1 + progress v4 + native v8 설정을 검사한다.
`DataSceneProjectileAnimationProgress`·`DataSceneCombatVisualProjectileSnapshot`·`DataSceneCombatVisualProgressSnapshot`은
같은 공개 경로의 v4 저장 타입이다. 정적 shot의 animation은 null이며 회전은 복원된 속도/카메라에서 파생한다.
[탄환 animation·회전 계약](../data-scene-authoring.md#탄환-atlas-animation이동-방향-회전-개발-소스)을 따른다.


HD-2D 환경 v4는 최대 16개 작성 광원과 `maxActiveLights: 1|2|3|4`, `spot`, `followActor`,
씬 전용 `bloom`/`ambientOcclusion`을 지원한다. `DataSceneSpatialSpec.lightBindings`는 instance ID를 광원 index에 연결하며
scene-wide `setEnvironment` patch의 선택형 `changes.lightBindings`로 함께 저장한다.
기존 v1/v2/v3 입력과 렌더 command ABI는 유지한다. 범위·기본값·저장/추적/효과 순서는
[Data Scene Spatial](../data-scene-spatial.md#광원-작성과-씬-효과)을 참조한다.

## 타일 규칙과 애니메이션 타일

`applyTileRules`, `resolveAnimatedTileFrame`, `bakeAnimatedTileLayer`와 그 입력 타입(`TileRuleSpec`, `AnimatedTileSpec` 등)은
`@ferrum2d/ferrum-web/authoring`에서 가져온다. 호환용 루트 `@ferrum2d/ferrum-web`도 계속 내보낸다.
규칙과 bake 방식은 [Top-down Shooter Game Spec](../../examples/topdown-shooter/game-spec.md)의 tile rule 설명을 따른다.

## 타일 맵 provenance

개발 소스의 placement `addInstance`/`addObjectDefinition`은 기존 `props.components` 외에
선택 `props.tileMapImport`만 추가로 허용한다. envelope/operation version은 유지하며 runtime ABI는 바꾸지 않는다.
필수 문자열 `name`(1..48), `lineage`(1..2048), `key`(1..512)와 선택 `assetId`(1..256자), JSON object `options`/`object`, 아래 `cell`만 허용하고,
전체 JSON UTF-8을 16 KiB로 제한한다. 다른 필드·배열은 거절한다.
원본 binding/배치 설정을 다시 찾기 위한 UI 소유 metadata이며 behavior/FSM/게임 상태가 아니다.

기존 문서에는 필요 없고 기존 components-only patch도 그대로 동작한다.
이 metadata를 모르는 과거 patch writer/validator는 새 import patch를 거절하므로 개발 소스의 viewer/SDK를 함께 사용한다.
`props.behaviorRecipes` 등 agent 소유 필드의 add-instance 작성 금지는 유지한다.
[전체 맵 사용 범위](../data-scene-authoring.md#tiledldtk-전체-맵-적용-개발-소스)를 따른다.

`tileMapImport.assetId`는 선택 1–256자 revision id다. 전체 맵으로 생성한 인스턴스는 이 값을 저장해 타일을 모두 지우고 매핑 객체만 남겨도 해당 원본 JSON·PNG revision을 보존한다. 정의의 marker에는 revision id를 넣지 않는다.

2D map 재적용은 제거한 source 인스턴스의 `name`·`lineage`·`key`가 모두 같을 때만 같은 ID를 다시 추가할 수 있다. 다른 삭제/rename ID의 저장 전 예약 규칙은 유지한다. 동일 map ID의 remove/add 쌍은 참조가 유지되므로 삭제 migration 대상에서 제외한다.

`tileMapImport.cell`은 선택 `{ layer, column, row }`다. `layer`는 1..512자 문자열, `column`/`row`는 0..255 정수이며 추가 필드는 거절한다. 전체 provenance의 16 KiB 상한에 포함한다.
새 타일은 layer·column·row로 key를 만들므로 grid 너비 변경에도 같은 셀의 ID가 유지된다.
이전 선형 index key는 정확한 `assetId` 원본 revision에서 좌표를 복원한 뒤 기존 ID/key를 alias로 유지하고 `cell`을 추가한다.
원본 revision이 없으면 추측해서 다른 셀에 ID를 재사용하지 않고 적용을 거절한다. 기존 marker의 새 필드는 선택이며 runtime ABI는 그대로다.

맵 재적용은 raw instance의 명시적 `behaviorRecipes` 참조를 기존 `updateBehaviorBinding` 연산으로 보존한다.
명시적 detach도 유지하고, instance override가 없으면 새로 선택한 prefab의 binding을 상속한다. recipe 본문은 수정하지 않는다.
지원하지 않는 추가 authored prop이 있는 인스턴스는 데이터를 버리는 대신 적용 전에 진단한다.

## Flat display 설정

Scene Authoring v1의 선택 `display.pixelPerfect`는 `SceneDisplaySpec`/`resolveSceneDisplay`로 검증한다.
`/core`에서도 같은 계약을 제공한다. 저수준 apply 함수는 renderer 설정을 바꾸지 않으며,
자동 연결은 `createFerrumRuntime({dataScene})`를 사용한다.
[표시 작성 계약](../data-scene-authoring.md#기본-2d-표시-설정)과 [런타임 표시 API](core.md#기본-2d-픽셀-퍼펙트-표시)를 따른다.


## 대화·퀘스트 상태의 native 소유권

`QuestLog`와 `DialogueSession`은 Rust 상태의 동기 facade다. 생성 전 `createEngine()` 또는
`/core`의 `initializeFerrumWasm()`을 기다린다. 생성자와 `create(...)`, 선택/조회 및 JSON snapshot API는 유지한다.
해석한 graph/document는 복사·동결하며, 외부 콘텐츠 객체를 변경해 진행 규칙을 바꾸지 않는다.
퀘스트 변경 묶음·대화 선택의 quest update·복합 restore는 실패 시 이전 상태를 유지한다.
`captureDialogueQuestState`/`restoreDialogueQuestState`의 version 1 저장 형식을 유지하며,
호스트가 해당 결과를 게임 저장 데이터에 포함해야 한다. World snapshot에 자동으로 추가되지 않는다.

사용을 마친 session/log에는 각각 `destroy()`를 호출한다. 반복 해제는 안전하고 해제된 wrapper의 사용은 오류다.
연결된 session은 native quest 상태를 공유하므로 log wrapper를 먼저 해제해도 session이 dangling reference를 갖지 않는다.


저장 데이터나 update의 getter가 wrapper를 해제할 수도 있으므로, packet encoding을 끝낸 뒤
native handle의 수명을 다시 확인한다. 복합 restore의 두 대상 중 하나라도 해제되면 어느 쪽에도
복원 값을 commit하지 않고 lifecycle 오류를 낸다. getter가 직접 만든 외부 부작용 자체는 rollback하지 않는다.


## Flat sprite surface · 개발 소스

`DataSceneSpriteSurfaceSpec`, `ResolvedDataSceneSpriteSurface`는 안정적인 emission/specular/roughness map 참조와 계수를 표현한다.
기존 visual/sprite components·patch·Undo/Redo·JSON 복원에서 보존하며 명시적 flat lit opaque/cutout receiver가 필요하다.
apply/restore의 `flatLightingPreparer`로 자산을 먼저 검사한다.
작성 예제와 역할은 [Scene Authoring](../data-scene-authoring.md#flat-sprite-emissionspecularroughness-개발-소스),
채널·UV·색공간·비용은 [표면 재질](../data-scene-presentation.md#flat-sprite-표면-재질-개발-소스)을 따른다.

## Flat point cookie 원본 · 개발 소스

`lighting.pointLights[].cookie`는 안정적 `texture` 이름/숫자 또는 `textureId` 별칭과 회전·UV를 보관한다.
OFF 문서도 검사하며 source JSON·진행 저장은 원본 이름을 유지한다. 적용·새 handle 복원 시에는 현재
`textureId` resolver로 해석한 뒤 `flatLightingPreparer`에 전달한다. cookie 문서는 renderer의
`flatLightingCookieVersion?.() === 1`을 자산 조회·native 교체 전에 요구한다. 구 preparer에는 cookie 없는 문서를 계속 적용한다.
[Cookie 범위와 자산 역할](../data-scene-presentation.md#flat-2d-cookie-조명-개발-소스)을 따른다.

선택형 `lighting.polygonOccluders`도 순서·좌표·OFF를 기존 source/patch/Undo/JSON 복원에서 보존한다.
비어 있지 않은 요청은 renderer의 `flatLightingPolygonVersion?.() === 1`을 자산 조회/native 교체 전에 검사한다.
잘못된 도형·지원 없는 preparer는 기존 씬을 보존한다. [다각형 원본 계약](../data-scene-presentation.md#flat-볼록-다각형-차폐-개발-소스)을 따른다.


`SpatialPointPcssSpec`은 `spatial.environment.lighting.shadows.pcss` 또는 `pointShadows[i].pcss`의
점광원별 소프트 그림자 설정이다. 환경v12/608·patch13/state15를 사용하며 legacy 단일 owner와
최대 두 owner, 태양 PCSS, Undo/Redo·진행 override·OFF source를 지원한다.
[점광원 PCSS 계약](../data-scene-spatial.md#선택형-점광원-pcss)을 따른다.

`SpatialHeightFogSpec`는 선택형 `environment.fog.height`의 기준 높이·밀도·감쇠율 설정이다.
환경v13/616·patch14/state16을 사용하며 저장/복원·Undo/Redo에 포함된다.
기본값·적분 구간과 호환성은 [높이 안개 계약](../data-scene-spatial.md#선택형-높이-안개)을 따른다.

### 지역별 간접광 프로브

`SpatialLightProbeSpec`는 `environment.lighting.probes`의 최대8개 정적 간접광 영역 설정이다.
위치·반경·선형 RGB·밝기를 지정하며 source는 environment v15/700·patch16/state18이다.
[보간·AO·비용·호환성·차폐 한계](../data-scene-spatial.md#지역별-간접광-프로브)를 따른다.

Scene Authoring의 선택 `physics: DataScenePhysicsSpec`와 `DataScenePhysicsBodySpec`은
[단일 3D 물리 월드 작성](../data-scene-authoring.md#단일-3d-물리-월드-작성) 계약을 따른다.
`applyDataSceneAuthoringDocument`가 native preflight·world 설정·기존 entity 연결을 담당한다.
shape body는 전체 문서 적용을 요구하며 진행 snapshot은 아직 지원하지 않는다.
선택 `body.character`는 native 캡슐 컨트롤러 설정이고, `physics.joints`의
`DataScenePhysicsJointSpec`은 instance ID로 두 body를 참조한다. 적용 결과 `physicsJoints`는
작성 이름별 native 관절 handle이다. 설정·참조·용량은 씬 교체 전에 native preflight로 검사한다.


Native capsule Chase는 `physics.space: "spatial"`과 `gameplay.combatNavigation`으로 작성한다.
Source는 unattached Y-up position-kinematic solid capsule controller이고 primary/명시적 target은 inline shape body다.
`supportsDataSceneNativeCombatNavigation()`이 없거나 false인 빌드는 apply 전에 거절한다.
입력용 `spatial.actor`는 AI source/거리 binding/capacity에서 제외하며 공간 설정은 gameplay 설정보다 먼저 적용한다.
기존 문서 형식/필드를 유지한다. 호환 가능한 native 경로는8개 FIFO cache에서 자동 공유하며, connector를 검증한 뒤 설치한다.
Native crowdAvoidance는 `supportsDataSceneNativeCombatCrowd()`를 별도로 검사한다. 실제 capsule pose/filter/높이와
관측 속도로 회피 후보를 만들고 지형 검사와 기존 work 예산을 통과한 이동만 controller에 전달한다.
캐릭터끼리의 회피 판정은 캡슐 축 선분의 정확한 swept 거리로 계산한다(GJK shape cast가 놓치던 교차도 막힘으로 본다).
Native all-pattern은 `supportsDataSceneNativeCombatMovement()`를 요구한다. SeekTarget은 공통 arrivalRadius와
실제 지형에서 검증한 경로/shortcut을 사용하며, Accelerate는 목표 검색 없이 틱당 가속과 지형 검사를 수행한다.
일반 v6 지원 여부만으로 native all-pattern을 허용하지 않는다. 세 패턴에서 입력 actor를 제외하고 source 용량·work를 공유한다.
세부 예제와 제한은 [native 전투 이동](../data-scene-authoring.md#통합-물리의-전투-이동-개발-소스)을 따른다.
