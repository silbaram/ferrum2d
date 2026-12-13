import { deepEqual, equal, ok, throws } from "node:assert/strict";
import { test } from "node:test";

import {
  SCENE_AUTHORING_DOCUMENT_FORMAT,
  SCENE_AUTHORING_DOCUMENT_VERSION,
  SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION,
  SCENE_PLACEMENT_PATCH_FORMAT,
  SCENE_PLACEMENT_PATCH_PREFAB_VERSION,
  SCENE_PREFAB_LIBRARY_FORMAT,
  SCENE_PREFAB_LIBRARY_VERSION,
  createScenePlacementViewer,
  mergeScenePrefabLibraries,
  instantiateSceneFragment,
  mergeScenePlacementPatch,
  resolveSceneCompositionSpec,
} from "../src/authoring.js";
import type { SceneAuthoringDocumentSpec, ScenePlacementPatch } from "../src/authoring.js";
import { instantiateSceneFragmentPlacements } from "../src/sceneComposition.js";
import type { SceneCompositionPrefabSpec, SceneCompositionSpec } from "../src/sceneComposition.js";

const box = (color: string, size = 16) => ({
  props: { components: { visual: { kind: "primitive", shape: "rect", width: size, height: size, color }, collider: { type: "aabb", halfWidth: size / 2, halfHeight: size / 2 }, layer: "wall" } },
});

function composition(prefabs: Record<string, SceneCompositionPrefabSpec>, instances: NonNullable<SceneCompositionSpec["fragments"]>[string]["instances"]): SceneCompositionSpec {
  return { initialFragment: "main", prefabs, fragments: { main: { instances } } };
}

const TURRET = {
  base: box("#555555", 24),
  lamp: { ...box("#ffcc00", 6), variants: { red: { props: { componentOverrides: { visual: { color: "#ff0000" } } } } } },
  turret: {
    ...box("#888888", 20),
    children: [
      { id: "base", prefab: "base", y: 12, layer: -1 },
      { id: "lamp", prefab: "lamp", variant: "red", x: 8, y: -10 },
    ],
  },
} satisfies Record<string, SceneCompositionPrefabSpec>;

const near = (actual: number, expected: number) => ok(Math.abs(actual - expected) < 1e-9, `${actual} ≈ ${expected}`);

test("a prefab places its children with every instance, relative to it", () => {
  const instances = instantiateSceneFragment(composition(TURRET, [
    { id: "t1", prefab: "turret", x: 100, y: 50 },
    { id: "t2", prefab: "turret", x: 0, y: 0, rotationRadians: Math.PI / 2, scale: 2, layer: 3 },
  ]));
  deepEqual(instances.map((instance) => instance.id), ["t1", "t1/base", "t1/lamp", "t2", "t2/base", "t2/lamp"]);
  const byId = Object.fromEntries(instances.map((instance) => [instance.id, instance]));
  deepEqual([byId["t1/base"].x, byId["t1/base"].y, byId["t1/base"].layer], [100, 62, -1]);
  // A turned and scaled parent turns and scales its children with it.
  near(byId["t2/lamp"].x, 20);
  near(byId["t2/lamp"].y, 16);
  equal(byId["t2/lamp"].rotationRadians, Math.PI / 2);
  equal(byId["t2/lamp"].scale, 2);
  equal(byId["t2/base"].layer, 2);
  equal((byId["t2/lamp"].props.components as { visual: { color: string } }).visual.color, "#ff0000");
  equal(byId["t2/lamp"].variant, "red");
  const placements = instantiateSceneFragmentPlacements(composition(TURRET, [{ id: "t1", prefab: "turret", x: 100, y: 50 }]));
  deepEqual(placements[2].placement, {
    kind: "prefabChildInstance", fragment: "main", instanceId: "t1", rootInstanceId: "t1", prefab: "turret", childId: "lamp",
    parentTransform: { x: 100, y: 50, rotationRadians: 0, scale: 1, layer: 0 },
  });
});

test("children nest, follow an include's moves and are refused when they loop or repeat", () => {
  const nested = composition({
    ...TURRET,
    pair: { ...box("#000000", 4), children: [{ id: "left", prefab: "turret", x: -40 }, { id: "right", prefab: "turret", x: 40 }] },
  }, [{ id: "p", prefab: "pair", x: 0, y: 0 }]);
  deepEqual(instantiateSceneFragment(nested).map((instance) => instance.id), [
    "p", "p/left", "p/left/base", "p/left/lamp", "p/right", "p/right/base", "p/right/lamp",
  ]);
  const included = instantiateSceneFragment({
    initialFragment: "room",
    prefabs: TURRET,
    fragments: {
      piece: { instances: [{ id: "t", prefab: "turret" }] },
      room: { include: [{ fragment: "piece", idPrefix: "a.", x: 10, instanceTransforms: { t: { x: 5, y: 5 } } }] },
    },
  });
  deepEqual(included.map((instance) => `${instance.id}@${instance.x},${instance.y}`), ["a.t@15,5", "a.t/base@15,17", "a.t/lamp@23,-5"]);
  throws(() => instantiateSceneFragment({
    initialFragment: "room",
    prefabs: TURRET,
    fragments: {
      piece: { instances: [{ id: "t", prefab: "turret" }] },
      room: { include: [{ fragment: "piece", idPrefix: "a.", instanceTransforms: { "t/lamp": { x: 1 } } }] },
    },
  }), /names a prefab child/);

  const resolve = (prefabs: Record<string, SceneCompositionPrefabSpec>) => () => resolveSceneCompositionSpec(composition(prefabs, []));
  throws(resolve({ a: { ...box("#000"), children: [{ id: "b", prefab: "b" }] }, b: { ...box("#000"), children: [{ id: "a", prefab: "a" }] } }), /would contain itself: (a > b > a|b > a > b)/);
  throws(resolve({ a: { ...box("#000"), children: [{ id: "self", prefab: "a" }] } }), /would contain itself/);
  throws(resolve({ a: box("#000"), b: { ...box("#000"), children: [{ id: "x", prefab: "a" }, { id: "x", prefab: "a" }] } }), /repeats child id \\?'x\\?'/);
  throws(resolve({ a: box("#000"), b: { ...box("#000"), children: [{ id: "x/y", prefab: "a" }] } }), /must not contain \\?'\//);
  throws(resolve({ b: { ...box("#000"), children: [{ id: "x", prefab: "missing" }] } }), /references unknown prefab \\?'missing\\?'/);
  throws(resolve({ a: box("#000"), b: { ...box("#000"), children: [{ id: "x", prefab: "a", variant: "blue" }] } }), /unknown variant \\?'blue\\?'/);
  throws(resolve({ a: box("#000"), b: { ...box("#000"), children: [{ id: "x", prefab: "a", tint: 1 } as never] } }), /is not a prefab child field/);
  const chain: Record<string, SceneCompositionPrefabSpec> = { p0: box("#000") };
  for (let level = 1; level <= 17; level++) chain[`p${level}`] = { ...box("#000"), children: [{ id: "c", prefab: `p${level - 1}` }] };
  throws(resolve(chain), /nest more than 16 levels deep/);
  delete chain.p17;
  resolve(chain)();
  // Sixteen levels below a placed instance resolve and place.
  equal(instantiateSceneFragment(composition(chain, [{ id: "deep", prefab: "p16" }])).length, 17);
  // A variant name is looked up on the prefab itself, not on what every object inherits.
  throws(resolve({ a: box("#000"), b: { ...box("#000"), children: [{ id: "x", prefab: "a", variant: "toString" }] } }), /unknown variant \\?'toString\\?'/);
  // A scene instance named like a child collides with it.
  throws(() => instantiateSceneFragment(composition(TURRET, [{ id: "t", prefab: "turret" }, { id: "t/lamp", prefab: "lamp" }])), /must be unique/);
});

function document(prefabs: Record<string, SceneCompositionPrefabSpec>, instances: NonNullable<SceneCompositionSpec["fragments"]>[string]["instances"]): SceneAuthoringDocumentSpec {
  return {
    format: SCENE_AUTHORING_DOCUMENT_FORMAT,
    version: SCENE_AUTHORING_DOCUMENT_VERSION,
    sceneComposition: composition(prefabs, instances),
    behaviorRecipes: { entities: {} },
  } as SceneAuthoringDocumentSpec;
}

function patch(operations: ScenePlacementPatch["operations"], version: ScenePlacementPatch["version"] = SCENE_PLACEMENT_PATCH_PREFAB_VERSION): ScenePlacementPatch {
  return { format: SCENE_PLACEMENT_PATCH_FORMAT, version, operations };
}

test("child operations add, move and remove a child, and renames reach the children that name a prefab", () => {
  const saved = document(TURRET, [{ id: "t1", prefab: "turret" }, { id: "b1", prefab: "base", x: 200 }]);
  const merged = mergeScenePlacementPatch(saved, patch([
    { kind: "addObjectDefinitionChild", id: "turret", child: { id: "lamp2", prefab: "lamp", x: -8, y: -10 } },
    { kind: "updateObjectDefinitionChild", id: "turret", childId: "lamp", changes: { x: 10, variant: null } },
    { kind: "removeObjectDefinitionChild", id: "turret", childId: "base" },
    { kind: "renameObjectDefinition", id: "lamp", nextId: "light" },
    { kind: "renameObjectDefinitionVariant", id: "light", variantId: "red", nextVariantId: "alarm" },
  ]));
  deepEqual(merged.changedInstanceIds, ["t1"]);
  deepEqual(merged.document.sceneComposition.prefabs.turret.children, [
    { id: "lamp", prefab: "light", x: 10, y: -10 },
    { id: "lamp2", prefab: "light", x: -8, y: -10 },
  ]);
  const withVariant = mergeScenePlacementPatch(saved, patch([
    { kind: "renameObjectDefinitionVariant", id: "lamp", variantId: "red", nextVariantId: "alarm" },
  ])).document;
  equal(withVariant.sceneComposition.prefabs.turret.children?.[1].variant, "alarm");

  const merge = (operations: ScenePlacementPatch["operations"], version?: ScenePlacementPatch["version"]) => () => mergeScenePlacementPatch(saved, patch(operations, version));
  throws(merge([{ kind: "removeObjectDefinition", id: "lamp" }]), /is a child of \\?'turret\\?'/);
  throws(merge([{ kind: "removeObjectDefinitionVariant", id: "lamp", variantId: "red" }]), /is used by children of \\?'turret\\?'/);
  throws(merge([{ kind: "addObjectDefinitionChild", id: "turret", child: { id: "x", prefab: "lamp" } }], SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION), /version 6/);
  throws(merge([{ kind: "addObjectDefinitionChild", id: "turret", child: { id: "lamp", prefab: "lamp" } }]), /already has child \\?'lamp\\?'/);
  throws(merge([{ kind: "addObjectDefinitionChild", id: "turret", child: { id: "x", prefab: "missing" } }]), /references unknown prefab \\?'missing\\?'/);
  throws(merge([{ kind: "addObjectDefinitionChild", id: "base", child: { id: "up", prefab: "turret" } }]), /would contain itself/);
  throws(merge([{ kind: "updateObjectDefinitionChild", id: "turret", childId: "nope", changes: { x: 1 } }]), /has no child \\?'nope\\?'/);
  throws(merge([{ kind: "updateObjectDefinitionChild", id: "turret", childId: "lamp", changes: { scale: 0 } }]), /positive finite number/);
  throws(merge([{ kind: "updateObjectDefinitionChild", id: "turret", childId: "lamp", changes: { prefab: "base" } as never }]), /a change can set/);
  throws(merge([{ kind: "addObjectDefinition", id: "pair", definition: { ...box("#000"), children: [{ id: "a", prefab: "turret" }] } }], SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION), /version 6/);
  // A new scene instance id cannot look like a prefab child's.
  throws(merge([{ kind: "addInstance", fragment: "main", instance: { id: "t2/lamp", prefab: "lamp" } }]), /must not contain/);
  throws(merge([{ kind: "renameInstance", instanceId: "b1", nextInstanceId: "b/1" }]), /must not contain/);
});

test("the viewer shows children read-only, moves them with their instance and edits them on the prefab", () => {
  const saved = document(TURRET, [{ id: "t1", prefab: "turret", x: 100, y: 50 }]);
  const viewer = createScenePlacementViewer({ document: saved, viewport: { cssWidth: 320, cssHeight: 180 } });
  const instance = (id: string) => viewer.state().instances.find((candidate) => candidate.instanceId === id);
  deepEqual(viewer.state().instances.map((candidate) => candidate.instanceId), ["t1", "t1/base", "t1/lamp"]);
  deepEqual(instance("t1/lamp")?.prefabChild, { instanceId: "t1", prefab: "turret", childId: "lamp" });
  equal(instance("t1")?.prefabChild, undefined);
  const turret = () => viewer.state().objectDefinitions.find((definition) => definition.id === "turret")!;
  deepEqual(turret().children.map((child) => child.id), ["base", "lamp"]);
  equal(viewer.state().objectDefinitions.find((definition) => definition.id === "lamp")?.childUseCount, 1);

  // Choosing a child chooses the instance; a child cannot be moved, changed or removed by itself.
  deepEqual(viewer.selectInstance("t1/lamp").selectedInstanceIds, ["t1"]);
  throws(() => viewer.updateInstanceTransform("t1/lamp", { x: 0 }), /is child \\?'lamp\\?' of prefab \\?'turret\\?'. Move \\?'t1\\?'/);
  throws(() => viewer.removeInstance("t1/base"), /is child \\?'base\\?'/);
  viewer.updateInstanceTransform("t1", { x: 140, rotationRadians: Math.PI });
  near(instance("t1/lamp")!.transform.x, 132);
  near(instance("t1/lamp")!.transform.y, 60);
  equal(instance("t1/lamp")!.transform.rotationRadians, Math.PI);
  viewer.renameInstance("t1", "gun");
  deepEqual(viewer.state().instances.map((candidate) => candidate.instanceId), ["gun", "gun/base", "gun/lamp"]);
  // The children are written by the prefab, so the patch moves and renames the instance alone.
  const movedAndRenamed = viewer.exportPatch()!;
  deepEqual(movedAndRenamed.operations.map((operation) => operation.kind), ["renameInstance", "updateTransform"]);
  const renamedScene = mergeScenePlacementPatch(saved, movedAndRenamed).document;
  deepEqual(
    createScenePlacementViewer({ document: renamedScene, viewport: { cssWidth: 320, cssHeight: 180 } }).state().instances
      .map((candidate) => `${candidate.instanceId}@${Math.round(candidate.transform.x)},${Math.round(candidate.transform.y)}`),
    viewer.state().instances.map((candidate) => `${candidate.instanceId}@${Math.round(candidate.transform.x)},${Math.round(candidate.transform.y)}`),
  );
  viewer.removeInstance("gun");
  deepEqual(mergeScenePlacementPatch(saved, viewer.exportPatch()!).document.sceneComposition.fragments?.main.instances, []);
  deepEqual(viewer.state().instances, []);
  viewer.undo();
  viewer.undo();
  viewer.undo();
  equal(viewer.exportPatch(), undefined);

  // Children are edited on the prefab and reach every instance at once.
  viewer.addObjectDefinitionChild("turret", { id: "flag", prefab: "lamp", y: -20 });
  viewer.updateObjectDefinitionChild("turret", "lamp", { x: 12, variant: null });
  viewer.removeObjectDefinitionChild("turret", "base");
  deepEqual(viewer.state().instances.map((candidate) => candidate.instanceId), ["t1", "t1/lamp", "t1/flag"]);
  equal(instance("t1/lamp")?.transform.x, 112);
  equal(instance("t1/lamp")?.variant, undefined);
  throws(() => viewer.removeObjectDefinition("lamp"), /is a child of \\?'turret\\?'/);
  throws(() => viewer.addObjectDefinitionChild("lamp", { id: "loop", prefab: "turret" }), /would contain itself/);
  throws(() => viewer.addObjectDefinitionChild("turret", { id: "flag", prefab: "lamp" }), /already has child \\?'flag\\?'/);
  throws(() => viewer.addInstance("main", { id: "t1/extra", prefab: "lamp" }), /must not contain/);
  throws(() => viewer.renameInstance("t1", "t/1"), /must not contain/);
  viewer.addObjectDefinition("fresh", box("#123456"));
  throws(() => viewer.addObjectDefinitionChild("turret", { id: "f", prefab: "fresh" }), /not saved yet/);
  throws(() => viewer.addObjectDefinitionChild("fresh", { id: "f", prefab: "lamp" }), /not saved yet/);
  viewer.undo();
  // A rename of a prefab a child names keeps the child on it.
  viewer.renameObjectDefinition("lamp", "light");
  deepEqual(turret().children.map((child) => `${child.id}:${child.prefab}`), ["lamp:light", "flag:light"]);
  const exported = viewer.exportPatch()!;
  equal(exported.version, SCENE_PLACEMENT_PATCH_PREFAB_VERSION);
  deepEqual(exported.operations.map((operation) => operation.kind), [
    "removeObjectDefinitionChild", "updateObjectDefinitionChild", "addObjectDefinitionChild", "renameObjectDefinition",
  ]);
  const merged = mergeScenePlacementPatch(saved, exported).document;
  deepEqual(merged.sceneComposition.prefabs.turret.children, [
    { id: "lamp", prefab: "light", x: 12, y: -10 },
    { id: "flag", prefab: "light", y: -20 },
  ]);
  const reopened = createScenePlacementViewer({ document: merged, viewport: { cssWidth: 320, cssHeight: 180 } });
  equal(reopened.exportPatch(), undefined);
  deepEqual(reopened.state().instances.map((candidate) => `${candidate.instanceId}@${candidate.transform.x},${candidate.transform.y}`), [
    "t1@100,50", "t1/lamp@112,40", "t1/flag@100,30",
  ]);
});

test("a draft variant that a child uses keeps the child when it is renamed", () => {
  const saved = document(TURRET, [{ id: "t1", prefab: "turret" }]);
  const viewer = createScenePlacementViewer({ document: saved, viewport: { cssWidth: 320, cssHeight: 180 } });
  viewer.addObjectDefinitionVariant("lamp", "blue");
  viewer.updateObjectDefinitionChild("turret", "lamp", { variant: "blue" });
  viewer.renameObjectDefinitionVariant("lamp", "blue", "navy");
  equal(viewer.state().instances.find((candidate) => candidate.instanceId === "t1/lamp")?.variant, "navy");
  const merged = mergeScenePlacementPatch(saved, viewer.exportPatch()!).document;
  equal(merged.sceneComposition.prefabs.turret.children?.[1].variant, "navy");
  ok(merged.sceneComposition.prefabs.lamp.variants?.navy !== undefined);
});

test("a child's own field changes are checked when a patch merges, and a new prefab starts without children", () => {
  const saved = document(TURRET, [{ id: "t1", prefab: "turret" }]);
  throws(() => mergeScenePlacementPatch(saved, patch([
    { kind: "addObjectDefinitionChild", id: "turret", child: { id: "wide", prefab: "base", props: { componentOverrides: { visual: { width: -5 } } } } },
  ])), /children\.2\.props\.componentOverrides.*leaves child \\?'wide\\?' of object definition \\?'turret\\?'/);
  const fine = mergeScenePlacementPatch(saved, patch([
    { kind: "addObjectDefinitionChild", id: "turret", child: { id: "wide", prefab: "base", props: { componentOverrides: { visual: { width: 40 } } } } },
  ])).document;
  equal((instantiateSceneFragment(fine.sceneComposition).find((instance) => instance.id === "t1/wide")?.props.components as { visual: { width: number } }).visual.width, 40);
  const viewer = createScenePlacementViewer({ document: saved, viewport: { cssWidth: 320, cssHeight: 180 } });
  throws(() => viewer.addObjectDefinition("pair", { ...box("#000"), children: [{ id: "a", prefab: "turret" }] }), /starts without children/);
});

test("a prefab in a shared file names only prefabs of that file as children", () => {
  const LIBRARY = "prefabs/turrets.prefab-library.json";
  const file = (prefabs: Record<string, SceneCompositionPrefabSpec>) => ({ format: SCENE_PREFAB_LIBRARY_FORMAT, version: SCENE_PREFAB_LIBRARY_VERSION, prefabs });
  const listed = (prefabs: Record<string, SceneCompositionPrefabSpec>, instances: Parameters<typeof document>[1]) => {
    const scene = document(prefabs, instances);
    return { ...scene, sceneComposition: { ...scene.sceneComposition, prefabLibraries: [LIBRARY] } } as SceneAuthoringDocumentSpec;
  };
  // A file whose child names a prefab it does not hold is refused when a scene reads it.
  throws(
    () => mergeScenePrefabLibraries(listed({ base: TURRET.base }, []), { [LIBRARY]: file({ turret: TURRET.turret, lamp: TURRET.lamp }) }),
    /children\/0\/prefab.*names prefab \\?'base\\?', which is not in this file/,
  );
  const shared = mergeScenePrefabLibraries(listed({}, [{ id: "t1", prefab: "turret" }]), { [LIBRARY]: file(TURRET) });
  const local = document(TURRET, [{ id: "t1", prefab: "turret" }]);
  const merge = (document: SceneAuthoringDocumentSpec, operations: ScenePlacementPatch["operations"]) => () =>
    mergeScenePlacementPatch(document, patch(operations), { prefabLibraries: { [LIBRARY]: file({}) } });
  // Moving the outer prefab alone, or one of its children alone, would split them across files.
  throws(merge(local, [{ kind: "moveObjectDefinition", id: "turret", library: LIBRARY }]), /its child \\?'base\\?' names prefab \\?'base\\?' kept in the scene file/);
  throws(merge(shared, [{ kind: "moveObjectDefinition", id: "base", library: null }]), /prefab \\?'turret\\?' is kept in prefab library/);
  mergeScenePlacementPatch(local, patch([
    { kind: "moveObjectDefinition", id: "base", library: LIBRARY },
    { kind: "moveObjectDefinition", id: "lamp", library: LIBRARY },
    { kind: "moveObjectDefinition", id: "turret", library: LIBRARY },
  ]), { prefabLibraries: { [LIBRARY]: file({}) } });
  // The viewer refuses the same edits before they reach a patch.
  const viewer = createScenePlacementViewer({ document: shared, viewport: { cssWidth: 320, cssHeight: 180 } });
  throws(() => viewer.moveObjectDefinition("base", null), /object definition \\?'turret\\?' is kept in prefab library .*names \\?'base\\?' kept in this scene\\?'s file/);
  equal(viewer.exportPatch(), undefined);
  const mixed = createScenePlacementViewer({
    document: mergeScenePrefabLibraries(listed({ crate: box("#8a5a2b") }, [{ id: "t1", prefab: "turret" }]), { [LIBRARY]: file(TURRET) }),
    viewport: { cssWidth: 320, cssHeight: 180 },
  });
  throws(() => mixed.addObjectDefinitionChild("turret", { id: "crate", prefab: "crate" }), /names \\?'crate\\?' kept in this scene\\?'s file/);
  mixed.addObjectDefinitionChild("crate", { id: "turret", prefab: "turret" });
  equal(mixed.state().instances.length, 3);
});

test("an instance added in the draft shows its prefab's children, read-only, before it is saved", () => {
  const saved = document(TURRET, []);
  const viewer = createScenePlacementViewer({ document: saved, viewport: { cssWidth: 320, cssHeight: 180 } });
  viewer.addInstance("main", { id: "new", prefab: "turret", x: 10, y: 20 });
  const at = () => viewer.state().instances.map((candidate) =>
    `${candidate.instanceId}@${Math.round(candidate.transform.x)},${Math.round(candidate.transform.y)}${candidate.prefabChild ? `<${candidate.prefabChild.instanceId}` : ""}`);
  deepEqual(at(), ["new@10,20", "new/base@10,32<new", "new/lamp@18,10<new"]);
  equal(viewer.state().instances.find((candidate) => candidate.instanceId === "new/lamp")?.variant, "red");
  // Choosing a child chooses the added instance; the child cannot be edited by itself.
  deepEqual(viewer.selectInstance("new/lamp").selectedInstanceIds, ["new"]);
  throws(() => viewer.updateInstanceTransform("new/base", { x: 0 }), /is child \\?'base\\?' of prefab \\?'turret\\?'. Move \\?'new\\?'/);
  viewer.updateInstanceTransform("new", { x: 40 });
  viewer.renameInstance("new", "gun");
  deepEqual(at(), ["gun@40,20", "gun/base@40,32<gun", "gun/lamp@48,10<gun"]);
  // Saved, it reads back the same, and the patch adds the instance alone.
  const exported = viewer.exportPatch()!;
  deepEqual(exported.operations.map((operation) => operation.kind), ["addInstance"]);
  const reopened = createScenePlacementViewer({ document: mergeScenePlacementPatch(saved, exported).document, viewport: { cssWidth: 320, cssHeight: 180 } });
  deepEqual(reopened.state().instances.map((candidate) => `${candidate.instanceId}@${Math.round(candidate.transform.x)},${Math.round(candidate.transform.y)}`),
    ["gun@40,20", "gun/base@40,32", "gun/lamp@48,10"]);
  viewer.removeInstance("gun");
  deepEqual(viewer.state().instances, []);
});
