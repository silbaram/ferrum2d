import { deepEqual, equal, ok, throws } from "node:assert/strict";
import { test } from "node:test";

import {
  SCENE_AUTHORING_DOCUMENT_FORMAT,
  SCENE_AUTHORING_DOCUMENT_VERSION,
  createSceneInstanceHandleRegistry,
  createScenePlacementPatchStore,
  createScenePlacementViewer,
  mergeScenePlacementPatch,
  SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION,
  SCENE_PLACEMENT_PATCH_PREFAB_VERSION,
  scenePlacementVisualGeometry,
} from "../src/authoring.js";
import type { SceneAuthoringDocumentSpec, SceneCompositionSpec, ScenePlacementPatch } from "../src/authoring.js";

test("ScenePlacementViewer exposes read-only scene instances and selected entity state", () => {
  const registry = createSceneInstanceHandleRegistry();
  registry.set("turret_left", { entityId: 7, entityGeneration: 2 });

  const viewer = createScenePlacementViewer({
    document: scenePlacementDocument(),
    viewport: { cssWidth: 320, cssHeight: 180 },
    selectedInstanceId: "turret_left",
    pointerScreen: { x: 16, y: 24 },
    instanceHandleRegistry: registry,
  });

  const state = viewer.state();
  equal(state.fragment, "main");
  deepEqual(state.objectDefinitions.map((definition) => definition.id), ["crate", "turret"]);
  equal(state.objectDefinitions.find((definition) => definition.id === "turret")?.variants.length, 0);
  equal(state.objectDefinitions.find((definition) => definition.id === "crate")?.visual?.kind, "sprite");
  equal(state.instances.length, 2);
  equal(state.pointerWorld?.x, 16);
  equal(state.pointerWorld?.y, 24);
  equal(state.selectedInstanceId, "turret_left");
  equal(state.selected?.role, "actor");
  equal(state.selected?.entity?.entityId, 7);
  deepEqual(state.selected?.behaviorProfiles, ["turretBrain"]);
  equal(viewer.exportPatch(), undefined);
});

test("ScenePlacementViewer selection, hover, pointer, and viewport updates are explicit", () => {
  const viewer = createScenePlacementViewer({
    sceneComposition: scenePlacementComposition(),
    viewport: { cssWidth: 320, cssHeight: 180 },
  });

  const selected = viewer.selectInstance("crate_a");
  equal(selected.selected?.role, "worldObject");
  equal(selected.selected?.transform.x, 10);

  const hovered = viewer.hoverInstance("turret_left");
  equal(hovered.hoveredInstanceId, "turret_left");

  const pointer = viewer.pointerAtScreen({ x: 32, y: 18 });
  equal(pointer.pointerWorld?.x, 32);
  equal(pointer.pointerWorld?.y, 18);

  const zoomed = viewer.updateViewport({
    cssWidth: 320,
    cssHeight: 180,
    cameraX: 160,
    cameraY: 90,
    zoom: 2,
  });
  equal(zoomed.viewport.worldWidth, 160);
  equal(viewer.pointerAtScreen({ x: 32, y: 18 }).pointerWorld?.x, 96);
  equal(viewer.selectInstance().selected, undefined);
  equal(viewer.hoverInstance().hoveredInstanceId, undefined);
});

test("ScenePlacementViewer preserves body and depth metadata in independent authoring snapshots", () => {
  const composition = scenePlacementComposition();
  composition.prefabs = { ...composition.prefabs, crate: {
    props: {
      components: {
        visual: { kind: "sprite", texture: "crate", width: 16, height: 32, originY: 1, depthSort: "hd2d" },
        collider: { type: "aabb", halfWidth: 8, halfHeight: 4 },
        body: { type: "dynamic", mass: 2, gravityScale: 0, linearDamping: 3, angularDamping: 4,
          canSleep: false, material: { friction: 0.6, restitution: 0.1 },
          heightSpan: { floorId: 2, elevation: 3, height: 8 } },
        layer: "wall",
      },
    },
  } };
  const viewer = createScenePlacementViewer({
    sceneComposition: composition,
    viewport: { cssWidth: 320, cssHeight: 180 },
    selectedInstanceId: "crate_a",
  });
  const state = viewer.state();
  const selected = state.selected;
  if (selected?.visual?.kind !== "sprite") throw new Error("expected sprite");
  equal(selected.visual.depthSort, "hd2d");
  deepEqual(selected.body, { type: "dynamic", mass: 2, gravityScale: 0, linearDamping: 3, angularDamping: 4,
    canSleep: false, material: { friction: 0.6, restitution: 0.1 }, heightSpan: { floorId: 2, elevation: 3, height: 8 } });
  const definition = state.objectDefinitions.find((entry) => entry.id === "crate");
  deepEqual(definition?.body, selected.body);
  if (!selected.body?.heightSpan) throw new Error("expected height span");
  selected.body.heightSpan.height = 100;
  if (selected.body.type !== "dynamic" || !selected.body.material) throw new Error("expected dynamic material");
  selected.body.material.friction = 10;
  selected.visual.depthSort = "layer";
  equal(definition?.body?.heightSpan?.height, 8);
  const moved = viewer.updateInstanceTransform("crate_a", { x: 80 });
  equal(moved.selected?.body?.heightSpan?.height, 8);
  if (definition?.body?.type !== "dynamic" || moved.selected?.body?.type !== "dynamic") throw new Error("expected preserved dynamics");
  equal(definition.body.material?.friction, 0.6);
  equal(moved.selected.body.material?.friction, 0.6);
  equal(moved.selected.body.mass, 2);
  if (moved.selected?.visual?.kind !== "sprite") throw new Error("expected moved sprite");
  equal(moved.selected.visual.depthSort, "hd2d");
});

test("ScenePlacementViewer picks scene instances from screen coordinates", () => {
  const viewer = createScenePlacementViewer({
    sceneComposition: scenePlacementComposition(),
    viewport: { cssWidth: 320, cssHeight: 180 },
  });

  const pickedCrate = viewer.pickInstanceAtScreen({ x: 10, y: 20 });
  equal(pickedCrate?.instanceId, "crate_a");
  equal(pickedCrate?.role, "worldObject");

  const hovered = viewer.hoverInstanceAtScreen({ x: 30, y: 40 });
  equal(hovered.hoveredInstanceId, "turret_left");
  equal(hovered.pointerWorld?.x, 30);
  equal(hovered.pointerWorld?.y, 40);

  const selected = viewer.selectInstanceAtScreen({ x: 30, y: 40 });
  equal(selected.selectedInstanceId, "turret_left");
  equal(selected.selected?.role, "actor");

  const clearedHover = viewer.hoverInstanceAtScreen({ x: 200, y: 120 });
  equal(clearedHover.hoveredInstanceId, undefined);
  equal(clearedHover.selectedInstanceId, "turret_left");

  const clearedSelection = viewer.selectInstanceAtScreen({ x: 200, y: 120 });
  equal(clearedSelection.selectedInstanceId, undefined);
  equal(viewer.hoverInstanceAtScreen().pointerWorld, undefined);
});

test("ScenePlacementViewer picks the pivoted, scaled, rotated quad and refreshes component drafts", () => {
  const viewer = createScenePlacementViewer({
    sceneComposition: {
      initialFragment: "main",
      prefabs: { sprite: { props: { components: {
        visual: { kind: "sprite", texture: 71, width: 32, height: 64, originY: 1 },
        collider: "none", layer: "player",
      } } } },
      fragments: { main: { instances: [{ id: "sprite", prefab: "sprite", x: 100, y: 100, scale: 2 }] } },
    },
    viewport: { cssWidth: 320, cssHeight: 240 },
  });
  equal(viewer.pickInstanceAtScreen({ x: 100, y: 0 })?.instanceId, "sprite");
  equal(viewer.pickInstanceAtScreen({ x: 100, y: 120 }), undefined);
  viewer.updateInstanceTransform("sprite", { rotationRadians: Math.PI / 2 });
  equal(viewer.pickInstanceAtScreen({ x: 220, y: 100 })?.instanceId, "sprite");
  equal(viewer.pickInstanceAtScreen({ x: 80, y: 100 }), undefined);
  const instance = viewer.state().instances[0];
  if (instance.visual === undefined) throw new Error("expected sprite visual");
  const geometry = scenePlacementVisualGeometry(instance.visual, instance.transform);
  equal(geometry.width, 64);
  equal(geometry.height, 128);
  ok(Math.abs(geometry.x - 164) < 1e-8 && Math.abs(geometry.y - 100) < 1e-8);

  viewer.updateInstanceComponents("sprite", {
    visual: { kind: "sprite", texture: 71, width: 32, height: 64, originX: 0, originY: 0 },
    collider: "none", layer: "player",
  });
  viewer.updateInstanceTransform("sprite", { rotationRadians: Math.PI / 4, scale: 1 });
  equal(viewer.pickInstanceAtScreen({ x: 100, y: 110 })?.instanceId, "sprite");
  // Inside the world AABB but outside the rotated quad's left edge.
  equal(viewer.pickInstanceAtScreen({ x: 98, y: 101 }), undefined);
  equal(viewer.pickInstanceAtScreen({ x: 220, y: 100 }), undefined);
});

test("ScenePlacementViewer exposes primitive visual summaries and picks from visual bounds", () => {
  const viewer = createScenePlacementViewer({
    sceneComposition: scenePlacementPrimitiveComposition(),
    viewport: { cssWidth: 320, cssHeight: 180 },
  });

  const picked = viewer.pickInstanceAtScreen({ x: 80, y: 90 });
  equal(picked?.instanceId, "rect_1");
  equal(picked?.visual?.kind, "primitive");
  if (picked?.visual?.kind !== "primitive") {
    throw new Error("expected primitive visual");
  }
  equal(picked.visual.shape, "rect");
  equal(picked.visual.bounds.width, 40);
  equal(picked.visual.bounds.height, 24);
  equal(picked.collider?.type, "aabb");
  equal(picked.componentLayer?.name, "wall");
  equal(viewer.pickInstanceAtScreen({ x: 101, y: 90 })?.instanceId, undefined);

  const selected = viewer.selectInstanceAtScreen({ x: 60, y: 78 });
  equal(selected.selected?.instanceId, "rect_1");
  equal(selected.selected?.visual?.kind, "primitive");
});

test("ScenePlacementViewer drafts component patches and updates visual picking bounds", () => {
  const viewer = createScenePlacementViewer({
    sceneComposition: scenePlacementPrimitiveComposition(),
    viewport: { cssWidth: 320, cssHeight: 180 },
    selectedInstanceId: "rect_1",
  });

  const updated = viewer.updateInstanceComponents("rect_1", {
    visual: {
      kind: "primitive",
      shape: "circle",
      radius: 18,
      color: "#60a5fa",
    },
    collider: {
      type: "circle",
      radius: 18,
    },
    layer: "enemy",
  });

  equal(updated.selected?.visual?.kind, "primitive");
  if (updated.selected?.visual?.kind !== "primitive") {
    throw new Error("expected primitive visual");
  }
  equal(updated.selected.visual.shape, "circle");
  equal(updated.selected.visual.bounds.width, 36);
  equal(updated.selected.collider?.type, "circle");
  equal(updated.selected.componentLayer?.name, "enemy");
  equal(viewer.pickInstanceAtScreen({ x: 98, y: 90 })?.instanceId, "rect_1");
  equal(viewer.pickInstanceAtScreen({ x: 99, y: 90 })?.instanceId, undefined);
  // rect_1 follows its definition, so only what changed is kept. A circle shares no field with a
  // rect, so the visual and the collider are replaced whole rather than merged.
  equal(updated.selected.ownsComponents, false);
  deepEqual(updated.selected.overriddenComponentPaths, ["visual", "collider", "layer"]);
  deepEqual(viewer.exportPatch(), {
    format: "ferrum2d.scene-placement.patch",
    version: SCENE_PLACEMENT_PATCH_PREFAB_VERSION,
    operations: [
      {
        kind: "updateComponentOverrides",
        instanceId: "rect_1",
        overrides: {
          visual: {
            kind: "primitive",
            shape: "circle",
            radius: 18,
            color: "#60a5fa",
          },
          collider: {
            type: "circle",
            radius: 18,
          },
          layer: "enemy",
        },
      },
    ],
  });

  const reverted = viewer.updateInstanceComponents("rect_1", {
    visual: {
      kind: "primitive",
      shape: "rect",
      width: 40,
      height: 24,
      color: "#7ddc9d",
    },
    collider: { type: "aabb", halfWidth: 20, halfHeight: 12 },
    layer: "wall",
  });
  equal(reverted.draftPatch, undefined);
});

test("ScenePlacementViewer drafts behavior binding patches without editing recipe bodies", () => {
  const viewer = createScenePlacementViewer({
    document: scenePlacementDocument(),
    viewport: { cssWidth: 320, cssHeight: 180 },
    selectedInstanceId: "crate_a",
  });

  const attached = viewer.updateBehaviorBinding(
    { kind: "instance", instanceId: "crate_a" },
    "turretBrain",
  );
  equal(attached.selected?.role, "actor");
  deepEqual(attached.selected?.behaviorProfiles, ["turretBrain"]);
  deepEqual(viewer.exportPatch(), {
    format: "ferrum2d.scene-placement.patch",
    version: 2,
    operations: [
      {
        kind: "updateBehaviorBinding",
        target: {
          kind: "instance",
          instanceId: "crate_a",
        },
        behaviorRecipes: "turretBrain",
      },
    ],
  });

  const reverted = viewer.updateBehaviorBinding(
    { kind: "instance", instanceId: "crate_a" },
    null,
  );
  equal(reverted.selected?.role, "worldObject");
  equal(reverted.draftPatch, undefined);

  viewer.selectInstance("turret_left");
  const detachedInherited = viewer.updateBehaviorBinding(
    { kind: "instance", instanceId: "turret_left" },
    null,
  );
  equal(detachedInherited.selected?.role, "worldObject");
  deepEqual(detachedInherited.selected?.behaviorProfiles, []);
  deepEqual(viewer.exportPatch(), {
    format: "ferrum2d.scene-placement.patch",
    version: 2,
    operations: [
      {
        kind: "updateBehaviorBinding",
        target: {
          kind: "instance",
          instanceId: "turret_left",
        },
        behaviorRecipes: null,
      },
    ],
  });
});

test("ScenePlacementViewer exports draft transform patches without mutating source instances", () => {
  const viewer = createScenePlacementViewer({
    sceneComposition: scenePlacementComposition(),
    viewport: { cssWidth: 320, cssHeight: 180 },
    selectedInstanceId: "crate_a",
  });

  const draft = viewer.updateInstanceTransform("crate_a", { x: 64, y: 72 });
  equal(draft.selected?.transform.x, 64);
  equal(draft.selected?.transform.y, 72);
  deepEqual(draft.draftPatch, {
    format: "ferrum2d.scene-placement.patch",
    version: 2,
    operations: [
      {
        kind: "updateTransform",
        instanceId: "crate_a",
        transform: { x: 64, y: 72 },
      },
    ],
  });
  equal(viewer.pickInstanceAtScreen({ x: 10, y: 20 })?.instanceId, undefined);
  equal(viewer.pickInstanceAtScreen({ x: 64, y: 72 })?.instanceId, "crate_a");

  const reverted = viewer.updateInstanceTransform("crate_a", { x: 10, y: 20 });
  equal(reverted.selected?.transform.x, 10);
  equal(reverted.draftPatch, undefined);
  equal(viewer.exportPatch(), undefined);

  viewer.updateInstanceTransform("turret_left", { scale: 2, rotationRadians: 0.5 });
  const cleared = viewer.clearDraftPatch();
  equal(cleared.draftPatch, undefined);
  equal(cleared.instances.find((instance) => instance.instanceId === "turret_left")?.transform.scale, 1);
});

test("ScenePlacementViewer exports included instance transforms in fragment-local coordinates", () => {
  const viewer = createScenePlacementViewer({
    sceneComposition: nestedScenePlacementComposition(),
    viewport: { cssWidth: 320, cssHeight: 180 },
  });

  viewer.updateInstanceTransform("left.crate", {
    x: 120,
    y: 80,
    rotationRadians: 1.2,
    scale: 4,
    layer: 9,
  });
  const patch = viewer.exportPatch();
  equal(patch?.version, 2);
  const operation = patch?.operations[0];
  equal(operation?.kind, "updateResolvedTransform");
  if (operation?.kind !== "updateResolvedTransform") {
    throw new Error("expected updateResolvedTransform operation");
  }
  deepEqual(operation.target, {
    kind: "fragmentIncludeInstance",
    fragment: "main",
    includeIndex: 0,
    includedFragment: "room",
    instanceId: "crate",
  });
  ok(Math.abs(operation.transform.x - 15) < 1e-9);
  ok(Math.abs(operation.transform.y + 10) < 1e-9);
  ok(Math.abs(operation.transform.rotationRadians - (1.2 - Math.PI / 2)) < 1e-9);
  equal(operation.transform.scale, 2);
  equal(operation.transform.layer, 4);

  throwsMatching(
    () => viewer.updateInstanceComponents("left.crate", {
      visual: { kind: "primitive", shape: "rect", width: 10, height: 10 },
      collider: "none",
      layer: "wall",
    }),
    /included scene instances currently support transform patches only/u,
  );
});

test("ScenePlacementViewer batch delete rejects included targets before removing flat objects", () => {
  const composition = nestedScenePlacementComposition();
  const main = composition.fragments?.main;
  if (!main) throw new Error("Expected nested fixture main fragment");
  main.instances = [{ id: "flat", prefab: "crate", x: 10, y: 20 }];
  const viewer = createScenePlacementViewer({ sceneComposition: composition, viewport: { cssWidth: 320, cssHeight: 180 } });
  throwsMatching(() => viewer.removeInstances(["flat", "left.crate"]), /included scene instances/);
  equal(viewer.state().instances.length, 2);
  equal(viewer.historyState().undoCount, 0);
  equal(viewer.exportPatch(), undefined);
  viewer.updateInstanceTransforms([
    { instanceId: "flat", transform: { x: 20 } },
    { instanceId: "left.crate", transform: { x: 120 } },
  ]);
  deepEqual(viewer.exportPatch()?.operations.map(operation => operation.kind), ["updateResolvedTransform", "updateTransform"]);
  equal(viewer.historyState().undoCount, 1);
  equal(viewer.undo().draftPatch, undefined);
});

test("ScenePlacementViewer drafts rename, add, and remove operations without mutating source instances", () => {
  const composition = scenePlacementComposition();
  const viewer = createScenePlacementViewer({
    sceneComposition: composition,
    viewport: { cssWidth: 320, cssHeight: 180 },
    selectedInstanceId: "turret_left",
  });

  const renamed = viewer.renameInstance("turret_left", "turret_north");
  equal(renamed.selectedInstanceId, "turret_north");
  equal(renamed.selected?.instanceId, "turret_north");
  equal(renamed.selected?.sourceId, "turret_left");

  const moved = viewer.updateInstanceTransform("turret_north", { x: 48 });
  equal(moved.selected?.transform.x, 48);

  const added = viewer.addInstance("main", {
    id: "crate_b",
    prefab: "crate",
    x: 96,
    y: 104,
  });
  equal(added.selectedInstanceId, "crate_b");
  equal(added.selected?.role, "worldObject");
  equal(added.instances.length, 3);

  const removed = viewer.removeInstance("crate_a");
  equal(removed.instances.some((instance) => instance.instanceId === "crate_a"), false);
  deepEqual(viewer.exportPatch(), {
    format: "ferrum2d.scene-placement.patch",
    version: 2,
    operations: [
      {
        kind: "removeInstance",
        instanceId: "crate_a",
      },
      {
        kind: "renameInstance",
        instanceId: "turret_left",
        nextInstanceId: "turret_north",
      },
      {
        kind: "updateTransform",
        instanceId: "turret_north",
        transform: { x: 48 },
      },
      {
        kind: "addInstance",
        fragment: "main",
        instance: {
          id: "crate_b",
          prefab: "crate",
          x: 96,
          y: 104,
        },
      },
    ],
  });
  equal(composition.fragments?.main?.instances?.[1]?.id, "turret_left");

  throwsMatching(
    () => viewer.renameInstance("turret_north", "crate_b"),
    /already exists/u,
  );

  const cleared = viewer.clearDraftPatch();
  equal(cleared.draftPatch, undefined);
  equal(cleared.instances.length, 2);
  equal(cleared.instances.some((instance) => instance.instanceId === "turret_left"), true);
});

test("ScenePlacementViewer keeps add patches separate from behavior binding patches", () => {
  const viewer = createScenePlacementViewer({
    sceneComposition: scenePlacementPrimitiveComposition(),
    viewport: { cssWidth: 320, cssHeight: 180 },
  });

  viewer.addObjectDefinition("actor_template", {
    props: {
      components: {
        visual: {
          kind: "primitive",
          shape: "rect",
          width: 32,
          height: 32,
          color: "#60a5fa",
        },
        collider: { type: "aabb", halfWidth: 16, halfHeight: 16 },
        layer: "enemy",
      },
    },
  });
  const definitionBound = viewer.updateBehaviorBinding(
    { kind: "objectDefinition", id: "actor_template" },
    ["turretBrain"],
  );
  equal(
    definitionBound.objectDefinitions.find((definition) => definition.id === "actor_template")
      ?.behaviorProfiles[0],
    "turretBrain",
  );

  viewer.addInstance("main", {
    id: "actor_1",
    prefab: "actor_template",
    x: 112,
    y: 96,
  });
  const instanceBound = viewer.updateBehaviorBinding(
    { kind: "instance", instanceId: "actor_1" },
    null,
  );
  equal(instanceBound.selected?.role, "worldObject");
  deepEqual(viewer.exportPatch(), {
    format: "ferrum2d.scene-placement.patch",
    version: 2,
    operations: [
      {
        kind: "addObjectDefinition",
        id: "actor_template",
        definition: {
          props: {
            components: {
              visual: {
                kind: "primitive",
                shape: "rect",
                width: 32,
                height: 32,
                color: "#60a5fa",
              },
              collider: { type: "aabb", halfWidth: 16, halfHeight: 16 },
              layer: "enemy",
            },
          },
        },
      },
      {
        kind: "updateBehaviorBinding",
        target: {
          kind: "objectDefinition",
          id: "actor_template",
        },
        behaviorRecipes: ["turretBrain"],
      },
      {
        kind: "addInstance",
        fragment: "main",
        instance: {
          id: "actor_1",
          prefab: "actor_template",
          x: 112,
          y: 96,
        },
      },
      {
        kind: "updateBehaviorBinding",
        target: {
          kind: "instance",
          instanceId: "actor_1",
        },
        behaviorRecipes: [],
      },
    ],
  });
});

test("ScenePlacementViewer folds component edits for added instances into add patches", () => {
  const viewer = createScenePlacementViewer({
    sceneComposition: scenePlacementPrimitiveComposition(),
    viewport: { cssWidth: 320, cssHeight: 180 },
  });

  viewer.addInstance("main", {
    id: "rect_2",
    prefab: "primitive",
    x: 120,
    y: 90,
  });
  const updated = viewer.updateInstanceComponents("rect_2", {
    visual: {
      kind: "primitive",
      shape: "rect",
      width: 64,
      height: 28,
      color: "#facc15",
    },
    collider: {
      type: "aabb",
      halfWidth: 32,
      halfHeight: 14,
    },
    layer: "wall",
  });

  equal(updated.selected?.instanceId, "rect_2");
  equal(updated.selected?.visual?.bounds.width, 64);
  // The new instance follows its definition: the add operation carries only the fields it changes.
  deepEqual(viewer.exportPatch(), {
    format: "ferrum2d.scene-placement.patch",
    version: SCENE_PLACEMENT_PATCH_PREFAB_VERSION,
    operations: [
      {
        kind: "addInstance",
        fragment: "main",
        instance: {
          id: "rect_2",
          prefab: "primitive",
          x: 120,
          y: 90,
          props: {
            componentOverrides: {
              visual: { width: 64, height: 28, color: "#facc15" },
              collider: { halfWidth: 32, halfHeight: 14 },
            },
          },
        },
      },
    ],
  });
  // An add with its own whole set still writes that set, as before field overrides existed.
  viewer.addInstance("main", {
    id: "rect_3",
    prefab: "primitive",
    x: 160,
    y: 90,
    props: { components: { visual: { kind: "primitive", shape: "circle", radius: 8, color: "#ffffff" }, collider: "none", layer: "wall" } },
  });
  viewer.updateInstanceComponents("rect_3", { visual: { kind: "primitive", shape: "circle", radius: 12, color: "#ffffff" }, collider: "none", layer: "wall" });
  const own = viewer.exportPatch()?.operations.find((operation) => operation.kind === "addInstance" && operation.instance.id === "rect_3");
  deepEqual(own?.kind === "addInstance" && Object.keys(own.instance.props ?? {}), ["components"]);
});

test("ScenePlacementViewer drafts object definitions and allows draft prefab placement", () => {
  const viewer = createScenePlacementViewer({
    sceneComposition: scenePlacementPrimitiveComposition(),
    viewport: { cssWidth: 320, cssHeight: 180 },
    selectedInstanceId: "rect_1",
  });

  const state = viewer.addObjectDefinition("rect_template", {
    props: {
      components: {
        visual: {
          kind: "primitive",
          shape: "circle",
          radius: 18,
          color: "#60a5fa",
        },
        collider: {
          type: "circle",
          radius: 18,
        },
        layer: "enemy",
      },
    },
  });

  equal(state.objectDefinitions.some((definition) => definition.id === "rect_template"), true);
  equal(state.objectDefinitions.find((definition) => definition.id === "rect_template")?.visual?.kind, "primitive");
  const added = viewer.addInstance("main", {
    id: "rect_template_1",
    prefab: "rect_template",
    x: 144,
    y: 96,
  });

  equal(added.selectedInstanceId, "rect_template_1");
  equal(added.selected?.prefab, "rect_template");
  equal(added.selected?.visual?.kind, "primitive");
  deepEqual(viewer.exportPatch(), {
    format: "ferrum2d.scene-placement.patch",
    version: 2,
    operations: [
      {
        kind: "addObjectDefinition",
        id: "rect_template",
        definition: {
          props: {
            components: {
              visual: {
                kind: "primitive",
                shape: "circle",
                radius: 18,
                color: "#60a5fa",
              },
              collider: {
                type: "circle",
                radius: 18,
              },
              layer: "enemy",
            },
          },
        },
      },
      {
        kind: "addInstance",
        fragment: "main",
        instance: {
          id: "rect_template_1",
          prefab: "rect_template",
          x: 144,
          y: 96,
        },
      },
    ],
  });

  throwsMatching(
    () => viewer.addObjectDefinition("rect_template", { props: {} }),
    /already exists/u,
  );
});

test("ScenePlacementPatchStore keeps export-only patch state", () => {
  const patch = {
    format: "ferrum2d.scene-placement.patch" as const,
    version: 1 as const,
    operations: [
      {
        kind: "updateTransform" as const,
        instanceId: "crate_a",
        transform: { x: 42 },
      },
    ],
  };
  const store = createScenePlacementPatchStore();
  equal(store.state().dirty, false);
  equal(store.state().operationCount, 0);

  const state = store.replacePatch(patch);
  equal(state.dirty, true);
  equal(state.operationCount, 1);
  deepEqual(store.exportPatch(), patch);

  const exported = store.exportPatch();
  if (exported?.operations[0]?.kind === "updateTransform") {
    exported.operations[0].transform.x = 99;
  }
  deepEqual(store.exportPatch(), patch);

  const addPatch = {
    format: "ferrum2d.scene-placement.patch",
    version: 1,
    operations: [
      {
        kind: "addInstance",
        fragment: "main",
        instance: {
          id: "crate_b",
          prefab: "crate",
          props: {
            tags: ["crate", "draft"],
            component: { sprite: "crate" },
          },
        },
      },
    ],
  } satisfies ScenePlacementPatch;
  store.replacePatch(addPatch);
  const exportedAdd = store.exportPatch();
  const exportedAddOperation = exportedAdd?.operations[0];
  if (exportedAddOperation?.kind === "addInstance") {
    const mutableProps = exportedAddOperation.instance.props as Record<string, unknown>;
    (mutableProps.tags as string[]).push("mutated");
    (mutableProps.component as Record<string, string>).sprite = "mutated";
  }
  deepEqual(store.exportPatch(), addPatch);
  equal(store.clear().dirty, false);
});

test("ScenePlacementViewer validates input surface", () => {
  throwsMatching(
    () => createScenePlacementViewer({
      viewport: { cssWidth: 320, cssHeight: 180 },
    }),
    /must provide document or sceneComposition/u,
  );
  throwsMatching(
    () => createScenePlacementViewer({
      sceneComposition: scenePlacementComposition(),
      viewport: { cssWidth: 320, cssHeight: 180 },
      selectedInstanceId: "missing",
    }),
    /references unknown scene instance .*missing/u,
  );
  throwsMatching(
    () => createScenePlacementViewer({
      sceneComposition: scenePlacementComposition(),
      viewport: { cssWidth: 0, cssHeight: 180 },
    }),
    /scenePlacementViewport\.cssWidth must be greater than 0/u,
  );
  throwsMatching(
    () => createScenePlacementViewer({
      sceneComposition: scenePlacementComposition(),
      viewport: { cssWidth: 320, cssHeight: 180 },
    }).updateInstanceTransform("missing", { x: 1 }),
    /references unknown scene instance .*missing/u,
  );
  throwsMatching(
    () => createScenePlacementViewer({
      sceneComposition: scenePlacementComposition(),
      viewport: { cssWidth: 320, cssHeight: 180 },
    }).updateInstanceTransform("crate_a", { scale: 0 }),
    /scale.*must be a positive finite number/u,
  );
  throwsMatching(
    () => createScenePlacementViewer({
      sceneComposition: scenePlacementComposition(),
      viewport: { cssWidth: 320, cssHeight: 180 },
    }).addInstance("main", {
      id: "agent_owned",
      prefab: "crate",
      props: {
        behaviorRecipes: ["agentProfile"],
      },
    }),
    /only write UI-owned props\.components/u,
  );
});

test("ScenePlacementViewer history restores transformed, renamed, bound and removed objects", () => {
  const viewer = createScenePlacementViewer({ document: scenePlacementDocument(), viewport: { cssWidth: 320, cssHeight: 180 }, selectedInstanceId: "crate_a" });
  viewer.beginEdit("Configure crate");
  viewer.updateInstanceTransform("crate_a", { x: 64, rotationRadians: 0.5 });
  viewer.updateInstanceComponents("crate_a", {
    visual: { kind: "primitive", shape: "rect", width: 24, height: 12, color: "#abcdef" },
    collider: { type: "circle", radius: 6 },
    layer: "pickup",
  });
  viewer.updateBehaviorBinding({ kind: "instance", instanceId: "crate_a" }, "turretBrain");
  viewer.renameInstance("crate_a", "crate_new");
  viewer.commitEdit();
  const configured = structuredClone(viewer.exportPatch());
  equal(viewer.historyState().undoCount, 1);
  viewer.removeInstance("crate_new");
  equal(viewer.state().instances.length, 1);
  viewer.undo();
  deepEqual(viewer.exportPatch(), configured);
  equal(viewer.state().selectedInstanceId, "crate_new");
  deepEqual(viewer.state().selected?.behaviorProfiles, ["turretBrain"]);
  equal(viewer.state().selected?.collider?.type, "circle");
  viewer.undo();
  equal(viewer.exportPatch(), undefined);
  equal(viewer.state().selectedInstanceId, "crate_a");
  viewer.redo();
  deepEqual(viewer.exportPatch(), configured);
  viewer.redo();
  equal(viewer.state().instances.length, 1);
});

test("ScenePlacementViewer history restores added definitions and instances across revert", () => {
  const viewer = createScenePlacementViewer({ document: scenePlacementDocument(), viewport: { cssWidth: 320, cssHeight: 180 } });
  viewer.beginEdit("Add catalog object");
  viewer.addObjectDefinition("copy", { props: { components: { visual: { kind: "primitive", shape: "rect", width: 16, height: 16, color: "#abcdef" }, collider: { type: "aabb", halfWidth: 8, halfHeight: 8 }, layer: "wall" } } });
  viewer.addInstance("main", { id: "new", prefab: "copy", x: 50 });
  viewer.commitEdit();
  const added = structuredClone(viewer.exportPatch());
  viewer.clearDraftPatch();
  equal(viewer.exportPatch(), undefined);
  viewer.undo();
  deepEqual(viewer.exportPatch(), added);
  viewer.undo();
  equal(viewer.exportPatch(), undefined);
  equal(viewer.state().objectDefinitions.some(item => item.id === "copy"), false);
  viewer.redo();
  deepEqual(viewer.exportPatch(), added);
  viewer.updateInstanceTransform("new", { x: 72 });
  viewer.undo();
  deepEqual(viewer.exportPatch(), added);
  viewer.redo();
  equal(viewer.state().instances.find(item => item.instanceId === "new")?.transform.x, 72);
});

test("ScenePlacementViewer cancels gestures and failed transactions without losing prior history", () => {
  const viewer = createScenePlacementViewer({ document: scenePlacementDocument(), viewport: { cssWidth: 320, cssHeight: 180 } });
  viewer.updateInstanceTransform("crate_a", { x: 48 });
  const before = structuredClone(viewer.exportPatch());
  viewer.beginEdit("Drag");
  for (let x = 50; x < 60; x++) viewer.updateInstanceTransform("crate_a", { x });
  equal(viewer.historyState().undoCount, 1);
  viewer.undo(); // Undo of an open transaction cancels that transaction only.
  deepEqual(viewer.exportPatch(), before);
  equal(viewer.historyState().undoCount, 1);
  viewer.beginEdit("Invalid batch");
  viewer.updateInstanceTransform("crate_a", { x: 70 });
  throwsMatching(() => viewer.updateInstanceTransform("missing", { x: 10 }), /unknown scene instance/u);
  deepEqual(viewer.exportPatch(), before);
  equal(viewer.historyState().transactionLabel, undefined);
  equal(viewer.historyState().undoCount, 1);
  viewer.beginEdit("Cancelled drag");
  viewer.updateInstanceTransform("crate_a", { x: 80 });
  viewer.cancelEdit();
  deepEqual(viewer.exportPatch(), before);
});

test("ScenePlacementViewer excludes navigation and no-op edits, and truncates redo on a new edit", () => {
  const viewer = createScenePlacementViewer({ document: scenePlacementDocument(), viewport: { cssWidth: 320, cssHeight: 180 } });
  viewer.selectInstance("crate_a");
  viewer.hoverInstance("turret_left");
  viewer.updateViewport({ cssWidth: 640, cssHeight: 360, zoom: 2 });
  viewer.updateInstanceTransform("crate_a", { x: 10 });
  equal(viewer.historyState().undoCount, 0);
  viewer.updateInstanceTransform("crate_a", { x: 50 });
  viewer.undo();
  viewer.updateInstanceTransform("crate_a", { x: 10 });
  equal(viewer.historyState().redoCount, 1);
  viewer.updateInstanceTransform("crate_a", { y: 80 });
  equal(viewer.historyState().redoCount, 0);
  viewer.undo();
  equal(viewer.exportPatch(), undefined);
  equal(viewer.state().viewport.zoom, 2);
});

const BLUE_CRATE = {
  sprite: { texture: "crate_blue", width: 24, height: 24 },
  collider: { type: "aabb", halfWidth: 12, halfHeight: 12 },
  layer: "wall",
};

test("ScenePlacementViewer edits a definition and every instance that follows it", () => {
  const document = scenePlacementDocument();
  const viewer = createScenePlacementViewer({ document, viewport: { cssWidth: 320, cssHeight: 180 } });
  const crate = () => viewer.state().instances.find((instance) => instance.instanceId === "crate_a");
  equal(crate()?.ownsComponents, false);
  equal(viewer.state().objectDefinitions.find((definition) => definition.id === "crate")?.instanceCount, 1);

  viewer.updateObjectDefinition("crate", BLUE_CRATE);
  equal(crate()?.visual?.kind === "sprite" && crate()?.visual?.width, 24);
  equal(viewer.state().objectDefinitions.find((definition) => definition.id === "crate")?.visual?.width, 24);
  const patch = viewer.exportPatch();
  deepEqual(patch, {
    format: "ferrum2d.scene-placement.patch",
    version: SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION,
    operations: [{ kind: "updateObjectDefinition", id: "crate", components: BLUE_CRATE }],
  });
  const merged = mergeScenePlacementPatch(document, patch as ScenePlacementPatch).document;
  deepEqual(merged.sceneComposition.prefabs.crate?.props?.components, BLUE_CRATE);
  equal(merged.sceneComposition.fragments?.main?.instances?.[0]?.props, undefined);

  viewer.undo();
  equal(crate()?.visual?.kind === "sprite" && crate()?.visual?.width, 16);
  equal(viewer.exportPatch(), undefined);
  viewer.redo();
  throwsMatching(() => viewer.updateObjectDefinition("crate", { layer: "wall" }), /is missing visual, collider: components replace the whole set/);
  // Setting the authored components again leaves nothing to save.
  viewer.updateObjectDefinition("crate", document.sceneComposition.prefabs.crate?.props?.components ?? null);
  equal(viewer.exportPatch(), undefined);
});

test("ScenePlacementViewer counts own components for instances without an id", () => {
  const document = scenePlacementDocument();
  document.sceneComposition = {
    ...document.sceneComposition,
    fragments: {
      main: {
        instances: [
          { prefab: "crate", x: 10, y: 20, props: { components: BLUE_CRATE } },
          { prefab: "crate", x: 40, y: 20 },
        ],
      },
    },
  };
  const viewer = createScenePlacementViewer({ document, viewport: { cssWidth: 320, cssHeight: 180 } });
  const [owner, follower] = viewer.state().instances;
  const count = () => viewer.state().objectDefinitions.find((candidate) => candidate.id === "crate")?.ownComponentsCount;
  const owning = () => viewer.state().instances.filter((instance) => instance.ownsComponents).length;
  deepEqual([owner?.ownsComponents, follower?.ownsComponents, count()], [true, false, 1]);

  viewer.resetInstanceComponents(owner!.instanceId);
  deepEqual([owning(), count()], [0, 0]);
  viewer.updateInstanceComponents(follower!.instanceId, BLUE_CRATE);
  deepEqual([owning(), count()], [1, 1]);
  viewer.undo();
  viewer.undo();
  deepEqual([owning(), count()], [1, 1]);
});

test("ScenePlacementViewer keeps an instance's own components until it is reset to its definition", () => {
  const document = scenePlacementDocument();
  const viewer = createScenePlacementViewer({ document, viewport: { cssWidth: 320, cssHeight: 180 } });
  const crate = () => viewer.state().instances.find((instance) => instance.instanceId === "crate_a");
  const width = () => { const visual = crate()?.visual; return visual?.kind === "sprite" ? visual.width : undefined; };

  // An instance that follows its definition keeps the field it changes and follows the rest.
  const followed = viewer.state().instances.find((instance) => instance.instanceId === "crate_a")?.visual;
  viewer.updateInstanceComponents("crate_a", {
    ...(scenePlacementDocument().sceneComposition.prefabs.crate.props?.components as typeof BLUE_CRATE),
    sprite: { ...(scenePlacementDocument().sceneComposition.prefabs.crate.props?.components as typeof BLUE_CRATE).sprite, width: 40 },
  });
  equal(crate()?.ownsComponents, false);
  deepEqual(crate()?.overriddenComponentPaths, ["sprite.width"]);
  viewer.updateObjectDefinition("crate", BLUE_CRATE);
  equal(width(), 40);
  const texture = crate()?.visual;
  equal(texture?.kind === "sprite" && followed?.kind === "sprite" && texture.texture !== followed.texture, true);

  const counts = () => {
    const definition = viewer.state().objectDefinitions.find((candidate) => candidate.id === "crate");
    return [definition?.instanceCount, definition?.ownComponentsCount, definition?.overriddenComponentsCount];
  };
  deepEqual(counts(), [1, 0, 1]);
  viewer.addInstance("main", { id: "crate_b", prefab: "crate", x: 30, y: 20 });
  deepEqual(counts(), [2, 0, 1]);
  viewer.removeInstance("crate_b");

  viewer.resetInstanceComponents("crate_a");
  equal(crate()?.ownsComponents, false);
  equal(crate()?.overriddenComponentPaths, undefined);
  equal(width(), 24);
  deepEqual(counts(), [1, 0, 0]);
  // The instance had nothing of its own in the source, so only the definition edit remains.
  deepEqual(viewer.exportPatch()?.operations.map((operation) => operation.kind), ["updateObjectDefinition"]);
  throwsMatching(() => viewer.resetInstanceComponents("crate_a"), /no components of its own/);

  // An instance saved with its own components writes a null patch, and takes components again afterwards.
  const owned = scenePlacementDocument();
  owned.sceneComposition = {
    ...owned.sceneComposition,
    fragments: { main: { instances: [{ id: "crate_a", prefab: "crate", x: 10, y: 20, props: { components: BLUE_CRATE } }] } },
  };
  const second = createScenePlacementViewer({ document: owned, viewport: { cssWidth: 320, cssHeight: 180 } });
  equal(second.state().instances[0]?.ownsComponents, true);
  equal(second.state().objectDefinitions[0]?.ownComponentsCount, 1);
  // Until it is reset it goes on replacing the whole set, as it was saved.
  second.updateInstanceComponents("crate_a", { ...BLUE_CRATE, layer: "enemy" });
  equal(second.state().instances[0]?.ownsComponents, true);
  deepEqual(second.exportPatch()?.operations.map((operation) => operation.kind), ["updateComponents"]);
  equal(second.exportPatch()?.version, 2);
  second.undo();
  second.resetInstanceComponents("crate_a");
  equal(second.state().instances[0]?.ownsComponents, false);
  equal(second.state().objectDefinitions[0]?.ownComponentsCount, 0);
  const reset = second.exportPatch() as ScenePlacementPatch;
  deepEqual(reset.operations, [{ kind: "updateComponents", instanceId: "crate_a", components: null }]);
  equal(reset.version, SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION);
  equal(mergeScenePlacementPatch(owned, reset).document.sceneComposition.fragments?.main?.instances?.[0]?.props, undefined);
  // Edited after the reset, it gives up its whole set and keeps only the field it changes.
  second.updateInstanceComponents("crate_a", { ...(owned.sceneComposition.prefabs.crate.props?.components as typeof BLUE_CRATE), layer: "enemy" });
  equal(second.state().instances[0]?.ownsComponents, false);
  deepEqual(second.state().instances[0]?.overriddenComponentPaths, ["layer"]);
  const fieldPatch = second.exportPatch() as ScenePlacementPatch;
  deepEqual(fieldPatch.operations, [
    { kind: "updateComponents", instanceId: "crate_a", components: null },
    { kind: "updateComponentOverrides", instanceId: "crate_a", overrides: { layer: "enemy" } },
  ]);
  equal(fieldPatch.version, SCENE_PLACEMENT_PATCH_PREFAB_VERSION);
  deepEqual(mergeScenePlacementPatch(owned, fieldPatch).document.sceneComposition.fragments?.main?.instances?.[0]?.props, { componentOverrides: { layer: "enemy" } });
});

test("ScenePlacementViewer duplicates follow a definition with the fields the original changes, unless it has its own components", () => {
  const viewer = createScenePlacementViewer({ document: scenePlacementDocument(), viewport: { cssWidth: 320, cssHeight: 180 } });
  const added = () => viewer.exportPatch()?.operations.flatMap((operation) => operation.kind === "addInstance" ? [operation.instance] : []) ?? [];

  viewer.duplicateInstances(["crate_a"]);
  equal(added()[0]?.props, undefined);
  equal(viewer.state().instances.find((instance) => instance.instanceId === "crate_a_copy_1")?.ownsComponents, false);
  viewer.updateObjectDefinition("crate", BLUE_CRATE);
  const copy = viewer.state().instances.find((instance) => instance.instanceId === "crate_a_copy_1")?.visual;
  equal(copy?.kind === "sprite" && copy.width, 24);

  viewer.updateInstanceComponents("crate_a", { ...BLUE_CRATE, layer: "enemy" });
  viewer.duplicateInstances(["crate_a"]);
  deepEqual(added()[1]?.props, { componentOverrides: { layer: "enemy" } });
  equal(viewer.state().instances.find((instance) => instance.instanceId === "crate_a_copy_2")?.ownsComponents, false);
});

test("ScenePlacementViewer finds own components on unnamed instances and behind nested includes", () => {
  const own = { ...BLUE_CRATE, layer: "enemy" };
  const sceneComposition: SceneCompositionSpec = {
    initialFragment: "main",
    prefabs: { crate: { props: { components: BLUE_CRATE } } },
    fragments: {
      main: {
        instances: [{ prefab: "crate", props: { components: own } }, { id: "follower", prefab: "crate" }],
        include: [{ fragment: "room", idPrefix: "left." }],
      },
      room: { include: [{ fragment: "closet", idPrefix: "c." }] },
      closet: { instances: [{ id: "deep_own", prefab: "crate", props: { components: own } }, { id: "deep", prefab: "crate" }] },
    },
  };
  const viewer = createScenePlacementViewer({ sceneComposition, viewport: { cssWidth: 320, cssHeight: 180 } });
  const owners = viewer.state().instances.filter((instance) => instance.ownsComponents).map((instance) => instance.instanceId);
  equal(owners.length, 2);
  equal(owners.includes("left.c.deep_own"), true);
  equal(owners.includes("follower") || owners.includes("left.c.deep"), false);

  const unnamed = owners.find((id) => id !== "left.c.deep_own") as string;
  viewer.duplicateInstances([unnamed]);
  const copy = viewer.exportPatch()?.operations.find((operation) => operation.kind === "addInstance");
  deepEqual(copy?.kind === "addInstance" && copy.instance.props, { components: own });
});

test("ScenePlacementViewer refuses definition ids the patch merge would refuse", () => {
  const viewer = createScenePlacementViewer({ document: scenePlacementDocument(), viewport: { cssWidth: 320, cssHeight: 180 } });
  for (const id of ["constructor", "toString", "__proto__"]) {
    throws(() => viewer.addObjectDefinition(id, { props: { components: BLUE_CRATE } }), /already exists or is reserved/);
    throws(() => viewer.renameObjectDefinition("crate", id), /already exists or is reserved/);
  }
  equal(viewer.exportPatch(), undefined);
});

test("ScenePlacementViewer keeps source asset references and a reverted instance through definition drafts", () => {
  const document = scenePlacementDocument();
  const authored = JSON.stringify(document.sceneComposition.prefabs.crate.props?.components);
  const sceneComposition: SceneCompositionSpec = {
    initialFragment: "main",
    prefabs: { crate: { props: { components: { sprite: { texture: "saved_tex", width: 16, height: 16 }, collider: "none", layer: "wall" } } } },
    fragments: { main: { instances: [{ id: "crate_a", prefab: "crate" }] } },
  };
  const loose = createScenePlacementViewer({ sceneComposition, viewport: { cssWidth: 320, cssHeight: 180 } });
  equal(loose.retainsAssetReference("saved_tex"), true);
  loose.updateObjectDefinition("crate", BLUE_CRATE);
  equal(loose.retainsAssetReference("saved_tex"), true);
  equal(loose.retainsAssetReference("never_used_tex"), false);

  // Writing back the values an instance follows after a revert must not give it fields of its own again.
  const viewer = createScenePlacementViewer({ document, viewport: { cssWidth: 320, cssHeight: 180 } });
  viewer.updateInstanceComponents("crate_a", BLUE_CRATE);
  const withOverrides = mergeScenePlacementPatch(document, viewer.exportPatch() as ScenePlacementPatch).document;
  const saved = createScenePlacementViewer({ document: withOverrides, viewport: { cssWidth: 320, cssHeight: 180 } });
  const crate = () => saved.state().instances.find((instance) => instance.instanceId === "crate_a");
  equal((crate()?.overriddenComponentPaths?.length ?? 0) > 0, true);
  saved.resetInstanceComponents("crate_a");
  const following = saved.exportPatch();
  deepEqual(following?.operations, [{ kind: "updateComponentOverrides", instanceId: "crate_a", overrides: null }]);
  saved.updateInstanceComponents("crate_a", JSON.parse(authored));
  deepEqual(saved.exportPatch(), following);
  equal(crate()?.ownsComponents, false);
  equal(crate()?.overriddenComponentPaths, undefined);
  saved.updateInstanceComponents("crate_a", { ...JSON.parse(authored), layer: "enemy" });
  equal(crate()?.ownsComponents, false);
  deepEqual(crate()?.overriddenComponentPaths, ["layer"]);
});

test("ScenePlacementViewer renames a definition under its instances and its pending edits", () => {
  const document = scenePlacementDocument();
  const viewer = createScenePlacementViewer({ document, viewport: { cssWidth: 320, cssHeight: 180 } });

  viewer.updateBehaviorBinding({ kind: "objectDefinition", id: "crate" }, "turretBrain");
  viewer.renameObjectDefinition("crate", "box");
  viewer.updateObjectDefinition("box", BLUE_CRATE);
  viewer.addInstance("main", { id: "box_b", prefab: "box", x: 1, y: 2 });
  deepEqual(viewer.state().objectDefinitions.map((definition) => definition.id), ["box", "turret"]);
  deepEqual(viewer.state().instances.map((instance) => instance.prefab), ["box", "turret", "box"]);
  equal(viewer.state().objectDefinitions[0]?.instanceCount, 2);
  deepEqual(viewer.state().objectDefinitions[0]?.behaviorProfiles, ["turretBrain"]);
  throwsMatching(() => viewer.renameObjectDefinition("turret", "crate"), /reserved until save/);
  throwsMatching(() => viewer.addObjectDefinition("crate", { props: { components: BLUE_CRATE } }), /already exists/);

  const patch = viewer.exportPatch() as ScenePlacementPatch;
  deepEqual(patch.operations.map((operation) => operation.kind),
    ["updateBehaviorBinding", "updateObjectDefinition", "renameObjectDefinition", "addInstance"]);
  const merged = mergeScenePlacementPatch(document, patch).document.sceneComposition;
  deepEqual(Object.keys(merged.prefabs), ["box", "turret"]);
  deepEqual(merged.prefabs.box?.props, { components: BLUE_CRATE, behaviorRecipes: "turretBrain" });
  deepEqual(merged.fragments?.main?.instances?.map((instance) => instance.prefab), ["box", "turret", "box"]);

  viewer.renameObjectDefinition("box", "crate");
  deepEqual(viewer.exportPatch()?.operations.map((operation) => operation.kind),
    ["updateBehaviorBinding", "updateObjectDefinition", "addInstance"]);
  deepEqual(viewer.state().instances.map((instance) => instance.prefab), ["crate", "turret", "crate"]);
});

test("ScenePlacementViewer removes a definition only after its last instance", () => {
  const document = scenePlacementDocument();
  const viewer = createScenePlacementViewer({ document, viewport: { cssWidth: 320, cssHeight: 180 } });

  throwsMatching(() => viewer.removeObjectDefinition("crate"), /is used by 1 scene instance\(s\): .*crate_a/);
  viewer.removeInstance("crate_a");
  viewer.updateObjectDefinition("crate", BLUE_CRATE);
  viewer.removeObjectDefinition("crate");
  deepEqual(viewer.state().objectDefinitions.map((definition) => definition.id), ["turret"]);
  throwsMatching(() => viewer.addInstance("main", { id: "crate_b", prefab: "crate" }), /unknown prefab .*crate/);
  throwsMatching(() => viewer.updateObjectDefinition("crate", BLUE_CRATE), /unknown object definition .*crate/);

  const patch = viewer.exportPatch() as ScenePlacementPatch;
  deepEqual(patch.operations, [
    { kind: "removeInstance", instanceId: "crate_a" },
    { kind: "removeObjectDefinition", id: "crate" },
  ]);
  deepEqual(Object.keys(mergeScenePlacementPatch(document, patch).document.sceneComposition.prefabs), ["turret"]);

  viewer.undo();
  deepEqual(viewer.state().objectDefinitions.map((definition) => definition.id), ["crate", "turret"]);

  // A definition added in the same draft is renamed and removed without leaving operations behind.
  viewer.clearDraftPatch();
  viewer.addObjectDefinition("barrel", { props: { components: BLUE_CRATE } });
  viewer.addInstance("main", { id: "barrel_a", prefab: "barrel" });
  viewer.renameObjectDefinition("barrel", "keg");
  deepEqual(viewer.exportPatch()?.operations.map((operation) =>
    operation.kind === "addObjectDefinition" ? operation.id : operation.kind === "addInstance" ? operation.instance.prefab : ""), ["keg", "keg"]);
  equal(viewer.exportPatch()?.version, 2);
  viewer.removeInstance("barrel_a");
  viewer.removeObjectDefinition("keg");
  equal(viewer.exportPatch(), undefined);
});

function scenePlacementDocument(): SceneAuthoringDocumentSpec {
  return {
    format: SCENE_AUTHORING_DOCUMENT_FORMAT,
    version: SCENE_AUTHORING_DOCUMENT_VERSION,
    sceneComposition: scenePlacementComposition(),
    behaviorRecipes: {
      entities: {
        turretBrain: {
          recipes: [{ kind: "health", max: 3 }],
        },
      },
    },
  };
}

function scenePlacementComposition(): SceneCompositionSpec {
  return {
    initialFragment: "main",
    prefabs: {
      crate: {
        props: {
          components: {
            sprite: { texture: "crate", width: 16, height: 16 },
            collider: { type: "aabb", halfWidth: 8, halfHeight: 8 },
            layer: "wall",
          },
        },
      },
      turret: {
        props: {
          behaviorRecipes: "turretBrain",
          components: {
            sprite: { texture: "turret", width: 16, height: 24 },
            collider: { type: "aabb", halfWidth: 8, halfHeight: 12 },
            layer: "enemy",
          },
        },
      },
    },
    fragments: {
      main: {
        instances: [
          { id: "crate_a", prefab: "crate", x: 10, y: 20 },
          { id: "turret_left", prefab: "turret", x: 30, y: 40 },
        ],
      },
    },
  };
}

function scenePlacementPrimitiveComposition(): SceneCompositionSpec {
  return {
    initialFragment: "main",
    prefabs: {
      primitive: {
        props: {
          components: {
            visual: {
              kind: "primitive",
              shape: "rect",
              width: 40,
              height: 24,
              color: "#7ddc9d",
            },
            collider: { type: "aabb", halfWidth: 20, halfHeight: 12 },
            layer: "wall",
          },
        },
      },
    },
    fragments: {
      main: {
        instances: [
          { id: "rect_1", prefab: "primitive", x: 80, y: 90 },
        ],
      },
    },
  };
}

function nestedScenePlacementComposition(): SceneCompositionSpec {
  return {
    initialFragment: "main",
    prefabs: {
      crate: {
        props: {
          components: {
            visual: { kind: "primitive", shape: "rect", width: 16, height: 16 },
            collider: "none",
            layer: "wall",
          },
        },
      },
    },
    fragments: {
      main: {
        include: [{
          fragment: "room",
          idPrefix: "left.",
          x: 100,
          y: 50,
          rotationRadians: Math.PI / 2,
          scale: 2,
          layer: 5,
        }],
      },
      room: {
        instances: [{ id: "crate", prefab: "crate", x: 4, y: 6 }],
      },
    },
  };
}

function throwsMatching(action: () => void, pattern: RegExp): void {
  try {
    action();
  } catch (error) {
    if (!(error instanceof Error)) {
      throw new Error("expected thrown value to be an Error");
    }
    ok(pattern.test(error.message), `expected ${JSON.stringify(error.message)} to match ${pattern}`);
    return;
  }
  throw new Error(`expected function to throw ${pattern}`);
}

test("asset lifetime queries preserve source, undo, redo and unfinished component edits", () => {
  const viewer = createScenePlacementViewer({ sceneComposition: scenePlacementComposition(), viewport: { cssWidth: 320, cssHeight: 180 } });
  const components = (texture: string) => ({ visual: { kind: "sprite" as const, texture, width: 16, height: 16 }, collider: "none" as const, layer: "wall" as const });
  viewer.updateInstanceComponents("crate_a", components("revision.first"));
  viewer.updateInstanceComponents("crate_a", components("revision.second"));
  viewer.undo();
  equal(viewer.retainsAssetReference("revision.first"), true);
  equal(viewer.retainsAssetReference("revision.second"), true);
  viewer.beginEdit("Pending"); viewer.updateInstanceComponents("crate_a", components("revision.pending"));
  equal(viewer.retainsAssetReference("revision.pending"), true);
  viewer.cancelEdit(); equal(viewer.retainsAssetReference("revision.pending"), false);
  equal(viewer.retainsAssetReference("revision.missing"), false);
});

test("asset retention protects numeric texture aliases in source, undo, redo and active edits", () => {
  const components = (texture: number) => ({ visual: { kind: "sprite" as const, texture, width: 16, height: 16 }, collider: "none" as const, layer: "wall" as const });
  const composition = scenePlacementComposition();
  composition.prefabs.crate.props = { components: components(7) };
  const viewer = createScenePlacementViewer({ sceneComposition: composition, viewport: { cssWidth: 320, cssHeight: 180 } });
  equal(viewer.retainsAssetReference("atlas.source", 7), true);
  equal(viewer.retainsAssetReference("atlas.source", 16), false, "size values are not texture references");
  equal(viewer.retainsAssetReference("atlas.source", 1), false, "numeric matching must respect complete values");
  viewer.updateInstanceComponents("crate_a", components(70));
  viewer.updateInstanceComponents("crate_a", components(71));
  viewer.undo(); equal(viewer.retainsAssetReference("atlas.redo", 71), true);
  equal(viewer.retainsAssetReference("atlas.undo", 70), true);
  viewer.beginEdit("Numeric alias"); viewer.updateInstanceComponents("crate_a", components(72));
  equal(viewer.retainsAssetReference("atlas.pending", 72), true);
  viewer.cancelEdit(); equal(viewer.retainsAssetReference("atlas.pending", 72), false);
});
