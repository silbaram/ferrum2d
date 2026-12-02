import {
  createFerrumRuntime, encodeUnifiedPhysicsCharacter, resolveInputActionProfile, VirtualControls, UNIFIED_PHYSICS_CHARACTER_LAYOUT as STATE, UNIFIED_PHYSICS_STATE_LAYOUT as BODY,
  type PhysicsEntityHandle, type UnifiedPhysicsCharacterOptions,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import type { LocalizedText } from "../../locale";
import { movementControls as text } from "./messages";
import scene from "./scene.json";

// Character movement: a side-view capsule character controller. The game passes only the sideways speed and
// the jump speed; the engine climbs steps, judges slopes, keeps the robot on the ground going down, and carries
// it on the moving platform. ground.png, platform.png and sky.png are drawn by
// scripts/assets/build-example-movement.mjs; robot.png is the Engine Playground robot.

const GRAVITY = 1600;
const SPEED = 200;
const FIRST = { step: 12, slope: 55, jump: 112 };
/** The platform swings around its scene position: 115 units each way, once every 6 seconds. */
const PLATFORM = { x: 445, y: 319, reach: 115, period: 6 };

// Keys join into the shared controls; the on-screen joystick and button (touch screens only) feed the same ones.
const KEY_BINDINGS = { a: ["KeyA", "ArrowLeft"], d: ["KeyD", "ArrowRight"], space: ["Space", "KeyW", "ArrowUp"] };
const ACTIONS = resolveInputActionProfile({
  actions: { moveLeft: [{ control: "a" }], moveRight: [{ control: "d" }], jump: [{ control: "space" }, { virtualButton: "jump" }] },
  axes: { moveX: { negative: "moveLeft", positive: "moveRight" } },
});

interface Values { step: number; slope: number; jump: number }
/** The robot's controller. up is screen-up, because planar Y grows down the screen. */
const characterFor = (values: Values): UnifiedPhysicsCharacterOptions => ({
  up: [0, -1, 0], skinWidth: 0.1, maxSlopeAngle: Math.round(values.slope * Math.PI / 180 * 1e5) / 1e5,
  stepHeight: values.step, stepMinWidth: 10, snapDistance: 8, maxVerticalSpeed: 1200,
});
interface Instance { id: string; props: { components: { body?: { character?: UnifiedPhysicsCharacterOptions } } } }
/** The scene with the robot's controller set to `values`, as the "씬 파일" tab shows it. */
function documentFor(values: Values) {
  const document = structuredClone(scene) as unknown as { sceneComposition: { fragments: { main: { instances: Instance[] } } } };
  const robot = document.sceneComposition.fragments.main.instances.find(instance => instance.id === "robot")!;
  robot.props.components.body!.character = characterFor(values);
  return document;
}
const spec = (document: ReturnType<typeof documentFor>) => document as unknown as SceneAuthoringDocumentSpec;
const pair = (handle: PhysicsEntityHandle) => new Uint32Array([handle.entityId, handle.entityGeneration]);
const pose = (clip: number, flipX = false) => ({ clip, ...(flipX ? { flipX } : {}) });
/** Walking plays the walk clip; rising and falling show the standing frame. */
const POSES = {
  idle: { up: pose(0), down: pose(0), left: pose(0, true), right: pose(0) },
  walk: { up: pose(0), down: pose(0), left: pose(1, true), right: pose(1) },
};
const joined = (parts: LocalizedText[]): LocalizedText => ({ ko: parts.map(part => part.ko).join(" · "), en: parts.map(part => part.en).join(" · ") });

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const clearColor: [number, number, number, number] = [0.36, 0.58, 0.84, 1];
    const url = (file: string) => new URL(`examples/movement/${file}`, document.baseURI).href;
    let values: Values = { ...FIRST }, last = 0, ready = false;
    let robotPair = new Uint32Array(2), platformPair = new Uint32Array(2);
    let sentSpeed = NaN, flags = 0, vertical = 0, platformTime = 0, lastTime: number | undefined;

    const onScreen = new VirtualControls(overlay, {
      className: "move-virtual",
      joystick: { label: "Move" },
      buttons: [{ id: "jump", label: "Jump", controls: ["space"], virtualButton: "jump" }],
    });
    owner.own(() => onScreen.destroy());
    const onScreenRoot = overlay.querySelector<HTMLElement>(".move-virtual");
    if (onScreenRoot) onScreenRoot.hidden = !matchMedia("(pointer: coarse)").matches;

    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true,
      webgl2: { clearColor }, webgpu: { clearColor },
      assets: { textures: { robot: url("robot.png"), ground: url("ground.png"), platform: url("platform.png"), sky: url("sky.png") } },
      dataScene: spec(documentFor(FIRST)), autostart: false,
      inputOptions: { keyBindings: KEY_BINDINGS, actionProfile: ACTIONS, virtualControls: onScreen },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame: ({ frame, rendererStats, fps }) => {
        if (!ready) return;
        step(frame.timeSeconds);
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        const state = flags & STATE.slidingFlag ? text.sliding : flags & STATE.groundedFlag ? text.ground : text.air;
        const body = engine.queryUnifiedPhysicsBodyStates(robotPair).floats;
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.state, value: flags & STATE.carryPresentFlag ? joined([state, text.carried]) : state },
            { label: text.vertical, value: Math.round(vertical) },
            { label: text.position, value: `${Math.round(body[BODY.position]!)}, ${Math.round(body[BODY.position + 1]!)}` },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, input, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;

    const setup = () => {
      const handles = dataScene.result.entityHandles;
      robotPair = pair(handles.robot!); platformPair = pair(handles.platform!);
      const state = engine.queryUnifiedPhysicsCharacterStates(robotPair);
      flags = state.words[STATE.flags]!;
      sentSpeed = NaN; platformTime = 0; lastTime = undefined;
      if (!engine.configureDataSceneMovementAnimation(POSES)) throw new Error("The robot's walk animation was not accepted.");
    };
    setup();

    /** The completed tick determines whether this frame can request a jump. */
    function step(time: number): void {
      const state = engine.queryUnifiedPhysicsCharacterStates(robotPair);
      const next = state.words[STATE.flags]!;
      vertical = state.floats[STATE.verticalSpeed]!;
      report(flags, next);
      flags = next;
      const snapshot = input.actionSnapshot();
      platformTime += lastTime === undefined ? 0 : Math.min(0.1, Math.max(0, time - lastTime));
      lastTime = time;
      const x = PLATFORM.x + Math.sin(platformTime * 2 * Math.PI / PLATFORM.period) * PLATFORM.reach;
      engine.setUnifiedPhysicsKinematicTargets(platformPair, new Float32Array([x, PLATFORM.y, 0, 0, 0, 0, 1]));
      const speed = (snapshot.axes.moveX ?? 0) * SPEED;
      if (snapshot.justPressedActions.includes("jump") && (flags & STATE.groundedFlag)) {
        // The jump speed that rises exactly `jump` units under this gravity.
        const jump = Math.sqrt(2 * GRAVITY * values.jump);
        engine.setUnifiedPhysicsCharacterInputs(robotPair, new Float32Array([speed, 0, 0, jump]));
      } else if (speed !== sentSpeed) {
        engine.setUnifiedPhysicsCharacterVelocities(robotPair, new Float32Array([speed, 0, 0]));
      }
      sentSpeed = speed;
    }
    /** Lines for the events tab when the robot leaves or lands on the ground, or boards or leaves the platform. */
    function report(before: number, after: number): void {
      const grounded = STATE.groundedFlag, carried = STATE.carryPresentFlag;
      if (before & grounded && !(after & grounded))
        host.event({ kind: vertical > 0 ? text.events.jump : text.events.fall, detail: "robot", tone: "exit" });
      if (!(before & grounded) && after & grounded) host.event({ kind: text.events.land, detail: "robot", tone: "enter" });
      if (!(before & carried) && after & carried) host.event({ kind: text.events.board, detail: "robot ↔ platform", tone: "enter" });
      if (before & carried && !(after & carried)) host.event({ kind: text.events.leave, detail: "robot ↔ platform", tone: "exit" });
    }

    // The input manager ignores keys while a button has focus, so pressing the live view takes focus back.
    canvas.tabIndex = 0;
    canvas.addEventListener("pointerdown", () => canvas.focus({ preventScroll: true }), { signal });

    const updateLimits = () => {
      engine.updateUnifiedPhysicsCharacterLimits(robotPair, encodeUnifiedPhysicsCharacter(characterFor(values)));
      host.showScene(documentFor(values), "robot");
    };
    const stepLimit = controls.slider({ label: text.step, min: 0, max: 32, step: 2, value: FIRST.step,
      onInput: value => { values = { ...values, step: value }; updateLimits(); } });
    const slopeLimit = controls.slider({ label: text.slope, min: 20, max: 80, step: 5, value: FIRST.slope, unit: "°",
      onInput: value => { values = { ...values, slope: value }; updateLimits(); } });
    const jumpHeight = controls.slider({ label: text.jump, min: 0, max: 160, step: 8, value: FIRST.jump,
      onInput: value => { values = { ...values, jump: value }; } });
    controls.hint(text.playHint);

    // Reset puts the robot and the platform back by applying the scene again, at most once a frame.
    let queued = 0;
    const restart = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(spec(document));
        setup();
        host.showScene(document, "robot");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));

    host.showScene(documentFor(FIRST), "robot");
    ready = true;
    runtime.start();

    return {
      reset() {
        values = { ...FIRST }; input.clear(); onScreen.releaseAll();
        stepLimit.set(FIRST.step); slopeLimit.set(FIRST.slope); jumpHeight.set(FIRST.jump);
        restart();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
