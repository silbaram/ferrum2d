# Ferrum2D Public API

한국어 · [English](../en/engine/public-api.md)

이 문서는 `@ferrum2d/ferrum-web` consumer가 import해도 되는 public surface의
인덱스다. 세부 동작은 목적별 reference 문서로 나누고, 이 파일은 import 경로,
지원 수준, 호환 정책, 내부 API 차단 규칙만 유지한다.

사람과 AI가 함께 사용하는 상세 참조다. 간단한 조작은 [사용법](user-guide.md),
AI의 기능 구현 순서는 [AI 게임 개발 안내](ai-game-development.md)를 따른다.
기능 선택 후 이 문서와 설치 버전의 공개 타입으로 정확한 계약을 확인한다.

Studio 공통 UI helper는 별도 패키지 `@ferrum2d/studio-kit`의 루트 entrypoint에서 import한다.
공개 helper/type은 `StudioKit`, 상수는 `FERRUM_STUDIO_KIT` 이름을 사용한다.
이 패키지는 독립 Studio 앱이나 엔진 runtime을 포함하지 않는다. 자세한 범위는
[Studio Kit 패키지 계약](../development/operations/npm-package-strategy.md)을 따른다.
엔진의 `ScenePlacementViewer` API는 씬 배치 기능 이름이며 기존 엔진 `/authoring` 경로에 둔다.

Public API surface manifest는 `docs/engine/public-api-surface.json`이다. 이
manifest는 package export path, source entrypoint, stable/preview/compatibility
tier, forbidden internal import allowlist를 기계적으로 검증하는 기준이다.

## Import 원칙

신규 consumer 코드는 목적별 subpath를 우선 사용한다.

```ts
import { bodyLocalToWorld2D, createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import { applyBuiltInSceneAuthoringDocument } from "@ferrum2d/ferrum-web/authoring";
import { resolveShooterGameSpec } from "@ferrum2d/ferrum-web/starter-scenes";
import { RuntimeProfiler } from "@ferrum2d/ferrum-web/quality";
```

1.0부터 root aggregate import(`import ... from "@ferrum2d/ferrum-web"`)는 없다. package exports가 막으므로
목적별 subpath만 쓴다. root에서만 가져올 수 있던 이름은 모두 해당 subpath에서 export한다.
`pnpm validate:public-api-surface`가 저장소의 consumer 코드에서 root import와 문서에 없는 경로를 막는다.

1.0 compatibility 약속은 `stable` subpath(`core`, `authoring`, `quality`, `starter-scenes`)에 적용한다.
`labs`는 `preview`이며 1.x 안에서도 바뀔 수 있다. 생성된 게임이 그대로 쓰는 create-game·agents 템플릿은 manifest의
`stableOnlyImportRoots`로 stable subpath만 import하게 검사한다. 예제는 preview 기능을 보여 줄 때 `labs`를 쓴다. 예전 deprecation 표시는 1.0에서 정리했다([이전 안내](public-api/migration-guide.md)).

consumer는 다음 경로를 import하지 않는다.

| 금지 경로 | 이유 |
| --- | --- |
| `@ferrum2d/ferrum-web/dist/*` | build artifact이며 export contract가 아니다. |
| `@ferrum2d/ferrum-web/pkg/*` | generated wasm-bindgen files 위치다. |
| `@ferrum2d/ferrum-web/src/*` | package 내부 source path다. |
| `packages/ferrum-web/src/*` | monorepo 내부 개발 경로다. |
| generated wasm-bindgen files | Rust/Wasm bridge 구현 detail이다. |

내부 경로가 필요해 보이면 public API가 부족하다는 신호로 보고, 새 public facade나
기존 facade 승격을 검토한다.

## 지원 수준

| Tier | 의미 | 변경 정책 |
| --- | --- | --- |
| stable | 1.0 제품 계약 | 1.x 안에서는 더하는 변경만 한다. 제거나 의미 변경은 다음 major에서 하며 release note와 migration을 요구한다. |
| preview | 1.x compatibility 약속 밖 | 1.x 안에서도 바뀔 수 있다. public 문서, manifest, smoke를 함께 갱신한다. |
| compatibility | 1.0에는 없음 | 1.0 전의 root aggregate가 쓰던 tier다. manifest 검사는 이 값을 계속 허용한다. |

deprecation은 removal보다 먼저 문서화한다. stable API를 제거하거나 semantic을 바꿀 때는 먼저 deprecation을
적고 다음 major에서 지운다. release note의 Breaking Changes에 migration을 적는다.

preview API를 바꿀 때도 `public-api-surface.json`, 이 문서, package consumer smoke를 함께 갱신한다.
internal API는 consumer import 대상이 아니므로 package export에 추가하지 않는다.

## Public Import Allowlist

| Import path | Tier | Source | Reference |
| --- | --- | --- | --- |
| `@ferrum2d/ferrum-web/core` | stable | `packages/ferrum-web/src/core.ts` | [Core Runtime](public-api/core.md) |
| `@ferrum2d/ferrum-web/authoring` | stable | `packages/ferrum-web/src/authoring.ts` | [Authoring](public-api/authoring.md) |
| `@ferrum2d/ferrum-web/starter-scenes` | stable | `packages/ferrum-web/src/starter-scenes.ts` | [Starter Scenes](public-api/starter-scenes.md) |
| `@ferrum2d/ferrum-web/labs` | preview | `packages/ferrum-web/src/labs.ts` | [Labs](public-api/labs.md) |
| `@ferrum2d/ferrum-web/quality` | stable | `packages/ferrum-web/src/quality.ts` | [Quality](public-api/quality.md) |

Spatial `fog.height`의 공개 설정 타입 `SpatialHeightFogSpec`은 core/authoring에서 제공합니다.
기본값·거리 구간·저장 호환성은 [높이 안개 계약](data-scene-spatial.md#선택형-높이-안개)을 따릅니다.

Spatial `lightShafts`의 공개 설정 타입 `SpatialLightShaftSpec`도 core/authoring에서 제공합니다.
필수 태양 그림자 설정·품질 상한·저장 호환성은 [빛줄기 계약](data-scene-spatial.md#선택형-태양광-빛줄기)을 따릅니다.

Spatial `lighting.probes`의 공개 설정 타입 `SpatialLightProbeSpec`도 core/authoring에서 제공합니다.
[지역별 간접광 계약](data-scene-spatial.md#지역별-간접광-프로브)의 개수·보간·저장 호환성을 따릅니다.

## Reference Map

| 문서 | 목적 |
| --- | --- |
| [Core Runtime](public-api/core.md) | runtime 생성, `FerrumEngine`, renderer, GPU 자원 통계, 색 공간 관리, WebGL2 RenderTexture, input, asset, physics, snapshot, buffer decoder |
| [Authoring](public-api/authoring.md) | scene composition, 선언형 변수, Data Scene runtime helper, Placement Viewer, behavior/FSM/physics authoring facade |
| [Starter Scenes](public-api/starter-scenes.md) | official starter scene, Shooter Game Spec, runtime scene mutation helper |
| [Labs](public-api/labs.md) | WebGPU, sprite material, particle/VFX, texture atlas, PixelMaskTerrain, HD-2D helper |
| [Quality](public-api/quality.md) | profiler, diagnostics, replay, screenshot capture, debug gizmo, report helper |
| [Migration Guide](public-api/migration-guide.md) | root aggregate/internal path import를 목적별 public subpath로 이전하는 절차 |
| [Runtime Extensibility](runtime-extensibility.md) | projectile/weapon/prefab/reaction/effect event의 제품 기준 설명 |
| [Native 게임 파일](public-api/native-game-files.md) | Native·SDK 자원 저장, 새 Engine 준비·교체, platform adapter와 한도 |
| [저장과 문서 형식의 버전](public-api/format-versions.md) | 씬 문서·세이브·patch 형식마다 1.x가 읽는 버전, 버전을 올리는 기준, 새 버전 거절 |
| [Data Scene Authoring](data-scene-authoring.md) | generic data scene 최소 authoring envelope |
| [Data Scene 표현 확장](data-scene-presentation.md) | 캐릭터별 atlas 클립, 지면 투영, 태양 방향광과 native 그림자 |
| [Physics Spec](physics-spec.md) | physics authoring, solver, query, snapshot/replay 계약 |
| [좌표계와 2D 기하 변환](coordinate-system.md) | world 축, 단위, anchor와 public point/collider transform 계약 |

## Public API 경계

Rust core는 게임 상태, entity storage, collision, physics, scene rule, render command
생성을 소유한다. TypeScript layer는 browser API, renderer, input, audio, asset loading,
Wasm loading, 낮은 빈도 authoring facade를 소유한다.

`rotatePoint2D(...)`, `bodyLocalToWorld2D(...)`,
`writePhysicsColliderWorldReferencePoints(...)` 같은 기하 변환 helper는 Rust simulation
state를 복제하지 않는 순수 TypeScript 계산이다. Rust collider query/debug 계산과 같은
canonical vector를 양쪽 테스트에서 검증하며, Wasm 호출이나 공유 ABI를 추가하지 않는다.
정확한 회전·offset 규칙은 [좌표계와 2D 기하 변환](coordinate-system.md)을 따른다.

월드 공간 비트맵 텍스트도 이 경계를 따른다. `BitmapFontPolicySpec`의 image/data
asset은 TypeScript가 로드·검증하고, glyph/kerning metadata는 한 번의 bulk typed-array
호출로 Rust에 등록한다. `setWorldText(...)`는 텍스트가 실제로 바뀔 때만 문자열을
전달하며 Rust가 glyph sprite cache, camera transform, viewport culling, render/HD-2D
정렬을 소유한다. 기존 DOM HUD/localization overlay는 화면 고정 UI 경로로 유지한다.

동적 debug primitive는 `DebugGizmoLineBufferWriter`가 기존 Rust physics debug line
buffer에 line/polyline/arrow/circle을 append하고 `physicsDebugLineComposer`가 같은 frame의
renderer 입력으로 돌려주는 방식이다. 이 helper는 기존 8-float ABI와 WebGL2/WebGPU
renderer pass를 공유하며 debug line이 비활성화된 frame에서는 호출되지 않는다.

핫패스에서 entity별 JS/Wasm 왕복 호출을 추가하지 않는다. frame output은 render,
audio, gameplay, effect, physics debug 같은 bulk buffer나 telemetry로 전달한다.
`createEngine(...)` 저수준 경로에서 bulk buffer 필드를 읽을 때는 Rust가 제공한
layout으로 생성되는 `RenderCommandAccessor`와 `BuiltInShooterStateAccessor`를
사용한다. consumer가 `#[repr(C)]` 필드 offset이나 snapshot array index를 직접
하드코딩하지 않는다.

raw Wasm setter와 generated wasm-bindgen files는 public API가 아니다. consumer는
`FerrumEngine`, authoring resolver, package subpath export를 통해서만 엔진 상태를
변경한다.

개발 소스의 `FerrumUnifiedPhysicsApi`, `UnifiedPhysicsOptions`, `UnifiedPhysicsBodyStateBufferView`,
`UNIFIED_PHYSICS_STATE_LAYOUT`는 `@ferrum2d/ferrum-web/core`에서 제공한다(root entrypoint는 통합 물리 타입을 export하지 않는다). 월드 설정과 native 상태/속도 batch를 연결하며,
`FerrumUnifiedPhysicsControlApi`, `UnifiedPhysicsBodySettings`, `UnifiedPhysicsMassProperties`는 실행 중
물체 설정·질량과 collider 추가/교체/삭제를 제공한다. imported component 소유권과 native controller 제한을 유지한다.
`FerrumUnifiedPhysicsJointApi`와 `UNIFIED_PHYSICS_JOINT_LAYOUT`은 13종 관절 생성/수정/삭제와
일괄 상태·파손/삭제 이벤트를 제공한다. typed joint handle/options/kind/motor/spring/buffer도 core에서 export한다.
기본 backend는 평면 native world이며 저장은 native 게임 파일이 맡는다. 범주별 최종 수용 검증은 남아 있다. [현재 연결 범위](public-api/core.md#통합-3d-물리-연결-개발-중인-명시적-선택-경로)를 따른다.
`FerrumUnifiedPhysicsCollisionApi`/`UnifiedPhysicsCollisionBufferView`/`UNIFIED_PHYSICS_COLLISION_LAYOUT`은
콜라이더 단위 접촉·센서 enter/exit와 전체 active snapshot을 연결한다. entity 없는 지형과 삭제 세대를
보존하며, 이벤트 큐 넘침은 native/consumer 누락 수를 각각 제공한다.
`UnifiedPhysicsBodyOptions`/`UnifiedPhysicsShape`의 명시적 공간 생성과
`UnifiedPhysicsCharacterOptions`/`UNIFIED_PHYSICS_CHARACTER_LAYOUT`의 controller 입력·상태도 `@ferrum2d/ferrum-web/core`에서 제공한다.
`UNIFIED_PHYSICS_CHARACTER_SUPPORT_LAYOUT`은 공간 캐릭터의 발 높이, 지지면 종류, 층 번호와 지지면 높이의 일괄 조회 결과를 정의한다.
`encodeUnifiedPhysicsCharacter`는 캐릭터 설정을 설정 때와 같은 기본값으로 한도 변경용 11칸 행으로 바꾼다.
`FerrumUnifiedPhysicsCommandApi`는 pose/kinematic target·force/torque·impulse·clear·sleep/wake의 일괄 제어를 제공한다.
`createUnifiedPhysicsQueryBatch`/`FerrumUnifiedPhysicsQueryApi`는 공간 ray·point/convex overlap·sweep·nearest 조회와
19-word 결과/3-word summary를 제공한다. 핸들·필터·재사용 버퍼는 `UNIFIED_PHYSICS_QUERY_LAYOUT` 계약을 따른다.
`FerrumUnifiedPhysicsObservationApi`는 지형을 포함한 현재 접촉면, 마지막 tick 충격량, 현재 frame CCD 및
`UnifiedPhysicsDiagnostics`/`UnifiedPhysicsCounters`를 제공한다. `UNIFIED_PHYSICS_CONTACT_LAYOUT`,
`UNIFIED_PHYSICS_OBSERVATION_LAYOUT`, `UNIFIED_PHYSICS_COUNTER_LAYOUT`은 각 numeric ABI를 정의한다.
FrameState·Runtime debug/profiler에도 직접 측정한 native counters가 연결되며 legacy solver row 수를 추정하지 않는다.
Physics Spec JSON 및 Studio authoring 계약은 이 typed API 추가만으로 확장되지 않는다.

Built-in starter의 Scene Authoring 적용은 preview authoring facade인
`applyBuiltInSceneAuthoringDocument(...)`를 사용한다. 이 helper는 활성 Shooter/Platformer/Breakout
scene의 generation-safe handle에 위치와 Behavior Recipe를 저빈도로 적용하며 generic Data Scene spawn
경로와 분리된다. built-in visual/collider, 회전, scale, render layer를 조용히 무시하지 않고 명시적
diagnostic으로 거부한다. scene-owned player/paddle/ball의 수명을 깨뜨릴 수 있는 health/lifetime/
pickup-despawn/collision-despawn command도 mutation 전 거부한다.

개발 소스의 다층 전투 AI는 `DataSceneCombatNavigationSpec`(core/authoring)와
`FerrumEngine.supportsDataSceneCombatNavigation()`, `dataSceneCombatNavigationStats()`(core)를 제공한다.
공유 route·프레임 분할 검색은 `supportsDataSceneCombatNavigationScheduler()`와
`dataSceneCombatNavigationSchedulerStats()`/`DataSceneCombatNavigationSchedulerStats`(core)로 진단한다.
기존 navigation ABI와 설정은 유지하고 별도 scheduler v1을 추가한다.
`combatNavigation.movementPatterns: "all"`은 별도 `supportsDataSceneCombatMovement()`(core) 검사 뒤
SeekTarget/Accelerate의 공간 이동을 사용한다. 기존 v9 저장의 authoring·pose/높이·velocity를 재사용한다.
`FerrumEngine.supportsDataSceneCombatActions()`(core)는 melee/dash의 native input·timer 실행과
기존 v9 actor checkpoint 지원 여부를 검사한다. spawnPrefab은 아래 별도 기능 검사를 사용한다.
`DataSceneCombatChaseBinding`(core/authoring), `DataSceneCombatCrowdStats`(core)와
`FerrumEngine.supportsDataSceneSpawnPrefabs()`(core)는 독립 authored seed의 입력/타이머 생성과
codec v3 저장 기능을 검사한다. `DataSceneSpawnPrefabSpec`/`DataSceneSpawnPrefabBinding`과 v3 semantic
checkpoint 타입은 core/authoring에서 제공한다. [생성 actor 계약](data-scene-authoring.md#생성-actor-프리팹-개발-소스)을 따른다.
`supportsDataSceneCombatCrowd()`/`dataSceneCombatCrowdStats()`도 제공한다. crowd/정지 거리 문서는
별도 capability를 요구한다. 설정은 `gameplay.combatNavigation`이며 [Data Scene 전투 길찾기 계약](data-scene-authoring.md#다층-전투-ai-길찾기-개발-소스)을 따른다.

## API 변경 규칙

Public export를 추가, 삭제, rename하면 다음을 함께 확인한다.

1. `packages/ferrum-web/src/index.ts`
2. 목적별 subpath entrypoint
3. `docs/engine/public-api-surface.json`
4. 이 문서와 관련 reference 문서
5. README 또는 예제 import
6. `pnpm validate:public-api-surface`

Wasm bridge, runtime frame buffer, public type contract가 바뀌면 `pnpm build`와 관련
smoke도 같이 실행한다.

저장 파일이나 작성 문서의 형식을 바꾸면 [저장과 문서 형식의 버전](public-api/format-versions.md)의 기준으로
버전을 올릴지 정하고, 고정 fixture(`packages/ferrum-web/test/fixtures/formats/`)를 다시 만들지 않는다.

## 기본 사용 예시

```ts
import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import { resolveShooterGameSpec } from "@ferrum2d/ferrum-web/starter-scenes";

const runtime = await createFerrumRuntime({
  canvas,
  assets: { baseUrl: "/assets" },
});

const spec = resolveShooterGameSpec(gameSpecJson);
runtime.engine.setGameSpec(spec);
runtime.start();
```

`FerrumEngine.supportsDataSceneProjectileVisuals()`(core)는 탄환 atlas animation·화면 속도 방향 회전과
combat codec4 저장/복원을 지원하는 Wasm을 검사한다. `DataSceneProjectileAnimationSpec`과 v4 progress 타입은
core/authoring에서 제공하며 [탄환 표현 계약](data-scene-authoring.md#탄환-atlas-animation이동-방향-회전-개발-소스)을 따른다.
