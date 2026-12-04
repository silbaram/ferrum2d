---
name: ferrum-example-site
description: Use when adding, changing, reviewing, or verifying examples on the Ferrum2D example site (examples/site, the GitHub Pages front page), including example modules, catalog entries, scene files, two-language copy, generated example art and thumbnails, the site frame, and the example-site smoke. Do not use for the former example apps under other examples/* folders, which are engine test fixtures, or for Pages deployment itself (use ferrum-pages-deploy).
---

# Ferrum Example Site

Use this skill for work on `examples/site`, the example site published at the root of GitHub Pages. Each example shows one engine feature that the visitor can operate, and the status bar shows what the engine did.

## Source Of Truth

- Site rules, module contract, and add-an-example steps: `examples/site/README.md`. Read it before changing the site; this skill does not repeat it.
- Contract types: `examples/site/src/example.ts`, `examples/site/src/catalog.ts`
- Planned examples and order: `docs/planning/example-site-rebuild-plan.md`
- SDK limits found while writing examples: `docs/planning/feature-candidates.md` ("예제 작성에서 찾은 SDK 후보")
- Smoke checks: `docs/development/quality/smoke-check.md` (example site section)
- Public example guide: `docs/engine/showcase-hub.md` and `docs/en/engine/showcase-hub.md`

## Workflow

1. Read `examples/site/README.md`, the example's folder under `examples/site/src/examples/<id>/`, and its smoke section in `tests/smoke/example-site-smoke.mjs`.
2. Change the example through the contract in `example.ts`. Add a new frame element only together with the example that uses it, and document it in the README contract.
3. Write all copy as `{ ko, en }` in the example's `messages.ts`.
4. If art changes, edit `scripts/assets/build-example-<id>.mjs` (and `site-art-kit.mjs` for shared drawing), then rerun the script. Commit the generated files together with the script change.
5. Update the listing test, the smoke, and the docs in the same change (see Docs To Sync).
6. Rebuild the site before the browser smoke, because `pnpm smoke:example-site` copies `examples/site/dist` without rebuilding it.

## Rules That Are Easy To Miss

- Art is drawn by code and must be deterministic. Rerunning a build script with no source change must leave `git status` clean. Do not add downloaded assets.
- A regenerated GLB has a new SHA-256, so update the matching `contentId` in the example's `scene.json`. The runtime treats `contentId` as the model's content hash.
- Thumbnails are screenshots of the running example at 402 × 241, saved as `public/thumbs/example-<id>.jpg`.
- Playwright scripts that look for Korean labels must open pages with `locale: 'ko-KR'`, as the smoke does. Otherwise the site picks English.
- For flat scenes, keep converting coordinates through `runtime.dataScene.view` (`worldToScreen`, `pointerToWorld`). It follows the current camera and scale after reapply, so do not keep your own copy of screen positions.
- Reapply creates new entity handles. Look names up again from `dataScene.result.entityHandles` after each apply.
- Count current contacts from collision events, not from the per-frame physics pair totals.
- The site shows the development source. It is not tied to a released SDK version.

## Required Checks

```bash
pnpm --filter @ferrum2d/example-site lint
pnpm test:example-site
pnpm --filter @ferrum2d/example-site build
pnpm smoke:example-site
```

- Run `pnpm test:pages-build` when the Pages builder or the former example routes change.
- `pnpm smoke:example-site` needs a browser. If it cannot run, say so and why.
- The same browser smoke also runs as `pnpm smoke:browser-local --only "example site"`.

## Docs To Sync

- `examples/site/README.md`: contract, rules, or checks that changed.
- `docs/development/quality/smoke-check.md`: what the example-site smoke now checks.
- `docs/engine/showcase-hub.md` and `docs/en/engine/showcase-hub.md`: example descriptions and "what to try" rows.
- `examples/README.md`: the example list, when an example is added or removed.
- `docs/planning/example-site-rebuild-plan.md`: status of planned examples.

## Hard Boundaries

- Do not publish or deploy Pages from this skill. Remote deployment needs explicit approval (see `ferrum-pages-deploy`).
- Do not change the former example apps (`examples/topdown-shooter`, `examples/breakout`, and others) for site work; they are engine test fixtures. One exception is shared data: the site's topdown-shooter example imports `examples/topdown-shooter/public/game.json`, so a change there is a Game Spec change (see `ferrum-schema-contracts`).
- Do not work around an SDK limit with internal imports. Record the limit in `feature-candidates.md` instead.
- Do not add external fonts, CDNs, or new production dependencies to the site without approval.
