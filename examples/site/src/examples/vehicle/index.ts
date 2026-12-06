import {
  createFerrumRuntime, resolveInputActionProfile, VirtualControls,
  UNIFIED_PHYSICS_COLLISION_LAYOUT as PAIR, UNIFIED_PHYSICS_STATE_LAYOUT as BODY,
  type UnifiedPhysicsJointHandle, type UnifiedPhysicsJointOptions,
} from "@ferrum2d/ferrum-web/core";
import type { DataScenePhysicsJointSpec, SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import type { LocalizedText } from "../../locale";
import { vehicleControls as text } from "./messages";
import scene from "./scene.json";

// A cargo truck on a farm road over rolling hills. The body rides on two axles, each a prismatic joint whose motor
// pulls it back to rest like a spring and damper; each wheel turns on a revolute joint whose motor chases the speed
// the driver asks for, with no more torque than the motor allows. A crate rides loose in the open bed. The camera
// follows the truck along a road four screens long, built from convex ground pieces.
// Art: scripts/assets/build-example-vehicle.mjs (2×).

type Point = { x: number; y: number };
type Pose = Point & { angle: number; vx: number; vy: number };
type Joints = Record<string, DataScenePhysicsJointSpec>;
type Document = { physics: { joints: Joints }; sceneComposition: { fragments: { main: { instances: Instance[] } } } };
type Instance = { id: string; prefab: string; x: number; y: number; props?: unknown };
type Motor = { targetPosition: number; targetVelocity: number; stiffness: number; damping: number; maxForce: number };

/** The road in world units: between two key points the ground eases along half a cosine. It is sampled every 16 units
 * and joined by straight convex pieces. scripts/assets/build-example-vehicle.mjs draws the same list. */
const ROAD = [[0, 320], [170, 320], [200, 315], [230, 320], [262, 314], [294, 320], [324, 315], [354, 320], [440, 320],
  [760, 252], [800, 248], [840, 252], [880, 246], [920, 252], [980, 250], [1200, 330], [1260, 330], [1320, 310],
  [1380, 330], [1440, 330], [1500, 306], [1560, 330], [1640, 330], [1780, 288], [1800, 286], [1810, 304], [1880, 312],
  [1940, 298], [2000, 312], [2060, 296], [2120, 312], [2160, 312], [2380, 258], [2560, 258]] as const;
const COURSE = 2560, STEP = 16, PIECES_PER_BODY = 60;
function eased(x: number): number {
  let i = 0;
  while (i < ROAD.length - 2 && ROAD[i + 1]![0] <= x) i++;
  const [x0, y0] = ROAD[i]!, [x1, y1] = ROAD[i + 1]!, t = (x - x0) / (x1 - x0);
  return y0 + (y1 - y0) * (1 - Math.cos(Math.PI * t)) / 2;
}
const SURFACE = Array.from({ length: COURSE / STEP + 1 }, (_, i) => ({ x: i * STEP, y: Math.round(eased(i * STEP) * 10) / 10 }));

const CHASSIS = scene.sceneComposition.fragments.main.instances.find(item => item.id === "chassis")!;
const START_X = CHASSIS.x, FINISH_X = 2440;
/** World units in a meter (the scene's lengthUnit) and the wheel radius, for km/h and wheel speed. */
const METER = scene.physics.lengthUnit, WHEEL_RADIUS = 12;
/** The axles' rest points under the body, and how far each may rise into it (the prismatic limit's low end). */
const AXLES = { rear: { x: -30, y: 20 }, front: { x: 30, y: 20 } } as const;
const TRAVEL = -scene.physics.joints["spring-rear"].kind.limits[0]!;
/** Where a crate sits in the bed, and the shelf out of view where an unused crate waits. */
const BED = { x: -19, y: -12 }, SHELF = { x: -280, y: 280 };
/** The springs' damping follows their stiffness so they settle in about one bounce: 2 × ratio × √(k × sprung mass). */
const DAMPING_RATIO = 0.35, SPRUNG_MASS = 10;
/** With no key held the wheels' motors keep this share of their torque as a gentle engine brake. */
const COAST = 0.1;
/** A wheel with no contact for this long counts as a jump. */
const AIR_SECONDS = 0.3;
const CARGO = ["none", "wood", "iron"] as const;
type Cargo = typeof CARGO[number];
const DEFAULTS = { power: 35000, top: 40, stiffness: 1500, cargo: "wood" as Cargo };
type Values = typeof DEFAULTS;
const CRATES = { wood: "crate-wood", iron: "crate-iron" } as const;
const BODIES = ["chassis", "hub-rear", "wheel-rear", "hub-front", "wheel-front", "crate-wood", "crate-iron"] as const;
const KEYS = { a: ["KeyA", "ArrowLeft"], d: ["KeyD", "ArrowRight"] };
const ACTIONS = resolveInputActionProfile({
  actions: { left: [{ control: "a" }], right: [{ control: "d" }], restart: [{ code: "KeyR" }, { virtualButton: "restart" }] },
  axes: { drive: { negative: "left", positive: "right" } },
});
const both = (ko: string, en: string): LocalizedText => ({ ko, en });

/** The scene with the chosen cargo in the bed, the springs and wheel motors set, and the road's ground pieces. */
function documentFor(values: Values): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene) as unknown as Document;
  const instances = document.sceneComposition.fragments.main.instances;
  for (const [cargo, id] of Object.entries(CRATES)) {
    const crate = instances.find(item => item.id === id)!;
    const loaded = values.cargo === cargo;
    crate.x = loaded ? START_X + BED.x : SHELF.x + (cargo === "iron" ? 30 : -30);
    crate.y = loaded ? CHASSIS.y + BED.y : SHELF.y;
  }
  for (const [name, joint] of Object.entries(document.physics.joints)) {
    const motor = (joint.kind as { motor: Motor }).motor;
    if (name.startsWith("spring")) { motor.stiffness = values.stiffness; motor.damping = springDamping(values.stiffness); }
    else motor.maxForce = values.power * COAST;
  }
  // Each road piece runs from one sample to the next and down to the bottom of the world; sixty go in one fixed body,
  // whose picture is the same stretch cut from the background. A tall wall closes each end.
  const pieces = SURFACE.slice(1).map((b, i) => [SURFACE[i]!, b, { x: b.x, y: 384 }, { x: SURFACE[i]!.x, y: 384 }]);
  const wall = (x: number) => [{ x, y: -200 }, { x: x + 16, y: -200 }, { x: x + 16, y: 384 }, { x, y: 384 }];
  for (let first = 0; first < pieces.length; first += PIECES_PER_BODY) {
    const road = pieces.slice(first, first + PIECES_PER_BODY);
    const left = road[0]![0]!.x, right = road.at(-1)![1]!.x;
    const top = Math.floor(Math.min(...road.flatMap(points => points.map(p => p.y))));
    const x = (left + right) / 2, y = (top + 384) / 2;
    const parts = [...road, ...(first === 0 ? [wall(0)] : []), ...(right === COURSE ? [wall(COURSE - 16)] : [])];
    instances.push({
      id: `ground-${first / PIECES_PER_BODY}`, prefab: "object", x, y,
      props: { components: {
        visual: { kind: "sprite", texture: "hills", width: right - left, height: 384 - top, layer: -9,
          frame: { u0: left / COURSE, v0: top / 384, u1: right / COURSE, v1: 1 } },
        collider: "none", layer: "wall",
        body: { kind: "fixed", collider: { friction: 1, category: 1, shape: { type: "compound", parts: parts.map(points => ({
          shape: { type: "convexHull", points: points.flatMap(p => [-8, 8].map(z => [p.x - x, Math.round((p.y - y) * 10) / 10, z])) },
        })) } } },
      } },
    });
  }
  return document as unknown as SceneAuthoringDocumentSpec;
}
const springDamping = (stiffness: number) => Math.round(2 * DAMPING_RATIO * Math.sqrt(stiffness * SPRUNG_MASS) * 10) / 10;

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, ready = false, paused = false, queued = 0, last = -Infinity, showMarks = true;
    let handles = new Uint32Array(BODIES.length * 2), names = new Map<string, string>();
    let joints: Record<string, UnifiedPhysicsJointHandle> = {}, spec: Joints = {};
    let poses = new Map<string, Pose>();
    const contact = { rear: false, front: false };
    /** This run from the start line: the clock while driving, and what has happened so far. */
    const freshRun = () => ({ clock: 0, started: false, finished: false, flipped: false, cargo: (values.cargo === "none" ? "none" : "on") as "none" | "on" | "lost", airSince: -1, airX: 0 });
    let run = freshRun(), sent = { target: NaN, force: NaN };
    const sheet = document.createElement("canvas");
    Object.assign(sheet.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    sheet.setAttribute("aria-hidden", "true");
    overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the springs and the wheel marks.");
    const pen = context;
    const touch = new VirtualControls(overlay, {
      className: "move-virtual", joystick: { label: "Drive" },
      buttons: [{ id: "restart", label: "R", virtualButton: "restart" }],
    });
    owner.own(() => touch.destroy());
    const touchRoot = overlay.querySelector<HTMLElement>(".move-virtual");
    if (touchRoot) touchRoot.hidden = !matchMedia("(pointer: coarse)").matches;
    const showDisplay = () => {
      showMarks = true;
      host.display([{ label: text.marks, value: true, onChange: show => { showMarks = show; } }]);
    };
    showDisplay();
    const url = (id: string) => new URL(`examples/vehicle/${id}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(values),
      assets: { textures: Object.fromEntries(["hills", "truck", "wheel", "hub", "crate", "iron"].map(id => [id, url(id)])) },
      inputOptions: { keyBindings: KEYS, actionProfile: ACTIONS, virtualControls: touch },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame({ frame, rendererStats, fps }) {
        if (!ready) return;
        read();
        if (!paused) {
          drive();
          watch(frame.physics.fixedConsumedSeconds);
        }
        draw();
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        const chassis = poses.get("chassis")!;
        const word = (on: boolean) => on ? text.down : text.up;
        const squeeze = { rear: compression("rear"), front: compression("front") };
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.speed, value: `${Math.round(Math.hypot(chassis.vx, chassis.vy) / METER * 3.6)} km/h` },
            { label: text.distance, value: `${Math.max(0, Math.round((chassis.x - START_X) / METER))} m` },
            { label: text.contact, value: both(`${text.rear.ko} ${word(contact.rear).ko} · ${text.front.ko} ${word(contact.front).ko}`, `${text.rear.en} ${word(contact.rear).en} · ${text.front.en} ${word(contact.front).en}`) },
            { label: text.compression, value: both(`${text.rear.ko} ${squeeze.rear}% · ${text.front.ko} ${squeeze.front}%`, `${text.rear.en} ${squeeze.rear}% · ${text.front.en} ${squeeze.front}%`) },
            { label: text.cargo, value: text.cargoState[run.cargo] },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, input, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for the truck.");
    const { view } = dataScene;
    const pairOf = (ids: readonly string[]) => {
      const entity = dataScene.result.entityHandles;
      return new Uint32Array(ids.flatMap(id => [entity[id]!.entityId, entity[id]!.entityGeneration]));
    };

    function bind(): void {
      const entity = dataScene!.result.entityHandles;
      handles = pairOf(BODIES);
      names = new Map(BODIES.map(id => [`${entity[id]!.entityId}:${entity[id]!.entityGeneration}`, id]));
      joints = { ...dataScene!.result.physicsJoints! } as Record<string, UnifiedPhysicsJointHandle>;
      spec = (documentFor(values) as unknown as Document).physics.joints;
      run = freshRun(); sent = { target: NaN, force: NaN };
      view.setCamera({ follow: entity.chassis!, bounds: { minX: 0, minY: 0, maxX: COURSE, maxY: 384 } });
      read();
    }
    /** Every body's pose and velocity, and which wheels touch the ground in the last physics step. */
    function read(): void {
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(handles);
      poses = new Map(BODIES.map((id, row) => {
        const at = row * stride;
        const z = floats[at + BODY.rotation + 2]!, w = floats[at + BODY.rotation + 3]!;
        return [id, { x: floats[at + BODY.position]!, y: floats[at + BODY.position + 1]!, angle: 2 * Math.atan2(z, w),
          vx: floats[at + BODY.linearVelocity]!, vy: floats[at + BODY.linearVelocity + 1]! }];
      }));
      // The wheels collide only with the ground, so any touching pair a wheel is in is the wheel on the road.
      contact.rear = contact.front = false;
      const pairs = engine.queryUnifiedPhysicsCollisionPairs();
      for (let row = 0; row < pairs.count; row++) {
        for (const side of [PAIR.first, PAIR.second]) {
          const at = row * pairs.stride + side;
          if (!(pairs.words[at + PAIR.participantFlags]! & PAIR.entityPresentFlag)) continue;
          const name = names.get(`${pairs.words[at + PAIR.entity]}:${pairs.words[at + PAIR.entity + 1]}`);
          if (name === "wheel-rear") contact.rear = true;
          else if (name === "wheel-front") contact.front = true;
        }
      }
    }
    /** A point given in the chassis's own frame, in the world. */
    function onChassis(local: Point): Point {
      const c = poses.get("chassis")!, cos = Math.cos(c.angle), sin = Math.sin(c.angle);
      return { x: c.x + local.x * cos - local.y * sin, y: c.y + local.x * sin + local.y * cos };
    }
    /** How far an axle has risen into the body, as a share of the spring's travel. */
    function compression(side: keyof typeof AXLES): number {
      const c = poses.get("chassis")!, hub = poses.get(`hub-${side}`)!;
      const dx = hub.x - c.x, dy = hub.y - c.y;
      const localY = -dx * Math.sin(c.angle) + dy * Math.cos(c.angle);
      return Math.max(0, Math.min(100, Math.round((AXLES[side].y - localY) / TRAVEL * 100)));
    }
    /** New settings for one joint, taken from its scene entry: the joint keeps working and is not rebuilt. */
    function update(name: string, change: (motor: Motor) => void): void {
      const joint = spec[name]!, entity = dataScene!.result.entityHandles;
      change((joint.kind as { motor: Motor }).motor);
      engine.updateUnifiedPhysicsJoint(joints[name]!, { ...joint, bodyA: entity[joint.bodyA]!, bodyB: entity[joint.bodyB]! } as UnifiedPhysicsJointOptions);
    }
    /** Held keys set the wheels' target speed and give them the full torque; with none held they coast and brake gently. */
    function drive(): void {
      const actions = input.actionSnapshot();
      if (actions.justPressedActions.includes("restart")) { restart(); return; }
      const axis = actions.axes.drive ?? 0;
      const target = axis * values.top / 3.6 * METER / WHEEL_RADIUS, force = axis ? values.power : values.power * COAST;
      if (axis && !run.started) run.started = true;
      if (target === sent.target && force === sent.force) return;
      sent = { target, force };
      for (const name of ["drive-rear", "drive-front"]) update(name, motor => { motor.targetVelocity = target; motor.maxForce = force; });
    }
    /** Turns what happened this frame into events: a jump, lost cargo, a roll-over, the finish. */
    function watch(seconds: number): void {
      const chassis = poses.get("chassis")!, meters = Math.max(0, Math.round((chassis.x - START_X) / METER));
      if (run.started && !run.finished) run.clock += seconds;
      const flying = !contact.rear && !contact.front;
      if (flying && run.airSince < 0) { run.airSince = run.clock; run.airX = meters; }
      if (!flying && run.airSince >= 0) {
        const air = run.clock - run.airSince;
        if (air >= AIR_SECONDS) host.event({ kind: text.events.air, detail: `${air.toFixed(1)} s · ${run.airX} m`, tone: "info" });
        run.airSince = -1;
      }
      if (run.cargo === "on" && values.cargo !== "none") {
        const id = CRATES[values.cargo], crate = poses.get(id)!, bed = onChassis(BED);
        if (Math.hypot(crate.x - bed.x, crate.y - bed.y) > 56) {
          run.cargo = "lost";
          host.event({ kind: text.events.lost, detail: `${id} · ${meters} m`, tone: "exit" });
        }
      }
      const tilt = Math.abs(Math.atan2(Math.sin(chassis.angle), Math.cos(chassis.angle)));
      if (!run.flipped && tilt > 2) { run.flipped = true; host.event({ kind: text.events.flip, detail: `${meters} m`, tone: "exit" }); }
      else if (run.flipped && tilt < 1) run.flipped = false;
      if (!run.finished && chassis.x >= FINISH_X) {
        run.finished = true;
        host.event({ kind: text.events.finish, detail: `${run.clock.toFixed(1)} s`, tone: "enter" });
      }
    }
    /** Puts the chosen crate in the bed, moving with the truck, and the other one back on the shelf out of view. */
    function load(cargo: Cargo): void {
      values = { ...values, cargo };
      const c = poses.get("chassis")!, bed = onChassis(BED), ids = Object.values(CRATES);
      const pose = new Float32Array(ids.length * 7), velocity = new Float32Array(ids.length * 6);
      ids.forEach((id, row) => {
        const loaded = id === CRATES[cargo as keyof typeof CRATES];
        const at = loaded ? bed : { x: SHELF.x + (id === CRATES.iron ? 30 : -30), y: SHELF.y }, angle = loaded ? c.angle : 0;
        pose.set([at.x, at.y, 0, 0, 0, Math.sin(angle / 2), Math.cos(angle / 2)], row * 7);
        if (loaded) velocity.set([c.vx, c.vy, 0, 0, 0, 0], row * 6);
      });
      engine.setUnifiedPhysicsPoses(pairOf(ids), pose);
      engine.setUnifiedPhysicsVelocities(pairOf(ids), velocity);
      run.cargo = cargo === "none" ? "none" : "on";
      host.event(cargo === "none" ? { kind: text.events.unload, detail: "truck", tone: "info" } : { kind: text.events.load, detail: CRATES[cargo], tone: "enter" });
      host.showScene(documentFor(values), "chassis");
    }
    function draw(): void {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      if (sheet.width !== canvas.width) sheet.width = canvas.width;
      if (sheet.height !== canvas.height) sheet.height = canvas.height;
      pen.setTransform(sheet.width / width, 0, 0, sheet.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      if (!showMarks) return;
      const snapshot = view.snapshot();
      const screen = (point: Point) => view.worldToScreen(point, snapshot);
      const scale = (screen({ x: 100, y: 0 }).x - screen({ x: 0, y: 0 }).x) / 100;
      for (const side of ["rear", "front"] as const) {
        // The spring: a coil from the body to the axle, drawn as a zigzag that bunches up as it is squeezed.
        const top = screen(onChassis({ x: AXLES[side].x, y: 2 })), hub = screen(poses.get(`hub-${side}`)!);
        const length = Math.hypot(hub.x - top.x, hub.y - top.y), turns = 6;
        pen.save();
        pen.translate(top.x, top.y);
        pen.rotate(Math.atan2(hub.y - top.y, hub.x - top.x));
        pen.lineJoin = "round";
        for (const [color, thick] of [["#263038", 3.2], ["#d5dad6", 1.6]] as const) {
          pen.strokeStyle = color; pen.lineWidth = thick * scale;
          pen.beginPath(); pen.moveTo(0, 0);
          for (let i = 0; i < turns; i++) pen.lineTo(length * (i + 0.5) / turns, (i % 2 ? -4 : 4) * scale);
          pen.lineTo(length, 0); pen.stroke();
        }
        pen.restore();
        // The ground mark at the bottom of each tire: filled yellow while it touches the road, an empty ring in the air.
        const wheel = poses.get(`wheel-${side}`)!, mark = screen({ x: wheel.x, y: wheel.y + WHEEL_RADIUS });
        pen.beginPath(); pen.arc(mark.x, mark.y, 2.5 * scale, 0, Math.PI * 2);
        pen.lineWidth = 1.5 * scale; pen.strokeStyle = "#263038";
        if (contact[side]) { pen.fillStyle = "#f2d04b"; pen.fill(); pen.stroke(); }
        else { pen.stroke(); pen.lineWidth = 0.75 * scale; pen.strokeStyle = "#f3f5f8"; pen.stroke(); }
      }
    }
    function restart(): void {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = documentFor(values);
        dataScene!.reapply(next); bind(); last = -Infinity;
        if (paused) dataScene!.pause();
        host.showScene(next, "chassis");
      });
    }
    canvas.tabIndex = 0;
    canvas.addEventListener("pointerdown", () => canvas.focus({ preventScroll: true }), { signal });
    const power = controls.slider({ label: text.power, min: 10000, max: 60000, step: 5000, value: DEFAULTS.power,
      onInput(value) { values = { ...values, power: value }; } });
    const top = controls.slider({ label: text.top, min: 10, max: 60, step: 5, value: DEFAULTS.top,
      onInput(value) { values = { ...values, top: value }; } });
    const stiffness = controls.slider({ label: text.stiffness, min: 500, max: 4000, step: 250, value: DEFAULTS.stiffness,
      onInput(value) {
        values = { ...values, stiffness: value };
        for (const name of ["spring-rear", "spring-front"]) update(name, motor => { motor.stiffness = value; motor.damping = springDamping(value); });
        host.showScene(documentFor(values), "chassis");
      } });
    const cargo = controls.choice({ label: text.cargoLabel, value: DEFAULTS.cargo,
      options: CARGO.map(value => ({ value, text: text.cargoKinds[value] })),
      onChange(value) { load(value as Cargo); } });
    controls.hint(text.hint);
    owner.own(() => cancelAnimationFrame(queued));
    bind();
    host.showScene(documentFor(values), "chassis");
    ready = true;
    runtime.start();
    return {
      setPaused(next) {
        paused = next;
        input.clear(); touch.releaseAll();
        if (paused) dataScene.pause(); else dataScene.resume();
      },
      reset() {
        values = { ...DEFAULTS };
        showDisplay();
        power.set(DEFAULTS.power); top.set(DEFAULTS.top); stiffness.set(DEFAULTS.stiffness); cargo.set(DEFAULTS.cargo);
        input.clear(); touch.releaseAll();
        restart();
      },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
