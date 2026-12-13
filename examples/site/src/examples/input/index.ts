import { createFerrumRuntime, resolveInputActionProfile, VirtualControls, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText } from "../../locale";
import { inputControls as text } from "./messages";
import scene from "./scene.json";

// Input: a robot training yard. Keys, a gamepad and on-screen controls press the same seven controls; an action
// profile turns controls (and a few physical keys) into named actions and two axes. Each action shows one side of
// input: Space stamps on the press, Shift is a physical-key binding that dashes, Enter charges while held and
// sends a ring on release, and a click is the mouseLeft control plus the pointer position. The move keys, the dash
// key and the deadzones change on the live input, without rebuilding the runtime. The art comes from
// scripts/assets/build-example-input.mjs and the shared robot from scripts/assets/site-walker.mjs.

const START = { x: 176, y: 176 };
const FIRST = {
  enabled: true, onScreen: false, speed: 160, moveKeys: "both" as MoveKeys, dashKey: "shift" as DashKey,
  gamepadDeadzone: 0.25, joystickDeadzone: 0.32, joystickReach: 42,
};
/** The floor inside the walls; a click outside it puts the flag on the nearest floor point. */
const FLOOR = { minX: 48, minY: 56, maxX: 592, maxY: 344 };
const DASH = { seconds: 0.16, speed: 520, cooldown: 0.45 };
const CHARGE_SECONDS = 1.2;
const ARRIVE = 4;
/** The robot stops with its feet beside the flag's pole: left of it and level with its foot. */
const BESIDE_FLAG = { x: -16, y: -20 };
const DUST = 1, RING = 2;

// Key bindings join keys into the shared controls; actions name what the game reads. The movement actions and
// stamp bind controls, so the keyboard, the gamepad and the on-screen joystick all reach them. Dash binds the
// physical Shift keys by KeyboardEvent.code, which skips the controls, and the gamepad's X button (standard
// button 2) directly. Each axis also reads a stick axis, so a half tilt walks at half speed.
const MOVE_KEYS = {
  both: { w: ["KeyW", "ArrowUp"], a: ["KeyA", "ArrowLeft"], s: ["KeyS", "ArrowDown"], d: ["KeyD", "ArrowRight"] },
  arrows: { w: ["ArrowUp"], a: ["ArrowLeft"], s: ["ArrowDown"], d: ["ArrowRight"] },
  ijkl: { w: ["KeyI"], a: ["KeyJ"], s: ["KeyK"], d: ["KeyL"] },
};
type MoveKeys = keyof typeof MOVE_KEYS;
const DASH_KEYS = { shift: ["ShiftLeft", "ShiftRight"], q: ["KeyQ"] };
type DashKey = keyof typeof DASH_KEYS;
const KEY_BINDINGS = { ...MOVE_KEYS.both, space: ["Space"], enter: ["Enter", "KeyE"] };
const actionsFor = (dashKey: DashKey) => resolveInputActionProfile({
  actions: {
    moveUp: [{ control: "w" }], moveLeft: [{ control: "a" }], moveDown: [{ control: "s" }], moveRight: [{ control: "d" }],
    stamp: [{ control: "space" }, { virtualButton: "stamp" }],
    dash: [...DASH_KEYS[dashKey].map(code => ({ code })), { virtualButton: "dash" }, { gamepadButton: 2 }],
    beacon: [{ control: "enter" }],
    point: [{ control: "mouseLeft" }],
  },
  axes: {
    moveX: { negative: "moveLeft", positive: "moveRight", gamepadAxis: 0 },
    moveY: { negative: "moveUp", positive: "moveDown", gamepadAxis: 1 },
  },
});
const ACTIONS = actionsFor(FIRST.dashKey);
/** Keys give -1, 0 or 1; a stick gives the tilt in between. */
const axisText = (value: number) => Number.isInteger(value) ? String(value) : value.toFixed(2);
const CONTROLS = ["w", "a", "s", "d", "space", "enter", "mouseLeft"] as const;
/** The flow panel lists these actions; the four move actions show as the axes they make. */
const ACTION_NAMES = ["stamp", "dash", "beacon", "point"] as const;
type ActionName = typeof ACTION_NAMES[number];

interface Instance { id: string; x: number; y: number }
interface SceneDocument { sceneComposition: { fragments: { main: { instances: Instance[] } } } }
const STAMPS = (scene.sceneComposition.fragments.main.instances as Instance[]).filter(instance => instance.id.startsWith("stamp-")).length;
/** The scene with the robot at `at`. Reset puts it back at the start, with the stamps and the flag parked. */
function documentFor(at: { x: number; y: number }): SceneDocument {
  const document = structuredClone(scene) as unknown as SceneDocument;
  const robot = document.sceneComposition.fragments.main.instances.find(instance => instance.id === "robot")!;
  robot.x = Math.round(at.x); robot.y = Math.round(at.y);
  return document;
}
const spec = (document: SceneDocument) => document as unknown as SceneAuthoringDocumentSpec;
// Sheet rows: 0 faces down, 1 faces up, 2 faces right (left is the same row flipped). Even clips stand, odd walk.
const pose = (row: number) => ({ down: { clip: row }, up: { clip: row + 2 }, left: { clip: row + 4, flipX: true }, right: { clip: row + 4 } });
const POSES = { idle: pose(0), walk: pose(1) };
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
/** A stamp or the flag: a sensor body that touches nothing, moved by setting its pose. */
interface Marker { entityId: number; entityGeneration: number }

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const clearColor: [number, number, number, number] = [0.027, 0.039, 0.059, 1];
    const url = (file: string) => new URL(`examples/input/${file}.png`, document.baseURI).href;
    let values = { ...FIRST }, last = 0, ready = false, previous = -1;
    let robot: PhysicsEntityHandle | undefined, flag: Marker | undefined, stamps: Marker[] = [];
    let stamped = 0, dashes = 0, rings = 0;
    /** Where the robot walks after a click; any movement key cancels it. */
    let target: { x: number; y: number } | undefined;
    let facing = { x: 0, y: 1 }, dashLeft = 0, dashCooldown = 0, charge = -1, pointerOver = false;
    let state = { axes: { moveX: 0, moveY: 0 }, held: [] as readonly string[], pointer: undefined as { x: number; y: number } | undefined };

    // The on-screen joystick and buttons live over the picture. A presses the space control, so it stamps like
    // Space; B is a virtual button bound straight to dash; C presses enter.
    const onScreen = new VirtualControls(overlay, {
      className: "input-virtual",
      joystick: { label: "Move", deadzone: FIRST.joystickDeadzone, maxDistance: FIRST.joystickReach },
      buttons: [
        { id: "stamp", label: "A", controls: ["space"], virtualButton: "stamp" },
        { id: "dash", label: "B", virtualButton: "dash" },
        { id: "beacon", label: "C", controls: ["enter"] },
      ],
    });
    owner.own(() => onScreen.destroy());
    const onScreenRoot = overlay.querySelector<HTMLElement>(".input-virtual");
    // The joystick sits at the bottom left, so the flow panel moves up while the on-screen controls show.
    let flow: HTMLElement | undefined;
    const showOnScreen = (shown: boolean) => {
      if (flow) flow.dataset.place = shown ? "top" : "bottom";
      if (!onScreenRoot) return;
      if (!shown) onScreen.releaseAll();
      onScreenRoot.hidden = !shown;
    };

    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true,
      webgl2: { clearColor }, webgpu: { clearColor },
      assets: { textures: Object.fromEntries(["yard", "robot", "stamp", "flag", "ring", "dust"].map(name => [name, url(name)])) },
      dataScene: spec(documentFor(START)), autostart: false,
      // A gamepad's A presses space and Start or B presses enter; its shoulder buttons would press mouseLeft,
      // which means a click here, so they are left out. X dashes through its own action binding.
      inputOptions: {
        keyBindings: KEY_BINDINGS, actionProfile: ACTIONS, virtualControls: onScreen,
        gamepadMapping: { actionButtons: [0], menuButtons: [9, 1], pointerButtons: [] }, gamepadDeadzone: FIRST.gamepadDeadzone,
      },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame: ({ frame, rendererStats, fps }) => {
        if (!ready) return;
        const dt = previous < 0 ? 0 : Math.min(0.1, Math.max(0, frame.timeSeconds - previous));
        previous = frame.timeSeconds;
        const position = readInput(dt);
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.axes, value: `${axisText(state.axes.moveX)}, ${axisText(state.axes.moveY)}` },
            { label: text.held, value: state.held.length ? state.held.join(", ") : "—" },
            { label: text.pointer, value: state.pointer ? `${Math.round(state.pointer.x)}, ${Math.round(state.pointer.y)}` : "—" },
            { label: text.stamps, value: stamped },
            { label: text.dashes, value: dashes },
            { label: text.rings, value: rings },
            { label: text.robot, value: position ? `${Math.round(position.x)}, ${Math.round(position.y)}` : "—" },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, input, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const { view } = dataScene;
    const setup = () => {
      const handles = dataScene.result.entityHandles;
      robot = handles.robot; flag = handles.flag;
      stamps = Array.from({ length: STAMPS }, (_, index) => handles[`stamp-${index}`]!);
      // The engine picks the robot's walk or idle clip, and its facing, from how far it moved in each step.
      if (!engine.configureDataSceneMovementAnimation({ idle: POSES.idle, walk: POSES.walk })) throw new Error("The robot's walk animation was not accepted.");
      engine.clearParticles();
      engine.setParticlePreset(DUST, {
        texture: "dust", uv: { u0: 0, v0: 0, u1: 1 / 3, v1: 1 }, burstCount: 7, lifetime: [0.25, 0.42], speed: [24, 70],
        startSize: [12, 18], endSize: [4, 8], startColor: [0.93, 0.9, 0.82, 0.95], endColor: [0.93, 0.9, 0.82, 0], damping: 3,
      });
    };
    setup();

    // The flow panel: the controls pressed now, the actions they make, and the two axes.
    flow = el("div", "input-flow");
    const panel = flow;
    const row = (label: Parameters<typeof el>[2], names: readonly string[]) => {
      const line = el("div", "input-flow-row");
      const chips = new Map(names.map(name => [name, el("span", "input-chip", { ko: name, en: name })] as const));
      line.append(el("span", "input-flow-label", label), ...chips.values());
      panel.append(line);
      return chips;
    };
    const controlChips = row(text.flowControls, CONTROLS);
    const actionChips = row(text.flowActions, ACTION_NAMES);
    const axesLine = el("div", "input-flow-row");
    const axesValue = document.createTextNode("");
    const axesBox = el("span", "input-flow-axes"); axesBox.append(axesValue);
    axesLine.append(el("span", "input-flow-label", text.flowAxes), axesBox);
    panel.append(axesLine);
    // The charge gauge rides over the robot while beacon is held.
    const gauge = el("div", "input-gauge"); const gaugeFill = el("i"); gauge.append(gaugeFill); gauge.hidden = true;
    overlay.append(panel, gauge);
    owner.own(() => { panel.remove(); gauge.remove(); });
    showOnScreen(FIRST.onScreen);
    const flash = (chip: HTMLElement | undefined, edge: "pressed" | "released") => {
      if (!chip) return;
      chip.dataset.edge = ""; void chip.offsetWidth; chip.dataset.edge = edge;
    };
    const resetDisplay = () => {
      panel.hidden = false;
      host.display([{ label: text.flow, value: true, onChange: shown => { panel.hidden = !shown; } }]);
    };
    resetDisplay();

    /** Markers are unified-physics bodies, so they move by pose: x, y, z and a rotation quaternion. */
    const place = (marker: Marker | undefined, x: number, y: number) => {
      if (marker) engine.setUnifiedPhysicsPoses(new Uint32Array([marker.entityId, marker.entityGeneration]), new Float32Array([x, y, 0, 0, 0, 0, 1]));
    };
    const toFloor = (point: { x: number; y: number }) => ({ x: clamp(point.x, FLOOR.minX, FLOOR.maxX), y: clamp(point.y, FLOOR.minY, FLOOR.maxY) });

    /** One read a frame: held actions and axes drive the robot; the edges stamp, dash, ring, flag and log. */
    function readInput(dt: number) {
      const snapshot = input.actionSnapshot();
      const pressed = new Set(snapshot.justPressedActions), released = new Set(snapshot.releasedActions);
      state = {
        axes: { moveX: snapshot.axes.moveX ?? 0, moveY: snapshot.axes.moveY ?? 0 }, held: snapshot.pressedActions,
        pointer: pointerOver && canvas.clientWidth > 0 ? view.screenToWorld({ x: snapshot.input.mouseX, y: snapshot.input.mouseY }) : undefined,
      };
      for (const control of CONTROLS) controlChips.get(control)!.dataset.held = String(snapshot.input[control]);
      for (const action of ACTION_NAMES) actionChips.get(action)!.dataset.held = String(snapshot.actions[action] === true);
      for (const action of pressed) { flash(actionChips.get(action as ActionName), "pressed"); host.event({ kind: text.events.pressed, detail: action, tone: "enter" }); }
      for (const action of released) { flash(actionChips.get(action as ActionName), "released"); host.event({ kind: text.events.released, detail: action, tone: "exit" }); }
      axesValue.textContent = `moveX ${axisText(state.axes.moveX)} · moveY ${axisText(state.axes.moveY)}`;

      const at = robot && engine.getPhysicsEntity(robot);
      if (!robot || !at) return;
      const { moveX, moveY } = state.axes;
      if (moveX || moveY) {
        const length = Math.hypot(moveX, moveY);
        facing = { x: moveX / length, y: moveY / length };
        if (target) { target = undefined; host.event({ kind: text.events.cancelled, detail: "point", tone: "info" }); }
      }
      // Stamp: one mark per press, on the floor under the robot; the oldest mark moves when all are used.
      if (pressed.has("stamp")) {
        const stamp = stamps[stamped % stamps.length];
        place(stamp, Math.round(at.x), Math.round(at.y + 16));
        stamped++;
      }
      // Point: the mouseLeft control says a click happened; the pointer position says where.
      if (pressed.has("point") && state.pointer) {
        target = toFloor(state.pointer);
        place(flag, Math.round(target.x), Math.round(target.y));
      }
      // Dash: a burst along the last direction moved, then a short cooldown.
      dashCooldown = Math.max(0, dashCooldown - dt);
      if (pressed.has("dash") && dashCooldown === 0) {
        dashLeft = DASH.seconds; dashCooldown = DASH.cooldown; dashes++;
        engine.spawnParticleBurst(DUST, at.x, at.y + 20);
      }
      // Beacon: charge while held, send a ring on release; a longer hold sends a wider ring.
      if (snapshot.actions.beacon) charge = Math.min(CHARGE_SECONDS, Math.max(0, charge) + dt);
      if (released.has("beacon") && charge >= 0) {
        const reach = 40 + 220 * charge / CHARGE_SECONDS;
        engine.setParticlePreset(RING, {
          texture: "ring", burstCount: 1, lifetime: [0.7, 0.7], speed: [0, 0], startSize: [24, 24], endSize: [reach * 2, reach * 2],
          startColor: [1, 0.74, 0.36, 1], endColor: [1, 0.74, 0.36, 0],
        });
        engine.spawnParticleBurst(RING, at.x, at.y);
        rings++; charge = -1;
      }
      placeGauge(at);

      let vx = 0, vy = 0;
      if (dashLeft > 0) {
        dashLeft = Math.max(0, dashLeft - dt);
        vx = facing.x * DASH.speed; vy = facing.y * DASH.speed;
      } else if (moveX || moveY) {
        // Keys walk at full speed, diagonals included; a partly tilted stick walks slower.
        const scale = Math.min(1, Math.hypot(moveX, moveY)) / Math.hypot(moveX, moveY);
        vx = moveX * scale * values.speed; vy = moveY * scale * values.speed;
      } else if (target) {
        const dx = target.x + BESIDE_FLAG.x - at.x, dy = target.y + BESIDE_FLAG.y - at.y, distance = Math.hypot(dx, dy);
        if (distance < ARRIVE) target = undefined;
        else { vx = dx / distance * values.speed; vy = dy / distance * values.speed; facing = { x: dx / distance, y: dy / distance }; }
      }
      engine.setPhysicsBodyVelocity(robot, vx, vy);
      return at;
    }
    function placeGauge(at: { x: number; y: number }): void {
      gauge.hidden = charge < 0;
      if (charge < 0 || canvas.clientWidth <= 0) return;
      const point = view.worldToScreen({ x: at.x, y: at.y - 34 });
      gauge.style.left = `${point.x}px`; gauge.style.top = `${point.y}px`;
      gaugeFill.style.width = `${Math.round(100 * charge / CHARGE_SECONDS)}%`;
    }

    // The input manager ignores keys while a button has focus (the inspector's switches included), so pressing
    // the live view takes focus back for the game.
    canvas.tabIndex = 0;
    canvas.addEventListener("pointerdown", () => { pointerOver = true; canvas.focus({ preventScroll: true }); }, { signal });
    // The input manager keeps the last pointer position; the readout shows it only while the pointer is over the canvas.
    canvas.addEventListener("pointermove", () => { pointerOver = true; }, { signal });
    canvas.addEventListener("pointerleave", () => { pointerOver = false; }, { signal });

    const enabled = controls.toggle({ label: text.enabled, value: FIRST.enabled, onChange: value => {
      values = { ...values, enabled: value };
      input.setEnabled(value);
      if (!value) { target = undefined; charge = -1; }
      host.event({ kind: value ? text.events.inputOn : text.events.inputOff, detail: "input", tone: "info" });
    } });
    const onScreenToggle = controls.toggle({ label: text.onScreen, value: FIRST.onScreen, onChange: value => {
      values = { ...values, onScreen: value }; showOnScreen(value);
    } });
    const speed = controls.slider({ label: text.speed, min: 60, max: 280, step: 10, value: FIRST.speed,
      onInput: value => { values = { ...values, speed: value }; } });
    // Bindings and deadzones change on the live input manager and joystick; held keys are released by the change.
    const moveKeys = controls.choice({ label: text.moveKeys, value: FIRST.moveKeys,
      options: (Object.keys(MOVE_KEYS) as MoveKeys[]).map(value => ({ value, text: text.moveKeyOptions[value] })),
      onChange: value => {
        values = { ...values, moveKeys: value as MoveKeys };
        input.configure({ keyBindings: MOVE_KEYS[values.moveKeys] });
        host.event({ kind: text.events.rebound, detail: "keyBindings", tone: "info" });
      } });
    const dashKey = controls.choice({ label: text.dashKey, value: FIRST.dashKey,
      options: (Object.keys(DASH_KEYS) as DashKey[]).map(value => ({ value, text: text.dashKeyOptions[value] })),
      onChange: value => {
        values = { ...values, dashKey: value as DashKey };
        input.configure({ actionProfile: actionsFor(values.dashKey) });
        host.event({ kind: text.events.rebound, detail: "actionProfile", tone: "info" });
      } });
    const gamepadDeadzone = controls.slider({ label: text.gamepadDeadzone, min: 0, max: 0.6, step: 0.05, value: FIRST.gamepadDeadzone,
      onInput: value => { values = { ...values, gamepadDeadzone: value }; input.configure({ gamepadDeadzone: value }); } });
    const joystickDeadzone = controls.slider({ label: text.joystickDeadzone, min: 0, max: 0.8, step: 0.04, value: FIRST.joystickDeadzone,
      onInput: value => { values = { ...values, joystickDeadzone: value }; onScreen.configureJoystick({ deadzone: value }); } });
    const joystickReach = controls.slider({ label: text.joystickReach, min: 24, max: 84, step: 2, value: FIRST.joystickReach, unit: " px",
      onInput: value => { values = { ...values, joystickReach: value }; onScreen.configureJoystick({ maxDistance: value }); } });
    controls.hint(text.playHint);

    // Reset puts the robot back by applying the scene again, at most once a frame.
    let queued = 0;
    const restart = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor(START);
        dataScene.reapply(spec(document));
        setup();
        host.showScene(document, "robot");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));

    host.showScene(documentFor(START), "robot");
    ready = true;
    runtime.start();

    return {
      reset() {
        values = { ...FIRST }; stamped = 0; dashes = 0; rings = 0;
        target = undefined; facing = { x: 0, y: 1 }; dashLeft = 0; dashCooldown = 0; charge = -1;
        input.setEnabled(FIRST.enabled); showOnScreen(FIRST.onScreen);
        // configure() also clears held input, as input.clear() would.
        input.configure({ keyBindings: MOVE_KEYS[FIRST.moveKeys], actionProfile: ACTIONS, gamepadDeadzone: FIRST.gamepadDeadzone });
        onScreen.configureJoystick({ deadzone: FIRST.joystickDeadzone, maxDistance: FIRST.joystickReach });
        enabled.set(FIRST.enabled); onScreenToggle.set(FIRST.onScreen); speed.set(FIRST.speed);
        moveKeys.set(FIRST.moveKeys); dashKey.set(FIRST.dashKey); gamepadDeadzone.set(FIRST.gamepadDeadzone);
        joystickDeadzone.set(FIRST.joystickDeadzone); joystickReach.set(FIRST.joystickReach);
        resetDisplay(); restart();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
