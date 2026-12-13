import { deepEqual, equal, throws } from "node:assert/strict";
import { test } from "node:test";

import {
  SCENE_AUTHORING_DOCUMENT_FORMAT,
  SCENE_AUTHORING_DOCUMENT_VERSION,
  SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION,
  SCENE_PLACEMENT_PATCH_FORMAT,
  SCENE_PLACEMENT_PATCH_PREFAB_VERSION,
  createScenePlacementViewer,
  instantiateSceneFragment,
  mergeScenePlacementPatch,
  resolveSceneAuthoringDocument,
} from "../src/authoring.js";
import type { SceneAuthoringDocumentSpec, ScenePlacementPatch } from "../src/authoring.js";
import type { SceneCompositionPrefabVariantSpec } from "../src/sceneComposition.js";

const BOX = {
  visual: { kind: "primitive", shape: "rect", width: 40, height: 40, color: "#8a5a2b" },
  collider: { type: "aabb", halfWidth: 20, halfHeight: 20 },
  layer: "wall",
} as const;
const RED = "#c0392b";
const GOLD = "#d4ac0d";

type Instance = NonNullable<NonNullable<SceneAuthoringDocumentSpec["sceneComposition"]["fragments"]>[string]["instances"]>[number];

function scene(instances: Instance[], variants?: Record<string, SceneCompositionPrefabVariantSpec>): SceneAuthoringDocumentSpec {
  return {
    format: SCENE_AUTHORING_DOCUMENT_FORMAT,
    version: SCENE_AUTHORING_DOCUMENT_VERSION,
    sceneComposition: {
      initialFragment: "main",
      prefabs: { box: { props: { components: BOX }, ...(variants === undefined ? {} : { variants }) } },
      fragments: { main: { instances }, other: { instances: [] } },
    },
    behaviorRecipes: { entities: {} },
  } as SceneAuthoringDocumentSpec;
}

function patch(operations: ScenePlacementPatch["operations"], version: ScenePlacementPatch["version"] = SCENE_PLACEMENT_PATCH_PREFAB_VERSION): ScenePlacementPatch {
  return { format: SCENE_PLACEMENT_PATCH_FORMAT, version, operations };
}

function components(document: SceneAuthoringDocumentSpec, id: string): Record<string, unknown> | undefined {
  return instantiateSceneFragment(resolveSceneAuthoringDocument(document).sceneComposition)
    .find((instance) => instance.id === id)?.props.components as Record<string, unknown> | undefined;
}

function colorOf(document: SceneAuthoringDocumentSpec, id: string): unknown {
  return (components(document, id)?.visual as { color?: unknown } | undefined)?.color;
}

function viewerOf(document: SceneAuthoringDocumentSpec) {
  return createScenePlacementViewer({ document, viewport: { cssWidth: 320, cssHeight: 180 } });
}

test("variant operations add, change, rename and remove a variant of a definition", () => {
  const document = scene([{ id: "a", prefab: "box", x: 0, y: 0 }, { id: "b", prefab: "box", x: 40, y: 0 }]);
  const added = mergeScenePlacementPatch(document, patch([
    { kind: "addObjectDefinitionVariant", id: "box", variantId: "red", variant: { props: { componentOverrides: { visual: { color: RED } } } } },
    { kind: "addObjectDefinitionVariant", id: "box", variantId: "big_red", variant: { extends: "red", props: { componentOverrides: { visual: { width: 64 } } } } },
    { kind: "updateInstanceVariant", instanceId: "a", variant: "red" },
    { kind: "updateInstanceVariant", instanceId: "b", variant: "big_red" },
  ]));
  deepEqual(added.changedInstanceIds, ["a", "b"]);
  equal(colorOf(added.document, "a"), RED);
  deepEqual(components(added.document, "b")?.visual, { ...BOX.visual, width: 64, color: RED });

  // The definition grows taller: both variants follow it, each keeping what it changes.
  const taller = mergeScenePlacementPatch(added.document, patch([
    { kind: "updateObjectDefinition", id: "box", components: { ...BOX, visual: { ...BOX.visual, height: 56 } } },
    { kind: "updateObjectDefinitionVariant", id: "box", variantId: "red", componentOverrides: { visual: { color: GOLD } } },
  ])).document;
  deepEqual(components(taller, "b")?.visual, { ...BOX.visual, width: 64, height: 56, color: GOLD });

  // A rename reaches the instances and the variant that extends it.
  const renamed = mergeScenePlacementPatch(taller, patch([
    { kind: "renameObjectDefinitionVariant", id: "box", variantId: "red", nextVariantId: "gold" },
  ]));
  const prefab = renamed.document.sceneComposition.prefabs.box;
  deepEqual(Object.keys(prefab.variants ?? {}), ["gold", "big_red"]);
  equal(prefab.variants?.big_red.extends, "gold");
  equal(renamed.document.sceneComposition.fragments?.main.instances?.[0].variant, "gold");
  deepEqual(renamed.changedInstanceIds, ["a"]);

  // A variant in use or extended stays.
  throws(() => mergeScenePlacementPatch(renamed.document, patch([{ kind: "removeObjectDefinitionVariant", id: "box", variantId: "big_red" }])), /is used by 1 scene instance\(s\): .{1,2}b.{1,2}/);
  throws(() => mergeScenePlacementPatch(renamed.document, patch([{ kind: "removeObjectDefinitionVariant", id: "box", variantId: "gold" }])), /is used by|is extended by/);
  const removed = mergeScenePlacementPatch(renamed.document, patch([
    { kind: "updateInstanceVariant", instanceId: "b", variant: null },
    { kind: "removeObjectDefinitionVariant", id: "box", variantId: "big_red" },
    { kind: "updateInstanceVariant", instanceId: "a", variant: null },
    { kind: "removeObjectDefinitionVariant", id: "box", variantId: "gold" },
  ])).document;
  deepEqual(removed.sceneComposition.prefabs.box, { props: taller.sceneComposition.prefabs.box.props });
  deepEqual(removed.sceneComposition.fragments?.main.instances?.map((instance) => instance.variant), [undefined, undefined]);
});

test("variant operations refuse what the merge cannot keep consistent", () => {
  const document = scene([{ id: "a", prefab: "box", variant: "red", x: 0, y: 0, props: { componentOverrides: { layer: "pickup" } } }], {
    red: { props: { componentOverrides: { visual: { color: RED } } } },
    own: { props: { components: BOX } },
  });
  const merge = (operations: ScenePlacementPatch["operations"], version?: ScenePlacementPatch["version"]) =>
    () => mergeScenePlacementPatch(document, patch(operations, version));
  throws(merge([{ kind: "addObjectDefinitionVariant", id: "box", variantId: "blue", variant: {} }], SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION), /version 6/);
  throws(merge([{ kind: "addObjectDefinitionVariant", id: "box", variantId: "red", variant: {} }]), /already has variant .{1,2}red.{1,2}/);
  throws(merge([{ kind: "addObjectDefinitionVariant", id: "box", variantId: "blue", variant: { extends: "missing" } }]), /has no variant .{1,2}missing.{1,2}/);
  throws(merge([{ kind: "addObjectDefinitionVariant", id: "box", variantId: "blue", variant: { props: { components: BOX, componentOverrides: { layer: "pickup" } } } }]), /cannot be combined/);
  throws(merge([{ kind: "addObjectDefinitionVariant", id: "box", variantId: "blue", variant: { tint: RED } as unknown as SceneCompositionPrefabVariantSpec }]), /is not a variant field/);
  throws(merge([{ kind: "updateObjectDefinitionVariant", id: "box", variantId: "red" }]), /must set components or componentOverrides/);
  throws(merge([{ kind: "updateObjectDefinitionVariant", id: "box", variantId: "red", componentOverrides: { collider: { halfWidth: -4 } } }]), /leaves variant .{1,2}red.{1,2} of object definition .{1,2}box.{1,2} with components that are not valid/);
  throws(merge([{ kind: "renameObjectDefinitionVariant", id: "box", variantId: "red", nextVariantId: "own" }]), /already has variant .{1,2}own.{1,2}/);
  throws(merge([{ kind: "updateInstanceVariant", instanceId: "a", variant: "missing" }]), /has no variant .{1,2}missing.{1,2}/);
  // A whole set given to a variant replaces the fields it changed, and the fields can come back.
  const whole = mergeScenePlacementPatch(document, patch([{ kind: "updateObjectDefinitionVariant", id: "box", variantId: "red", components: { ...BOX, layer: "enemy" } }])).document;
  deepEqual(whole.sceneComposition.prefabs.box.variants?.red, { props: { components: { ...BOX, layer: "enemy" } } });
  const back = mergeScenePlacementPatch(whole, patch([{ kind: "updateObjectDefinitionVariant", id: "box", variantId: "red", components: null, componentOverrides: { visual: { color: RED } } }])).document;
  deepEqual(back.sceneComposition.prefabs.box.variants, document.sceneComposition.prefabs.box.variants);
  // An instance keeps the fields it changes when it takes another variant.
  const own = mergeScenePlacementPatch(document, patch([{ kind: "updateInstanceVariant", instanceId: "a", variant: "own" }])).document;
  deepEqual(components(own, "a"), { ...BOX, layer: "pickup" });
  // An added definition with field overrides in a variant needs version 6.
  throws(merge([{ kind: "addObjectDefinition", id: "lamp", definition: { props: { components: BOX }, variants: { lit: { props: { componentOverrides: { layer: "pickup" } } } } } }], SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION), /version 6/);
});

test("the viewer edits variants as fields on what they inherit and exports them in a mergeable order", () => {
  const document = scene([
    { id: "a", prefab: "box", x: 0, y: 0 },
    { id: "b", prefab: "box", x: 40, y: 0, variant: "red" },
  ], { red: { props: { componentOverrides: { visual: { color: RED } } } } });
  const viewer = viewerOf(document);
  const definition = () => viewer.state().objectDefinitions.find((candidate) => candidate.id === "box")!;
  const variant = (id: string) => definition().variantDetails.find((candidate) => candidate.id === id);
  const instance = (id: string) => viewer.state().instances.find((candidate) => candidate.instanceId === id)!;
  deepEqual(definition().variants, ["red"]);
  deepEqual(variant("red"), {
    id: "red", instanceCount: 1, ownsComponents: false, overriddenComponentPaths: ["visual.color"],
    hasDataSceneComponents: true,
    visual: instance("b").visual, collider: instance("b").collider, componentLayer: instance("b").componentLayer,
  });

  viewer.addObjectDefinitionVariant("box", "gold");
  equal(variant("gold")?.overriddenComponentPaths, undefined);
  viewer.updateObjectDefinitionVariant("box", "gold", { ...BOX, visual: { ...BOX.visual, color: GOLD } });
  deepEqual(variant("gold")?.overriddenComponentPaths, ["visual.color"]);
  viewer.updateInstanceVariant("a", "gold");
  equal(instance("a").variant, "gold");
  equal(instance("a").visual?.kind === "primitive" && instance("a").visual?.color, GOLD);
  deepEqual(variant("gold")?.instanceCount, 1);

  viewer.renameObjectDefinitionVariant("box", "red", "crimson");
  equal(instance("b").variant, "crimson");
  throws(() => viewer.addObjectDefinitionVariant("box", "red"), /reserved until save/);
  throws(() => viewer.addObjectDefinitionVariant("box", "constructor"), /reserved until save/);
  throws(() => viewer.removeObjectDefinitionVariant("box", "crimson"), /is used by 1 scene instance\(s\): .{1,2}b.{1,2}/);

  // The definition widens afterwards: every variant follows the width and keeps its color.
  viewer.updateObjectDefinition("box", { ...BOX, visual: { ...BOX.visual, width: 64 } });
  equal(instance("a").visual?.width, 64);
  equal(instance("b").visual?.kind === "primitive" && instance("b").visual?.color, RED);

  const exported = viewer.exportPatch()!;
  equal(exported.version, SCENE_PLACEMENT_PATCH_PREFAB_VERSION);
  deepEqual(exported.operations.map((operation) => operation.kind), [
    "updateObjectDefinition", "renameObjectDefinitionVariant", "addObjectDefinitionVariant", "updateInstanceVariant",
  ]);
  const saved = mergeScenePlacementPatch(document, exported).document;
  deepEqual(saved.sceneComposition.prefabs.box.variants, {
    crimson: { props: { componentOverrides: { visual: { color: RED } } } },
    gold: { props: { componentOverrides: { visual: { color: GOLD } } } },
  });
  deepEqual(components(saved, "a")?.visual, { ...BOX.visual, width: 64, color: GOLD });
  deepEqual(saved.sceneComposition.fragments?.main.instances?.map((candidate) => candidate.variant), ["gold", "crimson"]);

  // Saved and opened again, nothing is pending and the same variants are there.
  const reopened = viewerOf(saved);
  equal(reopened.exportPatch(), undefined);
  deepEqual(reopened.state().objectDefinitions[0]?.variants, ["crimson", "gold"]);

  // Undo takes the edits back one by one: the definition edit, the rename, then the instance's variant.
  for (let step = 0; step < 3; step++) viewer.undo();
  equal(instance("a").variant, undefined);
  equal(instance("b").variant, "red");
  deepEqual(viewer.exportPatch()?.operations.map((operation) => operation.kind), ["addObjectDefinitionVariant"]);
  viewer.redo();
  equal(instance("a").variant, "gold");
  // A variant renamed back to its saved name leaves no rename.
  viewer.renameObjectDefinitionVariant("box", "red", "crimson");
  viewer.renameObjectDefinitionVariant("box", "crimson", "red");
  deepEqual(viewer.exportPatch()?.operations.map((operation) => operation.kind), ["addObjectDefinitionVariant", "updateInstanceVariant"]);
});

test("a variant added to a renamed definition keeps its objects when it is renamed", () => {
  const viewer = viewerOf(scene([{ id: "a", prefab: "box", x: 0, y: 0 }, { id: "b", prefab: "box", x: 40, y: 0 }]));
  viewer.renameObjectDefinition("box", "crate");
  viewer.addObjectDefinitionVariant("crate", "red");
  viewer.updateObjectDefinitionVariant("crate", "red", { ...BOX, visual: { ...BOX.visual, color: RED } });
  viewer.updateInstanceVariant("a", "red");
  viewer.renameObjectDefinitionVariant("crate", "red", "alarm");
  deepEqual(viewer.state().instances.map((instance) => `${instance.instanceId}:${instance.prefab}:${instance.variant ?? "-"}`), ["a:crate:alarm", "b:crate:-"]);
  const saved = mergeScenePlacementPatch(scene([{ id: "a", prefab: "box", x: 0, y: 0 }, { id: "b", prefab: "box", x: 40, y: 0 }]), viewer.exportPatch()!).document;
  equal(colorOf(saved, "a"), RED);
  equal(saved.sceneComposition.fragments?.main.instances?.[0].variant, "alarm");
});

test("the viewer gives a variant's fields back and removes variants nothing uses", () => {
  const document = scene([{ id: "a", prefab: "box", x: 0, y: 0, variant: "red" }], {
    red: { props: { componentOverrides: { visual: { color: RED, width: 50 } } } },
    spare: { props: { componentOverrides: { layer: "pickup" } } },
  });
  const viewer = viewerOf(document);
  const variant = (id: string) => viewer.state().objectDefinitions[0]?.variantDetails.find((candidate) => candidate.id === id);
  viewer.resetObjectDefinitionVariantOverride("box", "red", "visual.width");
  deepEqual(variant("red")?.overriddenComponentPaths, ["visual.color"]);
  throws(() => viewer.resetObjectDefinitionVariantOverride("box", "red", "visual.width"), /does not override/);
  viewer.resetObjectDefinitionVariantOverride("box", "red");
  equal(variant("red")?.overriddenComponentPaths, undefined);
  throws(() => viewer.resetObjectDefinitionVariantOverride("box", "red"), /sets nothing of its own/);
  viewer.removeObjectDefinitionVariant("box", "spare");
  deepEqual(viewer.state().objectDefinitions[0]?.variants, ["red"]);
  deepEqual(viewer.exportPatch()?.operations, [
    { kind: "updateObjectDefinitionVariant", id: "box", variantId: "red", componentOverrides: null },
    { kind: "removeObjectDefinitionVariant", id: "box", variantId: "spare" },
  ]);
  // A variant of a definition added in the draft travels inside its addObjectDefinition.
  viewer.addObjectDefinition("lamp", { props: { components: BOX } });
  viewer.addObjectDefinitionVariant("lamp", "lit");
  viewer.updateObjectDefinitionVariant("lamp", "lit", { ...BOX, layer: "pickup" });
  viewer.addInstance("main", { id: "lamp_a", prefab: "lamp", variant: "lit", x: 8, y: 8 });
  equal(viewer.state().instances.find((candidate) => candidate.instanceId === "lamp_a")?.componentLayer?.name, "pickup");
  const add = viewer.exportPatch()?.operations.find((operation) => operation.kind === "addObjectDefinition");
  deepEqual(add?.kind === "addObjectDefinition" && add.definition.variants, { lit: { props: { componentOverrides: { layer: "pickup" } } } });
  viewer.renameObjectDefinitionVariant("lamp", "lit", "glow");
  equal(viewer.state().instances.find((candidate) => candidate.instanceId === "lamp_a")?.variant, "glow");
  const saved = mergeScenePlacementPatch(document, viewer.exportPatch()!).document;
  equal(saved.sceneComposition.fragments?.main.instances?.find((candidate) => candidate.id === "lamp_a")?.variant, "glow");
});

test("a variant with props of its own beyond components can still be edited and merged", () => {
  const saved = scene([{ id: "a", prefab: "box", x: 0, y: 0, variant: "once" }], { once: { props: { interactionMode: "once" } } });
  const viewer = viewerOf(saved);
  viewer.updateObjectDefinitionVariant("box", "once", { ...BOX, visual: { ...BOX.visual, color: GOLD } });
  const merged = mergeScenePlacementPatch(saved, viewer.exportPatch()!).document;
  deepEqual(merged.sceneComposition.prefabs.box.variants?.once.props, {
    interactionMode: "once",
    componentOverrides: { visual: { color: GOLD } },
  });
  equal(colorOf(merged, "a"), GOLD);
  // A variant that keeps a whole component set cannot also get field overrides.
  const whole = scene([], { full: { props: { components: BOX } } });
  throws(() => mergeScenePlacementPatch(whole, patch([
    { kind: "updateObjectDefinitionVariant", id: "box", variantId: "full", componentOverrides: { visual: { color: RED } } },
  ])), /cannot be combined with the variant\\?'s components/);
});
