import { createFerrumRuntime, UNIFIED_PHYSICS_STATE_LAYOUT as STATE, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { buoyancyControls as text } from "./messages";
import scene from "./scene.json";

// Wind and buoyancy in a harbor basin seen in cross-section. The engine has no buoyancy: every frame this example
// reads each body's pose, cuts its shape at the water line, and works out buoyancy, water drag and the wind from the
// fans. It clears the forces it gave last frame and adds the new ones; the engine keeps applying them on every fixed
// step until they are cleared. Art: scripts/assets/build-example-buoyancy.mjs (shown at 2×).

type Thing = keyof typeof text.things;
type Fan = keyof typeof text.fans;
type Point = { x: number; y: number };
const THINGS = Object.keys(text.things) as Thing[];
const FANS = Object.keys(text.fans) as Fan[];
const variable = (name: string) => scene.variables.find(item => item.name === name)!.default;
/** Water line (y grows downward) and gravity, both from the scene file. */
const SURFACE = variable("water.surface");
const GRAVITY = scene.physics.gravity[1]!;
const STEP = scene.physics.stepSeconds;
/** Densities on the page are relative to fresh water; the scene file and the colliders use water = 0.001. */
const WATER_UNIT = 0.001;
const DEFAULTS = { density: 1, fan: "off" as Fan, speed: variable("wind.speed"), pick: "crate" as Thing };
type Values = typeof DEFAULTS;
/** The basin between the quays, and the fans' zone: from their cages down to the water, across the basin. */
const BASIN = { left: 72, right: 568 };
const ZONE = { left: 64, right: 576, top: 108 };
const DROP_Y = 48;
/** Water drag on the part under water: a linear rate per second (the same for anything floating at rest) and a
 * quadratic part that brakes fast falls into the water. */
const LINEAR_DRAG = 2.5, QUADRATIC_DRAG = 0.004, ANGULAR_DRAG = 4;
/** Wind force per unit of exposed volume and per unit of speed difference. */
const WIND = 6.5e-4;
/** A thing counts as under water past this share, and a new state shows after this much simulated time. */
const UNDER = 0.995, DWELL = 0.3;
/** Arrow length for a body's own weight; buoyancy and wind are drawn to the same scale. */
const ARROW = 28;

interface Body {
  id: Thing;
  /** Half extents of a box, or the radius of a sphere. */
  half: [number, number, number] | undefined;
  radius: number | undefined;
  volume: number;
  mass: number;
  /** Moment of inertia about the screen's axis. */
  inertia: number;
  /** The silhouette in body space, used for the cut at the water line, the wind and pointer hits. */
  outline: Point[];
  area: number;
}
interface InstanceBody { kind: string; collider: { density: number; shape: { type: string; halfExtents?: number[]; radius?: number } } }
const instances = scene.sceneComposition.fragments.main.instances as unknown as { id: string; props: { components: { body?: InstanceBody } } }[];
const BODIES: Body[] = THINGS.map(id => {
  const { collider } = instances.find(item => item.id === id)!.props.components.body!;
  const { shape, density } = collider;
  if (shape.type === "sphere") {
    const r = shape.radius!, volume = 4 / 3 * Math.PI * r ** 3, mass = density * volume;
    const outline = Array.from({ length: 24 }, (_, i) => ({ x: r * Math.cos(i * Math.PI / 12), y: r * Math.sin(i * Math.PI / 12) }));
    return { id, half: undefined, radius: r, volume, mass, inertia: 0.4 * mass * r * r, outline, area: Math.PI * r * r };
  }
  const [hx, hy, hz] = shape.halfExtents! as [number, number, number];
  const volume = 8 * hx * hy * hz, mass = density * volume;
  const outline = [{ x: -hx, y: -hy }, { x: hx, y: -hy }, { x: hx, y: hy }, { x: -hx, y: hy }];
  return { id, half: [hx, hy, hz], radius: undefined, volume, mass, inertia: mass * (4 * hx * hx + 4 * hy * hy) / 12, outline, area: 4 * hx * hy };
});

function documentFor(values: Values): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene) as unknown as { variables: { name: string; default: number }[] };
  const set = (name: string, value: number) => { document.variables.find(item => item.name === name)!.default = value; };
  set("water.density", Math.round(values.density * WATER_UNIT * 1e6) / 1e6);
  set("wind.fan", FANS.indexOf(values.fan));
  set("wind.speed", values.speed);
  return document as unknown as SceneAuthoringDocumentSpec;
}

/** The part of a polygon between two horizontal lines: its area and its middle. */
function band(points: Point[], top: number, bottom: number): { area: number; x: number; y: number } {
  const clip = (input: Point[], keep: (p: Point) => boolean, edge: number) => {
    const output: Point[] = [];
    input.forEach((current, i) => {
      const previous = input[(i + input.length - 1) % input.length]!;
      const inside = keep(current), was = keep(previous);
      if (inside !== was) {
        const t = (edge - previous.y) / (current.y - previous.y);
        output.push({ x: previous.x + (current.x - previous.x) * t, y: edge });
      }
      if (inside) output.push(current);
    });
    return output;
  };
  const cut = clip(clip(points, p => p.y >= top, top), p => p.y <= bottom, bottom);
  let area = 0, x = 0, y = 0;
  cut.forEach((a, i) => {
    const b = cut[(i + 1) % cut.length]!, cross = a.x * b.y - b.x * a.y;
    area += cross; x += (a.x + b.x) * cross; y += (a.y + b.y) * cross;
  });
  if (Math.abs(area) < 1e-6) return { area: 0, x: 0, y: 0 };
  return { area: Math.abs(area) / 2, x: x / (3 * area), y: y / (3 * area) };
}

type State = "float" | "under" | "out";
interface Reading {
  x: number; y: number; angle: number; vx: number; vy: number; spin: number;
  /** Share of the volume under water. */
  share: number;
  buoyancy: number; wind: number;
  /** Where buoyancy and wind push. */
  wet: Point; dry: Point;
  state: State;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, queued = 0, last = -Infinity, time = 0;
    let handles = new Uint32Array(BODIES.length * 2), entity: Record<string, PhysicsEntityHandle> = {};
    let readings: Reading[] = [], shown: State[] = [], pending: { state: State; since: number }[] = [];
    let ripples: { x: number; width: number; at: number }[] = [];
    let drag: { pointer: number; body: number; point: Point } | undefined;
    const show = { arrows: true, streaks: true };
    const forces = new Float32Array(BODIES.length * 6);
    // The overlay is in scene units, the picture's own size.
    const sheet = document.createElement("canvas");
    sheet.width = scene.display.fit.width;
    sheet.height = scene.display.fit.height;
    Object.assign(sheet.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", imageRendering: "pixelated" });
    sheet.setAttribute("aria-hidden", "true");
    host.overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the force arrows.");
    const pen = context;
    const url = (name: string) => new URL(`examples/buoyancy/${name}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(values),
      assets: { textures: Object.fromEntries(["harbor", "water", "fan", ...THINGS].map(name => [name, url(name)])) },
      engine: { fixedTimestep: { enabled: true, stepSeconds: STEP } },
      onFrame({ frame, fps, rendererStats }) {
        time += frame.physics.fixedSteps * STEP;
        push();
        draw();
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        const count = (state: State) => shown.filter(item => item === state).length;
        const pick = THINGS.indexOf(values.pick);
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.floating, value: count("float") },
            { label: text.under, value: count("under") },
            { label: text.out, value: count("out") },
            { label: text.buoyancy, value: Math.round(readings.reduce((sum, item) => sum + item.buoyancy, 0)) },
            { label: text.share(text.things[values.pick]), value: `${Math.round((readings[pick]?.share ?? 0) * 100)}%` },
            { label: text.wind, value: values.fan === "off" ? text.windOff : `${values.fan === "left" ? "→" : "←"} ${values.speed}` },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for buoyancy.");
    const { view } = dataScene;

    function bind(): void {
      const result = dataScene!.result.entityHandles;
      entity = Object.fromEntries([...THINGS, "fan-left", "fan-right"].map(id => [id, result[id]!]));
      handles = new Uint32Array(THINGS.flatMap(id => [entity[id]!.entityId, entity[id]!.entityGeneration]));
      time = 0; ripples = []; drag = undefined;
      readings = read();
      shown = readings.map(item => item.state);
      pending = shown.map(state => ({ state, since: 0 }));
      spinFans();
    }
    const spinFans = () => engine.updateDataSceneSpriteAnimations([
      { entity: entity["fan-left"]!, clip: values.fan === "left" ? 1 : 0 },
      { entity: entity["fan-right"]!, clip: values.fan === "right" ? 1 : 0 },
    ]);

    /** Each body's pose and velocity, and the parts of it under water and in the wind. */
    function read(): Reading[] {
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(handles);
      const rho = values.density * WATER_UNIT;
      return BODIES.map((body, row) => {
        const at = row * stride;
        const x = floats[at + STATE.position]!, y = floats[at + STATE.position + 1]!;
        const angle = 2 * Math.atan2(floats[at + STATE.rotation + 2]!, floats[at + STATE.rotation + 3]!);
        const c = Math.cos(angle), s = Math.sin(angle);
        const points = body.outline.map(p => ({ x: x + p.x * c - p.y * s, y: y + p.x * s + p.y * c }));
        const wet = band(points, SURFACE, Infinity), dry = band(points, ZONE.top, SURFACE);
        let submerged: number;
        if (body.radius !== undefined) {
          // A sphere's cap under the water line, exactly.
          const r = body.radius, h = Math.max(0, Math.min(2 * r, y + r - SURFACE));
          submerged = Math.PI * h * h * (3 * r - h) / 3;
        } else submerged = wet.area * 2 * body.half![2];
        const share = submerged / body.volume;
        const inZone = values.fan !== "off" && x > ZONE.left && x < ZONE.right;
        const exposed = inZone ? dry.area / body.area * body.volume : 0;
        const windSpeed = values.fan === "left" ? values.speed : -values.speed;
        const vx = floats[at + STATE.linearVelocity]!;
        return {
          x, y, angle, vx, vy: floats[at + STATE.linearVelocity + 1]!, spin: floats[at + STATE.angularVelocity + 2]!,
          share, buoyancy: rho * submerged * GRAVITY, wind: WIND * exposed * (windSpeed - vx),
          wet: wet.area > 0 ? wet : { x, y }, dry: dry.area > 0 ? dry : { x, y },
          state: share <= 0 ? "out" : share >= UNDER ? "under" : "float",
        };
      });
    }

    /** Clears last frame's forces and adds this frame's: buoyancy, water drag, wind, and the pull of a drag. */
    function push(): void {
      const before = readings;
      readings = read();
      const rho = values.density * WATER_UNIT;
      readings.forEach((item, row) => {
        const body = BODIES[row]!, spin = item.spin;
        const displaced = rho * item.share * body.volume;
        const brake = displaced * (LINEAR_DRAG + QUADRATIC_DRAG * Math.hypot(item.vx, item.vy));
        let fx = item.wind - brake * item.vx;
        let fy = -item.buoyancy - brake * item.vy;
        // Torque about the body's center: r × F for buoyancy at the wet middle and wind at the dry middle.
        let torque = -(item.wet.x - item.x) * item.buoyancy - (item.dry.y - item.y) * item.wind - body.inertia * item.share * ANGULAR_DRAG * spin;
        if (drag?.body === row) {
          const pull = (error: number, speed: number) => body.mass * Math.max(-3000, Math.min(3000, error * 60 - speed * 12));
          fx += pull(drag.point.x - item.x, item.vx);
          fy += pull(drag.point.y - item.y, item.vy);
          torque -= body.inertia * 4 * spin;
        }
        forces.set([fx, fy, 0, 0, 0, torque], row * 6);
        // A ripple where something falls into the water.
        if ((before[row]?.share ?? 0) <= 0 && item.share > 0 && item.vy > 80) {
          ripples.push({ x: item.x, width: body.radius ?? body.half![0], at: time });
        }
        // A new state shows once it has lasted a moment, so a bob across the line is not a new event.
        const wait = pending[row]!;
        if (item.state !== wait.state) { wait.state = item.state; wait.since = time; }
        if (wait.state !== shown[row] && time - wait.since >= DWELL) {
          shown[row] = wait.state;
          const kind = { float: text.events.float, under: text.events.under, out: text.events.out }[wait.state];
          host.event({ kind, detail: body.id, tone: wait.state === "float" ? "enter" : wait.state === "out" ? "exit" : "info" });
        }
      });
      engine.clearUnifiedPhysicsForces(handles);
      engine.addUnifiedPhysicsForces(handles, forces);
    }

    const arrow = (from: Point, dx: number, dy: number, color: string) => {
      const length = Math.hypot(dx, dy);
      if (length < 3) return;
      const ux = dx / length, uy = dy / length, tip = { x: from.x + dx, y: from.y + dy };
      for (const [width, ink] of [[5, "#27313b"], [2.5, color]] as const) {
        pen.strokeStyle = ink; pen.fillStyle = ink; pen.lineWidth = width;
        pen.beginPath(); pen.moveTo(from.x, from.y); pen.lineTo(tip.x - ux * 5, tip.y - uy * 5); pen.stroke();
        const grow = width > 3 ? 1.5 : 0;
        pen.beginPath();
        pen.moveTo(tip.x + ux * grow, tip.y + uy * grow);
        pen.lineTo(tip.x - ux * (7 + grow) - uy * (4.5 + grow), tip.y - uy * (7 + grow) + ux * (4.5 + grow));
        pen.lineTo(tip.x - ux * (7 + grow) + uy * (4.5 + grow), tip.y - uy * (7 + grow) - ux * (4.5 + grow));
        pen.closePath(); pen.fill();
      }
    };
    /** Wind streaks in the fans' zone, ripples where things fell in, the force arrows, and a mark over the pick. */
    function draw(): void {
      pen.clearRect(0, 0, sheet.width, sheet.height);
      if (show.streaks && values.fan !== "off") {
        const direction = values.fan === "left" ? 1 : -1, width = ZONE.right - ZONE.left;
        for (let i = 0; i < 26; i++) {
          const y = Math.round(ZONE.top + 4 + (i * 37) % (SURFACE - ZONE.top - 10));
          const travel = (i * 97 + time * values.speed * (1.4 + (i % 3) * 0.2)) % width;
          const length = 10 + (i % 3) * 6, x = Math.round(direction > 0 ? ZONE.left + travel : ZONE.right - travel - length);
          pen.fillStyle = "rgba(39, 49, 59, 0.22)";
          pen.fillRect(x, y + 2, length, 1);
          pen.fillStyle = "rgba(252, 250, 240, 0.78)";
          pen.fillRect(x, y, length, 2);
        }
      }
      ripples = ripples.filter(ripple => time - ripple.at < 0.7);
      for (const ripple of ripples) {
        const age = (time - ripple.at) / 0.7, spread = ripple.width + 26 * age;
        pen.fillStyle = `rgba(224, 248, 244, ${(1 - age) * 0.85})`;
        for (const side of [-1, 1]) {
          pen.fillRect(Math.round(ripple.x + side * spread - 6), SURFACE - 4, 12, 2);
          pen.fillRect(Math.round(ripple.x + side * (spread + 6) - 3), SURFACE - 8 - Math.round(6 * (1 - age)), 4, 2);
        }
      }
      if (show.arrows) {
        readings.forEach((item, row) => {
          const weight = BODIES[row]!.mass * GRAVITY;
          // Weight and buoyancy share a vertical line on a floating thing, so each is set a little to one side.
          arrow({ x: item.x - 4, y: item.y }, 0, ARROW, "#f2a65a");
          if (item.buoyancy > 0) arrow({ x: item.wet.x + 4, y: item.wet.y }, 0, -ARROW * Math.min(3, item.buoyancy / weight), "#7fd3ee");
          if (Math.abs(item.wind) > 0) arrow(item.dry, Math.max(-3, Math.min(3, item.wind / weight)) * ARROW, 0, "#f4f1e6");
        });
      }
      const pick = readings[THINGS.indexOf(values.pick)];
      if (pick) {
        const body = BODIES[THINGS.indexOf(values.pick)]!, top = Math.round(pick.y - (body.radius ?? Math.max(body.half![0], body.half![1])) - 12);
        pen.fillStyle = "#27313b";
        pen.beginPath(); pen.moveTo(pick.x - 7, top - 7); pen.lineTo(pick.x + 7, top - 7); pen.lineTo(pick.x, top + 1); pen.closePath(); pen.fill();
        pen.fillStyle = "#f0b24a";
        pen.beginPath(); pen.moveTo(pick.x - 5, top - 6); pen.lineTo(pick.x + 5, top - 6); pen.lineTo(pick.x, top - 1); pen.closePath(); pen.fill();
      }
    }

    const pair = (row: number) => handles.subarray(row * 2, row * 2 + 2);
    function drop(x: number): void {
      const row = THINGS.indexOf(values.pick), body = BODIES[row]!, reach = (body.radius ?? body.half![0]) + 2;
      const at = Math.max(BASIN.left + reach, Math.min(BASIN.right - reach, x));
      engine.setUnifiedPhysicsPoses(pair(row), new Float32Array([at, DROP_Y, 0, 0, 0, 0, 1]));
      engine.setUnifiedPhysicsVelocities(pair(row), new Float32Array(6));
      host.event({ kind: text.events.drop, detail: `${values.pick} · x ${Math.round(at)}`, tone: "info" });
    }
    const target = (point: Point) => ({ x: Math.max(16, Math.min(624, point.x)), y: Math.max(16, Math.min(340, point.y)) });
    /** The body under a point, by its silhouette with a little extra reach. */
    function hit(point: Point): number {
      return readings.findIndex((item, row) => {
        const c = Math.cos(-item.angle), s = Math.sin(-item.angle), dx = point.x - item.x, dy = point.y - item.y;
        const lx = dx * c - dy * s, ly = dx * s + dy * c, body = BODIES[row]!;
        return body.radius !== undefined ? Math.hypot(lx, ly) <= body.radius + 6
          : Math.abs(lx) <= body.half![0] + 6 && Math.abs(ly) <= body.half![1] + 6;
      });
    }
    const release = () => {
      if (drag && canvas.hasPointerCapture(drag.pointer)) canvas.releasePointerCapture(drag.pointer);
      drag = undefined;
    };
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "Enter Space");
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      canvas.focus({ preventScroll: true });
      const point = view.pointerToWorld(event), row = hit(point);
      if (row < 0) { drop(point.x); return; }
      values = { ...values, pick: THINGS[row]! };
      pick.set(values.pick);
      drag = { pointer: event.pointerId, body: row, point: target(point) };
      canvas.setPointerCapture(event.pointerId);
    }, { signal });
    canvas.addEventListener("pointermove", event => { if (drag?.pointer === event.pointerId) drag.point = target(view.pointerToWorld(event)); }, { signal });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      canvas.addEventListener(type, event => { if (drag?.pointer === event.pointerId) release(); }, { signal });
    }
    canvas.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) drop((BASIN.left + BASIN.right) / 2);
    }, { signal });

    /** Water and wind are read by this page every frame, so they change without rebuilding the scene. */
    function retune(): void {
      dataScene!.variables.set("water.density", Math.round(values.density * WATER_UNIT * 1e6) / 1e6);
      dataScene!.variables.set("wind.fan", FANS.indexOf(values.fan));
      dataScene!.variables.set("wind.speed", values.speed);
      spinFans();
      last = -Infinity;
      host.showScene(documentFor(values), values.pick);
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
        host.showScene(next, values.pick);
      });
    }
    owner.own(() => { cancelAnimationFrame(queued); release(); });
    const density = controls.slider({ label: text.density, min: 0.2, max: 3, step: 0.1, value: DEFAULTS.density,
      onInput(value) { values = { ...values, density: value }; retune(); } });
    const fan = controls.choice({ label: text.wind, value: DEFAULTS.fan,
      options: FANS.map(value => ({ value, text: text.fans[value] })),
      onChange(value) { values = { ...values, fan: value as Fan }; retune(); } });
    const speed = controls.slider({ label: text.speed, min: 40, max: 320, step: 20, value: DEFAULTS.speed,
      onInput(value) { values = { ...values, speed: value }; retune(); } });
    const pick = controls.choice({ label: text.pick, value: DEFAULTS.pick,
      options: THINGS.map(value => ({ value, text: text.things[value] })),
      onChange(value) { values = { ...values, pick: value as Thing }; last = -Infinity; host.showScene(documentFor(values), values.pick); } });
    controls.hint(text.hint);
    const resetDisplay = () => {
      show.arrows = show.streaks = true;
      host.display([
        { label: text.arrows, value: true, onChange: value => { show.arrows = value; } },
        { label: text.streaks, value: true, onChange: value => { show.streaks = value; } },
      ]);
    };
    resetDisplay();
    bind();
    host.showScene(documentFor(values), values.pick);
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        density.set(DEFAULTS.density); fan.set(DEFAULTS.fan); speed.set(DEFAULTS.speed); pick.set(DEFAULTS.pick);
        resetDisplay();
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
