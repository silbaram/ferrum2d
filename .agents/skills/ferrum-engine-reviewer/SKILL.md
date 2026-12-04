---
name: ferrum-engine-reviewer
description: Use when reviewing Ferrum2D engine architecture, Rust and SDK ownership, Wasm ABI changes, public APIs, hot paths or browser smoke and runtime budget coverage.
---

# Ferrum2D engine review

## Trace the change

- Start with the public operation affected by the diff. Trace it to the owner of
  the state and the caller that observes the result. For entity components,
  inspect `World`. For body state in unified physics, follow the entity binding
  into `PhysicsWorld3d`. [Core conventions](../rust-game-engine-conventions/SKILL.md) ·
  [Unified physics owner](../../../crates/ferrum-core/src/engine/unified_physics.rs)
  For browser work, follow the platform operation through the [SDK conventions](../web-game-engine-platform/SKILL.md).
  Apply the [architecture](../../../docs/development/architecture/architecture.md) at the point where responsibility crosses layers.
- On a Wasm change, trace the Rust producer through the bridge to its last
  consumer. Check whether the existing ABI and lifetime tests exercise the
  changed path. For a public change, compare the exported signature and behavior
  with the documented entry point.
  [Boundary regressions](../../../docs/development/quality/smoke-check.md#rust-typescript-역할-경계-회귀) ·
  [SDK exports](../../../packages/ferrum-web/package.json) · [Public API](../../../docs/engine/public-api.md)
- For design or hot-path findings, identify the concrete cost or behavior a caller
  can observe. For example, check whether a new capability forces every custom
  renderer to allocate a resource or implement a method. Verify the change through
  the consuming code and the applicable repository contract.
  [Renderer contract](../../../packages/ferrum-web/src/renderer.ts) · [Working rules](../../../AGENTS.md#working-rules)

## Browser smoke and runtime budgets

1. Check that the fixture reaches the state under test before accepting counters.
   A loading scene can satisfy an upper draw-call limit. Exercise the affected
   rendering pass, including effects, debug or post-processing when applicable.
   [Browser harness](../../../tests/smoke/browser-render-smoke.mjs) · [Profile definitions](../../../tests/smoke/runtime-budget-profiles.mjs)
2. Trace each changed metric from its producer to the evaluated snapshot. Frame
   samples enter through `recordFrame`, asset samples through `recordAssetProgress`,
   and the browser probe reads JS heap usage from `performance.memory` when available.
   Check missing or non-finite samples in `evaluateRuntimeBudgetSnapshot`.
   [Frame metrics](../../../packages/ferrum-web/src/runtimeFrameRenderer.ts) · [Profiler](../../../packages/ferrum-web/src/runtimeProfiler.ts) ·
   [Browser measurements and assertions](../../../tests/smoke/browser-render-smoke.mjs)
3. For Playwright waits, verify the predicate can run in the page. Pass fixture
   values as arguments to `waitForFunction` so the predicate can read them.
   [Browser-side predicate and argument](../../../tests/smoke/browser-render-smoke.mjs)
4. Trace a claimed gate from the script to the job or aggregate that executes it.
   PR CI runs short browser budget probes for the Top-down mass-object and
   tilemap scenes. For a long local smoke, identify which of its assertions
   also have coverage in PR CI.
   [CI jobs](../../../.github/workflows/ci.yml) · [Local browser matrix](../../../scripts/validate/browser-smoke-steps.json) ·
   [Product budget checks](../../../docs/development/quality/smoke-check.md#제품-runtime-budget-readiness)

## Report findings

Lead with verified findings in severity order. Give a file and line, the input or
event that triggers the issue, the observable effect and the smallest correction.
Distinguish test gaps and open questions from reproduced failures. If delegating,
bound the question to a caller, buffer or metric and verify the evidence before
reporting. Give command results separately from design findings.
[Reviewer role](../../../.claude/agents/engine-reviewer.md) · [Review rule](../../../AGENTS.md#review-rule)
