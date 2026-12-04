---
name: rust-game-engine-conventions
description: Use when changing or reviewing Ferrum2D's Rust engine in crates/ferrum-core, including its Wasm exports and persistence. Excludes vendored crate internals and the Studio desktop crate.
---

# Ferrum2D Rust core

## Work from the repository root

The engine builds as one `cdylib` / `rlib` crate. The repository root has no Cargo
manifest. Use the Core manifest for each Cargo command. The desktop shell has its
own manifest and CI job. [Core manifest](../../../crates/ferrum-core/Cargo.toml) ·
[Desktop manifest](../../../apps/studio-desktop/src-tauri/Cargo.toml) · [CI](../../../.github/workflows/ci.yml)

```sh
cargo fmt --manifest-path crates/ferrum-core/Cargo.toml --all -- --check
cargo clippy --manifest-path crates/ferrum-core/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path crates/ferrum-core/Cargo.toml
```

Choose `pnpm test:rust-wasi` for Rust-only WASI coverage and `pnpm build:wasm` for
the browser SDK's Wasm artifact. [WASI runner](../../../scripts/validate/run-native-wasi-tests.mjs) ·
[Web build](../../../scripts/build/build-wasm.mjs) · [Required checks](../../../AGENTS.md#required-checks)

## Change simulation state

- Use the existing `World` component stores and update methods. Transforms and sprites
  are optional entries indexed by entity slot. The free list and generation check
  allow a slot to be reused without reviving its old handle. Pass both `u32` fields
  of `Entity` across operations that retain identity. Extend this model without
  introducing a general ECS or scheduler.
  [World](../../../crates/ferrum-core/src/world.rs) · [Entity](../../../crates/ferrum-core/src/entity.rs) ·
  [Slot lifecycle](../../../crates/ferrum-core/src/world/entity_lifecycle.rs)
- Accept elapsed seconds from the SDK. For fixed stepping, use the accumulator,
  pause state and substep calculation in `FixedTimestep::advance`. Keep
  `std::time::Instant` in native timing tests.
  [SDK clock](../../../packages/ferrum-web/src/gameLoop.ts) · [Frame entry](../../../crates/ferrum-core/src/engine/runtime.rs) ·
  [Fixed timestep](../../../crates/ferrum-core/src/physics/fixed_timestep.rs) · [Timing test](../../../crates/ferrum-core/src/physics3d/character_crowd_benchmark_tests.rs)
- Keep checkpoint errors typed inside Core. The Wasm capture export returns
  `Option<EngineRuntimeCheckpoint>` and restore returns a boolean. An in-memory
  checkpoint belongs to its originating Engine, even within the same build.
  Checked frame and manual-step exports return `Result<(), String>` so the Rust
  borrow ends before wasm-bindgen raises the JS exception.
  [Checkpoint errors](../../../crates/ferrum-core/src/engine/runtime_checkpoint.rs) ·
  [Wasm entries](../../../crates/ferrum-core/src/engine/runtime.rs) · [Checked entry contract](../../../docs/development/architecture/architecture.md#프레임-순서)
- Keep browser APIs on the platform side. Core has no direct `web-sys` or `js-sys`
  dependency. For renderer ownership and shared structs, follow the
  [Wasm boundary rules](../../../AGENTS.md#wasm-boundary-rules) and [Core manifest](../../../crates/ferrum-core/Cargo.toml).

## Preserve deterministic state and bound decoding

- Prefer `BTreeMap` for ordered keys. If runtime lookup uses a `HashMap`, serialize
  in canonical key order as in `checkpoint_codec::map`. Preserve Rapier's
  `enhanced-determinism` feature.
  [Quest indexes](../../../crates/ferrum-core/src/dialogue_quest.rs) ·
  [Map codec](../../../crates/ferrum-core/src/checkpoint_codec.rs) · [Rapier features](../../../crates/ferrum-core/Cargo.toml)
- Treat file and checkpoint input as untrusted. Admit references and logical work
  before replacing live state. Nested decodes share the outer limits and usage.
  Check size arithmetic, charge the decode budget and use `try_reserve` or
  `try_reserve_exact` for input-sized storage. The decoder distinguishes quota
  exhaustion from allocation failure internally. The checkpoint codec maps both
  to `RuntimeCheckpointError::Capacity`.
  [Root admission](../../../crates/ferrum-core/src/engine/file_root_admission.rs) ·
  [Decode accounting](../../../crates/ferrum-core/src/checkpoint_decode.rs) · [Collection codecs](../../../crates/ferrum-core/src/checkpoint_codec.rs)

## Check build identity before changing a dependency or save format

- `build.rs` hashes sorted portable paths and file contents for production Rust
  under Core and the three vendor source trees. Other inputs include the Core
  manifest, lockfile and build script, vendor manifests and provenance records,
  and libm's build/configure scripts. Target triple, pointer width and endianness
  also contribute. It emits a `u64 BUILD` into `OUT_DIR/checkpoint_build.rs` for
  the same-build checkpoint check. Even a manifest-only dependency edit changes it.
  [Fingerprint collector](../../../crates/ferrum-core/build.rs) · [Header check](../../../crates/ferrum-core/src/checkpoint_codec.rs) ·
  [Dependency policy](../../../AGENTS.md#working-rules)
- Put test-only modules behind `#[cfg(test)]` in `tests.rs`, `*_tests.rs` or their
  module directories. The collector excludes these names with a documented
  upstream production exception. Run `node --test tests/smoke/native-wasm-source-identity.test.mjs`
  to check excluded modules against their declarations. An inline test in a
  production file still changes the fingerprint when edited.
  [Naming rule](../../../crates/ferrum-core/build.rs) · [Identity tests](../../../tests/smoke/native-wasm-source-identity.test.mjs)
- Leave Rapier, Parry and libm out of routine formatting and cleanup. For an
  intentional vendor patch, record changed files and reasons in that crate's
  `FERRUM-PATCHES.md`. Compare against the original hashes in `UPSTREAM.json` and
  update provenance when the upstream source changes.
  [Vendor policy](../../../docs/development/architecture/physics-engine.md#vendor-수정-정책) ·
  [Formatter configuration](../../../crates/ferrum-core/vendor/rustfmt.toml) ·
  [Rapier](../../../crates/ferrum-core/vendor/rapier3d/FERRUM-PATCHES.md) ·
  [Parry](../../../crates/ferrum-core/vendor/parry3d/FERRUM-PATCHES.md) · [libm](../../../crates/ferrum-core/vendor/libm/FERRUM-PATCHES.md)
