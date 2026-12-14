---
name: ferrum-release-manager
description: Use when preparing, reviewing, or executing Ferrum2D beta and stable releases, including GitHub Release install bundles (SDK tarballs, Studio installers, manifests, checksums), changelog/version/tag alignment, release notes, release approval gates, post-release install verification, and the optional npm publish path with deprecation or recovery. Trigger for release, beta, GitHub Release, release assets, distribution bundle, Studio installer, changelog release section, Git tag, npm publish, dist-tag, or release rollback.
---

# Ferrum Release Manager

Use this skill for Ferrum2D release work. The default distribution path is a GitHub Release that carries install tarballs and Studio installers. npm registry publishing is a separate, optional path.

## Source Of Truth

- GitHub Release procedure (default path): `docs/development/operations/github-release.md`
- npm packaging and optional publish procedure: `docs/development/operations/npm-release.md`
- Package roles: `docs/development/operations/npm-package-strategy.md`
- Release notes template: `docs/development/operations/release-notes-template.md`
- Studio desktop manual release gate: `apps/studio-desktop/README.md`
- Release workflow: `.github/workflows/github-release-prepare.yml` (Actions: "Prepare GitHub Release assets")
- Changelog: `CHANGELOG.md`
- Release scripts: `scripts/package/prepare-github-release.mjs`, `scripts/package/prepare-distribution.mjs`, `scripts/package/check-release-candidate.mjs`, `scripts/package/check-release-readiness.mjs`
- Root release commands: `package.json`

## Release Scope

- Version format: a beta `x.y.z-beta.N` or, from 1.0.0, a stable `x.y.z` (no `rc` or other suffixes). Git tag format: `ferrum-web-v<version>`. Betas are GitHub pre-releases; a stable version is a normal GitHub release. The npm path stays beta-only; publishing to npm `latest` is out of scope until a separate policy exists. Policy: `docs/development/operations/github-release.md#버전-형식`.
- SDK bundle: four install tarballs (`ferrum-web`, `studio-kit`, `create-game`, `agents`) plus `release-manifest.json`, `SHA256SUMS`, and `INSTALL.md`.
- Studio bundle: per-OS installers built from `apps/studio-desktop` that embed the same SDK tarball and Wasm, plus Studio manifests, checksums, and optional signed updater files.
- Source packages stay `private: true`. Bundle preparation sets the beta version only in temporary staging copies; it does not change tracked package versions, the lockfile, Git tags, or the npm registry.
- Already published releases keep the file names and URLs they shipped with. Never replace a published version's files; release a new beta instead.

## Workflow

1. Read `docs/development/operations/github-release.md` and `docs/development/operations/release-notes-template.md`.
2. Inspect `git status --short` and identify unrelated work. Public candidates are prepared from a clean, committed source.
3. Confirm the target version (beta or stable) and tag. It must be a version that has not been published.
4. Move the relevant `CHANGELOG.md` entries from `Unreleased` to `## <version> - YYYY-MM-DD`.
5. Update the consumer feature guide, agents README and `docs/engine/ai-feature-guide.md` to the candidate baseline and pin their release references to its tag. The candidate check rejects stale instructions.
6. Run `node scripts/package/check-release-candidate.mjs --version <candidate> --tag ferrum-web-v<candidate>` and `pnpm release:local-check`. `pnpm release:candidate-check` takes the same flags without `--`; the script rejects a literal `--`.
7. Prepare and verify the local bundle:
   - SDK only: `pnpm test:github-release`, then `pnpm release:github:prepare -- --version <candidate>`.
   - SDK and Studio: `pnpm release:distribution:prepare -- --version <candidate> --component all --no-sign` (or `--plan` first). `--component all` already writes the combined bundle for the current OS; use `release:distribution:assemble` only to merge installers built on other OSes, then `release:distribution:verify`.
8. Run the install checks in the procedure's "검증과 CI" section: `pnpm smoke:github-release-install -- --bundle-dir <bundle>`, `pnpm package:consumer-smoke`, and `pnpm validate:consumer-smoke-report`.
9. Only with approval, run the "Prepare GitHub Release assets" workflow. `attach_to_draft` creates or updates a draft release.
10. Before publishing the draft, check its assets, checksums, and target commit against the procedure. Then confirm the Studio desktop manual gate (native GUI, signing) is done for each OS. Write the notes from the template.
11. Only with approval, publish the release. Then run the published `INSTALL.md` URLs in an empty directory to create, install, and check a game (`ferrum:check`).

## Required Checks

Before a release candidate is considered ready:

```bash
pnpm test
pnpm package:check
node scripts/package/check-release-candidate.mjs --version <candidate> --tag ferrum-web-v<candidate>
pnpm release:local-check
pnpm build:web
pnpm lint
pnpm test:github-release
pnpm smoke:github-release-install -- --bundle-dir <bundle>
pnpm smoke:browser-local
```

Run `pnpm lint` after `pnpm build:web`; examples and Studio read the built SDK and Studio Kit declarations. CI does not run the long browser smokes, so `pnpm smoke:browser-local` runs locally before a release.

For Rust/Wasm boundary changes, also run:

```bash
cargo fmt --manifest-path crates/ferrum-core/Cargo.toml --all -- --check
cargo clippy --manifest-path crates/ferrum-core/Cargo.toml --all-targets -- -D warnings
```

Report the local smoke result as local. `github-install-smoke-report.json` records `liveGithubDownloadVerified: false`; it does not prove public GitHub access.

## Optional npm Publish Path

Use this only when npm registry publishing is explicitly chosen; follow `docs/development/operations/npm-release.md`.

- Allowed dist-tag: `beta`. Keep `publishConfig.access: "public"` and `publishConfig.tag: "beta"`.
- Setting `private: false` and the package version are part of this path only, and need approval.
- Run `pnpm release:check`, then after approval and `private: false`, `pnpm release:publish-check` and the per-package `pnpm package:publish-check:*` checks the procedure lists. Never publish without them.
- Publish with `npm publish --access public --tag beta` only after explicit approval.
- After publishing, verify `npm view @ferrum2d/ferrum-web@beta version dist-tags --json`. Then import `createFerrumRuntime` from `@ferrum2d/ferrum-web/core` in a clean consumer project.

## Approval Gates

Always stop and get explicit user approval immediately before these external-state actions:

- Running the "Prepare GitHub Release assets" workflow, especially with `attach_to_draft`.
- Creating or pushing a release Git tag.
- Creating, editing, uploading to, or publishing a GitHub Release.
- Setting any package `private` from `true` to `false`.
- Running `npm publish`, `npm deprecate`, or other npm recovery commands.

## Failure And Recovery

1. Do not replace assets of a published release or republish the same npm version.
2. Fix the issue in a new commit and release `x.y.z-beta.N+1`.
3. For npm, deprecate the bad version only after explicit approval.
4. Record the cause, user impact, and recovery in `CHANGELOG.md` or the release notes.

## Hard Boundaries

- Do not publish to npm `latest`.
- Do not bypass the candidate, bundle verification, or install smoke checks, or `pnpm release:publish-check` on the npm path.
- Do not hand-edit generated `dist/**`, `pkg/**`, or prepared bundle files.
- Do not mix unrelated feature work into a release-only change.
- Do not claim a release, upload, or publish succeeded unless the GitHub Release page or registry was checked.
- Do not document internal imports from `dist/*`, `pkg/*`, `src/*`, or generated wasm-bindgen files as public API.
