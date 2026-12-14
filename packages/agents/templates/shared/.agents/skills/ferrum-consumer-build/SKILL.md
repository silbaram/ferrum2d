---
name: ferrum-consumer-build
description: Use when preparing or verifying a Ferrum2D consumer game production build or static deploy artifact, including npm scripts, Vite base paths, dist output, asset URLs, preview checks, and deploy notes. Do not use for Ferrum2D engine package publishing.
---

# Ferrum Consumer Build

## Shared Presentation Contract

Read `.agents/harness/ferrum-game-presentation.md` before working: respect the installation-only boundary; apply its design and browser review criteria when game development is requested.

Record build results as functional evidence; they do not replace browser play review. Report items you did not check as not-reviewed.

## Scope

This skill is for production builds of games that consume `@ferrum2d/ferrum-web`.

Use it for:
- Checking `npm run build`, preview output, static hosting base paths, and `dist/` contents.
- Verifying Wasm and asset URLs work from the built artifact.
- Preparing deploy notes for static hosts.

Do not use it for:
- Publishing `@ferrum2d/ferrum-web`.
- Changing Ferrum2D package exports, tarball allowlists, or release tags.

Run `npm run ferrum:check` for a complete generated-project check. Inspect the built artifact with `npm run ferrum:deploy-report` before handing it off.

## Workflow

1. Read `package.json` and identify build/preview scripts.
2. Confirm the app imports only public APIs from `@ferrum2d/ferrum-web`.
3. Check Vite `base` handling for the target host.
4. Run `npm run ferrum:validate` when available.
5. Run the production build.
6. Inspect output for missing Wasm, JSON, images, audio, or incorrect absolute paths.
   The engine Wasm (`ferrum_core_bg*.wasm`, several MB) is the main download; serve it compressed. `dist/` also holds the KTX2 transcoder (`basis_transcoder*.wasm`/`.js`) and worker files. Browsers fetch them only when a game uses that feature, so keep them; deleting them breaks KTX2 textures and workers.
7. Run preview or a static smoke check when available.

For deploys, clearly separate local artifact creation from any command that changes remote state.
