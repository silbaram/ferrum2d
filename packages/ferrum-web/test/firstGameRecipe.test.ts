import "./nativeRuntimeTestHelper.js";
import { deepEqual, equal, ok, throws } from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import {
  createEngine, createFerrumRuntime, encodePhysicsEntityHandles, encodeUnifiedPhysicsPlanarPoses, InputManager,
  readUnifiedPhysicsBodyStates, readUnifiedPhysicsCharacterStates, readUnifiedPhysicsCollisionEvents,
  resolveInputActionProfile, unifiedPhysicsCollisionPartner, UNIFIED_PHYSICS_COLLISION_LAYOUT as C,
  type AssetHost, type FerrumRuntimeOptions, type FerrumRuntimeRenderer, type LoadedAssets, type PhysicsEntityHandle,
  type UnifiedPhysicsCollisionBufferView, type UnifiedPhysicsVector3,
} from "../src/core.js";
import { applyDataSceneAuthoringDocument, resolveSceneAuthoringDocument, type SceneAuthoringDocumentSpec } from "../src/authoring.js";
import { createPlayCheck } from "../src/quality.js";
import { emptyRendererStats } from "../src/renderer.js";

/** The scene JSON block of docs/engine/first-game-recipe.md, so the published recipe is the one played here. */
async function recipeScene(): Promise<SceneAuthoringDocumentSpec> {
  const doc = new TextDecoder().decode(await readFile(new URL("../../../../docs/engine/first-game-recipe.md", import.meta.url)));
  const block = /```json\n([\s\S]*?)\n```/u.exec(doc);
  if (!block) throw new Error("the recipe has no scene JSON block");
  return JSON.parse(block[1]!) as SceneAuthoringDocumentSpec;
}

function headlessRuntimeOptions(): Pick<FerrumRuntimeOptions, "canvas" | "renderer" | "assetHost"> & { input: InputManager } {
  const view = new EventTarget();
  const ownerDocument = Object.assign(new EventTarget(), { defaultView: view, hasFocus: () => true, hidden: false });
  const canvas = Object.assign(new EventTarget(), { ownerDocument, getBoundingClientRect: () => ({ left: 0, top: 0 }) });
  const renderer: FerrumRuntimeRenderer = {
    render: () => undefined, resize: () => undefined, stats: () => emptyRendererStats(), destroy: () => undefined,
    loadTexture: async () => undefined, renderCommands: () => emptyRendererStats(),
    renderPhysicsDebugLines: () => emptyRendererStats(), viewportSize: () => ({ width: 640, height: 360 }),
    renderPostProcess: () => emptyRendererStats(),
  };
  const assetHost: AssetHost = {
    loadAssets: async () => ({ textures: {}, sounds: {}, json: {}, progress: { loaded: 1, total: 1, ratio: 1 } }) as unknown as LoadedAssets,
    textureId: () => 1, soundId: () => 0, hasSound: () => false,
  };
  const input = new InputManager(canvas as unknown as HTMLCanvasElement, {
    keyBindings: { a: ["KeyA", "ArrowLeft"], d: ["KeyD", "ArrowRight"], space: ["Space", "ArrowUp"] },
    actionProfile: resolveInputActionProfile({
      actions: { left: [{ control: "a" }], right: [{ control: "d" }], jump: [{ control: "space" }] },
      axes: { moveX: { negative: "left", positive: "right" } },
    }),
  });
  return { canvas: canvas as unknown as HTMLCanvasElement, renderer, assetHost, input };
}

// The game code of the recipe. Only the runtime options differ: the test injects a headless renderer,
// asset host and input in place of `canvas` and `inputOptions`.
const SPEED = 180, JUMP = 520, FALL_LIMIT = 420;

async function startGame(headless: ReturnType<typeof headlessRuntimeOptions>, stages: readonly SceneAuthoringDocumentSpec[]) {
  let stage = 0, seeds = 0;
  let phase: "playing" | "loading" | "clear" = "playing";
  let ids = new Map<number, string>();
  let player: PhysicsEntityHandle;
  let playerHandles = new Uint32Array(0), liftHandles = new Uint32Array(0);
  let liftStart: UnifiedPhysicsVector3 = [0, 0, 0];
  const liftPose = new Float32Array(7);

  const runtime = await createFerrumRuntime({
    ...headless, ui: false,
    dataScene: { document: stages[0]! },
    onFrame: ({ frame }) => update(frame.timeSeconds),
  });
  const { engine, input } = runtime;

  function bind(): void {
    const handles = runtime.dataScene!.result.entityHandles;
    ids = new Map(Object.entries(handles).map(([id, handle]) => [handle!.entityId, id]));
    player = handles.player!;
    playerHandles = encodePhysicsEntityHandles([player]);
    liftHandles = encodePhysicsEntityHandles(handles.lift ? [handles.lift] : []);
    if (handles.lift) liftStart = readUnifiedPhysicsBodyStates(engine.queryUnifiedPhysicsBodyStates(liftHandles))[0]!.position;
  }

  function change(apply: () => void): void {
    phase = "loading";
    queueMicrotask(() => { apply(); bind(); phase = "playing"; });
  }

  function update(time: number): void {
    if (phase !== "playing") return;
    const actions = input.actionSnapshot();
    const [body] = readUnifiedPhysicsBodyStates(engine.queryUnifiedPhysicsBodyStates(playerHandles));
    const [character] = readUnifiedPhysicsCharacterStates(engine.queryUnifiedPhysicsCharacterStates(playerHandles));
    if (body!.position[1] > FALL_LIMIT) return change(() => runtime.dataScene!.reapply());

    const vx = (actions.axes.moveX ?? 0) * SPEED;
    if (character!.grounded && actions.justPressedActions.includes("jump")) {
      engine.setUnifiedPhysicsCharacterInputs(playerHandles, new Float32Array([vx, 0, 0, JUMP]));
    } else {
      engine.setUnifiedPhysicsCharacterVelocities(playerHandles, new Float32Array([vx, 0, 0]));
    }

    if (liftHandles.length > 0) {
      const x = liftStart[0] + Math.sin(time) * 80;
      engine.setUnifiedPhysicsKinematicTargets(liftHandles, encodeUnifiedPhysicsPlanarPoses([{ x, y: liftStart[1] }], liftPose));
    }

    for (const event of readUnifiedPhysicsCollisionEvents(engine.drainUnifiedPhysicsCollisionEvents())) {
      const other = event.phase === "enter" ? unifiedPhysicsCollisionPartner(event, player)?.entity : undefined;
      const id = other && ids.get(other.entityId);
      if (other && id?.startsWith("seed")) {
        engine.despawnPhysicsEntity(other);
        seeds++;
      } else if (id === "goal") {
        if (stage + 1 === stages.length) { phase = "clear"; return; }
        stage++;
        return change(() => runtime.dataScene!.transition(stages[stage]!));
      }
    }
  }

  const state = () => ({
    stage, seeds, phase,
    position: readUnifiedPhysicsBodyStates(engine.queryUnifiedPhysicsBodyStates(playerHandles))[0]!.position,
    grounded: readUnifiedPhysicsCharacterStates(engine.queryUnifiedPhysicsCharacterStates(playerHandles))[0]!.grounded,
    lift: liftHandles.length ? readUnifiedPhysicsBodyStates(engine.queryUnifiedPhysicsBodyStates(liftHandles))[0]!.position : undefined,
  });
  bind();
  return { runtime, state };
}

test("the first-game recipe plays through both stages with a play check in actual Wasm", async () => {
  const scene = await recipeScene();
  const headless = headlessRuntimeOptions();
  const game = await startGame(headless, [scene, structuredClone(scene)]);
  try {
    const check = createPlayCheck(game.runtime, game.state);
    check.hold();
    let state = await check.step(20);
    ok(state.grounded, "the character lands on the ground");
    const start = state.position;
    ok(state.lift && Math.abs(state.lift[0] - 400) > 1, "the lift follows its planar kinematic target");

    check.press({ controls: { d: true } });
    state = await check.step(90);
    equal(state.seeds, 1, "walking right picks up the sensor seed");
    ok(state.position[0] > start[0] + 200);

    check.press({ controls: { d: true, space: true } });
    state = await check.step(1);
    check.press({ controls: { d: true } });
    state = await check.step(10);
    ok(!state.grounded && state.position[1] < start[1] - 20, "the jump input lifts the character");

    state = await check.step(110);
    equal(state.stage, 1, "the goal sensor moves to the next stage through a deferred transition");
    equal(state.seeds, 1);
    state = await check.step(120);
    equal(state.seeds, 2, "collision events stay on in the new physics world (physics.collisionEvents)");
    check.release();
  } finally {
    game.runtime.destroy();
    headless.input.destroy();
  }
});

test("stepFrame runs one frame only while the loop is not running", async () => {
  let frames = 0;
  let nested: unknown;
  const engine = await createEngine(() => { frames++; try { engine.stepFrame(); } catch (error) { nested = error; } });
  try {
    engine.stepFrame();
    engine.stepFrame(0);
    equal(frames, 2);
    ok(nested instanceof Error && /inside a frame callback/u.test(nested.message));
    for (const bad of [-1, 0.00001, 0.06, Number.NaN, "1" as unknown as number])
      throws(() => engine.stepFrame(bad), /deltaSeconds must be 0 or from 0.0001 to 0.05/u);
    const request = globalThis.requestAnimationFrame, cancel = globalThis.cancelAnimationFrame;
    globalThis.requestAnimationFrame = () => 1;
    globalThis.cancelAnimationFrame = () => undefined;
    try {
      engine.start();
      throws(() => engine.stepFrame(), /Call pause\(\) first/u);
      engine.pause();
      engine.stepFrame();
      engine.stop();
      engine.stepFrame();
      equal(frames, 4);
    } finally {
      globalThis.requestAnimationFrame = request;
      globalThis.cancelAnimationFrame = cancel;
    }
  } finally {
    engine.destroy();
  }
});

test("physics readers copy body, character and collision rows into objects", async () => {
  const engine = await createEngine();
  try {
    const document = await recipeScene();
    const applied = applyDataSceneAuthoringDocument(engine, document, { textureId: () => 1 });
    const { player, ground } = applied.entityHandles;
    const handles = encodePhysicsEntityHandles([player!, ground!]);
    deepEqual([...handles], [player!.entityId, player!.entityGeneration, ground!.entityId, ground!.entityGeneration]);

    const [playerBody, groundBody] = readUnifiedPhysicsBodyStates(engine.queryUnifiedPhysicsBodyStates(handles));
    deepEqual(playerBody!.entity, player);
    deepEqual(playerBody!.position, [60, 300, 0]);
    deepEqual(groundBody!.rotation, [0, 0, 0, 1]);
    equal(groundBody!.planarRotationRadians, 0);

    const playerHandles = encodePhysicsEntityHandles([player!]);
    for (let i = 0; i < 10; i++) engine.stepRigidBodies(1 / 60);
    const [character] = readUnifiedPhysicsCharacterStates(engine.queryUnifiedPhysicsCharacterStates(playerHandles));
    equal(character!.grounded, true);
    ok(character!.groundCollider !== undefined);
    deepEqual(character!.entity, player);

    // The scene asked for collision events, so walking into the seed reports a sensor enter.
    readUnifiedPhysicsCollisionEvents(engine.drainUnifiedPhysicsCollisionEvents()); // landing and the resting goal
    engine.setUnifiedPhysicsCharacterVelocities(playerHandles, new Float32Array([180, 0, 0]));
    const enters: string[] = [];
    for (let i = 0; i < 60 && enters.length === 0; i++) {
      engine.stepRigidBodies(1 / 60);
      for (const event of readUnifiedPhysicsCollisionEvents(engine.drainUnifiedPhysicsCollisionEvents())) {
        const other = unifiedPhysicsCollisionPartner(event, player!);
        if (event.phase === "enter" && other?.entity) {
          ok(event.sensor && other.sensor, "the seed is a sensor");
          enters.push(Object.entries(applied.entityHandles).find(([, h]) => h?.entityId === other.entity!.entityId)![0]);
        }
      }
    }
    deepEqual(enters, ["seed-1"]);
  } finally {
    engine.destroy();
  }
});

test("collision reader decodes terrain, removal and active rows, and rejects other buffers", () => {
  const words = new Uint32Array(C.stride * 2);
  words[C.phase] = C.exit; words[C.flags] = C.removedFlag;
  words[C.first + C.participantFlags] = C.entityPresentFlag | C.participantSensorFlag;
  words[C.first + C.entity] = 7; words[C.first + C.entity + 1] = 2;
  words[C.first + C.collider] = 3; words[C.first + C.collider + 1] = 1;
  words[C.second + C.terrainKind] = C.tileTerrain; words[C.second + C.terrainId] = 4; words[C.second + C.terrainTileIndex] = 9;
  words[C.stride + C.phase] = C.active;
  const view: UnifiedPhysicsCollisionBufferView = { count: 2, stride: 22, words, droppedEvents: 0, droppedTransitions: 0 };
  const [exit, active] = readUnifiedPhysicsCollisionEvents(view);
  deepEqual(exit, {
    phase: "exit", sensor: false, removed: true,
    first: { entity: { entityId: 7, entityGeneration: 2 }, sensor: true, collider: { slot: 3, generation: 1 } },
    second: { sensor: false, collider: { slot: 0, generation: 0 }, terrain: { kind: "tile", id: 4, tileIndex: 9 } },
  });
  equal(active!.phase, "active");
  equal(unifiedPhysicsCollisionPartner(exit!, { entityId: 7, entityGeneration: 2 }), exit!.second);
  equal(unifiedPhysicsCollisionPartner(exit!, { entityId: 7, entityGeneration: 3 }), undefined);
  throws(() => readUnifiedPhysicsCollisionEvents({ ...view, count: 3 }), /collision buffer view/u);
  throws(() => readUnifiedPhysicsBodyStates(view as never), /body state buffer view/u);
});

test("planar poses encode z = 0 and a +Z quaternion, optionally into a reused array", () => {
  const poses = encodeUnifiedPhysicsPlanarPoses([{ x: 1, y: 2 }, { x: 3, y: 4, rotationRadians: Math.PI }]);
  deepEqual([...poses.slice(0, 7)], [1, 2, 0, 0, 0, 0, 1]);
  ok(Math.abs(poses[12]! - 1) < 1e-6 && Math.abs(poses[13]!) < 1e-6);
  const reused = new Float32Array(7);
  equal(encodeUnifiedPhysicsPlanarPoses([{ x: 5, y: 6 }], reused), reused);
  equal(reused[0], 5);
  throws(() => encodeUnifiedPhysicsPlanarPoses([{ x: 1, y: Number.NaN }]), /pose 0 y must be a finite number/u);
  throws(() => encodeUnifiedPhysicsPlanarPoses([{ x: 1, y: 2 }], new Float32Array(8)), /7 floats per pose/u);
  throws(() => encodePhysicsEntityHandles("x" as never), /array of entity handles/u);
});

test("scene physics.collisionEvents must be a boolean", async () => {
  const document = await recipeScene();
  (document.physics as unknown as Record<string, unknown>).collisionEvents = "yes";
  throws(() => resolveSceneAuthoringDocument(document), /physics\.collisionEvents.*must be a boolean/u);
});
