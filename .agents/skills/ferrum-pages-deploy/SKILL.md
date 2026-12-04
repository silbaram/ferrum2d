---
name: ferrum-pages-deploy
description: Use when preparing, reviewing, or verifying Ferrum2D GitHub Pages demo/docs deployment, dist-pages generation, docs HTML rendering, example site and web demo Studio builds, Pages workflow status, or post-deploy route checks. Trigger for Pages, demo deploy, docs deploy, build:pages, dist-pages, GitHub Pages, deploy-pages, page_url, or demo/docs publishing.
---

# Ferrum Pages Deploy

Use this skill for Ferrum2D GitHub Pages deployment work. It ties the example site, the web demo Studio, generated docs HTML, and deployment verification to the repository deployment procedure.

## Source Of Truth

- Pages procedure and readiness checklist: `docs/development/operations/demo-deploy.md`
- Pages builder: `scripts/build/build-pages.mjs`
- Pages workflow: `.github/workflows/pages.yml`
- Example site rules: `examples/site/README.md`
- Smoke policy: `docs/development/quality/smoke-check.md`
- Root commands: `package.json`

## Deployment Scope

GitHub Pages publishes one `dist-pages/` artifact. The route table in `demo-deploy.md` is authoritative; in short:

- `/`: the example site, copied from `examples/site/dist` (built by `pnpm build`). Examples open as `?example=<id>`.
- `/docs/`: `docs/**/*.md` rendered to HTML, with English docs under `/docs/en/`.
- `/studio/`: the web demo Studio, copied from `apps/studio/dist-demo` (built by `pnpm --filter @ferrum2d/studio build:demo`). The product build in `apps/studio/dist` has no examples and is not published here.
- Former example routes (`/starter-runtime/`, `/physics-sandbox/`, `/breakout/`, `/platformer/`, `/topdown-shooter/`, `/pixel-art/`): notice pages that lead back to `/`. The former example apps stay in the repository as engine test fixtures and are not published.

`dist-pages/` is generated output and must not be committed.

## Workflow

1. Read `docs/development/operations/demo-deploy.md`.
2. Inspect `git status --short` and identify unrelated work.
3. Build the inputs: `pnpm build`, then `pnpm --filter @ferrum2d/studio build:demo`. `pnpm build:pages` does not build them and fails if a source folder is missing.
4. Run `pnpm build:pages` to generate `dist-pages/`.
5. Run `pnpm validate:pages-artifact` to check the required HTML routes and local links.
6. For example site or rendering-sensitive changes, run the smoke that matches the changed surface (see below).
7. Remote deployment is a manual `workflow_dispatch` of the `Pages` workflow on `main`, only after explicit approval. After it runs, compare the workflow `headSha` with the intended commit and open the published routes.

## Required Local Checks

```bash
pnpm build
pnpm --filter @ferrum2d/studio build:demo
pnpm build:pages
pnpm validate:pages-artifact
```

Pick smoke checks by changed surface and report skipped ones with a reason:

- Pages builder, routes, or notice pages: `pnpm test:pages-build`
- Example site listing or example text: `pnpm test:example-site`
- Example site behavior in a browser: `pnpm smoke:example-site` (builds the demo Studio and `dist-pages`, then serves it under `/ferrum2d/`). It copies `examples/site/dist` without rebuilding it, so run `pnpm --filter @ferrum2d/example-site build` (or `pnpm build`) after changing the site.
- Studio: `pnpm smoke:studio`
- Former example apps (engine fixtures): `pnpm smoke:browser`, `pnpm smoke:topdown`, `pnpm smoke:physics-sandbox`, `pnpm smoke:breakout`, `pnpm smoke:platformer`

## Approval Gates

Get explicit user approval before:

- Triggering a remote GitHub Pages deployment.
- Pushing commits whose only purpose is to deploy.
- Changing `.github/workflows/pages.yml` triggers, permissions, or deployment environment.

## Hard Boundaries

- Do not commit `dist-pages/`.
- Do not introduce a static-site generator dependency without prior approval.
- Do not change the `vite build --base=./` relative base unless Pages subpath behavior is verified.
- Do not publish the product Studio build or the former example apps as Pages routes.
- Do not claim Pages deployment succeeded unless the workflow result and the published URL were checked.
