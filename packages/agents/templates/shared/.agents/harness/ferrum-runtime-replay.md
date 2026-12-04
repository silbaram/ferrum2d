# Ferrum2D Consumer Runtime Replay Harness

Use this harness when a consumer game needs deterministic replay evidence beyond the default template surface fixture.

## Purpose

Generated `@ferrum2d/create-game` templates include `npm run ferrum:replay-report` and committed template-surface fixtures. Those fixtures prove the generated project contract, package scripts, and public replay helper shape. All four templates also ship a configured fixed-step runner, recipe and committed runtime fixture.

Project-specific runtime replay should stay agent-first:

- Capture fixed-timestep gameplay state from the project runtime or an explicit headless runner.
- Convert captured frames into `GameStateSnapshot` objects.
- Build a replay with `createGameplayReplayRun(...)`.
- Compare against a committed fixture with `compareGameplayReplayRuns(...)`.
- Report machine-actionable mismatch details with JSON paths and patch candidates.

## Public API Boundary

Consumer replay harnesses must import needed helpers from purpose-specific public subpaths. The replay comparison core normally uses:

```js
import {
  compareGameplayReplayRuns,
  createGameplayReplayRun,
  hashGameStateSnapshot,
} from "@ferrum2d/ferrum-web/quality";
```

Follow the public import boundaries in `.agents/harness/ferrum-game-development.md`.

## Fixture Contract

A project-specific replay fixture should be a committed JSON file under `public/` or another project-owned test fixture directory. Keep it separate from ad hoc browser screenshots or profiler output.

Committed fixture fields (the recipe supplies the timestep and capture frames):

- `format`: project-specific stable format string.
- `version`: positive integer.
- `scenario`: stable scenario id.
- `coverageTagDefinitionsPath`: relative path to the coverage vocabulary file when the project provides one.
- `coverageTags`: active coverage tags used by the fixture.
- `replay`: `GameplayReplayRun` from `createGameplayReplayRun(...)`.

Coverage vocabulary files should use the same common shape as generated templates:

- `coverageTagDefinitions`
- `coverageTagGroups`
- `deprecatedCoverageTags`

Generated agents should reject active fixture tags that are missing, deprecated, or not grouped.

## Report Contract

`npm run ferrum:runtime-replay-report` should emit a runtime-specific report envelope and keep it separate from template-surface `ferrum:replay-report` output.

Expected report fields:

- `format`
- `version`
- `ok`
- `reports[]`
- `runtimeGameplayReplay.configured`
- `runtimeGameplayReplay.status`
- `runtimeGameplayReplay.scenario`
- `runtimeGameplayReplay.fixture`
- `runtimeGameplayReplay.coverageTags`
- `runtimeGameplayReplay.expectedHash`
- `runtimeGameplayReplay.actualHash`
- `runtimeGameplayReplay.comparison`

On mismatch, include a report entry with:

- `kind`: `runtime-gameplay-replay`
- `code`: stable project-owned code, for example `FERRUM_CONSUMER_RUNTIME_REPLAY_MISMATCH`
- `path`: `gameplayReplay.snapshots.N.snapshot...` when available
- `message`
- `expected`
- `actual`
- `suggestion`

Each template runs its recipe at a fixed timestep and pauses at its capture frames. In the current generator, the runner hashes the bytes from `captureForComparison()` with SHA-256 and records the digest and byte length in `custom.nativeRuntime`. These comparison bytes exclude build identifiers and cannot be loaded as a save. The beta.10 runner used build-specific Native save bytes. When moving to the comparison format, inspect the mismatch and its patch candidate in `runtimeGameplayReplay.replayFixturePatches`, run `npm run ferrum:update-runtime-replay-fixture` once, then rerun the report. A later build change alone does not change the comparison hash. Install matching generator scripts and SDK together.

## Runner Rules

- Use a fixed timestep and deterministic seed.
- Capture only canonical gameplay state: scene state, score, entity transforms/velocity/health/lifetime, relevant project-owned custom state.
- Exclude render commands, audio playback, wall-clock timing, DOM state, debug overlay, and profiler output from replay hashes.
- Avoid per-entity JS/Wasm calls inside the runtime frame loop. Gather low-frequency snapshots after frame execution.
- Keep project-specific browser/UI effects behind frame-end adapters, not inside Rust simulation callbacks.
- Prefer one small scenario per behavior contract over one large fixture that is hard for agents to diagnose.

## Authoring Loop

Use this order for gameplay changes that affect runtime behavior:

1. Edit Game Spec, Behavior Spec, assets, or app glue.
2. Run `npm run ferrum:authoring-report` when provided.
3. Run `npm run ferrum:runtime-replay-report`.
4. If the mismatch is expected, inspect the JSON path diff and patch candidate.
5. Run `npm run ferrum:update-runtime-replay-fixture` only after confirming the intended gameplay change.
6. Run `npm run ferrum:smoke` or `npm run build`.

Do not update a fixture to hide an unexplained regression.
