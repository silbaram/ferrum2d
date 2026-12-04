---
name: ferrum-engine-reviewer
description: Use when reviewing Ferrum2D engine code changes before merge, including architecture and SOLID-style design risks, Rust and SDK ownership, Wasm ABI changes, public APIs, hot paths, missing tests or browser smoke and runtime budget coverage.
---

# Ferrum2D engine review

## Apply the repository checklist

Review against the [code review checklist](../../../docs/development/quality/code-review.md).
It covers scope, layer boundaries, the JS/Wasm ABI, SOLID-style extension points,
tests and docs sync. The [Wasm boundary rules](../../../AGENTS.md#wasm-boundary-rules)
and [working rules](../../../AGENTS.md#working-rules) are binding: no per-entity
JS/Wasm round trips in the frame loop, and no simulation state owned or duplicated
in TS. Ask `qa-agent` for compile, lint and test failures; report design findings
yourself.

## Trace the change

- Start with the public operation affected by the diff. Trace it to the owner of
  the state and the caller that observes the result. For entity components,
  inspect `World`. For body state in unified physics, follow the entity binding
  into `PhysicsWorld3d`. [Core conventions](../rust-game-engine-conventions/SKILL.md) ·
  [Unified physics owner](../../../crates/ferrum-core/src/engine/unified_physics.rs)
  For browser work, follow the platform operation through the [SDK conventions](../web-game-engine-platform/SKILL.md).
- On a Wasm change, trace the Rust producer through the bridge to every TS consumer,
  including positional GPU layouts. Check whether the existing ABI and lifetime
  tests exercise the changed path. For a public change, compare the exported
  signature and behavior with the documented entry point and the public surface
  manifest.
  [Boundary regressions](../../../docs/development/quality/smoke-check.md#rust-typescript-역할-경계-회귀) ·
  [SDK exports](../../../packages/ferrum-web/package.json) · [Public API](../../../docs/engine/public-api.md) ·
  [Surface manifest](../../../docs/engine/public-api-surface.json)
- For design or hot-path findings, identify the concrete cost or behavior a caller
  can observe. For example, check whether a new capability forces every custom
  renderer to allocate a resource or implement a method.
  [Renderer contract](../../../packages/ferrum-web/src/renderer.ts)

## Browser smoke and runtime budgets

1. Check that the fixture reaches the state under test, such as playing, loaded or
   restored, before accepting counters. A loading scene can satisfy an upper
   draw-call limit. Assert cost metrics (draw calls, texture switches, frame,
   render and Rust update time) alongside that state. Exercise the affected
   rendering pass, including effects, debug or post-processing when applicable.
   [Browser harness](../../../tests/smoke/browser-render-smoke.mjs) · [Profile definitions](../../../tests/smoke/runtime-budget-profiles.mjs)
2. Trace each changed metric from its producer to the evaluated snapshot. Frame
   samples enter through `recordFrame` and asset samples through
   `recordAssetProgress`. The browser probe reads JS heap usage from
   `performance.memory` when available. It also injects a synthetic
   `memory://budget-smoke` asset sample, so a present asset metric does not prove a
   real producer. The harness's `evaluateRuntimeBudgetSnapshot` reports missing or
   non-finite metrics; the SDK profiler reports through `addViolation`.
   [Frame metrics](../../../packages/ferrum-web/src/runtimeFrameRenderer.ts) · [Profiler](../../../packages/ferrum-web/src/runtimeProfiler.ts) ·
   [Browser measurements and assertions](../../../tests/smoke/browser-render-smoke.mjs)
3. For Playwright waits, verify the predicate can run in the page. Pass fixture
   values as arguments to `waitForFunction` so the predicate can read them.
   [Browser-side predicate and argument](../../../tests/smoke/browser-render-smoke.mjs)
4. Trace a claimed gate from the script to the job or aggregate that executes it.
   PR CI runs short browser budget probes for the Top-down mass-object and
   tilemap scenes, and a separate workflow runs the language-boundary checks.
   No workflow calls `smoke:check`, so a script listed only there is not a gate.
   For a long local smoke, identify which of its assertions also have coverage in
   PR CI.
   [CI jobs](../../../.github/workflows/ci.yml) · [Language boundaries](../../../.github/workflows/language-boundaries.yml) ·
   [Local browser matrix](../../../scripts/validate/browser-smoke-steps.json) ·
   [Product budget checks](../../../docs/development/quality/smoke-check.md#제품-runtime-budget-readiness)

## Report findings

Lead with verified findings in severity order. Give a file and line, the input or
event that triggers the issue, the observable effect and the smallest correction.
Distinguish test gaps and open questions from reproduced failures. If delegating,
bound the question to a caller, buffer or metric, and confirm the file and line
yourself before reporting it. List commands run and not run, with reasons.
[Review rule](../../../AGENTS.md#review-rule)
