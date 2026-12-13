# Public API Migration Guide

이 문서는 기존 consumer 코드가 `@ferrum2d/ferrum-web` root aggregate import(1.0에서 제거)나 내부
경로 import를 사용하고 있을 때, 목적별 public subpath로 옮기는 절차를 정리한다.
정확한 public contract는 [Public API](../public-api.md)와
[Public API surface manifest](../public-api-surface.json)를 기준으로 한다.

## 마이그레이션 대상

다음 import는 새 consumer 코드에서 사용하지 않는다.

| 기존 import | 상태 | 이동 방향 |
| --- | --- | --- |
| `@ferrum2d/ferrum-web` | 1.0에서 제거 | 목적별 subpath로 분리 |
| `@ferrum2d/ferrum-web/dist/*` | 내부 build artifact | public subpath에서 export되는 facade 사용 |
| `@ferrum2d/ferrum-web/pkg/*` | generated wasm-bindgen artifact | `createFerrumRuntime(...)` 또는 `createEngine(...)`가 Wasm loading을 담당 |
| `@ferrum2d/ferrum-web/src/*` | package 내부 source path | public subpath에서 export되는 facade 사용 |
| `packages/ferrum-web/src/*` | monorepo 내부 개발 경로 | package import로 교체 |

1.0의 package exports에는 root가 없어 root import는 `ERR_PACKAGE_PATH_NOT_EXPORTED`로 실패한다.
root에서만 가져올 수 있던 이름(예: `FerrumRuntimeDataScene`, Behavior Recipe spec 타입)은 1.0부터 해당 subpath에서 export한다.

## 1.0에서 지운 API

| 지운 API | 대신 쓰는 것 |
| --- | --- |
| `FrameState.renderCommands`, `CreateEngineOptions.includeDeprecatedRenderCommands` | `decodeRenderCommands(frame.renderCommandBuffer)`(core) |
| `CreateEngineOptions.useWorkerClock`, `createWorkerFrameClock`, `FrameClock` | 기본 RAF 기반 `GameLoop`. worker clock은 늘 꺼져 있었다. |

`generateTextureAtlasLayout`과 atlas 입력 타입, `AssetLoader.invalidateJsonCache`는 폐기 표시를 풀었다.
atlas helper는 labs preview이고, `invalidateJsonCache`는 주입한 JSON cache와 짝을 이루는 API다.

## Custom Renderer 계약 이전

`FerrumRuntimeRenderer`는 WebGL2/WebGPU 클래스의 private 상태를 포함하지 않는 구조적 계약으로 바뀌었다.
기본 `createFerrumRuntime({ canvas })` 호출과 생성 renderer의 동작은 동일하다.
custom renderer/test double은 필요한 공개 method를 구현하고 `as unknown as FerrumRuntimeRenderer` 단언을 제거할 수 있다.

`runtime.renderer`는 범용 포트이므로 `prepareSpatialModels`, 픽셀 마스크 texture 생성/갱신,
`renderPhysicsDebugLines`, zoom/ground projection 같은 선택 기능을 호출하기 전에 지원 여부를 확인한다.
ID 기반 `loadTexture(id, url, options)`의 결과는 opaque `unknown`이다.
URL-only overload나 raw GPU texture 타입, backend 전용 기능이 필요하면 구체 renderer 참조를 유지한다.

```ts
import { createFerrumRuntime, WebGL2Renderer } from "@ferrum2d/ferrum-web/core";

const renderer = new WebGL2Renderer(canvas);
const runtime = await createFerrumRuntime({ canvas, renderer });
const texture = await renderer.loadTexture("/assets/atlas.png");
// ... game use ...
runtime.destroy();
renderer.destroy(); // Injected resources remain caller-owned.
```

모델 준비는 `SpatialModelPreparer`, 픽셀 마스크 갱신은 `PixelMaskTerrainTextureTarget` 계약에 맞는
renderer/adapter를 해당 authoring/runtime helper에 명시적으로 전달한다.
Rust simulation, render command ABI, 기본 WebGL2/WebGPU 선택 경로는 바뀌지 않는다.

## Entry Point 선택

| 새 import path | 주 용도 | Reference |
| --- | --- | --- |
| `@ferrum2d/ferrum-web/core` | runtime 생성, renderer/input/audio/asset, Physics Spec/API, snapshot, Wasm buffer decoder | [Core Runtime](core.md) |
| `@ferrum2d/ferrum-web/authoring` | Scene Composition, Data Scene, Placement Viewer, Behavior Recipe, FSM, gameplay/physics authoring helper | [Authoring](authoring.md) |
| `@ferrum2d/ferrum-web/starter-scenes` | Shooter Game Spec, starter input profile, Tiled/LDtk/Aseprite importer, starter scene helper | [Starter Scenes](starter-scenes.md) |
| `@ferrum2d/ferrum-web/labs` | WebGPU, sprite material, lighting/atlas helper, VFX, PixelMaskTerrain, HD-2D helper | [Labs](labs.md) |
| `@ferrum2d/ferrum-web/quality` | profiler, diagnostics, replay, screenshot summary, debug gizmo, smoke/report helper | [Quality](quality.md) |

한 파일에서 여러 범위의 API를 쓰면 import를 여러 줄로 나눈다. subpath를 하나로
억지로 합치지 않는다.

## 기본 변환 예시

root aggregate import를 쓰던 코드는 다음처럼 목적별 import로 나눈다.

```ts
// 1.0 전: import { createFerrumRuntime, resolveSceneCompositionSpec, resolveShooterGameSpec, RuntimeProfiler } from "@ferrum2d/ferrum-web";
```

```ts
import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import { resolveSceneCompositionSpec } from "@ferrum2d/ferrum-web/authoring";
import { resolveShooterGameSpec } from "@ferrum2d/ferrum-web/starter-scenes";
import { RuntimeProfiler } from "@ferrum2d/ferrum-web/quality";
```

내부 build artifact나 source path를 직접 import하던 코드는 public facade로 옮긴다.

```ts
import { resolveSceneCompositionSpec } from "@ferrum2d/ferrum-web/dist/sceneComposition.js";
import initFerrumCore from "@ferrum2d/ferrum-web/pkg/ferrum_core.js";
```

```ts
import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import { resolveSceneCompositionSpec } from "@ferrum2d/ferrum-web/authoring";
```

Wasm 초기화는 generated `pkg/*`를 직접 호출하지 않고 runtime 생성 경로에 맡긴다.
raw Wasm API가 필요해 보이면 public API가 부족하다는 신호로 보고 facade 승격을
검토한다.

## 대표 Symbol 매핑

| Symbol 범위 | 새 import path |
| --- | --- |
| `createFerrumRuntime`, `createEngine`, `createRenderer` | `@ferrum2d/ferrum-web/core` |
| `WebGL2Renderer`, `AudioManager`, `AssetLoader`, `InputManager`, `BrowserPlatformHost` | `@ferrum2d/ferrum-web/core` |
| `resolvePhysicsSpec`, `createRigidBody`, `createCollider`, `createJoint`, `captureGameStateSnapshot` | `@ferrum2d/ferrum-web/core` |
| `decodeRenderCommands`, `decodeGameplayEvents`, `decodePhysicsDebugLines`, `decodePhysicsQueryHits` | `@ferrum2d/ferrum-web/core` |
| `resolveSceneAuthoringDocument`, `resolveSceneCompositionSpec`, `resolveDataSceneComponentsSpec` | `@ferrum2d/ferrum-web/authoring` |
| `createDataSceneRuntimeTarget`, `createSceneInstanceHandleRegistry` | `@ferrum2d/ferrum-web/authoring` |
| `createScenePlacementViewer`, `createScenePlacementViewport`, `createScenePlacementPatchStore` | `@ferrum2d/ferrum-web/authoring` |
| `mergeScenePlacementPatch`, `saveScenePlacementPatch`, `previewScenePlacementBindingMigration` | `@ferrum2d/ferrum-web/authoring` |
| `resolveBehaviorRecipeDocument`, `resolveBehaviorStateMachineDocument`, `compileWeaponProfiles`, `projectile`, `weapon` | `@ferrum2d/ferrum-web/authoring` |
| `resolveShooterGameSpec`, `applyShooterGameSpec`, `createShooterContentRuntimeOptions` | `@ferrum2d/ferrum-web/starter-scenes` |
| `TOPDOWN_SHOOTER_INPUT_ACTION_PROFILE`, `PLATFORMER_INPUT_ACTION_PROFILE`, `BREAKOUT_INPUT_ACTION_PROFILE` | `@ferrum2d/ferrum-web/starter-scenes` |
| `importTiledGameSpec`, `importLDtkGameSpec`, `importAsepriteAtlasFrames` | `@ferrum2d/ferrum-web/starter-scenes` |
| `WebGPURenderer`, `resolveSpriteMaterialPreset`, `ParticleVfxEmitter` | `@ferrum2d/ferrum-web/labs` |
| `packTextureAtlas`, `normalizeLightingScene`, `createPixelMaskTerrain` | `@ferrum2d/ferrum-web/labs` |
| `RuntimeProfiler`, `evaluateRuntimeProfilerBudget`, `diagnosticReport` | `@ferrum2d/ferrum-web/quality` |
| `createGameplayReplayRun`, `createPhysicsReplayWorkerClient`, `resolveScreenshotCaptureSpec`, `buildDebugGizmoLines` | `@ferrum2d/ferrum-web/quality` |

이 표는 자주 쓰는 이름의 빠른 안내다. 전체 export와 지원 수준은
[Public API](../public-api.md)의 allowlist와 각 reference 문서를 확인한다.

## Consumer Project 절차

1. 기존 import를 찾는다.

```bash
rg "@ferrum2d/ferrum-web($|/(dist|pkg|src)|['\"])" src scripts tests
```

2. root aggregate import를 symbol 범위별로 분리한다.
3. `dist/*`, `pkg/*`, `src/*` import를 public facade로 교체한다.
4. type-only import도 같은 subpath 정책을 적용한다.
5. consumer project 검증을 실행한다.

```bash
npm run build
npm run ferrum:report
npm run ferrum:validate
npm run ferrum:smoke
```

`ferrum:report`가 `rootAggregateImports: 0`, `internalImports: 0`을 보고하면
package import 경계는 통과한 것이다.

## Ferrum2D 저장소 절차

공식 예제나 create-game template import를 바꾸는 경우 다음을 실행한다.

```bash
pnpm validate:public-api-surface
pnpm smoke:create-game-template-reports
pnpm package:consumer-smoke -- --templates minimal --artifact-dir artifacts/consumer-smoke
pnpm validate:consumer-smoke-report -- --report artifacts/consumer-smoke/consumer-smoke-report.json --artifact-dir artifacts/consumer-smoke --expect-status passed
```

package release 후보나 generated consumer surface 전체를 확인해야 하면
`pnpm package:consumer-smoke`를 full matrix로 실행한다. smoke 기준은
[Smoke Check](../../development/quality/smoke-check.md)를 따른다.

## 문제 해결

| 증상 | 의미 | 조치 |
| --- | --- | --- |
| `ERR_PACKAGE_PATH_NOT_EXPORTED` | package `exports`에 없는 내부 경로를 import했다. | public subpath로 옮기거나 facade 승격을 검토한다. |
| `Module has no exported member` | symbol이 선택한 subpath에 없다. | 위 매핑과 reference 문서를 보고 올바른 subpath로 옮긴다. |
| `rootAggregateImports`가 0이 아니다. | 1.0에서 지운 root aggregate import가 남아 있다. | 목적별 subpath로 분리한다. |
| `internalImports`가 0이 아니다. | `dist/*`, `pkg/*`, `src/*` 같은 내부 경로가 남아 있다. | package public API만 사용하도록 교체한다. |
| raw Wasm 함수가 필요하다. | 현재 public facade가 부족할 수 있다. | Rust/Wasm ABI를 직접 노출하지 말고 `core` 또는 `authoring` facade 추가를 검토한다. |

## 호환 정책

1.0의 stable subpath(`core`, `authoring`, `quality`, `starter-scenes`)는 1.x 안에서 더하는 변경만 한다. stable API의 제거나
의미 변경은 deprecation을 먼저 적고 다음 major에서 하며 release note와 migration을 요구한다. `labs`는 preview로
1.x 안에서도 바뀔 수 있지만 `public-api-surface.json`, reference 문서, consumer smoke를 함께 갱신해야 한다.


## Rust 소유 상태 helper

`QuestLog`/`DialogueSession`/`PixelMaskTerrain`을 엔진보다 먼저 생성했다면 이제
`await initializeFerrumWasm()`(`/core`)을 먼저 호출한다. Node host는 Wasm bytes를 전달한다.
진행 상태는 Rust에 있으며 mutable TS fallback은 제공하지 않는다. 대화·퀘스트 JSON snapshot v1은 유지한다.
`PixelMaskTerrain.data`에 직접 쓰던 코드는 `setPixel`/`carveRect`/`carveCircle`로 바꾼다.
`data`/`solidData()`는 복사본이고 `version`은 조회 전용이다. 독립 helper의 소유자는 `destroy()`로 해제한다.
