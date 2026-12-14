import "./nativeRuntimeTestHelper.js";
import { deepEqual, equal, ok, throws } from "node:assert/strict";
import { test } from "node:test";
import { createFerrumRuntime, type FerrumRuntime } from "../src/createFerrumRuntime.js";
import { srgbToLinear } from "../src/colorManagement.js";
import { captureDataSceneProgress } from "../src/dataSceneProgress.js";
import type { InputManager } from "../src/inputManager.js";
import type { SceneAuthoringDocumentSpec } from "../src/sceneAuthoringDocument.js";
import { fakeWebGL2, installRendererGlobals } from "./fakeWebGL2TestHelper.js";

const idle = { w: false, a: false, s: false, d: false, space: false, enter: false, mouseLeft: false, mouseX: 0, mouseY: 0 };
const input = { snapshot: () => ({ ...idle }) } as unknown as InputManager;
const visual = { kind: "sprite", texture: 3, width: 16, height: 16, tint: "#ffffff" };

function sceneDocument(physics: boolean): SceneAuthoringDocumentSpec {
  return {
    format: "ferrum2d.consumer.scene-authoring", version: 1,
    ...(physics ? { physics: { space: "planar-xy", gravity: [0, 0, 0], lengthUnit: 1, collisionTilemap: {
      columns: 4, rows: 2, tileWidth: 8, tileHeight: 8, tiles: [0, 0, 0, 0, 1, 1, 1, 1],
      definitions: [1, 2].map(id => ({ id, visual: { texture: "tiles" } })),
    } } } : {}),
    sceneComposition: {
      initialFragment: "main",
      prefabs: {
        lamp: { props: { components: { visual, collider: "none", layer: "player" } } },
        crate: { props: { components: physics
          ? { visual, collider: "none", layer: "player", body: { kind: "fixed", collider: { shape: { type: "box", halfExtents: [8, 8, 1] } } } }
          : { visual, collider: { type: "aabb", halfWidth: 8, halfHeight: 8 }, layer: "player" } } },
      },
      fragments: { main: { instances: [
        { id: "lamp", prefab: "lamp", x: 20, y: 20 },
        { id: "crate", prefab: "crate", x: 60, y: 20 },
      ] } },
    },
    behaviorRecipes: { entities: {} },
  } as unknown as SceneAuthoringDocumentSpec;
}

async function withRuntime(physics: boolean, run: (runtime: FerrumRuntime) => void): Promise<void> {
  const restore = installRendererGlobals();
  try {
    const runtime = await createFerrumRuntime({
      canvas: fakeWebGL2().canvas as unknown as HTMLCanvasElement, ui: false, debug: false, autostart: false, input,
      colorManagement: "linear-srgb", dataScene: { document: sceneDocument(physics), textureId: () => 3 },
      // JSON progress (checked below) runs on the legacy backend; the physics scene uses the native default.
      ...(physics ? {} : { engine: { physicsBackend: "legacy" as const } }),
    });
    try { run(runtime); } finally { runtime.destroy(); }
  } finally {
    restore();
  }
}

test("runtime Data Scene restyles sprites and adds or removes visual instances without reapplying", () => withRuntime(false, runtime => {
  const scene = runtime.dataScene!;
  const engine = runtime.engine;
  const crate = scene.result.entityHandles.crate!;
  const lamp = scene.result.entityHandles.lamp!;

  equal(scene.updateSprites([{ instance: "lamp", x: 30, y: 25, visible: false, tint: "#808080", opacity: 0.5, width: 24, height: 12 }]), true);
  const state = engine.dataSceneSpriteState(lamp)!;
  equal(state.visible, false);
  deepEqual([state.width, state.height, state.opacity], [24, 12, 0.5]);
  ok(Math.abs(state.tint[0] - srgbToLinear(128 / 255)) < 1e-6, "hex tint follows the scene's linear color management");
  equal(scene.updateSprites([{ entity: crate, rotationRadians: 0.5, originX: 0, originY: 1 }]), true);
  equal(engine.dataSceneSpriteState(crate)!.rotationRadians, 0.5);
  throws(() => scene.updateSprites([{ instance: "missing", visible: true }]), /names no instance/);
  throws(() => scene.updateSprites([{ instance: "lamp", x: 1 }]), /given together/);
  throws(() => scene.updateSprites([{ instance: "lamp", tint: "#80808080" }]), /opacity separately/);
  throws(() => scene.updateSprites([{ instance: "lamp", entity: lamp, visible: true }]), /exactly one/);

  captureDataSceneProgress(engine, scene.authoringDocument());
  const before = engine.entityCount();
  const added = scene.addInstances([{ id: "lamp-2", prefab: "lamp", x: 90, y: 30 }]);
  equal(engine.entityCount(), before + 1);
  deepEqual(added.entityHandles.crate, crate, "other entities keep their handles");
  ok(added.entityHandles["lamp-2"]);
  ok(scene.document().bindingPlan!.instances.some(instance => instance.id === "lamp-2"));
  captureDataSceneProgress(engine, scene.authoringDocument());
  throws(() => scene.addInstances([{ id: "crate-2", prefab: "crate", x: 0, y: 0 }]), /body or collider/);
  throws(() => scene.addInstances([{ id: "lamp", prefab: "lamp", x: 0, y: 0 }]), /must be unique|new instance id/);
  throws(() => scene.removeInstances(["crate"]), /body or collider/);
  throws(() => scene.removeInstances(["missing"]), /not an instance/);
  equal(engine.entityCount(), before + 1, "rejected edits change nothing");
  scene.removeInstances(["lamp-2", "lamp"]);
  equal(engine.entityCount(), before - 1);
  deepEqual(Object.keys(scene.result.entityHandles), ["crate"]);
  captureDataSceneProgress(engine, scene.authoringDocument());
  scene.reapply();
  deepEqual(Object.keys(scene.result.entityHandles), ["crate"], "a reapply keeps the edited document");
  equal(engine.dataSceneSpriteState(scene.result.entityHandles.crate!)!.rotationRadians, 0, "a reapply returns sprites to the document");

  // A recipe keyed by the instance id names it, so the instance stays until a reapply.
  const named = sceneDocument(false) as unknown as { behaviorRecipes: { entities: Record<string, unknown> } };
  named.behaviorRecipes.entities.lamp = { recipes: [] };
  scene.reapply(named as unknown as SceneAuthoringDocumentSpec);
  throws(() => scene.removeInstances(["lamp"]), /named by another part/);
}));

test("runtime Data Scene refuses body-owned positions and edits grid cells in place", () => withRuntime(true, runtime => {
  const scene = runtime.dataScene!;
  const engine = runtime.engine;
  const lamp = scene.result.entityHandles.lamp!;
  // A body owns its position, and the whole batch is refused with it.
  equal(scene.updateSprites([{ instance: "lamp", visible: false }, { instance: "crate", x: 0, y: 0 }]), false);
  equal(engine.dataSceneSpriteState(lamp)!.visible, true, "a refused batch changes nothing");
  equal(scene.updateSprites([{ instance: "crate", visible: false }]), true);

  equal(engine.setDataSceneCollisionTiles(0, 0, 2, 1, 2), true);
  equal(engine.setDataSceneCollisionTiles(1, 0, 2, 2, [1, 0, 2, 0]), true);
  equal(engine.setDataSceneCollisionTiles(3, 1, 2, 1, 1), false, "cells outside the grid are refused");
  equal(engine.setDataSceneCollisionTiles(0, 0, 1, 1, 9), false, "undeclared tile ids are refused");
  equal(engine.setDataSceneCollisionTiles(0, 0, 2, 1, [1, 1, 1]), false, "a tile list must cover the rectangle");
  throws(() => engine.setDataSceneCollisionTiles(0, 0, 1, 1, [-1]), /tile id/);
  throws(() => engine.setDataSceneCollisionTiles(-1, 0, 1, 1, 1), /column/);
}));
