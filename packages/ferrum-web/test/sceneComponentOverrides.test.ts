import { deepEqual, equal, throws } from "node:assert/strict";
import { test } from "node:test";

import {
  SCENE_AUTHORING_DOCUMENT_FORMAT,
  SCENE_AUTHORING_DOCUMENT_VERSION,
  SCENE_PLACEMENT_PATCH_FORMAT,
  SCENE_PLACEMENT_PATCH_PREFAB_VERSION,
  applyDataSceneComponentOverrides,
  createScenePlacementViewer,
  dataSceneComponentOverridePaths,
  diffDataSceneComponents,
  instantiateSceneFragment,
  mergeScenePlacementPatch,
  removeDataSceneComponentOverride,
  resolveSceneAuthoringDocument,
} from "../src/authoring.js";
import type { SceneAuthoringDocumentSpec, ScenePlacementPatch } from "../src/authoring.js";

const BOX = {
  visual: { kind: "primitive", shape: "rect", width: 40, height: 40, color: "#8a5a2b" },
  collider: { type: "aabb", halfWidth: 20, halfHeight: 20 },
  layer: "wall",
} as const;
const RED = "#c0392b";

type Instance = NonNullable<NonNullable<SceneAuthoringDocumentSpec["sceneComposition"]["fragments"]>[string]["instances"]>[number];

function scene(instances: Instance[], extra: Record<string, unknown> = {}): SceneAuthoringDocumentSpec {
  return {
    format: SCENE_AUTHORING_DOCUMENT_FORMAT,
    version: SCENE_AUTHORING_DOCUMENT_VERSION,
    sceneComposition: {
      initialFragment: "main",
      prefabs: { box: { props: { components: BOX }, ...extra } },
      fragments: { main: { instances } },
    },
    behaviorRecipes: { entities: {} },
  } as SceneAuthoringDocumentSpec;
}

function patch(operations: ScenePlacementPatch["operations"], version: ScenePlacementPatch["version"] = SCENE_PLACEMENT_PATCH_PREFAB_VERSION): ScenePlacementPatch {
  return { format: SCENE_PLACEMENT_PATCH_FORMAT, version, operations };
}

function components(document: SceneAuthoringDocumentSpec, id: string): unknown {
  return instantiateSceneFragment(resolveSceneAuthoringDocument(document).sceneComposition)
    .find((instance) => instance.id === id)?.props.components;
}

function viewerOf(document: SceneAuthoringDocumentSpec) {
  return createScenePlacementViewer({ document, viewport: { cssWidth: 320, cssHeight: 180 } });
}

test("overrides merge objects by key, replace arrays and values, delete on null and replace another kind", () => {
  const inherited = { visual: { kind: "primitive", width: 40, tags: ["a", "b"], shadow: { shape: "ellipse", scale: 1 } }, layer: "wall" };
  deepEqual(
    applyDataSceneComponentOverrides(inherited, { visual: { width: 56, tags: ["c"], shadow: { scale: 2 } }, layer: null }),
    { visual: { kind: "primitive", width: 56, tags: ["c"], shadow: { shape: "ellipse", scale: 2 } } },
  );
  // Another kind shares no fields with the inherited visual, so nothing of it is kept.
  deepEqual(
    applyDataSceneComponentOverrides(inherited, { visual: { kind: "sprite", asset: "hero" } }).visual,
    { kind: "sprite", asset: "hero" },
  );
  deepEqual(inherited.visual.tags, ["a", "b"]);

  const cases: Parameters<typeof diffDataSceneComponents>[1][] = [
    { visual: { kind: "primitive", width: 56, tags: ["c"], shadow: { shape: "ellipse", scale: 2 } } },
    { visual: { kind: "sprite", asset: "hero" }, layer: "wall" },
    { visual: { kind: "primitive", width: 40, tags: ["a", "b"] }, layer: "pickup", body: { type: "static" } },
    inherited,
  ];
  for (const next of cases) deepEqual(applyDataSceneComponentOverrides(inherited, diffDataSceneComponents(inherited, next)), next);
  deepEqual(diffDataSceneComponents(inherited, inherited), {});
  deepEqual(diffDataSceneComponents(inherited, { ...inherited, layer: "pickup" }), { layer: "pickup" });

  const overrides = { visual: { color: RED, shadow: { scale: 2 } }, layer: "pickup" };
  deepEqual(dataSceneComponentOverridePaths(overrides, { visual: { shadow: {} } }), ["visual.color", "visual.shadow.scale", "layer"]);
  // A visual of another kind is one change, not one per field.
  deepEqual(dataSceneComponentOverridePaths({ visual: { kind: "sprite", asset: "hero" } }, inherited), ["visual"]);
  deepEqual(removeDataSceneComponentOverride(overrides, "visual.shadow.scale"), { visual: { color: RED }, layer: "pickup" });
  deepEqual(removeDataSceneComponentOverride({ visual: { color: RED } }, "visual.color"), undefined);
  deepEqual(removeDataSceneComponentOverride(overrides, "visual.missing"), overrides);
  // A visual that takes the place of a legacy sprite component is one change, given back as one.
  const legacy = { sprite: null, visual: { kind: "sprite", texture: "crate", width: 20, height: 16 }, layer: "pickup" };
  deepEqual(dataSceneComponentOverridePaths(legacy, { sprite: { texture: "crate", width: 16, height: 16 }, layer: "wall" }), ["visual", "layer"]);
  deepEqual(removeDataSceneComponentOverride(legacy, "visual"), { layer: "pickup" });
});

test("an instance with overrides follows its prefab except for the fields it changes", () => {
  const document = scene([
    { id: "plain", prefab: "box", x: 0, y: 0 },
    { id: "red", prefab: "box", x: 40, y: 0, props: { componentOverrides: { visual: { color: RED } } } },
  ]);
  deepEqual(components(document, "plain"), BOX);
  deepEqual(components(document, "red"), { ...BOX, visual: { ...BOX.visual, color: RED } });
  const red = instantiateSceneFragment(resolveSceneAuthoringDocument(document).sceneComposition).find((instance) => instance.id === "red");
  deepEqual(red?.componentOverrides, { visual: { color: RED } });
  deepEqual(red?.inheritedComponents, BOX);
  equal(red?.props.componentOverrides, undefined);

  // The prefab grows: the red box grows with it and stays red.
  const grown = mergeScenePlacementPatch(document, patch([
    { kind: "updateObjectDefinition", id: "box", components: { ...BOX, visual: { ...BOX.visual, width: 64 } } },
  ])).document;
  deepEqual(components(grown, "red"), { ...BOX, visual: { ...BOX.visual, width: 64, color: RED } });
});

test("a variant changes fields of its prefab, and an instance changes fields of the variant", () => {
  const document = scene(
    [{ id: "big_red", prefab: "box", variant: "big", x: 0, y: 0, props: { componentOverrides: { visual: { color: RED } } } }],
    { variants: {
      big: { props: { componentOverrides: { visual: { width: 80 } } } },
      bigger: { extends: "big", props: { componentOverrides: { visual: { height: 80 } } } },
    } },
  );
  deepEqual(components(document, "big_red"), { ...BOX, visual: { ...BOX.visual, width: 80, color: RED } });
  const prefab = resolveSceneAuthoringDocument(document).sceneComposition.prefabs.box;
  deepEqual((prefab.variants.bigger.props.components as typeof BOX).visual, { ...BOX.visual, width: 80, height: 80 });
  equal(prefab.variants.big.props.componentOverrides, undefined);
});

test("overrides are refused where there is nothing to change or the meaning would be unclear", () => {
  const both = scene([{ id: "a", prefab: "box", props: { components: BOX, componentOverrides: { layer: "pickup" } } }]);
  throws(() => resolveSceneAuthoringDocument(both), /cannot be combined with components/);
  throws(() => resolveSceneAuthoringDocument(scene([{ id: "a", prefab: "box", props: { componentOverrides: "red" } } as unknown as Instance])), /must be an object/);
  const onPrefab = scene([]);
  (onPrefab.sceneComposition.prefabs as Record<string, { props: Record<string, unknown> }>).box.props.componentOverrides = { layer: "pickup" };
  throws(() => resolveSceneAuthoringDocument(onPrefab), /a prefab has nothing to override/);
  const marker = scene([{ id: "a", prefab: "spot", props: { componentOverrides: { layer: "pickup" } } }]);
  (marker.sceneComposition.prefabs as Record<string, unknown>).spot = {};
  throws(() => instantiateSceneFragment(resolveSceneAuthoringDocument(marker).sceneComposition), /has no inherited components to change/);
  const include = scene([]);
  (include.sceneComposition.fragments as Record<string, unknown>).room = { include: [{ fragment: "main", props: { componentOverrides: { layer: "pickup" } } }] };
  throws(() => resolveSceneAuthoringDocument(include), /is read on an instance or a prefab variant/);
});

test("updateComponentOverrides sets, replaces and removes an instance's field overrides", () => {
  const document = scene([{ id: "a", prefab: "box", x: 0, y: 0 }, { id: "own", prefab: "box", x: 0, y: 0, props: { components: BOX } }]);
  const red = mergeScenePlacementPatch(document, patch([{ kind: "updateComponentOverrides", instanceId: "a", overrides: { visual: { color: RED } } }]));
  deepEqual(red.document.sceneComposition.fragments?.main.instances?.[0].props, { componentOverrides: { visual: { color: RED } } });
  deepEqual(red.changedInstanceIds, ["a"]);
  const cleared = mergeScenePlacementPatch(red.document, patch([{ kind: "updateComponentOverrides", instanceId: "a", overrides: null }])).document;
  deepEqual(cleared.sceneComposition.fragments?.main.instances?.[0], { id: "a", prefab: "box", x: 0, y: 0 });

  throws(() => mergeScenePlacementPatch(document, patch([{ kind: "updateComponentOverrides", instanceId: "a", overrides: { layer: "pickup" } }], 5)), /version 6/);
  throws(() => mergeScenePlacementPatch(document, patch([{ kind: "updateComponentOverrides", instanceId: "a", overrides: null }])), /has no component overrides to remove/);
  throws(() => mergeScenePlacementPatch(document, patch([{ kind: "updateComponentOverrides", instanceId: "a", overrides: {} }])), /must be an object with the changed fields/);
  throws(() => mergeScenePlacementPatch(document, patch([{ kind: "updateComponentOverrides", instanceId: "own", overrides: { layer: "pickup" } }])), /has its own components/);
  // The result is checked as components, so a field that makes them invalid names the instance.
  throws(
    () => mergeScenePlacementPatch(document, patch([{ kind: "updateComponentOverrides", instanceId: "a", overrides: { collider: { halfWidth: -4 } } }])),
    /componentOverrides.*scene instance .{1,2}a.{1,2} with components that are not valid/,
  );
  // An instance that takes its own whole set gives up the fields it changed, in one step each way.
  const whole = mergeScenePlacementPatch(red.document, patch([{ kind: "updateComponents", instanceId: "a", components: BOX }])).document;
  deepEqual(whole.sceneComposition.fragments?.main.instances?.[0].props, { components: BOX });
  const back = mergeScenePlacementPatch(whole, patch([
    { kind: "updateComponents", instanceId: "a", components: null },
    { kind: "updateComponentOverrides", instanceId: "a", overrides: { visual: { color: RED } } },
  ])).document;
  deepEqual(components(back, "a"), components(red.document, "a"));
  // A new instance may be added with its overrides, a new definition may not carry any.
  const added = mergeScenePlacementPatch(document, patch([
    { kind: "addInstance", fragment: "main", instance: { id: "b", prefab: "box", x: 8, y: 8, props: { componentOverrides: { layer: "pickup" } } } },
  ])).document;
  deepEqual(components(added, "b"), { ...BOX, layer: "pickup" });
  throws(() => mergeScenePlacementPatch(document, patch([
    { kind: "addInstance", fragment: "main", instance: { id: "b", prefab: "box", props: { componentOverrides: { layer: "pickup" } } } },
  ], 5)), /version 6/);
  throws(() => mergeScenePlacementPatch(document, patch([
    { kind: "addObjectDefinition", id: "lamp", definition: { props: { componentOverrides: { layer: "pickup" } } } },
  ])), /an object definition has nothing to override/);
});

test("the viewer keeps only the changed fields of an instance that follows its definition", () => {
  const document = scene([
    { id: "a", prefab: "box", x: 0, y: 0 },
    { id: "b", prefab: "box", x: 40, y: 0 },
    { id: "own", prefab: "box", x: 80, y: 0, props: { components: BOX } },
  ]);
  const viewer = viewerOf(document);
  const instance = (id: string) => viewer.state().instances.find((candidate) => candidate.instanceId === id)!;
  const summary = () => {
    const definition = viewer.state().objectDefinitions.find((candidate) => candidate.id === "box")!;
    return [definition.instanceCount, definition.ownComponentsCount, definition.overriddenComponentsCount];
  };
  deepEqual(summary(), [3, 1, 0]);

  viewer.updateInstanceComponents("a", { ...BOX, visual: { ...BOX.visual, color: RED } });
  equal(instance("a").ownsComponents, false);
  deepEqual(instance("a").overriddenComponentPaths, ["visual.color"]);
  deepEqual(summary(), [3, 1, 1]);
  deepEqual(viewer.exportPatch(), patch([{ kind: "updateComponentOverrides", instanceId: "a", overrides: { visual: { color: RED } } }]));

  // The definition changes afterwards: the instance follows the new width and keeps its color.
  viewer.updateObjectDefinition("box", { ...BOX, visual: { ...BOX.visual, width: 64 } });
  equal(instance("a").visual?.width, 64);
  equal(instance("b").visual?.width, 64);
  equal(instance("own").visual?.width, 40);
  deepEqual(instance("a").overriddenComponentPaths, ["visual.color"]);
  const saved = mergeScenePlacementPatch(document, viewer.exportPatch()!).document;
  deepEqual(components(saved, "a"), { ...BOX, visual: { ...BOX.visual, width: 64, color: RED } });
  deepEqual(saved.sceneComposition.fragments?.main.instances?.[0].props, { componentOverrides: { visual: { color: RED } } });

  // A second field, then each given back on its own; the last one leaves the instance following in full.
  viewer.updateInstanceComponents("a", { ...BOX, visual: { ...BOX.visual, width: 64, color: RED }, layer: "pickup" });
  deepEqual(instance("a").overriddenComponentPaths, ["visual.color", "layer"]);
  viewer.resetInstanceComponentOverride("a", "visual.color");
  deepEqual(instance("a").overriddenComponentPaths, ["layer"]);
  equal(instance("a").visual?.kind === "primitive" && instance("a").visual?.color, BOX.visual.color);
  throws(() => viewer.resetInstanceComponentOverride("a", "visual.color"), /does not override/);
  viewer.resetInstanceComponentOverride("a", "layer");
  equal(instance("a").overriddenComponentPaths, undefined);
  deepEqual(viewer.exportPatch()?.operations.map((operation) => operation.kind), ["updateObjectDefinition"]);
  viewer.undo();
  viewer.undo();
  deepEqual(instance("a").overriddenComponentPaths, ["visual.color", "layer"]);
  viewer.redo();
  viewer.redo();
  equal(instance("a").overriddenComponentPaths, undefined);

  // An instance with its own whole set goes on replacing it whole, until it is reverted.
  viewer.updateInstanceComponents("own", { ...BOX, layer: "pickup" });
  equal(instance("own").ownsComponents, true);
  equal(instance("own").overriddenComponentPaths, undefined);
  viewer.resetInstanceComponents("own");
  equal(instance("own").ownsComponents, false);
  viewer.updateInstanceComponents("own", { ...BOX, visual: { ...BOX.visual, width: 64 }, layer: "pickup" });
  deepEqual(instance("own").overriddenComponentPaths, ["layer"]);
  deepEqual(summary(), [3, 0, 1]);
  const kinds = viewer.exportPatch()!.operations.filter((operation) => "instanceId" in operation && operation.instanceId === "own");
  deepEqual(kinds, [
    { kind: "updateComponents", instanceId: "own", components: null },
    { kind: "updateComponentOverrides", instanceId: "own", overrides: { layer: "pickup" } },
  ]);
  const reopened = viewerOf(mergeScenePlacementPatch(document, viewer.exportPatch()!).document);
  deepEqual(reopened.state().instances.find((candidate) => candidate.instanceId === "own")?.overriddenComponentPaths, ["layer"]);
  equal(reopened.exportPatch(), undefined);
  // Revert to the definition drops every field at once.
  reopened.resetInstanceComponents("own");
  deepEqual(reopened.exportPatch(), patch([{ kind: "updateComponentOverrides", instanceId: "own", overrides: null }]));
});

test("an instance added or duplicated in the draft carries its field overrides in the add operation", () => {
  const viewer = viewerOf(scene([{ id: "a", prefab: "box", x: 0, y: 0, props: { componentOverrides: { visual: { color: RED } } } }]));
  viewer.addInstance("main", { id: "new", prefab: "box", x: 8, y: 8 });
  viewer.updateInstanceComponents("new", { ...BOX, layer: "pickup" });
  const added = viewer.state().instances.find((candidate) => candidate.instanceId === "new")!;
  equal(added.ownsComponents, false);
  deepEqual(added.overriddenComponentPaths, ["layer"]);
  viewer.selectInstance("a");
  viewer.duplicateInstances(["a"]);
  const exported = viewer.exportPatch()!;
  equal(exported.version, SCENE_PLACEMENT_PATCH_PREFAB_VERSION);
  deepEqual(exported.operations.map((operation) => operation.kind === "addInstance" ? operation.instance.props : undefined), [
    { componentOverrides: { layer: "pickup" } },
    { componentOverrides: { visual: { color: RED } } },
  ]);
  viewer.updateInstanceComponents("new", BOX);
  equal(viewer.state().instances.find((candidate) => candidate.instanceId === "new")?.overriddenComponentPaths, undefined);
});
