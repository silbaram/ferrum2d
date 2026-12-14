---
name: ferrum-consumer-playtest
description: Use when playtesting or smoke-testing a Ferrum2D consumer game, including local dev server checks, browser behavior, debug overlay evidence, frame stats, input flow, asset load failures, and regression notes. Do not use for engine CI ownership.
---

# Ferrum Consumer Playtest

## Shared Presentation Contract

Read `.agents/harness/ferrum-game-presentation.md` before working: respect the installation-only boundary; apply its design and browser review criteria when game development is requested.

Report functional checks and play review separately. Record per-item review results with screenshots and actual input. Passing build, smoke or replay checks does not pass the play review.

## Scope

This skill is for validating a game project that consumes `@ferrum2d/ferrum-web`.

Use it for:
- Running local build/dev/preview scripts.
- Checking canvas rendering, input, HUD, assets, audio, and runtime diagnostics.
- Recording reproducible steps and observed behavior.

Do not use it for:
- Ferrum2D engine release qualification.
- npm package publishing or package tarball review.

## Workflow

1. Inspect available scripts in `package.json`.
2. Run `npm run ferrum:report` when available to capture project context before testing.
3. Prefer the smallest check that proves the changed behavior.
4. Use `npm run ferrum:authoring-report` for data-driven gameplay validation and `npm run ferrum:replay-report` for deterministic gameplay regression evidence when the project provides them.
5. Check report `format`, `version`, `ok`, and failure `reports[]` entries before treating a report as evidence. If a project-specific artifact validator exists, run it after report generation.
6. Use `npm run ferrum:smoke` for build-level smoke when available.
7. For browser checks, record URL, viewport, user steps, console errors, and visual symptoms.
8. Check debug overlay or exposed runtime stats when available.
9. If playtest requires adding browser hooks or scripted scenarios, put browser-only hooks in `src/dev/` and scenarios/notes in `tests/playtest/`. Do not add these hooks directly to `src/main.ts`.
   For a scripted play-through, expose `createPlayCheck(runtime, state)` from `@ferrum2d/ferrum-web/quality` in a development-only `src/dev/` module (1.0.0-beta.1 and later). Drive it from Playwright inside one `page.evaluate`: `hold()`, `press({ controls })`, `await step(frames)`, then compare the returned game state. Frames advance at a fixed 1/60 s, so results repeat; prefer this over a bot that presses keys in real time. Bind gameplay actions to `control` or `virtualButton` so `press` reaches them, and time game timers with frame time (`frame.frameTimeMs`, `frame.timeSeconds`) rather than `performance.now()`, because a play check runs faster than real time. See the first-game recipe in the engine docs.
10. When playtest uncovers architecture issues, report whether the issue is in bootstrap, runtime adapter, game data, UI, assets, or dev/report hook code. Hand off layout/refactor work to `ferrum-consumer-architecture`.
11. Separate game bug reports from suspected engine bugs.
12. Report commands run, failures, and skipped checks with reasons.

If a dev server remains running after testing, stop it before finishing unless the user asked to keep it running.
