import { deepEqual, equal, ok } from "node:assert/strict";
import { test } from "node:test";

import {
  SCENE_AUTHORING_DOCUMENT_FORMAT,
  SCENE_AUTHORING_DOCUMENT_VERSION,
  SCENE_PLACEMENT_PATCH_FORMAT,
  SCENE_PLACEMENT_PATCH_VERSION,
  instantiateSceneFragment,
  mergeScenePlacementPatch,
  previewScenePlacementBindingMigration,
  resolveDataSceneInstanceComponents,
  resolveSceneAuthoringDocument,
  saveScenePlacementPatch,
} from "../src/authoring.js";
import type {
  SceneAuthoringDocumentSpec,
  ScenePlacementPatch,
  ScenePlacementTransform,
  ScenePlacementSaveAdapter,
} from "../src/authoring.js";

test("mergeScenePlacementPatch updates transform keys without mutating source document", () => {
  const document = scenePlacementDocument();
  const patch = scenePlacementTransformPatch("crate_a", { x: 64, y: 72, scale: 2 });

  const result = mergeScenePlacementPatch(document, patch, {
    allowedFragments: ["main"],
  });
  const instance = result.document.sceneComposition.fragments?.main?.instances?.[0];

  equal(result.operationCount, 1);
  deepEqual(result.changedInstanceIds, ["crate_a"]);
  equal(instance?.x, 64);
  equal(instance?.y, 72);
  equal(instance?.scale, 2);
  equal(instance?.prefab, "crate");
  deepEqual(result.document.behaviorRecipes, document.behaviorRecipes);
  equal(document.sceneComposition.fragments?.main?.instances?.[0]?.x, 10);
});

test("mergeScenePlacementPatch preserves v1 transform patch compatibility", () => {
  const result = mergeScenePlacementPatch(scenePlacementDocument(), {
    format: SCENE_PLACEMENT_PATCH_FORMAT,
    version: 1,
    operations: [{ kind: "updateTransform", instanceId: "crate_a", transform: { x: 96 } }],
  });

  equal(result.document.sceneComposition.fragments?.main?.instances?.[0]?.x, 96);
});

test("mergeScenePlacementPatch stores included transforms on one include occurrence", () => {
  const document = nestedScenePlacementDocument();
  const result = mergeScenePlacementPatch(document, {
    format: SCENE_PLACEMENT_PATCH_FORMAT,
    version: SCENE_PLACEMENT_PATCH_VERSION,
    operations: [{
      kind: "updateResolvedTransform",
      instanceId: "left.crate",
      target: {
        kind: "fragmentIncludeInstance",
        fragment: "main",
        includeIndex: 0,
        includedFragment: "room",
        instanceId: "crate",
      },
      transform: {
        x: 15,
        y: -10,
        rotationRadians: 1.2 - Math.PI / 2,
        scale: 2,
        layer: 4,
      },
    }],
  }, { allowedFragments: ["main"] });

  deepEqual(result.changedInstanceIds, ["left.crate"]);
  deepEqual(result.document.sceneComposition.fragments?.main?.include?.[0]?.instanceTransforms, {
    crate: {
      x: 15,
      y: -10,
      rotationRadians: 1.2 - Math.PI / 2,
      scale: 2,
      layer: 4,
    },
  });
  equal(result.document.sceneComposition.fragments?.main?.include?.[1]?.instanceTransforms, undefined);
  equal(document.sceneComposition.fragments?.main?.include?.[0]?.instanceTransforms, undefined);

  const instances = instantiateSceneFragment(result.document.sceneComposition);
  const left = instances.find((instance) => instance.id === "left.crate");
  const right = instances.find((instance) => instance.id === "right.crate");
  if (left === undefined || right === undefined) {
    throw new Error("expected both repeated fragment instances to resolve");
  }
  ok(Math.abs(left.x - 120) < 1e-9);
  ok(Math.abs(left.y - 80) < 1e-9);
  ok(Math.abs(left.rotationRadians - 1.2) < 1e-9);
  equal(left.scale, 4);
  equal(left.layer, 9);
  equal(right.x, -96);
  equal(right.y, 6);
});

test("mergeScenePlacementPatch rejects resolved transform targets whose public instance id does not match", () => {
  expectThrows(
    () => mergeScenePlacementPatch(nestedScenePlacementDocument(), {
      format: SCENE_PLACEMENT_PATCH_FORMAT,
      version: SCENE_PLACEMENT_PATCH_VERSION,
      operations: [{
        kind: "updateResolvedTransform",
        instanceId: "right.crate",
        target: {
          kind: "fragmentIncludeInstance",
          fragment: "main",
          includeIndex: 0,
          includedFragment: "room",
          instanceId: "crate",
        },
        transform: {
          x: 15,
          y: -10,
          rotationRadians: 0,
          scale: 1,
          layer: 0,
        },
      }],
    }),
    /instanceId.*must match resolved target instance.*left\.crate/u,
  );
});

test("mergeScenePlacementPatch updates instance components for reload", () => {
  const document = scenePlacementDocument();
  const result = mergeScenePlacementPatch(document, {
    format: SCENE_PLACEMENT_PATCH_FORMAT,
    version: SCENE_PLACEMENT_PATCH_VERSION,
    operations: [
      {
        kind: "updateComponents",
        instanceId: "crate_a",
        components: {
          visual: {
            kind: "primitive",
            shape: "circle",
            radius: 20,
            color: "#60a5fa",
          },
          collider: {
            type: "circle",
            radius: 20,
          },
          layer: "enemy",
        },
      },
    ],
  });

  equal(result.operationCount, 1);
  deepEqual(result.changedInstanceIds, ["crate_a"]);
  deepEqual(result.document.sceneComposition.fragments?.main?.instances?.[0]?.props?.components, {
    visual: {
      kind: "primitive",
      shape: "circle",
      radius: 20,
      color: "#60a5fa",
    },
    collider: {
      type: "circle",
      radius: 20,
    },
    layer: "enemy",
  });
  equal(document.sceneComposition.fragments?.main?.instances?.[0]?.props, undefined);

  const reloaded = resolveSceneAuthoringDocument(result.document, {
    validateComponents: true,
    missingBehavior: "ignore",
    path: "placementViewer.updateComponents.reload",
  });
  const crate = instantiateSceneFragment(reloaded.sceneComposition)
    .find((instance) => instance.id === "crate_a");
  if (crate === undefined) {
    throw new Error("expected crate_a to survive component update reload");
  }
  const components = resolveDataSceneInstanceComponents(crate, {
    allowTemplate: false,
    path: "placementViewer.updateComponents.reload.instances.crate_a",
  });
  equal(components.mode, "inline");
  if (components.mode !== "inline") {
    throw new Error("expected inline components");
  }
  equal(components.visual.kind, "primitive");
  equal(components.visual.bounds.width, 40);
  equal(components.collider.type, "circle");
  equal(components.layer.name, "enemy");
});

test("mergeScenePlacementPatch updates behavior binding references without mutating recipe bodies", () => {
  const document = scenePlacementDocument();
  const result = mergeScenePlacementPatch(document, {
    format: SCENE_PLACEMENT_PATCH_FORMAT,
    version: SCENE_PLACEMENT_PATCH_VERSION,
    operations: [
      {
        kind: "updateBehaviorBinding",
        target: {
          kind: "instance",
          instanceId: "crate_a",
        },
        behaviorRecipes: "crateBehavior",
      },
      {
        kind: "updateBehaviorBinding",
        target: {
          kind: "objectDefinition",
          id: "crate",
        },
        behaviorRecipes: ["crateBehavior"],
      },
    ],
  });

  equal(result.operationCount, 2);
  deepEqual(result.changedInstanceIds, ["crate_a"]);
  equal(result.document.sceneComposition.fragments?.main?.instances?.[0]?.props?.behaviorRecipes, "crateBehavior");
  deepEqual(result.document.sceneComposition.prefabs.crate?.props?.behaviorRecipes, ["crateBehavior"]);
  deepEqual(result.document.behaviorRecipes, document.behaviorRecipes);
  equal(document.sceneComposition.fragments?.main?.instances?.[0]?.props, undefined);
});

test("mergeScenePlacementPatch detaches inherited instance behavior with an explicit empty binding", () => {
  const document = scenePlacementDocument();
  const result = mergeScenePlacementPatch(document, {
    format: SCENE_PLACEMENT_PATCH_FORMAT,
    version: SCENE_PLACEMENT_PATCH_VERSION,
    operations: [
      {
        kind: "updateBehaviorBinding",
        target: {
          kind: "instance",
          instanceId: "crate_a",
        },
        behaviorRecipes: null,
      },
    ],
  });

  deepEqual(result.document.sceneComposition.fragments?.main?.instances?.[0]?.props?.behaviorRecipes, []);
  deepEqual(result.document.behaviorRecipes, document.behaviorRecipes);
});

test("mergeScenePlacementPatch applies rename, add, and remove operations in patch order", () => {
  const document = scenePlacementDocument();
  const result = mergeScenePlacementPatch(document, {
    format: SCENE_PLACEMENT_PATCH_FORMAT,
    version: SCENE_PLACEMENT_PATCH_VERSION,
    operations: [
      {
        kind: "renameInstance",
        instanceId: "crate_a",
        nextInstanceId: "crate_b",
      },
      {
        kind: "updateTransform",
        instanceId: "crate_b",
        transform: { x: 24, y: 28 },
      },
      {
        kind: "addInstance",
        fragment: "main",
        instance: { id: "crate_c", prefab: "crate", x: 40, y: 48 },
      },
      {
        kind: "removeInstance",
        instanceId: "crate_b",
      },
    ],
  });

  deepEqual(result.changedInstanceIds, ["crate_a", "crate_b", "crate_c"]);
  deepEqual(result.document.sceneComposition.fragments?.main?.instances, [
    { id: "crate_c", prefab: "crate", x: 40, y: 48 },
  ]);
  deepEqual(result.document.behaviorRecipes, document.behaviorRecipes);
  equal(document.sceneComposition.fragments?.main?.instances?.[0]?.id, "crate_a");
});

test("mergeScenePlacementPatch persists added primitive visual instances for reload", () => {
  const document = scenePlacementDocumentWithObjectPrefab();
  const result = mergeScenePlacementPatch(document, {
    format: SCENE_PLACEMENT_PATCH_FORMAT,
    version: SCENE_PLACEMENT_PATCH_VERSION,
    operations: [
      {
        kind: "addInstance",
        fragment: "main",
        instance: {
          id: "rect_1",
          prefab: "object",
          x: 80,
          y: 96,
          props: {
            components: {
              visual: {
                kind: "primitive",
                shape: "rect",
                width: 48,
                height: 32,
                color: "#7ddc9d",
              },
              collider: {
                type: "aabb",
                halfWidth: 24,
                halfHeight: 16,
              },
              layer: "wall",
            },
          },
        },
      },
    ],
  });
  const reloaded = resolveSceneAuthoringDocument(result.document, {
    validateComponents: true,
    missingBehavior: "ignore",
    path: "placementViewer.reload",
  });
  const rect = instantiateSceneFragment(reloaded.sceneComposition)
    .find((instance) => instance.id === "rect_1");
  if (rect === undefined) {
    throw new Error("expected rect_1 to survive scene placement patch reload");
  }
  const components = resolveDataSceneInstanceComponents(rect, {
    allowTemplate: false,
    path: "placementViewer.reload.instances.rect_1",
  });
  equal(components.mode, "inline");
  if (components.mode !== "inline") {
    throw new Error("expected inline primitive components");
  }
  deepEqual(components.visual, {
    kind: "primitive",
    shape: "rect",
    color: "#7ddc9d",
    width: 48,
    height: 32,
    bounds: { width: 48, height: 32 },
  });
  deepEqual(components.collider, {
    type: "aabb",
    halfWidth: 24,
    halfHeight: 16,
    offsetX: 0,
    offsetY: 0,
    enabled: true,
    isTrigger: true,
  });
});

test("mergeScenePlacementPatch adds object definitions before instance references", () => {
  const document = scenePlacementDocumentWithObjectPrefab();
  const result = mergeScenePlacementPatch(document, {
    format: SCENE_PLACEMENT_PATCH_FORMAT,
    version: SCENE_PLACEMENT_PATCH_VERSION,
    operations: [
      {
        kind: "addObjectDefinition",
        id: "rect_template",
        definition: {
          props: {
            components: {
              visual: {
                kind: "primitive",
                shape: "rect",
                width: 72,
                height: 28,
                color: "#46d9c8",
              },
              collider: {
                type: "circle",
                radius: 18,
                offsetX: 5,
                offsetY: -3,
              },
              layer: "pickup",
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
          x: 96,
          y: 112,
        },
      },
    ],
  });

  equal(result.operationCount, 2);
  deepEqual(result.changedInstanceIds, ["rect_template_1"]);
  const addedDefinitionComponents = result.document.sceneComposition.prefabs.rect_template?.props?.components as
    | { visual?: { kind?: string } }
    | undefined;
  equal(addedDefinitionComponents?.visual?.kind, "primitive");
  const mergedInstances = result.document.sceneComposition.fragments?.main?.instances ?? [];
  equal(mergedInstances[mergedInstances.length - 1]?.prefab, "rect_template");
  equal(document.sceneComposition.prefabs.rect_template, undefined);

  const reloaded = resolveSceneAuthoringDocument(result.document, {
    validateComponents: true,
    missingBehavior: "ignore",
    path: "placementViewer.addObjectDefinition.reload",
  });
  const instance = instantiateSceneFragment(reloaded.sceneComposition)
    .find((candidate) => candidate.id === "rect_template_1");
  if (instance === undefined) {
    throw new Error("expected rect_template_1 to survive object definition reload");
  }
  const components = resolveDataSceneInstanceComponents(instance, {
    allowTemplate: false,
    path: "placementViewer.addObjectDefinition.reload.instances.rect_template_1",
  });
  equal(components.mode, "inline");
  if (components.mode !== "inline") {
    throw new Error("expected inline components from object definition");
  }
  equal(components.visual.kind, "primitive");
  equal(components.visual.bounds.width, 72);
  equal(components.collider.type, "circle");
  equal(components.layer.name, "pickup");
});

test("previewScenePlacementBindingMigration reports agent-owned references for rename and remove", () => {
  const document = scenePlacementDocumentWithAgentTargets();
  const preview = previewScenePlacementBindingMigration(document, {
    format: SCENE_PLACEMENT_PATCH_FORMAT,
    version: SCENE_PLACEMENT_PATCH_VERSION,
    operations: [
      {
        kind: "renameInstance",
        instanceId: "crate_a",
        nextInstanceId: "crate_b",
      },
      {
        kind: "removeInstance",
        instanceId: "turret_left",
      },
    ],
  });

  deepEqual(preview.renamedInstanceIds, [{
    operationIndex: 0,
    instanceId: "crate_a",
    nextInstanceId: "crate_b",
  }]);
  deepEqual(preview.removedInstanceIds, ["turret_left"]);
  deepEqual(preview.references.map((reference) => ({
    operationIndex: reference.operationIndex,
    operationKind: reference.operationKind,
    path: reference.path,
    value: reference.value,
    suggestedValue: reference.suggestedValue,
  })), [
    {
      operationIndex: 0,
      operationKind: "renameInstance",
      path: "scenePlacementBindingMigration.document.behaviorRecipes.entities.crate_a",
      value: "crate_a",
      suggestedValue: "crate_b",
    },
    {
      operationIndex: 0,
      operationKind: "renameInstance",
      path: "scenePlacementBindingMigration.document.behaviorRecipes.entities.sentry.recipes.0.target",
      value: "crate_a",
      suggestedValue: "crate_b",
    },
    {
      operationIndex: 1,
      operationKind: "removeInstance",
      path: "scenePlacementBindingMigration.document.behaviorRecipes.entities.guard.recipes.0.target",
      value: "turret_left",
      suggestedValue: undefined,
    },
  ]);
});

test("mergeScenePlacementPatch rejects unsafe targets", () => {
  expectThrows(
    () => mergeScenePlacementPatch(scenePlacementDocument(), scenePlacementTransformPatch("crate_a", { x: 1 }), {
      allowedFragments: ["other"],
    }),
    /fragment.*main.*not allowed/u,
  );
  expectThrows(
    () => mergeScenePlacementPatch(duplicateInstanceDocument(), scenePlacementTransformPatch("crate_a", { x: 1 })),
    /ambiguous scene instance.*crate_a/u,
  );
  expectThrows(
    () => mergeScenePlacementPatch(scenePlacementDocument(), {
      format: SCENE_PLACEMENT_PATCH_FORMAT,
      version: SCENE_PLACEMENT_PATCH_VERSION,
      operations: [{
        kind: "addInstance",
        fragment: "main",
        instance: { id: "crate_a", prefab: "crate" },
      }],
    }),
    /already exists/u,
  );
  expectThrows(
    () => mergeScenePlacementPatch(scenePlacementDocumentWithObjectPrefab(), {
      format: SCENE_PLACEMENT_PATCH_FORMAT,
      version: SCENE_PLACEMENT_PATCH_VERSION,
      operations: [{
        kind: "addInstance",
        fragment: "main",
        instance: {
          id: "agent_owned",
          prefab: "object",
          props: {
            behaviorRecipes: ["agentProfile"],
          },
        },
      }],
    }),
    /only write UI-owned props\.components/u,
  );
  expectThrows(
    () => mergeScenePlacementPatch(scenePlacementDocumentWithObjectPrefab(), {
      format: SCENE_PLACEMENT_PATCH_FORMAT,
      version: SCENE_PLACEMENT_PATCH_VERSION,
      operations: [{
        kind: "addObjectDefinition",
        id: "agent_owned_definition",
        definition: {
          props: {
            behaviorRecipes: ["agentProfile"],
          },
        },
      }],
    }),
    /only write UI-owned props\.components/u,
  );
  expectThrows(
    () => mergeScenePlacementPatch(scenePlacementDocument(), {
      format: SCENE_PLACEMENT_PATCH_FORMAT,
      version: SCENE_PLACEMENT_PATCH_VERSION,
      operations: [{
        kind: "updateBehaviorBinding",
        target: {
          kind: "instance",
          instanceId: "crate_a",
        },
        behaviorRecipes: [""],
      }],
    }),
    /non-empty behavior profile string/u,
  );
  expectThrows(
    () => mergeScenePlacementPatch(scenePlacementDocument(), {
      format: SCENE_PLACEMENT_PATCH_FORMAT,
      version: SCENE_PLACEMENT_PATCH_VERSION,
      operations: [{
        kind: "updateBehaviorBinding",
        target: {
          kind: "objectDefinition",
          id: "missing",
        },
        behaviorRecipes: "crateBehavior",
      }],
    }),
    /unknown object definition.*missing/u,
  );
});

test("saveScenePlacementPatch requires explicit opt-in and adapter allowlist", async () => {
  const document = scenePlacementDocument();
  const patch = scenePlacementTransformPatch("crate_a", { x: 80 });
  const adapter: ScenePlacementSaveAdapter = {
    id: "memory",
    saveScenePlacementPatch(request) {
      equal(request.operationCount, 1);
      equal(request.changedInstanceIds[0], "crate_a");
      equal(request.mergedDocument.sceneComposition.fragments?.main?.instances?.[0]?.x, 80);
      return {
        saved: true,
        document: request.mergedDocument,
      };
    },
  };

  await expectRejects(
    saveScenePlacementPatch(document, patch, { adapter }),
    /allowSave.*must be true/u,
  );
  await expectRejects(
    saveScenePlacementPatch(document, patch, {
      allowSave: true,
      adapter,
      allowedAdapterIds: ["other"],
    }),
    /adapter.*memory.*not allowed/u,
  );

  const result = await saveScenePlacementPatch(document, patch, {
    allowSave: true,
    adapter,
    allowedAdapterIds: ["memory"],
  });

  equal(result.saved, true);
  equal(result.adapterId, "memory");
  equal(result.document.sceneComposition.fragments?.main?.instances?.[0]?.x, 80);
  equal(document.sceneComposition.fragments?.main?.instances?.[0]?.x, 10);
});

test("mergeScenePlacementPatch edits, renames and removes object definitions in version 5", () => {
  const document = scenePlacementDocument();
  const components = {
    sprite: { texture: "crate_blue", width: 24, height: 24 },
    collider: "none",
    layer: "wall",
  };
  const patch = (operations: ScenePlacementPatch["operations"], version: ScenePlacementPatch["version"] = 5): ScenePlacementPatch =>
    ({ format: SCENE_PLACEMENT_PATCH_FORMAT, version, operations });

  const edited = mergeScenePlacementPatch(document, patch([
    { kind: "updateObjectDefinition", id: "crate", components },
    { kind: "renameObjectDefinition", id: "crate", nextId: "box" },
  ]));
  deepEqual(edited.document.sceneComposition.prefabs, { box: { props: { components } } });
  equal(edited.document.sceneComposition.fragments?.main?.instances?.[0]?.prefab, "box");
  deepEqual(edited.changedInstanceIds, ["crate_a"]);
  deepEqual(Object.keys(document.sceneComposition.prefabs), ["crate"]);

  // Older readers skip operation kinds they do not know, so these must not travel in an older version.
  for (const operation of [
    { kind: "updateObjectDefinition", id: "crate", components },
    { kind: "renameObjectDefinition", id: "crate", nextId: "box" },
    { kind: "removeObjectDefinition", id: "crate" },
    { kind: "updateComponents", instanceId: "crate_a", components: null },
  ] as const)
    expectThrows(() => mergeScenePlacementPatch(document, patch([operation], 2)), /requires scene placement patch version 5/);
  expectThrows(() => mergeScenePlacementPatch(document, patch([{ kind: "paintDefinition" } as never])),
    /unsupported operation .*paintDefinition.*supported: updateTransform, .*updateObjectDefinition, .*removeInstance/);
  // Components replace the whole set: a partial edit names every missing field and says why.
  expectThrows(() => mergeScenePlacementPatch(document, patch([
    { kind: "updateObjectDefinition", id: "crate", components: { collider: "none" } },
  ])), /operations\.0\.components.*is missing visual, layer: components replace the whole set/);
  expectThrows(() => mergeScenePlacementPatch(document, patch([
    { kind: "updateComponents", instanceId: "crate_a", components: { layer: "wall" } },
  ], 2)), /operations\.0\.components.*is missing visual, collider: components replace the whole set/);
  // A wrong visual is reported as the visual, not as the next missing field.
  expectThrows(() => mergeScenePlacementPatch(document, patch([
    { kind: "updateObjectDefinition", id: "crate", components: { visual: { kind: "sprit" }, collider: "none", layer: "wall" } },
  ])), /components\.visual\.kind.*must be one of primitive or sprite/);

  expectThrows(() => mergeScenePlacementPatch(document, patch([{ kind: "removeObjectDefinition", id: "crate" }])),
    /crate.* is used by 1 scene instance\(s\): .*crate_a/);
  const removed = mergeScenePlacementPatch(document, patch([
    { kind: "removeInstance", instanceId: "crate_a" },
    { kind: "removeObjectDefinition", id: "crate" },
  ]));
  deepEqual(removed.document.sceneComposition.prefabs, {});

  expectThrows(() => mergeScenePlacementPatch(document, patch([{ kind: "renameObjectDefinition", id: "crate", nextId: "crate2" }]), { allowedFragments: ["main"] }),
    /document-wide write scope/);
  expectThrows(() => mergeScenePlacementPatch(document, patch([{ kind: "updateObjectDefinition", id: "missing", components }])),
    /unknown object definition .*missing/);
  expectThrows(() => mergeScenePlacementPatch(scenePlacementDocumentWithObjectPrefab(), patch([{ kind: "updateObjectDefinition", id: "object", components }])),
    /has no props.components to update/);
  expectThrows(() => mergeScenePlacementPatch(scenePlacementDocumentWithObjectPrefab(), patch([{ kind: "renameObjectDefinition", id: "crate", nextId: "object" }])),
    /object definition .*object.* already exists/);
});

test("mergeScenePlacementPatch returns an instance to its definition with null components", () => {
  const document = scenePlacementDocumentWithObjectPrefab();
  const own = { sprite: { texture: "crate_red", width: 8, height: 8 }, collider: "none", layer: "wall" };
  const fragments = { main: { instances: [
    { id: "crate_a", prefab: "crate", x: 10, y: 20, props: { components: own } },
    { id: "loose", prefab: "object", props: { components: own } },
  ] } };
  const owned = { ...document, sceneComposition: { ...document.sceneComposition, fragments } };
  const reset = (instanceId: string): ScenePlacementPatch => ({
    format: SCENE_PLACEMENT_PATCH_FORMAT,
    version: 5,
    operations: [{ kind: "updateComponents", instanceId, components: null }],
  });

  const result = mergeScenePlacementPatch(owned, reset("crate_a"));
  deepEqual(result.document.sceneComposition.fragments?.main?.instances?.[0], { id: "crate_a", prefab: "crate", x: 10, y: 20 });
  deepEqual(result.changedInstanceIds, ["crate_a"]);
  expectThrows(() => mergeScenePlacementPatch(result.document, reset("crate_a")), /has no components of its own to remove/);
  expectThrows(() => mergeScenePlacementPatch(owned, reset("loose")), /object definition .*object.* has no components/);
});

test("mergeScenePlacementPatch reports only named instances as changed by a definition edit", () => {
  const document = scenePlacementDocumentWithObjectPrefab();
  const fragments = { main: { instances: [{ prefab: "crate" }, { id: "crate_a", prefab: "crate" }] } };
  const unnamed = { ...document, sceneComposition: { ...document.sceneComposition, fragments } };
  const components = { sprite: { texture: "crate_red", width: 8, height: 8 }, collider: "none", layer: "wall" };
  const edit = (operation: ScenePlacementPatch["operations"][number]): ScenePlacementPatch =>
    ({ format: SCENE_PLACEMENT_PATCH_FORMAT, version: 5, operations: [operation] });

  deepEqual(mergeScenePlacementPatch(unnamed, edit({ kind: "updateObjectDefinition", id: "crate", components })).changedInstanceIds, ["crate_a"]);
  deepEqual(mergeScenePlacementPatch(unnamed, edit({ kind: "renameObjectDefinition", id: "crate", nextId: "box" })).changedInstanceIds, ["crate_a"]);
  expectThrows(() => mergeScenePlacementPatch(unnamed, edit({ kind: "removeObjectDefinition", id: "crate" })), /used by 2 scene instance.*main#0.*crate_a/);
});

function scenePlacementDocument(): SceneAuthoringDocumentSpec {
  return {
    format: SCENE_AUTHORING_DOCUMENT_FORMAT,
    version: SCENE_AUTHORING_DOCUMENT_VERSION,
    sceneComposition: {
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
      },
      fragments: {
        main: {
          instances: [
            { id: "crate_a", prefab: "crate", x: 10, y: 20 },
          ],
        },
      },
    },
    behaviorRecipes: {
      entities: {
        crateBehavior: {
          recipes: [{ kind: "health", max: 3 }],
        },
      },
    },
  };
}

function scenePlacementDocumentWithObjectPrefab(): SceneAuthoringDocumentSpec {
  const document = scenePlacementDocument();
  return {
    ...document,
    sceneComposition: {
      ...document.sceneComposition,
      prefabs: {
        object: { props: {} },
        ...document.sceneComposition.prefabs,
      },
    },
  };
}

function nestedScenePlacementDocument(): SceneAuthoringDocumentSpec {
  return {
    format: SCENE_AUTHORING_DOCUMENT_FORMAT,
    version: SCENE_AUTHORING_DOCUMENT_VERSION,
    sceneComposition: {
      initialFragment: "main",
      prefabs: { crate: {} },
      fragments: {
        main: {
          include: [
            {
              fragment: "room",
              idPrefix: "left.",
              x: 100,
              y: 50,
              rotationRadians: Math.PI / 2,
              scale: 2,
              layer: 5,
            },
            { fragment: "room", idPrefix: "right.", x: -100 },
          ],
        },
        room: {
          instances: [{ id: "crate", prefab: "crate", x: 4, y: 6 }],
        },
      },
    },
    behaviorRecipes: { entities: {} },
  };
}

function duplicateInstanceDocument(): SceneAuthoringDocumentSpec {
  const document = scenePlacementDocument();
  return {
    ...document,
    sceneComposition: {
      ...document.sceneComposition,
      fragments: {
        main: {
          instances: [{ id: "crate_a", prefab: "crate", x: 10, y: 20 }],
        },
        side: {
          instances: [{ id: "crate_a", prefab: "crate", x: 30, y: 40 }],
        },
      },
    },
  };
}

function scenePlacementDocumentWithAgentTargets(): SceneAuthoringDocumentSpec {
  const document = scenePlacementDocument();
  return {
    ...document,
    sceneComposition: {
      ...document.sceneComposition,
      prefabs: {
        ...document.sceneComposition.prefabs,
        turret: {
          props: {
            components: {
              sprite: { texture: "turret", width: 16, height: 16 },
              collider: "none",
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
    },
    behaviorRecipes: {
      entities: {
        crate_a: {
          recipes: [{ kind: "health", max: 1 }],
        },
        sentry: {
          recipes: [{ kind: "chase", target: "crate_a", speed: 2 }],
        },
        guard: {
          recipes: [{ kind: "seekTarget", target: "turret_left", speed: 3, turnRate: 4 }],
        },
      },
    },
  };
}

function scenePlacementTransformPatch(
  instanceId: string,
  transform: Partial<ScenePlacementTransform>,
): ScenePlacementPatch {
  return {
    format: SCENE_PLACEMENT_PATCH_FORMAT,
    version: SCENE_PLACEMENT_PATCH_VERSION,
    operations: [{
      kind: "updateTransform",
      instanceId,
      transform,
    }],
  };
}

function expectThrows(fn: () => unknown, pattern: RegExp): void {
  try {
    fn();
  } catch (error) {
    ok(pattern.test(errorMessage(error)), errorMessage(error));
    return;
  }
  ok(false, "expected function to throw");
}

async function expectRejects(promise: Promise<unknown>, pattern: RegExp): Promise<void> {
  try {
    await promise;
  } catch (error) {
    ok(pattern.test(errorMessage(error)), errorMessage(error));
    return;
  }
  ok(false, "expected promise to reject");
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

test("tile map provenance stays bounded and never permits writing behavior props",()=>{
  const document=scenePlacementDocumentWithObjectPrefab();
  const make=(metadata:unknown)=>({format:SCENE_PLACEMENT_PATCH_FORMAT,version:SCENE_PLACEMENT_PATCH_VERSION,operations:[{kind:'addInstance',fragment:'main',instance:{id:'imported_tile',prefab:'object',props:{tileMapImport:metadata}}}]} as unknown as ScenePlacementPatch);
  const valid={name:'terrain',lineage:'source-id',key:'tile:ground:0',assetId:'tile-revision',options:{originX:0}};
  const result=mergeScenePlacementPatch(document,make(valid));
  deepEqual(result.document.sceneComposition.fragments?.main?.instances?.find(i=>i.id==='imported_tile')?.props?.tileMapImport,valid);
  for(const metadata of [null,[],{...valid,assetId:''},{...valid,assetId:42},{...valid,recipes:[]},{...valid,options:[]},{...valid,object:{data:'한'.repeat(6000)}}])expectThrows(()=>mergeScenePlacementPatch(document,make(metadata)),/tile map/);
});


test('tile map cell metadata is optional, bounded and compatible with legacy identity keys',()=>{
  const document=scenePlacementDocumentWithObjectPrefab();
  const make=(cell:unknown)=>({format:SCENE_PLACEMENT_PATCH_FORMAT,version:SCENE_PLACEMENT_PATCH_VERSION,operations:[{kind:'addInstance',fragment:'main',instance:{id:'grid_tile',prefab:'object',props:{tileMapImport:{name:'terrain',lineage:'source',key:'tile:ground:2',cell}}}}]} as unknown as ScenePlacementPatch);
  const cell={layer:'ground',column:0,row:1};
  const merged=mergeScenePlacementPatch(document,make(cell)).document;
  deepEqual(merged.sceneComposition.fragments?.main.instances?.find(i=>i.id==='grid_tile')?.props?.tileMapImport,{name:'terrain',lineage:'source',key:'tile:ground:2',cell});
  for(const invalid of [null,[],{}, {...cell,column:-1},{...cell,row:256},{...cell,row:1.5},{...cell,layer:''},{...cell,layer:'x'.repeat(513)},{...cell,extra:1}])expectThrows(()=>mergeScenePlacementPatch(document,make(invalid)),/tile map cell/);
});
