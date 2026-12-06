import { createFerrumRuntime, UNIFIED_PHYSICS_STATE_LAYOUT as STATE, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { centerOfMassControls as text } from "./messages";
import scene from "./scene.json";

// Center of mass in a toy workshop: a roly-poly toy on the bench and a loaded cart parked on a ramp. Their colliders
// have density 0, so the mass, inertia and center that this page sets with setUnifiedPhysicsMassProperties are the
// whole mass. Moving the center changes the running bodies at once; nothing is rebuilt. Overlay marks show each
// center and the plumb line below it. Art: scripts/assets/build-example-center-of-mass.mjs (shown at 2×).

type Thing = keyof typeof text.things;
type Point = { x: number; y: number };
const THINGS = Object.keys(text.things) as Thing[];
const variable = (name: string) => scene.variables.find(item => item.name === name)!.default;
/** Per thing: how far its base lies below the body origin (the belly's radius, the cart's half height), which the
 * height control counts from; where a push strikes; the inertia per unit of mass; and the half width of the base. */
const SHAPES = {
  toy: { base: 26, top: { x: 0, y: -51 }, gyration: 420, halfWidth: 0 },
  cart: { base: 34, top: { x: 0, y: -34 }, gyration: (52 * 52 + 68 * 68) / 12, halfWidth: 26 },
} satisfies Record<Thing, unknown>;
interface Setting { mass: number; offset: number; height: number }
const DEFAULTS = Object.fromEntries(THINGS.map(id => [id, {
  mass: variable(`${id}.mass`), offset: variable(`${id}.center.x`), height: SHAPES[id].base - variable(`${id}.center.y`),
}])) as Record<Thing, Setting>;
/** The ramp's slope from the scene's hull: from (190, 256) down to (410, 336); the floor is at 336. */
const RAMP = { left: 190, right: 410, top: 256, floor: 336 };
const ground = (x: number) => x >= RAMP.left && x <= RAMP.right ? RAMP.top + (x - RAMP.left) * (RAMP.floor - RAMP.top) / (RAMP.right - RAMP.left) : RAMP.floor;
/** The push's impulse, the same for any mass. */
const PUSH = 35;
/** Tilted past 50° for half a second of simulated time counts as tipped over, and back within 40° as standing again;
 * the gap keeps a thing leaning near the line from flipping between the two. */
const TIP = 50 * Math.PI / 180, STAND = 40 * Math.PI / 180, DWELL = 0.5;
const STEP = scene.physics.stepSeconds;

function documentFor(values: Record<Thing, Setting>): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene) as unknown as { variables: { name: string; default: number }[] };
  for (const id of THINGS) {
    const set = (name: string, value: number) => { document.variables.find(item => item.name === `${id}.${name}`)!.default = value; };
    set("mass", values[id].mass);
    set("center.x", values[id].offset);
    set("center.y", SHAPES[id].base - values[id].height);
  }
  return document as unknown as SceneAuthoringDocumentSpec;
}
/** The control values as the engine takes them: the center in body coordinates (+y down) and inertia that follows the mass. */
function massProperties(id: Thing, setting: Setting) {
  const inertia = setting.mass * SHAPES[id].gyration;
  return {
    mass: setting.mass, principalInertia: [inertia, inertia, inertia] as [number, number, number],
    center: [setting.offset, SHAPES[id].base - setting.height, 0] as [number, number, number], inertiaRotation: [0, 0, 0, 1] as [number, number, number, number],
  };
}
const turn = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

type State = "upright" | "tipped";
interface Pose { x: number; y: number; angle: number; vx: number; vy: number; spin: number }

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = structuredClone(DEFAULTS), pick: Thing = "toy", queued = 0, last = -Infinity, time = 0, pulled = false;
    let handles = new Uint32Array(THINGS.length * 2), entity: Record<string, PhysicsEntityHandle> = {};
    let poses: Pose[] = [], starts: Pose[] = [], shown: State[] = [], pending: { state: State; since: number }[] = [];
    let drag: { pointer: number; row: number; grab: Point; point: Point } | undefined;
    const show = { marks: true, plumb: true };
    const sheet = document.createElement("canvas");
    sheet.width = scene.display.fit.width;
    sheet.height = scene.display.fit.height;
    Object.assign(sheet.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", imageRendering: "pixelated" });
    sheet.setAttribute("aria-hidden", "true");
    host.overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the center marks.");
    const pen = context;
    pen.imageSmoothingEnabled = false;
    const url = (name: string) => new URL(`examples/center-of-mass/${name}.png`, document.baseURI).href;
    const mark = new Image();
    mark.src = url("mark");
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(values),
      assets: { textures: Object.fromEntries(["workshop", "ramp", "toy", "cart"].map(name => [name, url(name)])) },
      engine: { fixedTimestep: { enabled: true, stepSeconds: STEP } },
      onFrame({ frame, fps, rendererStats }) {
        time += frame.physics.fixedSteps * STEP;
        read();
        pull();
        watch();
        draw();
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        const row = THINGS.indexOf(pick), setting = values[pick], center = massProperties(pick, setting).center;
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.object, value: text.things[pick] },
            { label: text.center, value: `(${center[0]}, ${center[1]})` },
            { label: text.tilt, value: `${Math.round(tilt(row) * 180 / Math.PI)}°` },
            { label: text.state, value: shown[row] === "tipped" ? text.tipped : text.upright },
            { label: text.mass, value: setting.mass.toFixed(1) },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for the center of mass.");
    const { view } = dataScene;

    /** New bodies after each apply: their mass comes only from this page, so it is set before the next step. */
    function bind(): void {
      const result = dataScene!.result.entityHandles;
      entity = Object.fromEntries(THINGS.map(id => [id, result[id]!]));
      handles = new Uint32Array(THINGS.flatMap(id => [entity[id]!.entityId, entity[id]!.entityGeneration]));
      for (const id of THINGS) engine.setUnifiedPhysicsMassProperties(entity[id]!, massProperties(id, values[id]));
      time = 0; drag = undefined; pulled = false;
      read();
      starts = poses.map(pose => ({ ...pose }));
      shown = THINGS.map(() => "upright");
      pending = THINGS.map(() => ({ state: "upright", since: 0 }));
    }
    function read(): void {
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(handles);
      poses = THINGS.map((_, row) => {
        const at = row * stride;
        return {
          x: floats[at + STATE.position]!, y: floats[at + STATE.position + 1]!,
          angle: 2 * Math.atan2(floats[at + STATE.rotation + 2]!, floats[at + STATE.rotation + 3]!),
          vx: floats[at + STATE.linearVelocity]!, vy: floats[at + STATE.linearVelocity + 1]!, spin: floats[at + STATE.angularVelocity + 2]!,
        };
      });
    }
    const tilt = (row: number) => poses[row] ? turn(poses[row]!.angle - starts[row]!.angle) : 0;
    /** A point given in body coordinates, in the world. */
    const world = (row: number, local: Point): Point => {
      const pose = poses[row]!, c = Math.cos(pose.angle), s = Math.sin(pose.angle);
      return { x: pose.x + local.x * c - local.y * s, y: pose.y + local.x * s + local.y * c };
    };
    const centerOf = (row: number) => {
      const center = massProperties(THINGS[row]!, values[THINGS[row]!]).center;
      return world(row, { x: center[0], y: center[1] });
    };

    /** While dragging, a damped spring pulls the grabbed spot toward the pointer; its torque turns the body. */
    function pull(): void {
      if (!drag && !pulled) return;
      engine.clearUnifiedPhysicsForces(handles);
      pulled = Boolean(drag);
      if (!drag) return;
      const row = drag.row, pose = poses[row]!, grab = world(row, drag.grab), center = centerOf(row);
      const rx = grab.x - center.x, ry = grab.y - center.y, mass = values[THINGS[row]!].mass;
      const spring = (error: number, speed: number) => mass * Math.max(-2500, Math.min(2500, error * 40 - speed * 10));
      const fx = spring(drag.point.x - grab.x, pose.vx - pose.spin * ry), fy = spring(drag.point.y - grab.y, pose.vy + pose.spin * rx);
      engine.addUnifiedPhysicsForces(handles.subarray(row * 2, row * 2 + 2), new Float32Array([fx, fy, 0, 0, 0, rx * fy - ry * fx]));
    }
    /** Tipped over or standing, once the tilt has stayed past the line for a moment. */
    function watch(): void {
      THINGS.forEach((id, row) => {
        const limit = shown[row] === "tipped" ? STAND : TIP;
        const state: State = Math.abs(tilt(row)) > limit ? "tipped" : "upright", wait = pending[row]!;
        if (state !== wait.state) { wait.state = state; wait.since = time; }
        if (wait.state === shown[row] || time - wait.since < DWELL) return;
        shown[row] = wait.state;
        host.event(state === "tipped" ? { kind: text.events.tipped, detail: id, tone: "exit" } : { kind: text.events.stood, detail: id, tone: "enter" });
      });
    }
    /** Will it tip: the toy once its center is above the belly's center, the cart once the plumb line leaves its base. */
    function unsafe(row: number, center: Point): boolean {
      const id = THINGS[row]!, shape = SHAPES[id];
      if (id === "toy") return values.toy.height > shape.base;
      const left = world(row, { x: -shape.halfWidth, y: shape.base }), right = world(row, { x: shape.halfWidth, y: shape.base });
      return center.x < Math.min(left.x, right.x) || center.x > Math.max(left.x, right.x);
    }
    function draw(): void {
      pen.clearRect(0, 0, sheet.width, sheet.height);
      THINGS.forEach((id, row) => {
        const center = centerOf(row);
        if (show.plumb) {
          const bottom = Math.round(ground(center.x)), x = Math.round(center.x), color = unsafe(row, center) ? "#e8604f" : "#f3efe2";
          const dash = (left: number, top: number, width: number, height: number) => {
            pen.fillStyle = "#27313b"; pen.fillRect(left - 1, top - 1, width + 2, height + 2);
            pen.fillStyle = color; pen.fillRect(left, top, width, height);
          };
          for (let y = Math.round(center.y) + 9; y < bottom - 2; y += 8) dash(x - 1, y, 3, Math.min(bottom - 2, y + 5) - y);
          dash(x - 5, bottom - 2, 11, 2);
          // The standing cart's base: where its two wheels touch, so the line can be seen inside or outside them.
          if (id === "cart" && shown[row] !== "tipped") {
            for (const side of [-1, 1]) {
              const foot = world(row, { x: side * SHAPES.cart.halfWidth, y: SHAPES.cart.base });
              dash(Math.round(foot.x) - 1, Math.round(foot.y) - 9, 2, 7);
            }
          }
        }
        if (show.marks && mark.complete && mark.naturalWidth) {
          pen.drawImage(mark, id === pick ? 8 : 0, 0, 8, 8, Math.round(center.x) - 8, Math.round(center.y) - 8, 16, 16);
        }
      });
    }

    function push(): void {
      const row = THINGS.indexOf(pick), top = world(row, SHAPES[pick].top), center = centerOf(row);
      // A sideways hit at the top: the impulse plus r × J about the center of mass.
      engine.applyUnifiedPhysicsImpulses(handles.subarray(row * 2, row * 2 + 2), new Float32Array([PUSH, 0, 0, 0, 0, -(top.y - center.y) * PUSH]));
      host.event({ kind: text.events.push, detail: pick, tone: "info" });
    }
    /** Stands the picked thing where it started, at rest, with its center where the controls put it now. */
    function putBack(): void {
      const row = THINGS.indexOf(pick), start = starts[row]!, pair = handles.subarray(row * 2, row * 2 + 2);
      if (drag?.row === row) release();
      engine.setUnifiedPhysicsPoses(pair, new Float32Array([start.x, start.y, 0, 0, 0, Math.sin(start.angle / 2), Math.cos(start.angle / 2)]));
      engine.setUnifiedPhysicsVelocities(pair, new Float32Array(6));
      shown[row] = "upright";
      pending[row] = { state: "upright", since: time };
      read();
      host.event({ kind: text.events.back, detail: pick, tone: "info" });
    }
    /** The body under a point: the toy's belly or head, or the cart's box, with a little extra reach. */
    function hit(point: Point): { row: number; grab: Point } | undefined {
      for (const [row, id] of THINGS.entries()) {
        const pose = poses[row]!, c = Math.cos(-pose.angle), s = Math.sin(-pose.angle), dx = point.x - pose.x, dy = point.y - pose.y;
        const local = { x: dx * c - dy * s, y: dx * s + dy * c };
        const inside = id === "toy" ? Math.hypot(local.x, local.y) <= 30 || Math.hypot(local.x, local.y + 36) <= 19
          : Math.abs(local.x) <= SHAPES.cart.halfWidth + 4 && Math.abs(local.y) <= SHAPES.cart.base + 4;
        if (inside) return { row, grab: local };
      }
      return undefined;
    }
    const target = (point: Point) => ({ x: Math.max(20, Math.min(620, point.x)), y: Math.max(20, Math.min(330, point.y)) });
    const release = () => {
      if (drag && canvas.hasPointerCapture(drag.pointer)) canvas.releasePointerCapture(drag.pointer);
      drag = undefined;
    };
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "Enter Space");
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      canvas.focus({ preventScroll: true });
      const point = view.pointerToWorld(event), found = hit(point);
      if (!found) return;
      choose(THINGS[found.row]!);
      drag = { pointer: event.pointerId, row: found.row, grab: found.grab, point: target(point) };
      canvas.setPointerCapture(event.pointerId);
    }, { signal });
    canvas.addEventListener("pointermove", event => { if (drag?.pointer === event.pointerId) drag.point = target(view.pointerToWorld(event)); }, { signal });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      canvas.addEventListener(type, event => { if (drag?.pointer === event.pointerId) release(); }, { signal });
    }
    canvas.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) push();
    }, { signal });

    /** A control change goes straight into the running body; the scene file shows it under variables. */
    function retune(): void {
      const id = pick, properties = massProperties(id, values[id]);
      engine.setUnifiedPhysicsMassProperties(entity[id]!, properties);
      dataScene!.variables.set(`${id}.mass`, properties.mass);
      dataScene!.variables.set(`${id}.center.x`, properties.center[0]);
      dataScene!.variables.set(`${id}.center.y`, properties.center[1]);
      last = -Infinity;
      host.showScene(documentFor(values), id);
    }
    function choose(id: Thing): void {
      pick = id;
      picker.set(id); height.set(values[id].height); offset.set(values[id].offset); mass.set(values[id].mass);
      last = -Infinity;
      host.showScene(documentFor(values), id);
    }
    function apply(): void {
      release();
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = documentFor(values);
        dataScene!.reapply(next);
        bind();
        last = -Infinity;
        host.showScene(next, pick);
      });
    }
    owner.own(() => { cancelAnimationFrame(queued); release(); });
    const picker = controls.choice({ label: text.pick, value: pick, options: THINGS.map(value => ({ value, text: text.things[value] })),
      onChange(value) { choose(value as Thing); } });
    const height = controls.slider({ label: text.height, min: 4, max: 56, step: 2, value: values[pick].height,
      onInput(value) { values[pick] = { ...values[pick], height: value }; retune(); } });
    const offset = controls.slider({ label: text.offset, min: -24, max: 24, step: 2, value: values[pick].offset,
      onInput(value) { values[pick] = { ...values[pick], offset: value }; retune(); } });
    const mass = controls.slider({ label: text.mass, min: 0.5, max: 10, step: 0.5, value: values[pick].mass,
      onInput(value) { values[pick] = { ...values[pick], mass: value }; retune(); } });
    const action = controls.choice({ label: text.action, value: "", options: [{ value: "push", text: text.push }, { value: "back", text: text.back }],
      onChange(value) { if (value === "push") push(); else putBack(); action.set(""); } });
    controls.hint(text.hint);
    const resetDisplay = () => {
      show.marks = show.plumb = true;
      host.display([
        { label: text.marks, value: true, onChange: value => { show.marks = value; } },
        { label: text.plumb, value: true, onChange: value => { show.plumb = value; } },
      ]);
    };
    resetDisplay();
    bind();
    host.showScene(documentFor(values), pick);
    runtime.start();
    return {
      reset() {
        values = structuredClone(DEFAULTS);
        choose("toy");
        resetDisplay();
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
