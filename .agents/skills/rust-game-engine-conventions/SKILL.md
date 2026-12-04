---
name: rust-game-engine-conventions
description: Use when changing or reviewing Ferrum2D's Rust engine in crates/ferrum-core, including its Wasm exports and persistence. Excludes vendored crate internals and the Studio desktop crate.
---

# Ferrum2D Rust core

## Work from the repository root

The engine builds as one `cdylib` / `rlib` crate. The repository root has no Cargo
manifest. Pass the Core manifest to Core Cargo commands. The desktop shell has its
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
  introducing a general ECS or system scheduler. A new component store also needs
  its slot reset, persisted field, snapshot field and admission entry.
  [World](../../../crates/ferrum-core/src/world.rs) · [Entity](../../../crates/ferrum-core/src/entity.rs) ·
  [Slot lifecycle](../../../crates/ferrum-core/src/world/entity_lifecycle.rs) ·
  [Slot reset](../../../crates/ferrum-core/src/world/component_storage.rs) · [Persisted fields](../../../crates/ferrum-core/src/world/persistence.rs) ·
  [Snapshot](../../../crates/ferrum-core/src/world/snapshot.rs) · [Admission](../../../crates/ferrum-core/src/world/persistence_admission.rs)
- Accept the per-frame delta in seconds from the SDK; Core keeps the cumulative
  time. Fixed stepping uses the accumulator and substep cap in
  `FixedTimestep::advance`. Scene pause goes through the active scene state's
  `freezes_simulation()`; only tests set `FixedTimestep`'s pause flag. Without
  fixed stepping, native physics splits the frame in the variable clock. Keep
  `std::time::Instant` in native timing tests.
  [SDK clock](../../../packages/ferrum-web/src/gameLoop.ts) · [Frame entry](../../../crates/ferrum-core/src/engine/runtime.rs) ·
  [Fixed timestep](../../../crates/ferrum-core/src/physics/fixed_timestep.rs) ·
  [Variable clock](../../../crates/ferrum-core/src/engine/unified_physics/variable_clock.rs) ·
  [Timing test](../../../crates/ferrum-core/src/physics3d/character_crowd_benchmark_tests.rs)
- Keep checkpoint errors typed inside Core. The Wasm capture export returns
  `Option<EngineRuntimeCheckpoint>` and restore returns a boolean. An in-memory
  checkpoint belongs to its originating Engine, even within the same build.
  Checked frame and manual-step exports return `Result<(), String>` so the Rust
  borrow ends before wasm-bindgen raises the JS exception. Keep the existing void
  entries for older SDK fallback. A product physics tick runs to completion once
  admitted, so put a new failable stage in the pre-tick checks.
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
- Treat file and checkpoint input as untrusted. Decode and admit a whole candidate,
  including references and logical work, before swapping it for live state.
  Nested decodes share the outer limits and usage. Charge the decode budget, reserve
  input-sized storage through `checkpoint_decode::reserve` and convert a failed
  `try_reserve` with `allocation_error`. The decoder keeps quota exhaustion apart
  from allocation failure; the checkpoint codec maps both to
  `RuntimeCheckpointError::Capacity`.
  [Candidate swap](../../../crates/ferrum-core/src/engine/runtime_checkpoint.rs) ·
  [Root admission](../../../crates/ferrum-core/src/engine/file_root_admission.rs) ·
  [Decode accounting](../../../crates/ferrum-core/src/checkpoint_decode.rs) · [Collection codecs](../../../crates/ferrum-core/src/checkpoint_codec.rs)
- When stored fields change, bump the codec `VERSION`; other versions are rejected.
  Persist live types through private `#[serde(remote)]` schemas instead of
  implementing `Deserialize` on them, and rebuild transient workspaces instead of
  saving them. [Save format rules](../../../docs/development/architecture/physics-engine.md#저장-형식과-버전) ·
  [Codec header](../../../crates/ferrum-core/src/checkpoint_codec.rs)

## Check build identity before changing a dependency or save format

- `build.rs` hashes sorted portable paths and file contents for production Rust
  under Core and the three vendor source trees. Other inputs include the Core
  manifest, lockfile and build script, vendor manifests and provenance records,
  and libm's build/configure scripts. Target triple, pointer width and endianness
  also contribute. It emits a `u64 BUILD` into `OUT_DIR/checkpoint_build.rs`.
  Engine checkpoints, physics snapshots and native game files carry it and reject
  other builds. Any byte change to these inputs changes it, including a lockfile
  update or a comment in production Rust.
  [Fingerprint collector](../../../crates/ferrum-core/build.rs) · [Header check](../../../crates/ferrum-core/src/checkpoint_codec.rs) ·
  [Physics snapshot](../../../crates/ferrum-core/src/physics3d/snapshot.rs) · [Game file](../../../crates/ferrum-core/src/engine/file_candidate.rs) ·
  [Dependency policy](../../../AGENTS.md#working-rules)
- `scripts/package/native-wasm-source-identity.mjs` mirrors these inputs and the
  exception list; package checks use it to reject a stale Wasm. Update the mirror
  and its golden test value when `build.rs` inputs change. After a dependency or
  vendor patch change, regenerate `packages/ferrum-web/THIRD_PARTY_NOTICES.txt` with
  `node scripts/package/wasm-license-notices.mjs`; `pnpm package:check:ferrum-web`
  rejects a stale notice file.
  [Source identity mirror](../../../scripts/package/native-wasm-source-identity.mjs) ·
  [Package checks](../../../scripts/package/check-package-files.mjs)
- Put test-only modules behind `#[cfg(test)]` in `tests.rs`, `*_tests.rs` or their
  module directories. The collector excludes these names with a documented
  upstream production exception. Run `node --test tests/smoke/native-wasm-source-identity.test.mjs`
  to check excluded modules against their declarations. An inline test in a
  production file still changes the fingerprint when edited.
  [Naming rule](../../../crates/ferrum-core/build.rs) · [Identity tests](../../../tests/smoke/native-wasm-source-identity.test.mjs)
- Leave Rapier, Parry and libm out of routine formatting and cleanup. For an
  intentional vendor patch, put the Ferrum2D notice on the first line of each
  modified file and record files and reasons in that crate's `FERRUM-PATCHES.md`.
  When upgrading upstream, diff against `UPSTREAM.json`, update provenance and run
  the vendor checks the policy lists.
  [Vendor policy](../../../docs/development/architecture/physics-engine.md#vendor-수정-정책) ·
  [Formatter configuration](../../../crates/ferrum-core/vendor/rustfmt.toml) ·
  [Rapier](../../../crates/ferrum-core/vendor/rapier3d/FERRUM-PATCHES.md) ·
  [Parry](../../../crates/ferrum-core/vendor/parry3d/FERRUM-PATCHES.md) · [libm](../../../crates/ferrum-core/vendor/libm/FERRUM-PATCHES.md)
