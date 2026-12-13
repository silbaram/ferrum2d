---
name: ferrum-consumer-gameplay
description: Use when implementing gameplay in a game that consumes @ferrum2d/ferrum-web, including input-to-runtime integration, HUD updates, game-side state coordination, simple rules, scene flow, and public API orchestration. Do not use for Ferrum2D engine simulation internals.
---

# Ferrum Consumer Gameplay

## Shared Presentation Contract

Read `.agents/harness/ferrum-game-presentation.md` before working: respect the installation-only boundary; apply its design and browser review criteria when game development is requested.

Check feedback for movement and interactions, blocked panel input, and alignment after resizing.

Start with the [feature guide](../../harness/ferrum-feature-guide.md). Edit `public/scene-authoring.json` for scene data in all four templates. Only the topdown template ships the Shooter Game Spec `public/game.json`; use its Shooter-specific content and tuning helpers there.

## Scope

This skill is for application gameplay code around the Ferrum2D runtime.

Use it for:
- Connecting UI actions, input transforms, runtime callbacks, and game-side presentation.
- Implementing game-side menus, HUD, pause/resume, restart, score display, and scene shell behavior.
- Coordinating data-driven gameplay through supported game spec fields.
- Wiring Game Spec `content.localization`, `content.dialogue.graphs`, and `content.cutscenes` to `createFerrumRuntime(...)` with `resolveShooterGameSpec(...)` and `createShooterContentRuntimeOptions(...)`.
- Applying compiled Behavior Recipe or projectile/weapon profile commands through public runtime APIs.

Do not use it for:
- Moving core simulation ownership into TypeScript when Ferrum2D owns that behavior.
- Editing installed engine package files or generated Wasm bindings.
- Adding multiplayer, full game-loop Workers or editor/plugin systems.

Use the public `rendererPreference: "webgpu"` and unified physics options when needed. Keep renderer and physics implementation in the engine.

## Workflow

1. Find the app entrypoint and runtime creation code.
2. Use `ferrum-consumer-architecture` first when the feature would make `src/main.ts` large, mix UI/dev/report code with gameplay, or require new module boundaries.
3. Keep simulation state in Ferrum2D when public APIs already own it.
4. Keep browser/platform UI code in the app layer.
5. Use narrow adapters instead of scattering direct runtime calls across unrelated files.
6. Preserve hot-path discipline: do not create per-entity JS/Wasm round trips in frame loops.
7. For projectile/weapon profile changes, prefer public helpers such as `compileWeaponProfiles(...)`, `behaviorRecipeCommandsForEntity(...)`, `applyGameplayBehaviorCommands(...)`, `setInputActionBinding(...)`, and `builtInShooterPlayerHandle()` over bespoke simulation code.
8. For localized dialogue/cutscene runtime work, prefer `createShooterContentRuntimeOptions(...)` over manually constructing parallel localization/dialogue/cutscene objects from the same Game Spec.
9. Keep smoke globals, runtime reports, replay diagnostics, and debug-only panels in `src/dev/` or equivalent test-only modules.
10. For data-driven gameplay or behavior authoring, run `npm run ferrum:authoring-report` when the project provides it after authoring and before browser playtest.
11. Treat authoring/replay reports as machine-readable evidence only after checking `format`, `version`, `ok`, and failure `reports[]` entries with `path`, `message`, and `suggestion`.
12. For placement-driven behavior edits, use `gameplayAuthoring.sceneAuthoring.summary.placementAuthoring.instances[]` or the placement viewer handoff JSON to confirm the selected `instanceId`, role, prefab/ObjectDefinition, behavior profiles, `behaviorBindings[].recipeId`/`bindingPath`/`behaviorRecipePath`, command types, visual/collider summary, and runtime entity handle before editing behavior data.
13. After applying data-driven gameplay changes, run `npm run ferrum:replay-report` when the project provides it, or hand off to playtest for deterministic replay evidence.
14. When the generated template-surface replay is not enough, use `.agents/harness/ferrum-runtime-replay.md` to run the configured runtime scenario or extend it for the requested behavior.
15. If the project provides a local report artifact validator, run it after generating report artifacts. Do not require Ferrum2D engine workspace schema files in ordinary consumer projects.
16. Validate with `npm run ferrum:smoke` when available, otherwise run build and, when possible, a browser smoke pass.

## Projectile/Weapon Runtime Apply

Generated templates may expose profile ids such as `standard`, `piercing`, or `bounce`. Keep this pattern agent-editable:

- Store profiles as serializable `ProjectileDefinition`/`WeaponDefinition` data.
- Compile once during startup or scene load, not per frame.
- Bind input actions with `setInputActionBinding(...)` when a non-default action id is selected.
- Apply the selected command list with `applyGameplayBehaviorCommands(...)` against a stable entity handle.
- Expose selected profile state through simple app-owned telemetry or HUD text when useful for smoke checks.
- Put profile catalogs and command compilation in `src/game/`, runtime apply functions in a narrow gameplay adapter, and UI controls in `src/ui/`.

If a requested profile needs unsupported core behavior, report the missing Ferrum2D capability instead of moving collision, steering, or damage ownership into TypeScript.

## Placement-Driven Behavior

When the user selects an object in a placement viewer or names a scene object id, treat `instanceId` as the shared contract between human placement and agent behavior work:

- Read `npm run ferrum:authoring-report` first and inspect `gameplayAuthoring.sceneAuthoring.summary.placementAuthoring.instances[]`.
- If the project was generated by current `@ferrum2d/create-game`, use `npm run ferrum:studio` when the user wants to confirm the selected object visually or export a placement patch/handoff JSON.
- When the viewer creates a reusable ObjectDefinition, keep `addObjectDefinition` changes in `sceneComposition.prefabs.<id>` and keep ObjectDefinition-backed instance placement in `sceneComposition.fragments.<id>.instances[]`.
- Treat ObjectDefinition `props.components.visual`/`collider`/`layer` as reusable object template data. Do not put behavior recipe bodies inside a placement-only ObjectDefinition patch unless the task explicitly asks for behavior attachment.
- Keep placement-only changes in `sceneComposition.fragments.<id>.instances[]`; do not rewrite `behaviorRecipes` as part of a placement save.
- Treat `updateBehaviorBinding` as a Behavior Binding reference patch. It can attach or detach an existing recipe id, but it is not a behavior recipe body edit.
- Use `behaviorBindings[].recipeId`, `bindingPath`, and `behaviorRecipePath` from the report or handoff as evidence for the agent-owned behavior target before editing `behaviorRecipes.entities`.
- Attach or change behavior by editing `sceneComposition.prefabs.<id>.props.behaviorRecipes` and `behaviorRecipes.entities`, then rerun `npm run ferrum:authoring-report`.
- Apply the exported patch with `npm run ferrum:apply-placement-patch -- <patch.json> --dry-run` when the project has that script, or with `mergeScenePlacementPatch` from `@ferrum2d/ferrum-web/authoring`, and inspect the result before saving.
- To change, rename or delete a prefab, follow "Prefab (ObjectDefinition) Edits" in `.agents/harness/ferrum-game-development.md`: use `updateObjectDefinition`, `renameObjectDefinition` or `removeObjectDefinition` in a version 5 or 6 patch, send `visual`, `collider` and `layer` together because components replace the whole set, and check `placementAuthoring.objectDefinitions[].ownComponentsCount` and `overriddenComponentsInstances[].fields` for instances and fields a prefab edit will not reach.
- To give one instance a different value, send only the changed fields with `updateComponentOverrides` in a version 6 patch so the rest keeps following its prefab; use `updateComponents` only when the instance should stop following the prefab. Prefab variants, prefabs placed inside prefabs (`children`, instance ids `<instance id>/<child id>`), switching an instance to another prefab (`updateInstancePrefab`) and shared prefab files (`sceneComposition.prefabLibraries`) also use version 6 operations described in the same section.
- When the user says "this object" or "this prefab", read `.ferrum-placement-handoff.json`: `selected` and `authoringEvidence.selectedSourcePaths` for a selected object, `editingObjectDefinition` while a prefab is edited on its own, and `editingObjectDefinition.variant` while one of its variants is edited.
- If a placement patch renames or removes an instance, use `previewScenePlacementBindingMigration(...)` or the report evidence to identify behavior references that need an agent-owned migration.
- If the selected instance came from a draft ObjectDefinition, confirm the resolved `prefab`, `visual`, and `collider` in the handoff/report before attaching behavior to that prefab or to a specific instance.
- Do not add per-frame TypeScript queries to chase selected objects; use public behavior recipe/runtime facade support or report the missing engine capability.

## Content Runtime Apply

When a project stores `content.localization`, `content.dialogue.graphs`, or `content.cutscenes` in `public/game.json`, keep runtime wiring narrow and public-API-only:

```ts
import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import {
  createShooterContentRuntimeOptions,
  resolveShooterGameSpec,
} from "@ferrum2d/ferrum-web/starter-scenes";

const resolvedSpec = resolveShooterGameSpec(gameSpec);
const contentRuntime = createShooterContentRuntimeOptions(resolvedSpec.content, {
  locale: "en",
  cutsceneId: "intro",
});
await createFerrumRuntime({ canvas, ...contentRuntime });
```

Use explicit `dialogueGraphId` or `cutsceneId` when a project has multiple candidates. Do not mirror Game Spec content into unrelated app state unless the UI genuinely owns additional presentation state.

## Runtime Replay Harness

Project-specific replay harnesses must use the public `@ferrum2d/ferrum-web/quality` subpath. The expected public helpers are `createGameplayReplayRun(...)`, `compareGameplayReplayRuns(...)`, and `hashGameStateSnapshot(...)`.

Follow the public import boundaries in `.agents/harness/ferrum-game-development.md`.

If the public API cannot express the requested gameplay, stop and document the missing engine capability.
