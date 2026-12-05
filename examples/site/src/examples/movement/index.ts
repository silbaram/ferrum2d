import {
  createFerrumRuntime, encodeUnifiedPhysicsCharacter, resolveInputActionProfile, VirtualControls, UNIFIED_PHYSICS_CHARACTER_LAYOUT as STATE, UNIFIED_PHYSICS_STATE_LAYOUT as BODY,
  type PhysicsEntityHandle, type UnifiedPhysicsCharacterOptions, type UnifiedPhysicsCollider,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import type { LocalizedText } from "../../locale";
import { movementControls as text } from "./messages";
import scene from "./scene.json";

// Character movement on a construction site: a side-view capsule character controller. The game passes only the
// sideways speed and the jump speed; the engine climbs steps, judges slopes, keeps the robot on the ground going
// down, and carries it on the crane's beam. The conveyor belt's collider has a surface velocity, so the engine moves
// the crates riding it; the character ignores surface velocity, so the example adds the belt speed to the robot's own.
// A spring pad raises a jump, and the fan's wind is a persistent character force.
// Art: scripts/assets/build-example-movement.mjs (shown at 2×); robot.png is the Engine Playground robot.

const GRAVITY = 1600;
const SPEED = 200;
const FIRST = { step: 12, slope: 55, jump: 112, conveyor: 80, fan: 1900 };
/** The beam swings around its scene position: 115 units each way, once every 6 seconds. The hook rides above it. */
const PLATFORM = { x: 445, y: 319, reach: 115, period: 6, hookY: 279 };
/** Where the conveyor's top is (the robot's center stands 24 above it), the spring pad, and the fan's wind column. */
const CONVEYOR = { left: 40, right: 232, top: 233 };
const SPRING = { x: 384, floor: 448, boost: 140 };
const WIND = { left: 730, right: 790, top: 150, bottom: 372 };
/** A crate that rode off the belt goes back to its start after a moment. */
const CRATES = ["crate-a", "crate-b"] as const;
/** The crates' collision mask is every category but the robot's (2), so they pass the robot instead of landing on it. */
const CRATE_START = { forward: 56, backward: 216, y: 219 };
const ROBOT_HALF_HEIGHT = 24, ROBOT_RADIUS = 13;

// Keys join into the shared controls; the on-screen joystick and button (touch screens only) feed the same ones.
const KEY_BINDINGS = { a: ["KeyA", "ArrowLeft"], d: ["KeyD", "ArrowRight"], space: ["Space", "KeyW", "ArrowUp"] };
const ACTIONS = resolveInputActionProfile({
  actions: { moveLeft: [{ control: "a" }], moveRight: [{ control: "d" }], jump: [{ control: "space" }, { virtualButton: "jump" }] },
  axes: { moveX: { negative: "moveLeft", positive: "moveRight" } },
});

type Values = typeof FIRST;
/** The robot's controller. up is screen-up, because planar Y grows down the screen. A positive pushMass lets the
 * controller receive the fan's force. */
const characterFor = (values: Values): UnifiedPhysicsCharacterOptions => ({
  up: [0, -1, 0], skinWidth: 0.1, maxSlopeAngle: Math.round(values.slope * Math.PI / 180 * 1e5) / 1e5,
  stepHeight: values.step, stepMinWidth: 10, snapDistance: 8, maxVerticalSpeed: 1200, pushMass: 1,
});
interface Instance {
  id: string; x: number; y: number;
  props: { components: { body?: { character?: UnifiedPhysicsCharacterOptions; collider: UnifiedPhysicsCollider } } };
}
type Places = Record<string, { x: number; y: number }>;
/** The scene with the robot's controller and the belt's surface velocity set from `values`, as the "씬 파일" tab
 * shows it. A belt change that applies the scene again keeps where the robot and the crates are. */
function documentFor(values: Values, places: Places = {}) {
  const document = structuredClone(scene) as unknown as { sceneComposition: { fragments: { main: { instances: Instance[] } } } };
  for (const instance of document.sceneComposition.fragments.main.instances) {
    const place = places[instance.id];
    if (place) { instance.x = Math.round(place.x); instance.y = Math.round(place.y); }
    if (instance.id.startsWith("conveyor")) instance.props.components.body!.collider.surfaceVelocity = [values.conveyor, 0, 0];
  }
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
    let robotPair = new Uint32Array(2), movers = new Uint32Array(4), bodies = new Uint32Array(6);
    let sentSpeed = NaN, flags = 0, vertical = 0, platformTime = 0, lastTime: number | undefined;
    let handles: Record<string, PhysicsEntityHandle> = {};
    const at: Places = { robot: { x: 0, y: 0 }, "crate-a": { x: 0, y: 0 }, "crate-b": { x: 0, y: 0 } };
    let machine: "" | "conveyor" | "wind" = "", springUntil = 0, windIn = 0, conveyorClip = -1, gustIn = 0, gust = 0, drops = 0;
    /** When each crate that left the belt goes back. */
    const returns = new Map<string, number>();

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
      assets: { textures: Object.fromEntries(["robot", "site", "block", "beam", "hook", "conveyor", "spring", "fan", "wind", "cone", "crate"]
        .map(name => [name, url(`${name}.png`)])) },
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
        const parts = [state, ...(flags & STATE.carryPresentFlag ? [text.carried] : []), ...(machine ? [text.machines[machine]] : [])];
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.state, value: joined(parts) },
            { label: text.vertical, value: Math.round(vertical) },
            { label: text.position, value: `${Math.round(at.robot!.x)}, ${Math.round(at.robot!.y)}` },
            { label: text.drops, value: drops },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, input, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;

    // Wind particles rise through the fan's column.
    const WIND_PARTICLES = 1;
    const setup = () => {
      handles = dataScene.result.entityHandles;
      robotPair = pair(handles.robot!);
      movers = new Uint32Array([...pair(handles.platform!), ...pair(handles.hook!)]);
      bodies = new Uint32Array([...robotPair, ...CRATES.flatMap(name => [...pair(handles[name]!)])]);
      const state = engine.queryUnifiedPhysicsCharacterStates(robotPair);
      flags = state.words[STATE.flags]!;
      sentSpeed = NaN; lastTime = undefined; machine = ""; windIn = 0; conveyorClip = -1; returns.clear();
      read();
      if (!engine.configureDataSceneMovementAnimation(POSES)) throw new Error("The robot's walk animation was not accepted.");
      engine.clearParticles();
      engine.setParticlePreset(WIND_PARTICLES, {
        texture: "wind", burstCount: 1, lifetime: [0.5, 0.8], speed: [0, 0], startSize: [8, 12], endSize: [6, 8],
        startColor: [1, 1, 1, 0.7], endColor: [1, 1, 1, 0], accelerationY: -900,
      });
      animateConveyor();
    };
    /** Copies the robot's and the crates' positions out of the borrowed body rows. */
    const read = () => {
      const floats = engine.queryUnifiedPhysicsBodyStates(bodies).floats;
      ["robot", ...CRATES].forEach((name, row) => {
        at[name] = { x: floats[row * BODY.stride + BODY.position]!, y: floats[row * BODY.stride + BODY.position + 1]! };
      });
    };
    /** The belt runs with the conveyor's speed: forward, backward, or paused at zero. */
    const animateConveyor = () => {
      const clip = values.conveyor >= 0 ? 0 : 1;
      const updates = ["conveyor-a", "conveyor-b"].map(name => ({ entity: handles[name]!, ...(clip !== conveyorClip ? { clip } : {}), paused: values.conveyor === 0 }));
      engine.updateDataSceneSpriteAnimations(updates);
      conveyorClip = clip;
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
      const dt = lastTime === undefined ? 0 : Math.min(0.1, Math.max(0, time - lastTime));
      platformTime += dt;
      lastTime = time;
      read();
      const x = PLATFORM.x + Math.sin(platformTime * 2 * Math.PI / PLATFORM.period) * PLATFORM.reach;
      engine.setUnifiedPhysicsKinematicTargets(movers, new Float32Array([x, PLATFORM.y, 0, 0, 0, 0, 1, x, PLATFORM.hookY, 0, 0, 0, 0, 1]));
      const grounded = (flags & STATE.groundedFlag) !== 0;
      const feet = at.robot!.y + ROBOT_HALF_HEIGHT;
      // The conveyor adds its speed to the robot's own while the robot stands on the belt.
      const robot = at.robot!;
      // The capsule can rest on the belt's end corner, so the belt reaches a radius past each end and pushes it off.
      const onBelt = grounded && robot.x >= CONVEYOR.left - ROBOT_RADIUS && robot.x <= CONVEYOR.right + ROBOT_RADIUS && Math.abs(feet - CONVEYOR.top) < 6;
      // On the pad means grounded above the floor level, anywhere over its width (the capsule can rest on an edge).
      const onSpring = grounded && Math.abs(robot.x - SPRING.x) <= 24 && feet < SPRING.floor - 1;
      const inWind = values.fan > 0 && robot.x >= WIND.left && robot.x <= WIND.right && robot.y >= WIND.top && robot.y <= WIND.bottom;
      wind(inWind, dt);
      machine = onBelt ? "conveyor" : inWind ? "wind" : "";
      const speed = (snapshot.axes.moveX ?? 0) * SPEED + (onBelt ? values.conveyor : 0);
      if (snapshot.justPressedActions.includes("jump") && grounded) {
        // The jump speed that rises exactly `jump` units under this gravity; the spring pad adds to it.
        const height = values.jump + (onSpring ? SPRING.boost : 0);
        engine.setUnifiedPhysicsCharacterInputs(robotPair, new Float32Array([speed, 0, 0, Math.sqrt(2 * GRAVITY * height)]));
        if (onSpring) {
          springUntil = time + 0.3;
          engine.updateDataSceneSpriteAnimations([{ entity: handles.spring!, clip: 1 }]);
          host.event({ kind: text.events.spring, detail: `robot ↑ ${height}`, tone: "info" });
        }
      } else if (speed !== sentSpeed) {
        engine.setUnifiedPhysicsCharacterVelocities(robotPair, new Float32Array([speed, 0, 0]));
      }
      sentSpeed = speed;
      if (springUntil && time >= springUntil) {
        springUntil = 0;
        engine.updateDataSceneSpriteAnimations([{ entity: handles.spring!, clip: 0 }]);
      }
      recycle(time);
    }
    /** A crate that rode off the end of the belt is counted, then put back at the belt's start, standing still. */
    function recycle(time: number): void {
      CRATES.forEach(name => {
        const crate = at[name]!;
        const due = returns.get(name);
        if (due === undefined && crate.y > CONVEYOR.top + 30) {
          returns.set(name, time + 0.8);
          drops++;
          host.event({ kind: text.events.crate, detail: `${name} ↓ belt`, tone: "info" });
        } else if (due !== undefined && time >= due) {
          returns.delete(name);
          const handle = pair(handles[name]!);
          const x = values.conveyor >= 0 ? CRATE_START.forward : CRATE_START.backward;
          engine.setUnifiedPhysicsPoses(handle, new Float32Array([x, CRATE_START.y - 8, 0, 0, 0, 0, 1]));
          engine.setUnifiedPhysicsVelocities(handle, new Float32Array(6));
        }
      });
    }
    /** The fan's wind is a persistent force on the robot while it is in the column, cleared when it leaves. */
    function wind(inside: boolean, dt: number): void {
      // The force is the fan's strength in units/s² on a controller of mass 1; gravity pulls back with 1600.
      if (inside && windIn !== values.fan) {
        if (windIn) engine.clearUnifiedPhysicsCharacterForces(robotPair);
        else host.event({ kind: text.events.windIn, detail: "robot ↔ fan", tone: "enter" });
        engine.addUnifiedPhysicsCharacterForces(robotPair, new Float32Array([0, -values.fan, 0]));
      } else if (!inside && windIn) {
        engine.clearUnifiedPhysicsCharacterForces(robotPair);
        host.event({ kind: text.events.windOut, detail: "robot ↔ fan", tone: "exit" });
      }
      windIn = inside ? values.fan : 0;
      if (!values.fan) return;
      // Fifteen streaks a second, stepping across the column so the wind looks the same on every run.
      gustIn -= dt;
      if (gustIn > 0) return;
      gustIn = 1 / 15;
      gust = (gust + 7) % 11;
      engine.spawnParticleBurst(WIND_PARTICLES, WIND.left + 6 + gust * (WIND.right - WIND.left - 12) / 10, WIND.bottom - 20);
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
      host.showScene(documentFor(values, at), "robot");
    };
    const stepLimit = controls.slider({ label: text.step, min: 0, max: 32, step: 2, value: FIRST.step,
      onInput: value => { values = { ...values, step: value }; updateLimits(); } });
    const slopeLimit = controls.slider({ label: text.slope, min: 20, max: 80, step: 5, value: FIRST.slope, unit: "°",
      onInput: value => { values = { ...values, slope: value }; updateLimits(); } });
    const jumpHeight = controls.slider({ label: text.jump, min: 0, max: 160, step: 8, value: FIRST.jump,
      onInput: value => { values = { ...values, jump: value }; } });
    // The belt's surface velocity lives in the scene document, so a new speed applies the scene again from where
    // the robot and the crates are.
    const conveyor = controls.slider({ label: text.conveyor, min: -160, max: 160, step: 20, value: FIRST.conveyor, unit: "/s",
      onInput: value => { values = { ...values, conveyor: value }; restart(true); } });
    const fan = controls.slider({ label: text.fan, min: 0, max: 2400, step: 100, value: FIRST.fan, onInput: value => {
      values = { ...values, fan: value };
      engine.updateDataSceneSpriteAnimations([{ entity: handles.fan!, paused: value === 0 }]);
    } });
    controls.hint(text.playHint);

    // Reset puts everything back by applying the scene again, at most once a frame; a mass change keeps places.
    let queued = 0, keep = false;
    const restart = (keepPlaces = false) => {
      keep = keepPlaces;
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor(values, keep ? at : {});
        dataScene.reapply(spec(document));
        if (!keep) { platformTime = 0; drops = 0; }
        setup();
        engine.updateDataSceneSpriteAnimations([{ entity: handles.fan!, paused: values.fan === 0 }]);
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
        conveyor.set(FIRST.conveyor); fan.set(FIRST.fan);
        restart();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
