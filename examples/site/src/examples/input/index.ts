import { createFerrumRuntime, resolveInputActionProfile, VirtualControls, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { inputControls as text } from "./messages";
import scene from "./scene.json";

// Input: keyboard, gamepad and on-screen controls feed the same named actions and axes. The robot reads only
// the moveX/moveY axes; each press of "mark" leaves one mark where it stands. robot.png and tiles.png are
// copied from the Engine Playground robot and the tile map example (scripts/assets/build-example-input.mjs).

const WORLD = { width: 640, height: 384 };
const START = { x: 160, y: 200 };
const FIRST = { enabled: true, onScreen: false, speed: 180 };
const MAX_MARKS = 24;

// Key bindings join keys into the shared controls; actions name what the game reads. A control merges the
// keyboard, the gamepad and the on-screen joystick, so the movement actions bind controls, not keys.
const KEY_BINDINGS = { w: ["KeyW", "ArrowUp"], a: ["KeyA", "ArrowLeft"], s: ["KeyS", "ArrowDown"], d: ["KeyD", "ArrowRight"], space: ["Space"] };
const ACTIONS = resolveInputActionProfile({
  actions: {
    moveUp: [{ control: "w" }], moveLeft: [{ control: "a" }], moveDown: [{ control: "s" }], moveRight: [{ control: "d" }],
    mark: [{ control: "space" }, { virtualButton: "mark" }],
  },
  axes: { moveX: { negative: "moveLeft", positive: "moveRight" }, moveY: { negative: "moveUp", positive: "moveDown" } },
});
/** The pad at the top left: one cell per action, in this order. */
const PAD = [
  { action: "moveUp", label: "↑" }, { action: "moveLeft", label: "←" }, { action: "moveDown", label: "↓" },
  { action: "moveRight", label: "→" }, { action: "mark", label: "A" },
];

interface SceneDocument {
  display: { fit: typeof WORLD };
  sceneComposition: { fragments: { main: { instances: { id: string; x: number; y: number }[] } } };
}
/** The scene with the robot at `at`. Reset puts it back at the start. */
function documentFor(at: { x: number; y: number }): SceneDocument {
  const document = structuredClone(scene) as unknown as SceneDocument;
  const robot = document.sceneComposition.fragments.main.instances.find(instance => instance.id === "robot")!;
  robot.x = Math.round(at.x); robot.y = Math.round(at.y);
  return document;
}
const spec = (document: SceneDocument) => document as unknown as SceneAuthoringDocumentSpec;
const pose = (clip: number) => ({ up: { clip }, down: { clip }, left: { clip, flipX: true }, right: { clip } });
const POSES = { idle: pose(0), walk: pose(1) };

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const clearColor: [number, number, number, number] = [0.027, 0.039, 0.059, 1];
    const url = (file: string) => new URL(`examples/input/${file}`, document.baseURI).href;
    let values = { ...FIRST }, last = 0, ready = false, robot: PhysicsEntityHandle | undefined;
    let marks: { x: number; y: number }[] = [], marked = 0;
    let state = { axes: { moveX: 0, moveY: 0 }, held: [] as readonly string[] };

    // The on-screen joystick and A button live over the picture; the overlay passes no pointer input itself,
    // but the controls take their own. The input manager merges them with the keyboard and gamepad.
    const onScreen = new VirtualControls(overlay, {
      className: "input-virtual",
      joystick: { label: "Move" },
      buttons: [{ id: "mark", label: "A", controls: ["space"], virtualButton: "mark" }],
    });
    owner.own(() => onScreen.destroy());
    const onScreenRoot = overlay.querySelector<HTMLElement>(".input-virtual");
    const showOnScreen = (shown: boolean) => {
      if (!onScreenRoot) return;
      if (!shown) onScreen.releaseAll();
      onScreenRoot.hidden = !shown;
    };
    showOnScreen(FIRST.onScreen);

    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true,
      webgl2: { clearColor }, webgpu: { clearColor },
      assets: { textures: { robot: url("robot.png"), tiles: url("tiles.png") } },
      dataScene: spec(documentFor(START)), autostart: false,
      inputOptions: { keyBindings: KEY_BINDINGS, actionProfile: ACTIONS, virtualControls: onScreen },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame: ({ frame, rendererStats, fps }) => {
        if (!ready) return;
        readInput();
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.axes, value: `${state.axes.moveX}, ${state.axes.moveY}` },
            { label: text.held, value: state.held.length ? state.held.join(", ") : "—" },
            { label: text.marks, value: marked },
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
      robot = dataScene.result.entityHandles.robot;
      // The engine picks the robot's walk or idle clip from how far it actually moved in each step.
      if (!engine.configureDataSceneMovementAnimation({ idle: POSES.idle, walk: POSES.walk })) throw new Error("The robot's walk animation was not accepted.");
    };
    setup();

    // The pad lights the held actions; marks stay where "mark" was pressed.
    const pad = document.createElement("div"); pad.className = "input-pad";
    const cells = new Map(PAD.map(({ action, label }) => {
      const cell = document.createElement("span"); cell.className = "input-key"; cell.dataset.action = action; cell.textContent = label;
      return [action, cell] as const;
    }));
    pad.append(...cells.values());
    const markLayer = document.createElement("div"); markLayer.className = "input-marks";
    overlay.prepend(markLayer); overlay.append(pad);
    const placeMarks = () => {
      if (canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
      markLayer.replaceChildren(...marks.map((at, index) => {
        const point = view.worldToScreen(at), mark = document.createElement("span");
        mark.className = "input-mark"; mark.style.left = `${point.x}px`; mark.style.top = `${point.y}px`;
        mark.style.opacity = String(0.35 + 0.65 * (index + 1) / marks.length);
        return mark;
      }));
    };
    const resize = new ResizeObserver(placeMarks);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());

    /** One read a frame: held actions and axes drive the robot; the edges go to the events tab and marks. */
    function readInput(): void {
      const snapshot = input.actionSnapshot();
      state = { axes: { moveX: snapshot.axes.moveX ?? 0, moveY: snapshot.axes.moveY ?? 0 }, held: snapshot.pressedActions };
      for (const [action, cell] of cells) cell.dataset.held = String(snapshot.actions[action] === true);
      for (const action of snapshot.justPressedActions) host.event({ kind: text.events.pressed, detail: action, tone: "enter" });
      for (const action of snapshot.releasedActions) host.event({ kind: text.events.released, detail: action, tone: "exit" });
      if (!robot) return;
      const at = engine.getPhysicsEntity(robot);
      if (snapshot.justPressedActions.includes("mark") && at) {
        marks = [...marks, { x: at.x, y: at.y + 18 }].slice(-MAX_MARKS); marked++;
        placeMarks();
      }
      const { moveX, moveY } = state.axes, length = Math.hypot(moveX, moveY);
      const speed = length ? values.speed / length : 0;
      engine.setPhysicsBodyVelocity(robot, moveX * speed, moveY * speed);
    }

    // The input manager ignores keys while a button has focus (the inspector's switches included), so pressing
    // the live view takes focus back for the game.
    canvas.tabIndex = 0;
    canvas.addEventListener("pointerdown", () => canvas.focus({ preventScroll: true }), { signal });

    const enabled = controls.toggle({ label: text.enabled, value: FIRST.enabled, onChange: value => {
      values = { ...values, enabled: value };
      input.setEnabled(value);
      host.event({ kind: value ? text.events.inputOn : text.events.inputOff, detail: "input", tone: "info" });
    } });
    const onScreenToggle = controls.toggle({ label: text.onScreen, value: FIRST.onScreen, onChange: value => {
      values = { ...values, onScreen: value }; showOnScreen(value);
    } });
    const speed = controls.slider({ label: text.speed, min: 40, max: 320, step: 10, value: FIRST.speed,
      onInput: value => { values = { ...values, speed: value }; } });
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
        values = { ...FIRST }; marks = []; marked = 0;
        input.setEnabled(FIRST.enabled); input.clear(); showOnScreen(FIRST.onScreen);
        enabled.set(FIRST.enabled); onScreenToggle.set(FIRST.onScreen); speed.set(FIRST.speed);
        placeMarks(); restart();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
