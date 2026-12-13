import { UNIFIED_PHYSICS_STATE_LAYOUT as PHYSICS, UNIFIED_PHYSICS_CHARACTER_LAYOUT as CHARACTER } from "@ferrum2d/ferrum-web/core";
import type { PlacementShapePhysicsSnapshot, PlacementPhysicsAuthoringSnapshot } from "./placementPhysicsSummary";
import { setUiText, uiMessage } from "./placementLocale";
import { comparePlacementValues, describePlacementChange, escapePointer, type PlacementChange } from "./placementChangeLabels";
import { readPlacementImportDiagnostics, createPlacementImportDiagnosticSummary } from "./placementImportDiagnostics";
import { createPlacementRuntimeSummary } from "./placementRuntimeSummary";
import { readPlacementAuthoredComponents } from "./placementComponentEdits";
import {
  mergeScenePlacementPatch,
  type SceneAuthoringDocumentSpec,
  type ScenePlacementAgentHandoff,
  type ScenePlacementAssetDiagnostic,
  type ScenePlacementViewerState,
  type DataSceneVariableStore,
} from "@ferrum2d/ferrum-web/authoring";
import type {
  FerrumRuntime,
  FerrumRuntimeFrame,
  GameplayEventView,
} from "@ferrum2d/ferrum-web/core";

type Change = PlacementChange;
type Evidence = NonNullable<ScenePlacementAgentHandoff["authoringEvidence"]>;
/** Bounded presentation evidence; the full deterministic patch remains in the handoff. */
export function installPlacementDiagnostics(options: {
  root: HTMLElement;
  runtime: FerrumRuntime;
  select(id: string): void;
  handle(
    id: string,
  ): { entityId: number; entityGeneration: number } | undefined;
  reloadAssets(): Promise<unknown>;
  canReloadAssets(): boolean;
  spatialTarget?(): { kind: string; id: string } | undefined;
  /** The prefab Properties is editing on its own, when no object is selected. */
  prefabEdit?(state: ScenePlacementViewerState): string | undefined;
  variables?(): DataSceneVariableStore | undefined;
  context?(): string;
  mode?(): string;
  visible?(): boolean;
  counts?(changes: number, problems: number): void;
}) {
  let state: ScenePlacementViewerState | undefined,
    source = "",
    base: SceneAuthoringDocumentSpec | undefined,
    patchSignature = "";
  let paths = new Map<string, string[]>(),
    changes: Change[] = [],
    evidence: Evidence = {
      selectedSourcePaths: [],
      changes: [],
      changeCount: 0,
      truncated: false,
    };
  let diagnostics: readonly ScenePlacementAssetDiagnostic[] = [],
    errors: string[] = [],
    lastRead = 0;
  let context = "",
    recentEvents: GameplayEventView[] = [];
  let authoredDocument: SceneAuthoringDocumentSpec | undefined,
    authoredController: PlacementPhysicsAuthoringSnapshot["kinematicController"];
  const root = document.createElement("section");
  root.className = "placement-diagnostics";
  const problems = details("Problems"),
    runtime = details("Selected Runtime"),
    // The section id stays "Agent Changes" for automation; only the visible name changed.
    diff = details("My Changes", "Agent Changes");
  const sourcePath = document.createElement("pre");
  sourcePath.dataset.placementSourcePath = "true";
  const runtimeValue = document.createElement("pre");
  runtimeValue.dataset.placementSelectedRuntime = "true";
  const runtimeSummary = createPlacementRuntimeSummary(),
    raw = document.createElement("details"),
    rawTitle = document.createElement("summary");
  setUiText(rawTitle, "Raw JSON");
  raw.dataset.placementRuntimeRaw = "true";
  raw.append(rawTitle, sourcePath, runtimeValue);
  runtime.body.append(runtimeSummary.element, raw);
  const reload = document.createElement("button");
  reload.type = "button";
  setUiText(reload, "Reload Assets");
  reload.dataset.placementReloadAssets = "true";
  reload.addEventListener("click", () => {
    reload.disabled = true;
    void options
      .reloadAssets()
      .catch(report)
      .finally(() => {
        reload.disabled = !options.canReloadAssets();
      });
  });
  root.append(reload);
  options.root.append(root);
  function details(label: string, section = label) {
    const element = document.createElement("details"),
      summary = document.createElement("summary"),
      body = document.createElement("div");
    setUiText(summary, label);
    element.dataset.placementDiagnosticSection = section;
    element.append(summary, body);
    root.append(element);
    return { element, summary, body };
  }
  function report(error: unknown) {
    errors = [
      ...errors.slice(-19),
      error instanceof Error ? error.message : String(error),
    ];
    renderProblems();
  }
  window.addEventListener("ferrum-placement-document-error", (event) => {
    if (event instanceof CustomEvent) report(event.detail);
  });
  window.addEventListener("ferrum-placement-import-diagnostics", event => {
    if (!(event instanceof CustomEvent)) return;
    renderProblems();
  });
  function renderProblems() {
    const imported = readPlacementImportDiagnostics();
    setUiText(
      problems.summary,
      uiMessage("Problems ({0})", diagnostics.length + errors.length + imported.length),
    );
    problems.body.replaceChildren();
    for (const diagnostic of imported) {
      const row = createPlacementImportDiagnosticSummary(diagnostic), technical = document.createElement("details"), title = document.createElement("summary"), data = document.createElement("pre");
      row.dataset.placementImportProblem = diagnostic.source.file;
      setUiText(title, "Technical Details"); data.textContent = JSON.stringify(diagnostic, null, 2);
      technical.append(title, data); row.append(technical);
      problems.body.append(row);
    }
    for (const diagnostic of diagnostics) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = diagnostic.path + " · " + diagnostic.message;
      button.dataset.placementProblemPath = diagnostic.path;
      button.addEventListener("click", () => {
        const instance = state?.instances.find((i) =>
          diagnostic.path.includes("instances." + i.instanceId + "."),
        );
        if (instance) options.select(instance.instanceId);
      });
      problems.body.append(button);
    }
    for (const error of errors) {
      const row = document.createElement("p");
      row.textContent = source + " · " + error;
      problems.body.append(row);
    }
    if (!diagnostics.length && !errors.length && !imported.length)
      setUiText(problems.body, "No problems");
    options.counts?.(changes.length, diagnostics.length + errors.length + imported.length);
  }
  function indexSource(document: SceneAuthoringDocumentSpec) {
    paths = new Map();
    for (const [fragmentId, fragment] of Object.entries(
      document.sceneComposition.fragments ?? {},
    ))
      for (const [index, instance] of (fragment.instances ?? []).entries())
        if (instance.id) {
          const entries = paths.get(instance.id) ?? [];
          entries.push(
            "/sceneComposition/fragments/" +
              escapePointer(fragmentId) +
              "/instances/" +
              index,
          );
          paths.set(instance.id, entries);
        }
  }
  /**
   * Where a prefab is written. One renamed in this draft is still written under its saved id; one
   * made in this draft has no place in the file yet.
   */
  function prefabPath(id: string, next: ScenePlacementViewerState) {
    const renamed = next.draftPatch?.operations.find(
      (operation) => operation.kind === "renameObjectDefinition" && operation.nextId === id,
    );
    const savedId = renamed?.kind === "renameObjectDefinition" ? renamed.id : id;
    if (!base || !Object.hasOwn(base.sceneComposition.prefabs ?? {}, savedId))
      return source + "#draft.objectDefinitions[" + id + "]";
    // A prefab of a shared file is written in that file, not in the scene.
    const library = base.sceneComposition.prefabs?.[savedId]?.library;
    return library === undefined
      ? source + "#/sceneComposition/prefabs/" + escapePointer(savedId)
      : prefabLibraryFile(source, library) + "#/prefabs/" + escapePointer(savedId);
  }
  function sourcePaths(next: ScenePlacementViewerState) {
    const selected = new Set(next.selectedInstanceIds),
      result = new Set<string>();
    for (const instance of next.instances)
      if (selected.has(instance.instanceId)) {
        for (const path of paths.get(instance.sourceId) ?? [])
          result.add(source + "#" + path);
        if (!paths.has(instance.sourceId))
          result.add(source + "#draft.instances[" + instance.instanceId + "]");
        // The object's look may live in its prefab, so point there too.
        result.add(prefabPath(instance.prefab, next));
        if (instance.componentTemplate !== undefined && base?.componentTemplates && Object.hasOwn(base.componentTemplates, instance.componentTemplate))
          result.add(source + "#/componentTemplates/" + escapePointer(instance.componentTemplate));
        if (next.spatial?.models?.[instance.instanceId])
          result.add(
            source + "#/spatial/models/" + escapePointer(instance.instanceId),
          );
        if (next.spatial?.billboards[instance.instanceId])
          result.add(
            source +
              "#/spatial/billboards/" +
              escapePointer(instance.instanceId),
          );
        if (next.spatial?.attachments?.[instance.instanceId])
          result.add(
            source +
              "#/spatial/attachments/" +
              escapePointer(instance.instanceId),
          );
      }
    const prefab = options.prefabEdit?.(next);
    if (prefab !== undefined) result.add(prefabPath(prefab, next));
    const target = options.spatialTarget?.();
    if (target?.kind === "surface") {
      const index = next.spatial?.terrain.findIndex(
        (surface) => surface.id === target.id,
      );
      if (index !== undefined && index >= 0)
        result.add(source + "#/spatial/terrain/" + index);
    }
    return [...result];
  }
  /** Names the object and field; the raw pointer stays on the row and in the handoff. */
  function changeRow(change: Change, scene: SceneAuthoringDocumentSpec, after: SceneAuthoringDocumentSpec | undefined, next: ScenePlacementViewerState) {
    const label = describePlacementChange(change.path, change.before, change.after,
      scene as unknown as Record<string, unknown>, after as unknown as Record<string, unknown> | undefined);
    const instanceId = label.object ? next.instances.find((instance) => instance.sourceId === label.object)?.instanceId : undefined;
    const row = document.createElement(instanceId ? "button" : "div");
    if (row instanceof HTMLButtonElement) {
      row.type = "button";
      row.addEventListener("click", () => options.select(instanceId!));
    }
    row.className = "placement-change-row";
    row.dataset.placementChangedPath = change.path;
    row.dataset.changeKind = label.kind;
    row.title = change.path;
    const object = document.createElement("strong"), field = document.createElement("span"), value = document.createElement("code");
    object.textContent = label.object ?? "";
    object.hidden = !label.object;
    if (label.field) field.textContent = label.field;
    else setUiText(field, label.kind === "added" ? "Added" : label.kind === "removed" ? "Removed" : "Changed");
    // A whole added or removed object is named, not dumped.
    value.textContent = !label.field && label.kind !== "changed" ? "" : short(change.before) + " → " + short(change.after);
    row.append(object, field, value);
    return row;
  }
  function sync(
    next: ScenePlacementViewerState,
    scene: SceneAuthoringDocumentSpec,
    sourceDocument: string,
    assetDiagnostics: readonly ScenePlacementAssetDiagnostic[],
  ) {
    const changedSelection =
      state?.selectedInstanceId !== next.selectedInstanceId || state?.fragment !== next.fragment;
    state = next;
    diagnostics = assetDiagnostics;
    const changedBase = base !== scene || source !== sourceDocument;
    if (changedSelection || changedBase) {
      recentEvents = [];
      lastRead = 0;
      runtimeSummary.clear("Waiting for selected runtime");
      setUiText(runtimeValue, "Waiting for selected runtime");
      Object.assign(window, { ferrumPlacementSelectedRuntime: undefined });
    }
    if (changedBase) {
      base = scene;
      source = sourceDocument;
      indexSource(scene);
      patchSignature = "";
      errors = [];
    }
    const signature = JSON.stringify(next.draftPatch ?? null);
    const changedPatch = signature !== patchSignature;
    if (changedBase || changedPatch) {
      patchSignature = signature;
      changes = [];
      let after: SceneAuthoringDocumentSpec | undefined;
      try {
        after = next.draftPatch
          ? mergeScenePlacementPatch(scene, next.draftPatch).document
          : scene;
        comparePlacementValues(scene, after, "", changes);
      } catch (error) {
        report(error);
      }
      authoredDocument = after;
      setUiText(diff.summary, uiMessage("My Changes ({0})", changes.length));
      diff.body.replaceChildren(
        ...changes.slice(0, 200).map((change) => changeRow(change, scene, after, next)),
      );
      if (!changes.length) {
        const empty = document.createElement("p");
        empty.dataset.placementChangesEmpty = "true";
        setUiText(empty, "No changes yet. Edits are compared with the original here.");
        diff.body.append(empty);
      }
      if (changes.length > 200) {
        const row = document.createElement("p");
        row.textContent =
          "Showing 200 of " +
          changes.length +
          " changes. Full patch is in the handoff.";
        diff.body.append(row);
      }
    }
    if (changedBase || changedPatch || changedSelection) {
      authoredController = undefined;
      if (authoredDocument && next.selectedInstanceId && next.selected?.body?.type === "kinematic"
        && next.selected.body.kinematicController !== undefined) {
        try {
          const components = readPlacementAuthoredComponents(authoredDocument, next.fragment, next.selectedInstanceId);
          const template = components?.template;
          const owned = typeof template === "string" ? authoredDocument.componentTemplates?.[template] : components;
          const body = owned?.body;
          const raw = record(body) && "kinematicController" in body ? body.kinematicController : undefined;
          if (record(raw)) {
            // The document resolver validated this record; keep raw omission and precision.
            authoredController = structuredClone(raw) as NonNullable<PlacementPhysicsAuthoringSnapshot["kinematicController"]>;
          }
        } catch (error) { report(error); }
      }
    }
    evidence = {
      selectedSourcePaths: sourcePaths(next),
      changes: changes.slice(0, 512),
      changeCount: changes.length,
      truncated: changes.length > 512,
    };
    sourcePath.textContent =
      evidence.selectedSourcePaths.join("\n") || "No authored object selected";
    if (!next.selectedInstanceId) {
      runtimeSummary.clear("No runtime entity selected");
      setUiText(runtimeValue, "No runtime entity selected");
      Object.assign(window, { ferrumPlacementSelectedRuntime: undefined });
    }
    reload.disabled = !options.canReloadAssets();
    renderProblems();
    Object.assign(window, {
      ferrumPlacementWorkspaceEvidence: structuredClone(evidence),
    });
    return evidence;
  }
  return {
    sync,
    panels: {
      problems: problems.element,
      runtime: runtime.element,
      changes: diff.element,
    },
    reload,
    frame(update: FerrumRuntimeFrame) {
      const nextContext =
        (options.context?.() ?? source) +
        "|" +
        (state?.selectedInstanceId ?? "");
      if (context !== nextContext) {
        context = nextContext;
        recentEvents = [];
        lastRead = 0;
      }
      const visible = runtime.element.open && (options.visible?.() ?? true);
      if (visible && state?.selectedInstanceId) {
        const handle = options.handle(state.selectedInstanceId);
        if (handle)
          for (const event of update.frame.gameplayEvents) {
            if (
              (event.actorId === handle.entityId &&
                event.actorGeneration === handle.entityGeneration) ||
              (event.sourceId === handle.entityId &&
                event.sourceGeneration === handle.entityGeneration)
            ) {
              recentEvents.push({ ...event });
              if (recentEvents.length > 64) recentEvents.shift();
            }
          }
      }
      if (
        !visible ||
        !state?.selectedInstanceId ||
        performance.now() - lastRead < 250
      )
        return;
      lastRead = performance.now();
      const id = state.selectedInstanceId,
        handle = options.handle(id);
      const entity =
        handle && options.runtime.engine.gameplayEntityExists(handle)
          ? options.runtime.engine.getPhysicsEntity(handle)
          : undefined;
      const colliderCount = entity && handle ? options.runtime.engine.getPhysicsBodyColliderCount(handle) : 0;
      const colliders = entity && handle ? Array.from({length: Math.min(32, colliderCount)}, (_,i) => options.runtime.engine.getPhysicsBodyCollider(handle,i)).filter((c): c is NonNullable<typeof c> => !!c) : [];
      let shapePhysics: PlacementShapePhysicsSnapshot | undefined;
      const body = state.selected?.body;
      const physicsAuthoring: PlacementPhysicsAuthoringSnapshot | undefined = body ? {
        nativeBody: body.type === undefined,
        ...(authoredController !== undefined
          ? { kinematicController: structuredClone(authoredController) } : {}),
      } : undefined;
      if (handle && body && body.type === undefined && options.runtime.engine.gameplayEntityExists(handle)) {
        try {
          const native = options.runtime.engine.queryUnifiedPhysicsBodyStates(new Uint32Array([handle.entityId, handle.entityGeneration]));
          if (native.count !== 1 || native.words[PHYSICS.entityId] !== handle.entityId
            || native.words[PHYSICS.entityGeneration] !== handle.entityGeneration)
            throw new Error("Native body state did not match selected entity");
          // Own every value before any subsequent query can grow/reuse Wasm memory.
          const owned = { kind: body.kind ?? "dynamic",
            position: Array.from(native.floats.slice(PHYSICS.position, PHYSICS.position + 3)),
            rotation: Array.from(native.floats.slice(PHYSICS.rotation, PHYSICS.rotation + 4)),
            velocity: Array.from(native.floats.slice(PHYSICS.linearVelocity, PHYSICS.linearVelocity + 3)),
            angularVelocity: Array.from(native.floats.slice(PHYSICS.angularVelocity, PHYSICS.angularVelocity + 3)),
            sleeping: (native.words[PHYSICS.flags] & PHYSICS.sleepingFlag) !== 0 };
          shapePhysics = { ...owned, colliderCount: options.runtime.engine.queryUnifiedPhysicsColliders(handle).length };
        } catch (error) {
          physicsAuthoring!.runtimeError = error instanceof Error ? error.message : String(error);
        }
        if (shapePhysics && body.character !== undefined) {
          try {
            const character = options.runtime.engine.queryUnifiedPhysicsCharacterStates(new Uint32Array([handle.entityId, handle.entityGeneration]));
            if (character.count !== 1 || character.words[CHARACTER.entityId] !== handle.entityId
              || character.words[CHARACTER.entityGeneration] !== handle.entityGeneration)
              throw new Error("Native character state did not match selected entity");
            shapePhysics.character = {
              grounded: (character.words[CHARACTER.flags] & CHARACTER.groundedFlag) !== 0,
              sliding: (character.words[CHARACTER.flags] & CHARACTER.slidingFlag) !== 0,
              verticalSpeed: character.floats[CHARACTER.verticalSpeed],
            };
          } catch (error) {
            physicsAuthoring!.characterRuntimeError = error instanceof Error ? error.message : String(error);
          }
        }
      }
      const snapshot = {
        shapePhysics,
        physicsAuthoring,
        physics: entity,
        colliderCount,
        colliders,
        mode: options.mode?.() ?? "2d",
        observation: "Read-only · 4 Hz · events recorded while panel open",
        instanceId: id,
        entity: handle,
        gameplay: handle
          ? options.runtime.engine.gameplayEntityDiagnostics(handle)
          : undefined,
        variableScope: "global / scene; no entity variable scope",
        variables:
          options
            .variables?.()
            ?.declarations()
            .slice(0, 32)
            .map((declaration) => ({
              name: declaration.name,
              scope: declaration.scope,
              value: options.variables?.()?.get(declaration.name),
            })) ?? [],
        recentEvents: [...recentEvents],
        runtime: entity
          ? {
              x: entity.x,
              y: entity.y,
              bodyType: entity.bodyType,
              colliderType: entity.colliderType,
              heightSpan:
                entity.heightSpan ??
                options.runtime.engine.getPhysicsBodyHeightSpan(handle!),
            }
          : undefined,
      };
      runtimeSummary.update(snapshot);
      runtimeValue.textContent = JSON.stringify(snapshot, null, 2);
      Object.assign(window, { ferrumPlacementSelectedRuntime: snapshot });
    },
  };
}

function short(value: unknown) {
  const text = JSON.stringify(value) ?? "(absent)";
  return text.length > 500 ? text.slice(0, 500) + "…" : text;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** A prefab library is named relative to the scene file, which may be a URL or a path of either kind. */
export function prefabLibraryFile(scene: string, library: string): string {
  const separator = scene.includes("\\") && !scene.includes("/") ? "\\" : "/";
  const parts = scene.split(/[\\/]/u).slice(0, -1);
  for (const part of library.split("/")) {
    if (part !== "..") parts.push(part);
    else if (parts.length > 1) parts.pop();
  }
  return parts.join(separator);
}
