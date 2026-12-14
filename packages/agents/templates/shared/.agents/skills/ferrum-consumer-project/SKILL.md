---
name: ferrum-consumer-project
description: Use when creating, wiring, or reviewing a game application that consumes @ferrum2d/ferrum-web, including Vite/TypeScript setup, canvas/runtime bootstrap, package scripts, project layout, and public API integration. Do not use for Ferrum2D engine internals.
---

# Ferrum Consumer Project

## Shared Presentation Contract

Read `.agents/harness/ferrum-game-presentation.md` before working: respect the installation-only boundary; apply its design and browser review criteria when game development is requested.

Record the play-space design before writing bootstrap code.

## Scope

This skill is for game projects that depend on `@ferrum2d/ferrum-web`.

Use it for:
- Creating or adjusting a Vite/TypeScript game project.
- Wiring `createFerrumRuntime(...)` or other APIs from the public SDK subpaths.
- Checking package scripts, `index.html`, `src/main.ts`, and `public/` layout.
- Establishing the initial folder layout before feature code grows.

Do not use it for:
- Editing Ferrum2D engine source, Rust/Wasm internals, renderer implementation, release packaging, or npm publishing.

Follow the public import boundaries in `.agents/harness/ferrum-game-development.md`.

## Workflow

1. Confirm the target is an application project, not the Ferrum2D engine repository.
2. Read `.agents/harness/ferrum-game-development.md` when present.
3. If the request is installation-only, verify dependencies/tools/instructions and stop before steps 5–11; do not generate game files or start a server. Only for requested game scaffolding, follow **Template Discovery** in `.agents/harness/ferrum-game-development.md` and choose a template using the catalog's `sceneAuthoring`, `gameplayReplay`, and `runtimeGameplayReplay` entries. Use the installed release's verified create-game tarball URL as described there.
4. Read `package.json` and verify `@ferrum2d/ferrum-web` is a dependency.
5. When you add Vite yourself instead of using a create-game template, put `optimizeDeps: { exclude: ["@ferrum2d/ferrum-web"] }` in `vite.config.ts`. Without it the dev server pre-bundles the engine, the engine Wasm URL returns HTML, and startup fails with `expected magic word`. Templates already include it; production builds are unaffected.
6. Keep `src/main.ts` bootstrap-only: create the shell/runtime, install top-level modules, start, and render startup failures.
7. For non-trivial projects, create clear `src/runtime/`, `src/game/`, `src/assets/`, `src/ui/`, and `src/dev/` boundaries. Use `ferrum-consumer-architecture` for refactors or reviews of these boundaries.
8. Keep app code under `src/`, browser assets under `public/`, and generated build output out of source edits.
9. Use purpose-specific public SDK subpaths.
10. Keep startup failure handling visible in the page so agent-generated projects are debuggable.
11. Validate with `npm run ferrum:validate` when available, then `npm run build` or the package manager equivalent.

If a requested feature needs engine behavior that is not public, report the gap and propose an engine feature request instead of modifying installed package files.
