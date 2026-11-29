import {
  createFerrumRuntime, resolveInputActionProfile, VirtualControls,
  UNIFIED_PHYSICS_CHARACTER_LAYOUT as CHARACTER, UNIFIED_PHYSICS_STATE_LAYOUT as BODY,
  type PhysicsEntityHandle,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { platformerControls as text } from "./messages";
import scene from "./scene.json";

const GRAVITY = scene.physics.gravity[1]!;
const SPEED = 255;
const JUMP = 598;
const GOAL_X = scene.sceneComposition.fragments.main.instances.find(item => item.id === "beacon")!.x;
const LIFT = scene.sceneComposition.fragments.main.instances.find(item => item.id === "lift")!;
const KEYS = { a: ["KeyA", "ArrowLeft"], d: ["KeyD", "ArrowRight"], space: ["Space", "KeyW", "ArrowUp"] };
const ACTIONS = resolveInputActionProfile({
  actions: { left: [{ control: "a" }], right: [{ control: "d" }], jump: [{ control: "space" }, { virtualButton: "jump" }] },
  axes: { moveX: { negative: "left", positive: "right" } },
});
const pose = (clip: number) => ({ up: { clip }, down: { clip }, left: { clip, flipX: true }, right: { clip } });
const POSES = { idle: pose(0), walk: pose(1) };
const pair = (handle: PhysicsEntityHandle) => new Uint32Array([handle.entityId, handle.entityGeneration]);

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let gravity = GRAVITY;
    const sceneFor = () => {
      const copy = structuredClone(scene);
      copy.physics.gravity[1] = gravity;
      return copy as unknown as SceneAuthoringDocumentSpec;
    };
    let lastReport = -Infinity, liftTime = 0, previousTime: number | undefined;
    let robotPair = new Uint32Array(2), liftPair = new Uint32Array(2);
    let ready = false, paused = false, arrived = false, falls = 0;
    let flags = 0, sentSpeed = NaN, jumpWaiting = false, queued = 0;
    const characterInput = new Float32Array(4);
    const liftTarget = new Float32Array([LIFT.x, LIFT.y, 0, 0, 0, 0, 1]);
    const touch = new VirtualControls(overlay, {
      className: "move-virtual", joystick: { label: "Move" },
      buttons: [{ id: "jump", label: "Jump", controls: ["space"], virtualButton: "jump" }],
    });
    owner.own(() => touch.destroy());
    const touchRoot = overlay.querySelector<HTMLElement>(".move-virtual");
    if (touchRoot) touchRoot.hidden = !matchMedia("(pointer: coarse)").matches;

    const url = (name: string) => new URL(`examples/platformer/${name}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      assets: { textures: { ridge: url("ridge"), robot: url("robot"), ground: url("ground"), platform: url("platform"), beacon: url("beacon") } },
      dataScene: sceneFor(),
      inputOptions: { keyBindings: KEYS, actionProfile: ACTIONS, virtualControls: touch },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame: ({ frame, rendererStats, fps }) => {
        if (!ready) return;
        const position = engine.queryUnifiedPhysicsBodyStates(robotPair).floats;
        const x = position[BODY.position]!, y = position[BODY.position + 1]!;
        if (!paused) {
          const next = engine.queryUnifiedPhysicsCharacterStates(robotPair).words[CHARACTER.flags]!;
          if (next & CHARACTER.carryPresentFlag && !(flags & CHARACTER.carryPresentFlag)) {
            host.event({ kind: text.boarded, detail: "robot ↔ lift", tone: "enter" });
          }
          flags = next;
          if (y > 446 && !queued) {
            falls++;
            host.event({ kind: text.fell, detail: "robot", tone: "exit" });
            restart();
          }
          if (!arrived && Math.abs(x - GOAL_X) <= 34 && y < 319 && (flags & CHARACTER.groundedFlag)) {
            arrived = true;
            host.event({ kind: text.arrived, detail: "robot ↔ beacon", tone: "enter" });
          }
          move(frame.timeSeconds);
        }
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const resources = runtime.renderer.resourceStats?.();
        const shown = view.snapshot(frame);
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.state, value: arrived ? text.arrived : flags & CHARACTER.carryPresentFlag ? text.riding : flags & CHARACTER.groundedFlag ? text.ground : text.air },
            { label: text.position, value: `${Math.round(x)}, ${Math.round(y)}` },
            { label: text.camera, value: Math.round(shown.cameraX) },
            { label: text.progress, value: `${arrived ? 100 : Math.min(99, Math.round(Math.max(0, x) / GOAL_X * 100))}%` },
            { label: text.falls, value: falls },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, input, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");

    const { view } = dataScene;
    const renderer = rendererBackend;

    function move(time: number): void {
      const actions = input.actionSnapshot();
      if (!(flags & CHARACTER.groundedFlag)) jumpWaiting = false;
      if (!arrived && actions.justPressedActions.includes("jump") && flags & CHARACTER.groundedFlag) jumpWaiting = true;
      // Keep a pending jump attached to input changes until a physics tick leaves the ground.
      const speed = arrived ? 0 : (actions.axes.moveX ?? 0) * SPEED;
      if (speed !== sentSpeed || jumpWaiting) {
        characterInput[0] = speed;
        characterInput[3] = jumpWaiting ? JUMP : 0;
        engine.setUnifiedPhysicsCharacterInputs(robotPair, characterInput);
        sentSpeed = speed;
      }
      liftTime += previousTime === undefined ? 0 : Math.min(0.1, Math.max(0, time - previousTime));
      previousTime = time;
      liftTarget[1] = LIFT.y - 22 * Math.sin(liftTime * Math.PI / 2);
      engine.setUnifiedPhysicsKinematicTargets(liftPair, liftTarget);
    }

    const setup = () => {
      const { robot, lift } = dataScene.result.entityHandles;
      if (!robot || !lift) throw new Error("Expected the robot and lift to be present in the scene.");
      robotPair = pair(robot);
      liftPair = pair(lift);
      flags = 0; sentSpeed = NaN; jumpWaiting = false; arrived = false;
      previousTime = undefined; liftTime = 0;
      if (!engine.configureDataSceneMovementAnimation(POSES)) throw new Error("The robot's animation was not accepted.");
      view.setCamera({ follow: robot, bounds: { minX: 0, minY: 0, maxX: 1520, maxY: 384 } });
    };
    const restart = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = sceneFor();
        dataScene.reapply(document);
        setup();
        if (paused) dataScene.pause();
        lastReport = -Infinity;
        host.showScene(document, "robot");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));

    canvas.tabIndex = 0;
    canvas.addEventListener("pointerdown", () => canvas.focus({ preventScroll: true }), { signal });
    const gravitySetting = controls.slider({
      label: text.gravity, min: 1200, max: 1800, step: 200, value: GRAVITY,
      onInput: value => { gravity = value; falls = 0; restart(); },
    });
    controls.hint(text.hint);
    setup();
    host.showScene(sceneFor(), "robot");
    ready = true;
    runtime.start();

    return {
      setPaused(next) {
        paused = next;
        input.clear();
        touch.releaseAll();
        previousTime = undefined;
        if (paused) dataScene.pause(); else dataScene.resume();
      },
      reset() {
        gravity = GRAVITY; falls = 0;
        gravitySetting.set(GRAVITY);
        input.clear(); touch.releaseAll();
        restart();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
