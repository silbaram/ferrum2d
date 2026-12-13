# Ferrum2D Consumer Game Development Harness

Use this harness for games that depend on `@ferrum2d/ferrum-web`.

Before choosing an engine feature or writing gameplay code, read `.agents/harness/ferrum-feature-guide.md`.
Match the request to a supported public API, verify the installed runtime version and declarations, and follow
the matching release's reference docs. The guide is a feature map, not proof that an older package supports it.

## Product Goal

Ferrum2D consumer projects are AI agent-first. The default development loop is not a visual editor. Agents should modify app code, Game Spec, Physics Spec, assets, and metadata through explicit files, then prove the result with local validation and smoke commands.

## Setup And Game Presentation

Read `.agents/harness/ferrum-game-presentation.md` before working: respect the installation-only boundary; apply its design and browser review criteria when game development is requested.

Installing dependencies and agent instructions alone does not authorize generating a game, UI, viewer, replay fixture, or starting a server. During game development, record the play-space/camera/HUD design and report functional validation separately from browser experience review using that shared contract.

## Standard Loop

1. Inspect `package.json`, `src/`, `public/`, `AGENTS.md`, `CLAUDE.md`, or `GEMINI.md`.
2. Identify whether the task is project setup, architecture, spec data, assets, gameplay glue, playtest, or build.
3. Use the matching `ferrum-consumer-*` skill under `.agents/skills/`.
4. Prefer purpose-specific public subpaths of `@ferrum2d/ferrum-web`.
5. For data-driven gameplay or behavior changes, run an authoring validation command before browser playtest when the project provides one.
6. For project-specific deterministic runtime replay beyond template surface fixtures, follow `.agents/harness/ferrum-runtime-replay.md`.
7. Run the narrowest command that proves the change.
8. Report commands, result, skipped checks, and next action.

## Template Discovery

Only when game scaffolding is requested (not installation-only setup), inspect the machine-readable create-game catalog. For GitHub Release installations, select the verified create-game tarball URL matching the project's installed release (check `FERRUM_INSTALL.md` or `package.json.ferrumGithubRelease` when available):

```bash
ferrum_cli_url="<verified create-game .tgz download URL for the selected GitHub Release>"
npx --yes --allow-remote=root "$ferrum_cli_url" --list-templates --json
```

Use registry package commands only if that package version was separately published to npm. Listing templates does not authorize generating one during installation-only setup.

Use the catalog's `sceneAuthoring`, `gameplayReplay`, and `runtimeGameplayReplay` entries to decide which template already provides data-driven authoring reports, deterministic template replay, and configured runtime replay. Keep the selected template id in the task notes so later agents know which scaffold contract they inherited.

## Agent-First Authoring Surfaces

Prefer supported authoring data and public helper APIs before writing bespoke runtime logic.

- Data Scene authoring: start with `public/scene-authoring.json`.
- Topdown Shooter Game Spec data: `public/game.json` and schema-compatible variants for scene, prefab, wave, collider, score, and balance values.
- Game Spec content data: `content.localization`, `content.dialogue.graphs`, and `content.cutscenes` for localized dialogue, cutscenes, and HUD-friendly text.
- Behavior Recipe data: declarative behavior profiles that compile to runtime commands.
- Projectile/weapon authoring: `ProjectileDefinition`, `WeaponDefinition`, `compileWeaponProfiles(...)`, and `behaviorRecipeCommandsForEntity(...)` from `@ferrum2d/ferrum-web/authoring`.
- Runtime content apply path: use `resolveShooterGameSpec(...)` and `createShooterContentRuntimeOptions(...)` to convert validated Game Spec content into `createFerrumRuntime(...)` `localization`/`dialogue`/`cutscene` options.
- Runtime gameplay apply path: use public engine methods such as `applyGameplayBehaviorCommands(...)`, `setInputActionBinding(...)`, and `builtInShooterPlayerHandle()` when the generated template exposes a built-in player.
- Asset import path: keep raw sprite/audio/localization/Tiled/LDtk/Aseprite inputs in app-owned folders, generate runtime-ready atlas/audio/metadata with project-owned scripts or public `@ferrum2d/ferrum-web` helpers such as `packTextureAtlas(...)`, `textureAtlasDocumentToShooterAtlas(...)`, `importAsepriteAtlas(...)`, `importTiledGameSpec(...)`, `importLDtkGameSpec(...)`, `AudioAssetLoader`, and `LocalizationBundle`, then follow the `import -> validate -> Game Spec` loop by validating the merged Game Spec with `npm run ferrum:validate`.
- Placement/ObjectDefinition path: current `@ferrum2d/create-game` templates expose `npm run ferrum:studio`, Project Assets Add Sprite, selected-object `ObjectDefinition` creation, and ObjectDefinition-backed instance drafts. Treat `ScenePlacementPatch` operations such as `addObjectDefinition` and `addInstance` as UI-owned `sceneComposition.prefabs.<id>` / `sceneComposition.fragments.<id>.instances[]` edits, not behavior recipe edits.
- Behavior Binding path: the viewer may export an `updateBehaviorBinding` reference patch and report evidence such as `behaviorBindings[].recipeId`, `bindingPath`, and `behaviorRecipePath`. Treat that as Behavior Binding evidence for an agent-owned follow-up, not as permission to edit `behaviorRecipes.entities` inside a placement-only save.

For projectile or weapon changes, keep the source as serializable authoring data when possible. The usual loop is `edit definition -> compile command document -> apply through public runtime facade -> run authoring/replay report -> smoke/build`. Do not add per-frame TypeScript movement, collision, or damage loops for behavior already supported by Ferrum2D primitives.

For placement-driven behavior changes, keep the human-owned spatial placement and agent-owned behavior data separate. The usual loop is `inspect npm run ferrum:authoring-report -> optionally open npm run ferrum:studio -> read gameplayAuthoring.sceneAuthoring.summary.placementAuthoring.instances[] or the viewer handoff JSON -> choose a stable instanceId -> inspect Behavior Binding evidence -> edit behaviorRecipes or props.behaviorRecipes -> rerun ferrum:authoring-report -> replay/smoke`. If a placement viewer exports a `ScenePlacementPatch`, merge it with `mergeScenePlacementPatch(document, patch)`. Review definition changes in `sceneComposition.prefabs.<id>` and instance changes in `sceneComposition.fragments.<id>.instances[]`; use `previewScenePlacementBindingMigration(...)` or the report's placement summary before changing behavior references. A viewer-created `updateBehaviorBinding` patch only attaches or detaches an existing recipe reference, and report fields such as `behaviorBindings[].recipeId`, `bindingPath`, and `behaviorRecipePath` are evidence for where the agent should work next. Do not rewrite `behaviorRecipes` as part of a placement-only save, do not modify `behaviorRecipes.entities` through a placement-only patch, and do not invent coordinates in behavior recipes when an `instanceId` already names the target.

For narrative or localized UI changes, keep text, dialogue graph, and cutscene sequence data in Game Spec `content` when the project uses `public/game.json`. The usual loop is `edit content namespace -> run ferrum:validate -> resolve spec -> createShooterContentRuntimeOptions(...) -> createFerrumRuntime(...) -> run ferrum:smoke` or the project's browser smoke. Do not hardcode localization, dialogue progression, or cutscene text in frame loops when Game Spec content and public runtime hooks can express it.

For asset import changes, keep the source as reproducible files and scripts. The usual loop is `add raw assets -> run pack/import script -> merge atlas/tilemap/localization/audio manifest into Game Spec or app manifest -> run ferrum:validate -> run ferrum:smoke/build`. Do not import Ferrum2D engine workspace scripts or internal package paths into a consumer project.

## Consumer Game Architecture

Real games should keep `src/main.ts` as a bootstrap entrypoint rather than a large demo file. Prefer this module split as the project grows:

- `src/runtime/`: `createFerrumRuntime(...)`, lifecycle, renderer/input/audio wiring, and public API adapter seams.
- `src/game/`: Game Spec fragments, projectile/weapon authoring data, scene flow, and gameplay command selection.
- `src/assets/`: app-owned asset manifests, URLs, atlas metadata, and load/preload helpers.
- `src/ui/`: HUD, menus, panels, pause/restart UI, and app-facing callbacks.
- `src/dev/`: smoke globals, runtime reports, replay diagnostics, debug-only panels, and local test hooks.
- `tests/playtest/`: scripted browser/manual playtest scenarios, reproduction notes, and non-shipping test assets.

Use `ferrum-consumer-architecture` when a task changes file layout, grows `src/main.ts`, adds reusable runtime adapters, or mixes smoke/report code with shippable gameplay. UI modules should call app-owned service functions instead of scattering raw `runtime.engine.*` calls. Dev/report modules may observe runtime state but should not own gameplay behavior.

## Standard Commands

Generated projects from `@ferrum2d/create-game` include:

- `npm run ferrum:check`: run validation, assets, authoring, both replays and the production build.
- `npm run ferrum:deploy-report`: inspect the local deployment artifact after building.
- `npm run ferrum:report`: print package, asset, spec, and validation context for agents.
- `npm run ferrum:asset-report`: print texture, audio, localization, atlas metadata, and Game Spec asset status when the project includes `scripts/ferrum-assets.mjs`.
- `npm run ferrum:asset-validate`: validate asset manifests using purpose-specific public SDK subpaths when the project includes `scripts/ferrum-assets.mjs`.
- `npm run ferrum:validate`: check package dependency, public imports, and `public/game.json` when present.
- `npm run ferrum:authoring-report`: validate data-driven gameplay authoring and print a machine-readable report.
- `npm run ferrum:apply-placement-patch -- <patch.json> [--dry-run]`: merge a `ScenePlacementPatch` into `public/scene-authoring.json` and write it only when the merged scene validates.
- `npm run ferrum:replay-report`: check the committed template-surface fixture.
- `npm run ferrum:update-replay-fixture`: update a project-provided replay fixture when the project explicitly provides this script, for example the `topdown` template Game Spec contract fixture.
- `npm run ferrum:runtime-replay-report`: print project-specific runtime replay status; all four templates run their configured Native scenario and compare it with the committed fixture.
- `npm run ferrum:runtime-replay-recipe`: print the template-specific runtime replay capture recipe used by the configured runner.
- `npm run ferrum:update-runtime-replay-fixture`: update a project-specific runtime replay fixture after verifying the intended state or hash-format change.
- `npm run ferrum:smoke`: run `ferrum:validate` and the production build.
- `npm run dev`: launch the local Vite server for browser playtest.
- `npm run build`: create the static production artifact.

These commands belong to generated game projects. During game development, add only the scripts needed for the requested change; during installation-only setup, use the existing setup check and do not add game scripts or files.

## Agent-First Gameplay Reports

Ferrum2D authoring/report scripts provide agent workflow evidence:

- `npm run ferrum:authoring-report`: validate data-driven gameplay authoring and print a machine-readable report.
- `npm run ferrum:replay-report`: print deterministic gameplay replay status as a machine-readable report.

Use these stdout reports, or file artifacts when a project-specific wrapper writes them, as validate/run evidence in a `propose -> validate -> apply -> run -> telemetry` loop. A report is useful evidence when it has a stable `format`, `version`, `ok` flag, and machine-actionable `reports[]` entries with `path`, `message`, and `suggestion` when it fails. Engine workspace report artifacts use `ferrum2d.gameplay-authoring.dry-run-report` and `ferrum2d.gameplay-replay.smoke-report`; generated consumer projects use `ferrum2d.consumer.gameplay-authoring.report` and `ferrum2d.consumer.gameplay-replay.report`.

For generated projects with `sceneAuthoring.configured`, `gameplayAuthoring.sceneAuthoring.summary.placementAuthoring` is the machine-readable bridge between a placement viewer and an agent. `instances[]` reports `instanceId`, `prefab`, `role`, `runtimeEntity`, `behaviorProfiles`, `behaviorCommandCount`, `behaviorCommandTypes`, `behaviorBindings[].recipeId`, `bindingPath`, `behaviorRecipePath`, and the resolved runtime entity handle. Use it to confirm that a selected object id maps to the intended behavior target before editing behavior recipes.

When a handoff or patch includes `objectDefinitions` or an `addObjectDefinition` operation, treat it as reusable object catalog work. The definition's `props.components.visual`/`collider`/`layer` describes the object template; behavior attachment still belongs in `sceneComposition.prefabs.<id>.props.behaviorRecipes` or `behaviorRecipes.entities`. If the handoff selected instance was created from a draft ObjectDefinition, verify the resolved `prefab`, `visual`, and `collider` in the report or viewer state before attaching behavior.

## Prefab (ObjectDefinition) Edits

A prefab is `sceneComposition.prefabs.<id>`; the placement API calls it an ObjectDefinition. A fragment instance names one with `prefab`. Use this section when the user asks to change, rename, delete or add a prefab, to change "all the crates" at once, to give one object a different value, to make a variant such as "a red crate", to group prefabs such as "a turret on a base", or to share prefabs between scenes.

Rules that decide what an edit reaches:

- An instance with neither `props.components` nor `props.componentOverrides` follows its prefab in full.
- An instance with `props.componentOverrides` follows its prefab except for the fields it names. Objects merge key by key, arrays and plain values replace, `null` removes a key, and an object that sets a different `kind`, `type` or `shape` replaces the inherited object whole (a rect turned into a circle keeps no `width`).
- An instance with its own `props.components` ignores the prefab's components entirely, so a prefab edit does not reach it.
- `props.components` and `props.componentOverrides` cannot be in the same `props`. A prefab's own `props` and a fragment include's `props` cannot hold `componentOverrides`; put them on a variant or an instance.
- A whole components edit (`updateObjectDefinition`, `updateComponents`) replaces the whole set. Send `visual`, `collider` and `layer` together, with the unchanged fields copied from the current value. A partial set is rejected with `components replace the whole set`.
- Read `gameplayAuthoring.sceneAuthoring.summary.placementAuthoring.objectDefinitions[]` from `npm run ferrum:authoring-report` before editing. Each entry has `id`, `sourcePath`, `instanceCount`, `followingCount` (it includes instances with field overrides), `ownComponentsCount`, `ownComponentsInstances[]` (`fragment`, `index`, `instanceId`), `overriddenComponentsCount`, `overriddenComponentsInstances[]` (`fragment`, `index`, `instanceId`, `sourcePath`, `fields`), `variants[]`, `children[]` and `childUseCount`. A prefab kept in a shared prefab file also has `library` and `sourceFile`, and its `sourcePath` is a path inside that file. When the user wants every instance changed, tell them which instances keep their own components (`ownComponentsInstances`) or their own fields (`overriddenComponentsInstances[].fields`), and ask whether to reset those to the prefab or leave them.

Prefer a patch over hand-editing the JSON. The patch renames every reference with the prefab, refuses to delete a prefab that is still used, and validates the result:

| Operation | Effect |
| --- | --- |
| `addObjectDefinition { id, definition }` | Adds `prefabs.<id>`. |
| `updateObjectDefinition { id, components }` | Replaces `prefabs.<id>.props.components`. Other props, variants and children stay. Reaches every instance that follows the prefab, and the fields that instances with overrides did not change. |
| `renameObjectDefinition { id, nextId }` | Renames the prefab, the `prefab` field of every instance that uses it, and every prefab child that places it. |
| `removeObjectDefinition { id }` | Deletes the prefab. Rejected while any instance uses it or another prefab lists it as a child; the error names them. |
| `updateComponentOverrides { instanceId, overrides }` | Sets the fields one instance changes, such as `{ "visual": { "color": "#c0392b" } }`; everything else keeps following the prefab. `overrides: null` drops them. Rejected while the instance has its own `props.components`. Use this to give one instance a different value. |
| `updateComponents { instanceId, components }` | Gives one instance its own whole components set and drops its `componentOverrides`; a prefab edit no longer reaches it. `components: null` drops the set so the instance follows its prefab again; it is rejected with `has no components of its own to remove` when the instance has none, so send it only for instances listed in `ownComponentsInstances`. |

`updateObjectDefinition`, `renameObjectDefinition`, `removeObjectDefinition` and `components: null` need patch version 5 or 6. `updateComponentOverrides` and every operation in the variant, child and shared file sections below need version 6 (`"version": 6`), and so do `addObjectDefinition` with `library`, `children` or variant `componentOverrides`, and `addInstance` with `props.componentOverrides`; a lower version is rejected with `requires scene placement patch version 6`. Version 6 accepts every operation, so use it when a patch mixes them.

This patch changes the prefab `crate` and makes `crate_a`, which had its own components, follow it again except for its color. One failing operation rejects the whole patch:

```json
{
  "format": "ferrum2d.scene-placement.patch",
  "version": 6,
  "operations": [
    {
      "kind": "updateObjectDefinition",
      "id": "crate",
      "components": {
        "visual": { "kind": "primitive", "shape": "rect", "width": 24, "height": 24, "color": "#886644" },
        "collider": { "type": "aabb", "halfWidth": 12, "halfHeight": 12 },
        "layer": "wall"
      }
    },
    { "kind": "updateComponents", "instanceId": "crate_a", "components": null },
    { "kind": "updateComponentOverrides", "instanceId": "crate_a", "overrides": { "visual": { "color": "#c0392b" } } }
  ]
}
```

An instance needs an `id` to be named in a patch; an instance without one is listed with only `fragment` and `index`, so give it an `id` in the JSON first.

Apply it with `npm run ferrum:apply-placement-patch -- placement.patch.json --dry-run`, read the `ferrum2d.consumer.placement-patch.report` JSON, then run it again without `--dry-run`. On failure `reports[0].path` names the operation or scene path, nothing is written, and the scene file is unchanged. On success `files` lists the files written. If the project has no such script, call `mergeScenePlacementPatch(document, patch)` from `@ferrum2d/ferrum-web/authoring` in a small script and run `npm run ferrum:authoring-report` on the result; for a scene that lists shared prefab files, see the shared file section first. After a hand edit, always run `npm run ferrum:authoring-report`: it reports a mistyped component at the place it was written, for example `sceneAuthoring.sceneComposition.prefabs.crate.props.components.visual.kind`, and invalid field overrides at their `componentOverrides` path.

### Prefab Variants

A variant is `prefabs.<id>.variants.<variantId> = { extends?, props? }`: the prefab with a few fields changed. `extends` names another variant of the same prefab. Keep only the differing fields in `props.componentOverrides`, so the variant keeps following later prefab edits. An instance or a prefab child picks a variant with `variant`. Read `objectDefinitions[].variants[]` in the report: `id`, `extends`, `sourcePath`, `instanceCount`, `ownsComponents` and `overriddenFields`.

| Operation | Effect |
| --- | --- |
| `addObjectDefinitionVariant { id, variantId, variant }` | Adds a variant. `variant` takes only `extends` and `props`. |
| `updateObjectDefinitionVariant { id, variantId, components?, componentOverrides? }` | Send at least one. A value replaces what the variant had and `null` drops it. A whole `components` set also drops the variant's `componentOverrides`. |
| `renameObjectDefinitionVariant { id, variantId, nextVariantId }` | Renames the variant; instances, `extends` and prefab children that name it follow. |
| `removeObjectDefinitionVariant { id, variantId }` | Rejected while an instance, another variant's `extends` or a prefab child uses it. |
| `updateInstanceVariant { instanceId, variant }` | Makes the instance use the variant, or with `null` the prefab itself. The instance keeps its own `componentOverrides`. |
| `updateInstancePrefab { instanceId, prefab }` | Makes the instance use another prefab. Its `variant`, `props.components` and `props.componentOverrides` are dropped, so it looks as that prefab does; its other props stay. Put it after the operation that adds the prefab, and the instance's new variant or fields after it. |

### Prefabs Inside Prefabs

`prefabs.<id>.children` places other prefabs with this one: `[{ "id", "prefab", "variant"?, "x"?, "y"?, "rotationRadians"?, "scale"?, "layer"?, "props"? }]`, with the transform relative to the prefab. Each instance of the prefab then also places every child as an instance named `<instance id>/<child id>`, with its transform composed with the instance's; children of children nest the same way (`turret_1/lamp/bulb`). `objectDefinitions[].children[]` lists `id`, `prefab`, `variant` and `sourcePath`, and `childUseCount` says how many children name the prefab.

- Child ids are unique within a prefab and cannot contain `/`. A new scene instance id cannot contain `/` either.
- A prefab that contains itself, directly or through another, is rejected at the child's `.prefab` path; so is nesting deeper than 16 levels.
- An instance named `<instance id>/<child id>` comes from a prefab. Change the child in that prefab; it cannot be moved, edited or removed in the scene, and an include's `instanceTransforms` cannot name it.
- At runtime the parent and its children are independent entities. Moving the parent while the game runs does not move the children.

| Operation | Effect |
| --- | --- |
| `addObjectDefinitionChild { id, child }` | Adds a child. Its prefab and variant must exist once the whole patch is applied. |
| `updateObjectDefinitionChild { id, childId, changes }` | `changes` takes only `x`, `y`, `rotationRadians`, `scale`, `layer` and `variant` (`null` drops the variant). |
| `removeObjectDefinitionChild { id, childId }` | Removes the child from the prefab and from every instance of it. |

This patch adds a `big` variant of `crate` that changes only the size, puts a `lamp` on top of every crate, and makes `crate_b` big:

```json
{
  "format": "ferrum2d.scene-placement.patch",
  "version": 6,
  "operations": [
    {
      "kind": "addObjectDefinitionVariant",
      "id": "crate",
      "variantId": "big",
      "variant": { "props": { "componentOverrides": {
        "visual": { "width": 32, "height": 32 },
        "collider": { "halfWidth": 16, "halfHeight": 16 }
      } } }
    },
    { "kind": "addObjectDefinitionChild", "id": "crate", "child": { "id": "lamp", "prefab": "lamp", "y": -16 } },
    { "kind": "updateInstanceVariant", "instanceId": "crate_b", "variant": "big" }
  ]
}
```

### Shared Prefab Files

A shared prefab file holds prefabs that several scenes use: `{ "format": "ferrum2d.consumer.prefab-library", "version": 1, "prefabs": { ... } }` and nothing else. A scene lists the files it uses in `sceneComposition.prefabLibraries`, as paths relative to the scene file such as `"prefabs/common.prefab-library.json"`. A prefab id must be unique across the scene and its files.

- The game, `npm run ferrum:studio` and `npm run ferrum:authoring-report` read the scene together with its files. A report entry for a shared prefab has `library` (the path the scene lists) and `sourceFile` (the file to edit).
- A value edit to a shared prefab reaches every scene that lists the file. Say so to the user before making one.
- `moveObjectDefinition { id, library }` moves a prefab into a shared file, or with `library: null` back into the scene file. A path the scene does not list yet is listed; the file is created if it does not exist.
- `addPrefabLibrary { path }` lists an existing file so the scene can use its prefabs. `removePrefabLibrary { path }` stops listing it; it is rejected while the scene uses one of its prefabs, and the file is not deleted.
- `npm run ferrum:apply-placement-patch` writes the changed shared files first and the scene file last. It refuses a patch that takes a prefab or a variant out of a shared file (rename, remove, move into a scene) while another scene under `public/` uses it, and names that scene.
- A child of a prefab in a shared file names only prefabs of the same file, so the other scenes that list it can place the child. Move a prefab with children together with its child prefabs; a file, a move or an added child that breaks this is rejected.
- Do not hand-copy a shared prefab into the scene file or add a `library` field; both are rejected. Without the script, call `mergeScenePrefabLibraries` before `mergeScenePlacementPatch` and `splitScenePrefabLibraries` on the result, then write each file it returns.

### Finding What The User Means

- Desktop Studio writes `.ferrum-placement-handoff.json` in the project root while a project is open, and rewrites it when the selection changes. Read it when the user says "this object" or "this prefab".
- `selected.instanceId`, `selected.prefab`, `selected.variant`, `selected.ownsComponents` and `selected.overriddenComponentPaths` describe the selected object. `authoringEvidence.selectedSourcePaths` lists where it is written: the instance and its prefab, as `file#/json/pointer`. A shared prefab's path is inside its shared file, such as `public/prefabs/common.prefab-library.json#/prefabs/crate`.
- Selecting a prefab child in Studio selects the scene instance that placed it. To change the child, edit `children` in the prefab.
- `editingObjectDefinition` is present while the user edits a prefab on its own in Studio: `id`, `sourcePath`, `instanceCount`, `ownComponentsCount`, `overriddenComponentsCount`. No object is selected then, so this is the target. When the user edits one of its variants, `editingObjectDefinition.variant` names it with `id`, `sourcePath`, `extends`, `instanceCount`, `ownsComponents` and `overriddenComponentPaths`; change that variant, not the prefab.
- `draftPatch` holds edits the user has not saved. The scene file on disk does not contain them. Do not apply them yourself unless asked; say that they exist, because your write and their unsaved edits will conflict.
- The user may paste a line from Studio's "Copy for AI" button. Treat the path in it as the edit target. Examples:
  - `Prefab "crate" at public/scene-authoring.json#/sceneComposition/prefabs/crate - used by 12 object(s): 8 follow it, 1 follow it with some fields of their own, 3 keep their own Visual and Collider.`
  - `Object "crate_b" at public/scene-authoring.json#/sceneComposition/fragments/main/instances/1 - follows prefab "crate" (public/scene-authoring.json#/sceneComposition/prefabs/crate) except for its own visual.color (props.componentOverrides).`
  - `Variant "big" of prefab "crate" at public/scene-authoring.json#/sceneComposition/prefabs/crate/variants/big - used by 2 object(s); changes visual.width, visual.height on the prefab (props.componentOverrides).`

After you change a scene file that is open in desktop Studio, tell the user to switch back to the Studio window. Studio reads the file again when its window regains focus. If they have unsaved edits, or a value typed but not applied, it asks first, and it refuses to save over your change until the file is read again. If your change names an image Studio has not loaded, Studio keeps showing the old scene and says the file cannot be opened; the user then reopens the project.

Limits: prefab editing exists only in the Ferrum2D Studio app, and only for flat 2D scenes. In an HD-2D scene, and in the project's own `npm run ferrum:studio` viewer, a prefab can be created but not edited, so use a patch there.

If a consumer project provides a local report artifact validator, run it after generating the report artifacts. Do not require Ferrum2D engine repo schema files or engine workspace `pnpm` report commands in ordinary consumer games unless that project explicitly added them. Do not run fixture update commands just to make a failing replay report pass; update fixtures only after the intended gameplay/spec change is understood and reported.

## Project-Specific Runtime Replay

All four templates include separate surface and runtime fixtures. For the Native comparison hash and SDK upgrades, see `.agents/harness/ferrum-runtime-replay.md`.

The runtime replay harness must use only purpose-specific public subpaths of `@ferrum2d/ferrum-web`, especially `createGameplayReplayRun(...)`, `compareGameplayReplayRuns(...)`, and `hashGameStateSnapshot(...)`. Run `npm run ferrum:runtime-replay-recipe` first when available; it gives the agent a machine-readable fixed timestep, seed/input sequence, capture frame, and canonical state plan. Do not import engine workspace files or generated Wasm internals into a consumer project.

## Boundaries

- Do not edit installed `node_modules/@ferrum2d/ferrum-web` files.
- Do not import `@ferrum2d/ferrum-web/dist/*`, `@ferrum2d/ferrum-web/pkg/*`, or `@ferrum2d/ferrum-web/src/*`.
- Do not use consumer agents for Ferrum2D engine internals, npm publishing, release tags, or package allowlists.
- Treat remote deploys and publishing as external-state changes requiring explicit user approval.
