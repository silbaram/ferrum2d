---
name: web-game-engine-platform
description: Use when changing or reviewing the runtime or Wasm boundary in packages/ferrum-web, including frame dispatch, borrowed buffers and renderer capabilities. Excludes standalone Studio UI work.
---

# Ferrum2D web runtime

## Build the SDK from its entry points

- Keep consumer imports on the package exports. The root and subpaths such as
  `/core` and `/authoring` resolve to compiled entry points. Add a new subpath to
  the public surface manifest; `pnpm validate:public-api-surface` rejects deep
  imports of `dist`, `pkg` and `src`.
  [Exports and build](../../../packages/ferrum-web/package.json) · [Surface manifest](../../../docs/engine/public-api-surface.json)
- The SDK build regenerates the bindings factory and `src/nativeFileSdkBuild.ts`,
  runs `tsc` from `src` into `dist` with declarations, then fixes ESM extensions.
  Commit the regenerated `nativeFileSdkBuild.ts`; never hand-edit it or
  `pkg/ferrum_core_factory.*`. The factory generator fails closed when top-level
  wasm-bindgen exports change, so update its expected export list with a new
  export. Package checks reject a stale generated file.
  [Compiler settings](../../../packages/ferrum-web/tsconfig.json) ·
  [Factory generator](../../../scripts/build/generate-wasm-bindings-factory.mjs) ·
  [SDK build stamp](../../../scripts/build/generate-native-file-sdk-build.mjs) · [Package checks](../../../scripts/package/check-package-files.mjs)
- Run `pnpm build:wasm` when the Core artifact is missing or stale. It writes
  the web-target Wasm and bindings to `packages/ferrum-web/pkg` and generates the
  bindings factory. With a current `pkg`, `pnpm test:web` rebuilds the SDK's `dist`
  before running the SDK tests.
  [Wasm build](../../../scripts/build/build-wasm.mjs) · [SDK checks](../../../package.json)

## Check both ends of a buffer change

- Start at `SpriteRenderCommand`, its named field offsets and the exported byte
  and float counts. During bridge construction, `verifyWasmBridgeAbi` compares
  both counts with the TS stride. It reads offsets from Rust and rejects fractional,
  out-of-range or duplicate offsets. These checks alone cannot detect a permutation
  of valid fields. The Rust layout test pins their order. Only
  `RenderCommandAccessor` reads the Rust offsets; the WebGL2 and WebGPU instance
  attribute layouts, texture-id and flag scans and the sprite decoder use fixed
  positions. Update them when changing that test.
  [Rust command](../../../crates/ferrum-core/src/render_command.rs) · [Named offsets](../../../crates/ferrum-core/src/buffer_layout.rs) ·
  [Size exports](../../../crates/ferrum-core/src/lib.rs) · [Bridge startup](../../../packages/ferrum-web/src/wasmBridge.ts) ·
  [ABI checks](../../../packages/ferrum-web/src/wasmBridgeAbi.ts) · [Accessor](../../../packages/ferrum-web/src/bufferAccessors.ts) ·
  [WebGL2 layout](../../../packages/ferrum-web/src/spriteBatch.ts) · [WebGPU layout](../../../packages/ferrum-web/src/webgpuSpritePass.ts) ·
  [Sprite decoder](../../../packages/ferrum-web/src/renderCommandDecoder.ts)
- Extend optional per-sprite data through a sidecar with a checked version, stride
  and count, as with light masks. Spatial environment packets have a separate
  private version/length table shared by TS consumers and matched on the Rust side.
  [Light mask checks](../../../packages/ferrum-web/src/spriteLightMasks.ts) · [Spatial ABI](../../../packages/ferrum-web/src/spatialEnvironmentAbi.ts) ·
  [Native environment](../../../crates/ferrum-core/src/spatial_scene/environment.rs)
- Read variable-length views from the current pointer, length and `memory.buffer`.
  The frame telemetry cache is for fixed storage and checks buffer identity.
  Use an owned snapshot if another consumer can re-enter Wasm before the data is
  read. For audio, resolve the host methods before borrowing, then copy or decode
  and consume the queue before invoking the host.
  [Buffer views](../../../packages/ferrum-web/src/wasmBridgeBufferViews.ts) · [Frame snapshot](../../../packages/ferrum-web/src/frameBufferSnapshot.ts) ·
  [Audio drain](../../../packages/ferrum-web/src/engineFrameAudio.ts) · [Lifetime contract](../../../docs/development/architecture/architecture.md#wasm-경계와-버퍼-수명)

## Send input and dispatch the frame

- Keep per-frame Wasm calls constant in entity count; pass bulk data through
  buffers. The native boundary probe compares per-method call counts across entity
  counts. [Wasm boundary rules](../../../AGENTS.md#wasm-boundary-rules)
- Send one `set_input` call when the frame has an input snapshot and skip the call
  when it has none. Use the SDK action profile for host mappings. Native action
  bindings accept only the controls `createEngine` maps to codes.
  [Frame dispatch](../../../packages/ferrum-web/src/engineFramePipeline.ts) · [Input profiles](../../../packages/ferrum-web/src/inputProfile.ts) ·
  [SDK binding](../../../packages/ferrum-web/src/createEngine.ts) · [Native bindings](../../../crates/ferrum-core/src/engine/input_actions.rs)
- Dispatch one update via `update_frame_checked`, falling back to `update_frame`
  when the checked export is absent. After a Rust update failure, skip audio,
  render and `onFrame`. Check `isAlive` before work that follows a callback that
  can release the engine.
  [Frame order](../../../docs/development/architecture/architecture.md#프레임-순서) · [Pipeline](../../../packages/ferrum-web/src/engineFramePipeline.ts)
- Before adding state to `QuestLog`, `DialogueSession` or `PixelMaskTerrain`, check
  the guard's contract for that facade. The first two keep readonly native
  handles; `PixelMaskTerrain` may clear its handle on destroy. The guard also
  checks the native type's `pkg` origin, mutable module state, statics, setters,
  inheritance and weak registries.
  [Language boundary guard](../../../scripts/validate/check-language-boundaries.mjs)

## Change a renderer or consumer

- Keep the WebGL2 sprite batch instanced. It uploads per-instance data for an
  indexed quad and issues one `drawElementsInstanced` per texture range in each
  material pass. Texture registration uses validated numeric IDs.
  [Sprite batch](../../../packages/ferrum-web/src/spriteBatch.ts) · [Texture manager](../../../packages/ferrum-web/src/textureManager.ts)
- Check optional renderer methods before using a capability. A missing
  `resourceStats` has no measurement. The renderer factory defaults to WebGL2. An explicit
  WebGPU request can fall back to WebGL2 before canvas commitment. For checks that
  require WebGPU, assert the active backend and observe fallback.
  [Renderer contract](../../../packages/ferrum-web/src/renderer.ts) · [Factory](../../../packages/ferrum-web/src/createRenderer.ts) ·
  [Backend assertion](../../../tests/smoke/webgpu-linear-browser-fixture.mjs)

## Select checks for the change

- For the facade guard use `pnpm test:language-boundaries` and
  `pnpm validate:language-boundaries`. After the SDK build above, run
  `pnpm smoke:language-boundaries` for dispatch, ABI and re-entry. The probe
  imports the compiled SDK and Wasm directly, including for TS-only edits.
  [Native probe](../../../tests/smoke/language-boundaries-native.mjs) · [Boundary checks](../../../docs/development/quality/smoke-check.md#rust-typescript-역할-경계-회귀) · [Scripts](../../../package.json)
- Use `pnpm smoke:runtime-budgets` to validate profile definitions and
  `pnpm validate:runtime-budget-product` to check their product integration.
  Read thresholds from the [budget profiles](../../../tests/smoke/runtime-budget-profiles.mjs).
  Register long browser checks for `pnpm smoke:browser-local` in the
  [local smoke list](../../../scripts/validate/browser-smoke-steps.json);
  `pnpm test:browser-smoke-node-checks` checks its entries. When moving a smoke
  between CI and that list, update the [product integration check](../../../scripts/validate/check-runtime-budget-productization.mjs).
  For review criteria and CI coverage see the [reviewer's smoke checklist](../ferrum-engine-reviewer/SKILL.md#browser-smoke-and-runtime-budgets).
