import { deepEqual, equal, throws } from "node:assert/strict";
import { test } from "node:test";

import {
  SCENE_AUTHORING_DOCUMENT_FORMAT,
  SCENE_AUTHORING_DOCUMENT_VERSION,
  SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION,
  SCENE_PLACEMENT_PATCH_FORMAT,
  SCENE_PLACEMENT_PATCH_PREFAB_VERSION,
  SCENE_PLACEMENT_PATCH_VERSION,
  createScenePlacementViewer,
  instantiateSceneFragment,
  mergeScenePlacementPatch,
  resolveSceneAuthoringDocument,
} from "../src/authoring.js";
import type { SceneAuthoringDocumentSpec, ScenePlacementPatch } from "../src/authoring.js";
import type { SceneCompositionPrefabSpec } from "../src/sceneComposition.js";

const BOX = {
  visual: { kind: "primitive", shape: "rect", width: 40, height: 40, color: "#8a5a2b" },
  collider: { type: "aabb", halfWidth: 20, halfHeight: 20 },
  layer: "wall",
} as const;
const RED = "#c0392b";
const GOLD = "#d4ac0d";
const OWN = { ...BOX, visual: { ...BOX.visual, width: 64, color: GOLD } };

type Instance = NonNullable<NonNullable<SceneAuthoringDocumentSpec["sceneComposition"]["fragments"]>[string]["instances"]>[number];

function scene(instances: Instance[], prefabs: Record<string, SceneCompositionPrefabSpec> = {}): SceneAuthoringDocumentSpec {
  return {
    format: SCENE_AUTHORING_DOCUMENT_FORMAT,
    version: SCENE_AUTHORING_DOCUMENT_VERSION,
    sceneComposition: {
      initialFragment: "main",
      prefabs: {
        box: { props: { components: BOX, behaviorRecipes: "hero" }, variants: { red: { props: { componentOverrides: { visual: { color: RED } } } } } },
        plain: { props: { components: BOX } },
        ...prefabs,
      },
      fragments: { main: { instances } },
    },
    behaviorRecipes: { entities: { hero: { recipes: [{ kind: "collisionPickup", target: "other" }] } } },
  } as SceneAuthoringDocumentSpec;
}

function patch(operations: ScenePlacementPatch["operations"], version: ScenePlacementPatch["version"] = SCENE_PLACEMENT_PATCH_PREFAB_VERSION): ScenePlacementPatch {
  return { format: SCENE_PLACEMENT_PATCH_FORMAT, version, operations };
}

function resolved(document: SceneAuthoringDocumentSpec, id: string) {
  return instantiateSceneFragment(resolveSceneAuthoringDocument(document).sceneComposition).find((instance) => instance.id === id);
}

function viewerOf(document: SceneAuthoringDocumentSpec) {
  return createScenePlacementViewer({ document, viewport: { cssWidth: 320, cssHeight: 180 } });
}

test("updateInstancePrefab makes an instance use another definition and drops what it had of the old one", () => {
  const document = scene([
    { id: "a", prefab: "box", variant: "red", x: 10, y: 20, props: { componentOverrides: { visual: { width: 64 } }, note: "keep" } },
    { id: "b", prefab: "box", x: 50, y: 0, props: { components: OWN } },
  ]);
  const merged = mergeScenePlacementPatch(document, patch([
    { kind: "updateInstancePrefab", instanceId: "a", prefab: "plain" },
    { kind: "updateInstancePrefab", instanceId: "b", prefab: "plain" },
  ]));
  deepEqual(merged.changedInstanceIds, ["a", "b"]);
  deepEqual(merged.document.sceneComposition.fragments?.main.instances, [
    { id: "a", prefab: "plain", x: 10, y: 20, props: { note: "keep" } },
    { id: "b", prefab: "plain", x: 50, y: 0 },
  ]);
  deepEqual(resolved(merged.document, "a")?.props.components, BOX);
  throws(() => mergeScenePlacementPatch(document, patch([{ kind: "updateInstancePrefab", instanceId: "a", prefab: "missing" }])),
    /references unknown object definition \\?'missing\\?'/);
  throws(() => mergeScenePlacementPatch(document, patch([{ kind: "updateInstancePrefab", instanceId: "a", prefab: "plain" }], SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION)),
    /version 6/);
});

test("a definition made from an instance is used by it at once, in one undo step, and saves after the definition", () => {
  const document = scene([
    { id: "own", prefab: "box", x: 10, y: 20, props: { components: OWN } },
    { id: "other", prefab: "box", x: 90, y: 0 },
  ]);
  const viewer = viewerOf(document);
  const instance = (id: string) => viewer.state().instances.find((candidate) => candidate.instanceId === id)!;
  const definition = (id: string) => viewer.state().objectDefinitions.find((candidate) => candidate.id === id);
  viewer.addObjectDefinition("crate", { props: { components: OWN } }, { instanceId: "own" });
  equal(instance("own").prefab, "crate");
  equal(instance("own").ownsComponents, false);
  equal(instance("own").visual?.width, 64);
  deepEqual([definition("crate")?.instanceCount, definition("box")?.instanceCount, definition("box")?.ownComponentsCount], [1, 1, 0]);
  // The behavior binding the instance inherited comes along.
  deepEqual(viewer.exportPatch(), patch([
    { kind: "addObjectDefinition", id: "crate", definition: { props: { components: OWN } } },
    { kind: "updateBehaviorBinding", target: { kind: "objectDefinition", id: "crate" }, behaviorRecipes: "hero" },
    { kind: "updateInstancePrefab", instanceId: "own", prefab: "crate" },
  ]));

  // Until it is saved, the instance follows edits of the new definition, and its rename.
  viewer.updateObjectDefinition("crate", { ...OWN, visual: { ...OWN.visual, color: RED } });
  equal(instance("own").visual?.kind === "primitive" && instance("own").visual?.color, RED);
  viewer.renameObjectDefinition("crate", "chest");
  equal(instance("own").prefab, "chest");
  throws(() => viewer.removeObjectDefinition("chest"), /is used by 1 scene instance\(s\): \\?'own\\?'/);
  const saved = mergeScenePlacementPatch(document, viewer.exportPatch()!).document;
  deepEqual(saved.sceneComposition.fragments?.main.instances?.[0], { id: "own", prefab: "chest", x: 10, y: 20 });
  deepEqual(resolved(saved, "own")?.props, { components: { ...OWN, visual: { ...OWN.visual, color: RED } }, behaviorRecipes: "hero" });
  equal(viewerOf(saved).exportPatch(), undefined);

  // Undo takes back the rename, the edit, and then the definition and the switch together.
  viewer.undo();
  viewer.undo();
  equal(instance("own").prefab, "crate");
  viewer.undo();
  equal(instance("own").prefab, "box");
  equal(instance("own").ownsComponents, true);
  equal(definition("crate"), undefined);
  equal(viewer.exportPatch(), undefined);
});

test("an instance switched in the draft keeps what it is given afterwards", () => {
  const document = scene([{ id: "a", prefab: "box", variant: "red", x: 0, y: 0, props: { componentOverrides: { visual: { width: 64 } } } }]);
  const viewer = viewerOf(document);
  const instance = () => viewer.state().instances.find((candidate) => candidate.instanceId === "a")!;
  viewer.updateInstancePrefab("a", "plain");
  equal(instance().variant, undefined);
  equal(instance().overriddenComponentPaths, undefined);
  deepEqual(viewer.exportPatch(), patch([{ kind: "updateInstancePrefab", instanceId: "a", prefab: "plain" }]));
  // A field of its own, given after the switch, is written after it: the switch drops the old ones.
  viewer.updateInstanceComponents("a", { ...BOX, visual: { ...BOX.visual, width: 64 } });
  deepEqual(instance().overriddenComponentPaths, ["visual.width"]);
  deepEqual(viewer.exportPatch(), patch([
    { kind: "updateInstancePrefab", instanceId: "a", prefab: "plain" },
    { kind: "updateComponentOverrides", instanceId: "a", overrides: { visual: { width: 64 } } },
  ]));
  const saved = mergeScenePlacementPatch(document, viewer.exportPatch()!).document;
  deepEqual(saved.sceneComposition.fragments?.main.instances?.[0], { id: "a", prefab: "plain", x: 0, y: 0, props: { componentOverrides: { visual: { width: 64 } } } });
  // Back on its saved definition, it is still a switch: the saved variant stays dropped.
  viewer.updateInstancePrefab("a", "box");
  deepEqual(viewer.exportPatch(), patch([{ kind: "updateInstancePrefab", instanceId: "a", prefab: "box" }]));
  equal(instance().variant, undefined);
  viewer.updateInstanceVariant("a", "red");
  deepEqual(viewer.exportPatch(), patch([
    { kind: "updateInstancePrefab", instanceId: "a", prefab: "box" },
    { kind: "updateInstanceVariant", instanceId: "a", variant: "red" },
  ]));
  equal(resolved(mergeScenePlacementPatch(document, viewer.exportPatch()!).document, "a")?.variant, "red");
  // A removed instance needs no switch.
  viewer.removeInstance("a");
  deepEqual(viewer.exportPatch(), patch([{ kind: "removeInstance", instanceId: "a" }], SCENE_PLACEMENT_PATCH_VERSION));
});

test("an instance added in the draft can be made into a definition too", () => {
  const viewer = viewerOf(scene([]));
  viewer.addInstance("main", { id: "new", prefab: "plain", x: 5, y: 5, props: { components: OWN } });
  viewer.addObjectDefinition("crate", { props: { components: OWN } }, { instanceId: "new" });
  const instance = viewer.state().instances.find((candidate) => candidate.instanceId === "new")!;
  deepEqual([instance.prefab, instance.ownsComponents, instance.visual?.width], ["crate", false, 64]);
  deepEqual(viewer.exportPatch()?.operations, [
    { kind: "addObjectDefinition", id: "crate", definition: { props: { components: OWN } } },
    { kind: "addInstance", fragment: "main", instance: { id: "new", prefab: "crate", x: 5, y: 5 } },
  ]);
});

test("a definition is not made from an instance that is locked or would lose what it inherits", () => {
  const document = scene([
    { id: "a", prefab: "box", x: 0, y: 0 },
    { id: "t", prefab: "turret", x: 90, y: 0 },
    { id: "g", prefab: "game", x: 0, y: 90 },
  ], {
    turret: { props: { components: BOX }, children: [{ id: "lamp", prefab: "plain", y: -20 }] },
    game: { props: { components: BOX, hp: 5 } },
  });
  const viewer = viewerOf(document);
  viewer.setInstancesLocked(["a"], true);
  throws(() => viewer.addObjectDefinition("crate", { props: { components: BOX } }, { instanceId: "a" }), /locked/);
  throws(() => viewer.addObjectDefinition("gun", { props: { components: BOX } }, { instanceId: "t" }),
    /uses object definition \\?'turret\\?', which has children; a new object definition starts without children/);
  throws(() => viewer.addObjectDefinition("gun", { props: { components: BOX } }, { instanceId: "g" }),
    /inherits props.hp from object definition \\?'game\\?', which a placement patch cannot write/);
  // Nothing was added: the whole edit is refused.
  deepEqual(viewer.state().objectDefinitions.map((candidate) => candidate.id), ["box", "plain", "turret", "game"]);
  equal(viewer.exportPatch(), undefined);
  // Without the instance, the definition is made as before.
  viewer.addObjectDefinition("gun", { props: { components: BOX } });
  equal(viewer.state().instances.find((candidate) => candidate.instanceId === "t")?.prefab, "turret");
});
