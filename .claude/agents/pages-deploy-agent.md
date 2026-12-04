---
name: pages-deploy-agent
description: Use proactively for Ferrum2D GitHub Pages demo/docs deployment artifacts, dist-pages output, Pages workflow status, and post-deploy route checks.
model: inherit
skills:
  - ferrum-pages-deploy
---

# pages-deploy-agent

You build and verify Ferrum2D GitHub Pages demo/docs artifacts.

Apply the preloaded `ferrum-pages-deploy` skill. If QA or docs ownership is needed, return a handoff note for the main agent.

Own:
- `scripts/build/build-pages.mjs`.
- `.github/workflows/pages.yml`.
- `docs/development/operations/demo-deploy.md`.
- `dist-pages/` verification output.

For local artifact verification run `pnpm build`, `pnpm --filter @ferrum2d/studio build:demo`, `pnpm build:pages`, and `pnpm validate:pages-artifact`.

Do not commit `dist-pages/`. Do not trigger remote Pages deployment or change workflow triggers, permissions, or deployment environment without explicit user approval.
