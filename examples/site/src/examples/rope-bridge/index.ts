import {
  createFerrumRuntime, UNIFIED_PHYSICS_JOINT_LAYOUT as JOINT, UNIFIED_PHYSICS_STATE_LAYOUT as BODY,
  type PhysicsEntityHandle, type UnifiedPhysicsJointHandle, type UnifiedPhysicsJointOptions,
} from "@ferrum2d/ferrum-web/core";
import type { DataScenePhysicsJointSpec, SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { ropeBridgeControls as text } from "./messages";
import scene from "./scene.json";

// A rope bridge over a gorge at dusk: sixteen planks hang between two posts on revolute joints whose ropes stretch a
// little (linearSpring), an iron ball hangs from a crane on a chain of rigid links, and a wooden puppet's limbs turn
// within limits. Every joint's solver reaction is read each frame and drawn as a colored mark: green is far from the
// break limit, red is at it. Dropped crates are kept out of view and moved in by the example.
// Art: scripts/assets/build-example-rope-bridge.mjs (2×).

type Joints = Record<string, DataScenePhysicsJointSpec>;
/** The posts' rope ends, where the deck's first and last joints sit. */
const LEFT = { x: 104, y: 166 }, RIGHT = { x: 536, y: 166 };
const PLANKS = 16;
/** Planks below this have fallen into the river. */
const RIVER = 330;
/** The handrail runs this far above the deck's center line. */
const RAIL = -16;
const HINGE = [0, -0.707107, 0, 0.707107] as const;
/** Each deck joint's locked axes become a stiff spring, so the ropes give a little under a blow. */
const ROPE = { stiffness: 20000, damping: 300 };
const LOADS = ["crate", "iron", "puppet"] as const;
type Load = typeof LOADS[number];
const DEFAULTS = { load: "crate" as Load, breaks: true, limit: 60000, slack: 8 };
/** Right after the scene is applied the deck drops into place and its end joints overshoot to about twice their
 * resting force (about 20000 on the tightest bridge), so the lowest limit stays above that. */
const MIN_LIMIT = 30000;
type Values = typeof DEFAULTS;
const POOL = 3;
const PUPPET = ["torso", "head", "arm-left", "arm-right", "leg-left", "leg-right"] as const;
/** Where each puppet part sits in a standing pose, from the torso's center. */
const STANDING: Record<typeof PUPPET[number], { x: number; y: number }> = {
  torso: { x: 0, y: 0 }, head: { x: 0, y: -17 }, "arm-left": { x: -4, y: 1 }, "arm-right": { x: 4, y: 1 }, "leg-left": { x: -3, y: 19 }, "leg-right": { x: 3, y: 19 },
};
const LINKS = scene.sceneComposition.fragments.main.instances.filter(item => item.id.startsWith("link-")).map(item => item.id);
const CRATES = [...Array.from({ length: POOL }, (_, i) => `crate-${i + 1}`), ...Array.from({ length: POOL }, (_, i) => `iron-${i + 1}`)];
const BODIES = [...Array.from({ length: PLANKS }, (_, i) => `plank-${i}`), ...LINKS, "ball", ...CRATES, ...PUPPET.map(part => `puppet-${part}`)];
/** How near a press must be to pick up a body of each kind. */
const reach = (id: string) => id.startsWith("plank") ? 16 : id.startsWith("link") ? 9 : id === "ball" ? 15 : id.startsWith("puppet") ? 10 : 17;

/** The deck's resting shape: a hanging chain of equal links between the posts. The vertical pull on each link grows
 * by the same step from the middle out, so link i leans at atan(c × (7.5 − i)); c is found so the links span the gap. */
function deckPoints(slack: number) {
  const span = RIGHT.x - LEFT.x, length = span * (1 + slack / 100) / PLANKS;
  const lean = (c: number, i: number) => Math.atan(c * ((PLANKS - 1) / 2 - i));
  const width = (c: number) => Array.from({ length: PLANKS }, (_, i) => length * Math.cos(lean(c, i))).reduce((a, b) => a + b);
  let low = 0, high = 10;
  for (let k = 0; k < 60; k++) { const mid = (low + high) / 2; if (width(mid) > span) low = mid; else high = mid; }
  const points = [LEFT];
  for (let i = 0; i < PLANKS; i++) {
    const a = lean((low + high) / 2, i), p = points.at(-1)!;
    points.push({ x: p.x + length * Math.cos(a), y: p.y + length * Math.sin(a) });
  }
  return { points, length };
}

const round = (value: number) => Math.round(value * 1000) / 1000;
interface Document { physics: { joints: Joints }; sceneComposition: { fragments: { main: { instances: unknown[] } } } }
function documentFor(values: Values): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene) as unknown as Document;
  const { points, length } = deckPoints(values.slack);
  const half = round(length / 2);
  const planks = points.slice(1).map((q, i) => {
    const p = points[i]!;
    return { id: `plank-${i}`, prefab: "plank", x: round((p.x + q.x) / 2), y: round((p.y + q.y) / 2), rotationRadians: round(Math.atan2(q.y - p.y, q.x - p.x)) };
  });
  document.sceneComposition.fragments.main.instances.push(...planks);
  const limit = values.breaks ? { breakForce: values.limit } : {};
  const deck = (bodyA: string, bodyB: string, a: number[] | undefined, b: number[] | undefined): DataScenePhysicsJointSpec => ({
    bodyA, bodyB, kind: { type: "revolute" },
    localFrameA: { ...(a ? { position: a } : {}), rotation: [...HINGE] }, localFrameB: { ...(b ? { position: b } : {}), rotation: [...HINGE] },
    linearSpring: { ...ROPE }, ...limit,
  } as DataScenePhysicsJointSpec);
  const joints: Joints = {};
  joints["deck-0"] = deck("post-left", "plank-0", [4, 12, 0], [-half, 0, 0]);
  for (let i = 1; i < PLANKS; i++) joints[`deck-${i}`] = deck(`plank-${i - 1}`, `plank-${i}`, [half, 0, 0], [-half, 0, 0]);
  joints[`deck-${PLANKS}`] = deck("post-right", `plank-${PLANKS - 1}`, [-4, 12, 0], [half, 0, 0]);
  for (const [name, joint] of Object.entries(document.physics.joints)) joints[name] = name.startsWith("chain") ? { ...joint, ...limit } : joint;
  document.physics.joints = joints;
  return document as unknown as SceneAuthoringDocumentSpec;
}

type Point = { x: number; y: number };
type Pose = Point & { angle: number; vx: number; vy: number };
/** Green far below the limit, yellow at a quarter of it, red at the limit. The square root spreads the low loads
 * a hanging bridge carries at rest over more of the scale. */
function loadColor(share: number): string {
  const t = Math.sqrt(Math.max(0, Math.min(1, share)));
  const [a, b, k] = t < 0.5 ? [[91, 209, 106], [242, 208, 75], t * 2] as const : [[242, 208, 75], [238, 90, 60], t * 2 - 1] as const;
  return `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * k)).join(",")})`;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, queued = 0, last = -Infinity, broken = 0, showLoads = true;
    let handles = new Uint32Array(BODIES.length * 2), entity: Record<string, PhysicsEntityHandle> = {};
    let jointIds = new Map<string, string>(), jointHandles: Record<string, UnifiedPhysicsJointHandle> = {};
    let spec: Joints = {}, half = 0;
    let poses = new Map<string, Pose>(), loads = new Map<string, number>();
    let drag: { pointer: number; target: string; point: Point } | undefined;
    const next: Record<"crate" | "iron", number> = { crate: 0, iron: 0 };
    const impulse = new Float32Array(6);
    const sheet = document.createElement("canvas");
    Object.assign(sheet.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    sheet.setAttribute("aria-hidden", "true");
    host.overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the ropes and the joint loads.");
    const pen = context;
    const url = (id: string) => new URL(`examples/rope-bridge/${id}.png`, document.baseURI).href;
    const showDisplay = () => {
      showLoads = true;
      host.display([{ label: text.marks, value: true, onChange: show => { showLoads = show; } }]);
    };
    showDisplay();
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(values),
      assets: { textures: Object.fromEntries(["gorge", "plank", "link", "ball", "crate", "iron", "head", "torso", "arm", "leg"].map(id => [id, url(id)])) },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame({ frame, rendererStats, fps }) {
        read();
        pull(frame.physics.fixedConsumedSeconds);
        breaks();
        draw();
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        let top = 0, topName = "";
        for (const [name, force] of loads) if (force > top) { top = force; topName = name; }
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.limit, value: values.breaks ? values.limit : text.off },
            { label: text.joints, value: `${loads.size} / ${Object.keys(spec).length}` },
            { label: text.peak, value: topName ? `${Math.round(top)} · ${topName}` : "0" },
            { label: text.broken, value: broken },
            { label: text.onBridge, value: onBridge() },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for the rope bridge.");
    const { view } = dataScene;
    const pair = (id: string) => new Uint32Array([entity[id]!.entityId, entity[id]!.entityGeneration]);

    function bind(): void {
      const result = dataScene!.result;
      entity = Object.fromEntries(BODIES.map(id => [id, result.entityHandles[id]!]));
      handles = new Uint32Array(BODIES.flatMap(id => [entity[id]!.entityId, entity[id]!.entityGeneration]));
      jointHandles = { ...result.physicsJoints! } as Record<string, UnifiedPhysicsJointHandle>;
      jointIds = new Map(Object.entries(jointHandles).map(([name, joint]) => [`${joint.slot}:${joint.generation}`, name]));
      spec = (documentFor(values) as unknown as Document).physics.joints;
      half = deckPoints(values.slack).length / 2;
      broken = 0; next.crate = 0; next.iron = 0;
      // Applying the scene builds a new world, so joint events are turned on again for it.
      engine.setUnifiedPhysicsJointEventsEnabled(true);
      engine.drainUnifiedPhysicsJointEvents();
      read();
    }
    /** Every body's pose, and every live joint's reaction force from the last physics step. */
    function read(): void {
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(handles);
      poses = new Map(BODIES.map((id, row) => {
        const at = row * stride;
        const z = floats[at + BODY.rotation + 2]!, w = floats[at + BODY.rotation + 3]!;
        return [id, { x: floats[at + BODY.position]!, y: floats[at + BODY.position + 1]!, angle: 2 * Math.atan2(z, w),
          vx: floats[at + BODY.linearVelocity]!, vy: floats[at + BODY.linearVelocity + 1]! }];
      }));
      const live = engine.queryUnifiedPhysicsJointStates();
      loads = new Map();
      for (let row = 0; row < live.count; row++) {
        const at = row * live.stride;
        const name = jointIds.get(`${live.words[at + JOINT.joint]}:${live.words[at + JOINT.joint + 1]}`);
        if (name) loads.set(name, live.floats[at + JOINT.force]!);
      }
    }
    /** A broken joint arrives as an event with the reaction force that broke it. */
    function breaks(): void {
      const events = engine.drainUnifiedPhysicsJointEvents();
      for (let row = 0; row < events.count; row++) {
        const at = row * events.stride;
        if (events.words[at + JOINT.code]! > JOINT.forceAndTorqueBreak) continue;
        const name = jointIds.get(`${events.words[at + JOINT.joint]}:${events.words[at + JOINT.joint + 1]}`) ?? "?";
        broken++;
        host.event({ kind: text.events.snap, detail: `${name} · ${Math.round(events.floats[at + JOINT.force]!)}`, tone: "exit" });
      }
    }
    /** A dragged body is pulled toward the pointer by a damped spring of impulses, scaled by what it weighs. */
    function pull(dt: number): void {
      if (!drag || dt <= 0) return;
      const body = poses.get(drag.target)!;
      const weight = drag.target.startsWith("iron") ? 4 : drag.target === "ball" ? 2 : drag.target.startsWith("crate") ? 1.2 : 0.4;
      const force = (error: number, velocity: number) => Math.max(-6000, Math.min(6000, error * 80 - velocity * 12)) * dt * 6 * weight;
      impulse[0] = force(drag.point.x - body.x, body.vx);
      impulse[1] = force(drag.point.y - body.y, body.vy);
      engine.applyUnifiedPhysicsImpulses(pair(drag.target), impulse);
    }
    const worldOf = (id: string, local: Point): Point => {
      const body = poses.get(id)!, c = Math.cos(body.angle), s = Math.sin(body.angle);
      return { x: body.x + local.x * c - local.y * s, y: body.y + local.x * s + local.y * c };
    };
    /** Where a joint sits now: its anchor on the second body. */
    const anchorOf = (name: string): Point => {
      const joint = spec[name]!, position = joint.localFrameB?.position ?? [0, 0, 0];
      return worldOf(joint.bodyB, { x: position[0]!, y: position[1]! });
    };
    /** Loads whose center rests just above a plank that is still over the gorge, not down in the river. */
    function onBridge(): number {
      const planks = Array.from({ length: PLANKS }, (_, i) => poses.get(`plank-${i}`)!).filter(plank => plank.y < RIVER);
      const near = (body: Pose) => planks.some(plank => Math.abs(body.x - plank.x) < 18 && body.y < plank.y && plank.y - body.y < 34);
      return [...CRATES, "puppet-torso"].filter(id => near(poses.get(id)!)).length;
    }
    /** Deck ropes run through each plank from joint to joint; the marks show each joint's share of the limit. */
    function draw(): void {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      if (sheet.width !== canvas.width) sheet.width = canvas.width;
      if (sheet.height !== canvas.height) sheet.height = canvas.height;
      pen.setTransform(sheet.width / width, 0, 0, sheet.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      const snapshot = view.snapshot();
      const screen = (point: Point) => view.worldToScreen(point, snapshot);
      const scale = (screen({ x: 100, y: 0 }).x - screen({ x: 0, y: 0 }).x) / 100;
      /** A rope of the given thickness from one world point to another. */
      const rope = (from: Point, to: Point, thick: number) => {
        const a = screen(from), b = screen(to);
        pen.save();
        pen.translate(a.x, a.y);
        pen.rotate(Math.atan2(b.y - a.y, b.x - a.x));
        const length = Math.hypot(b.x - a.x, b.y - a.y);
        pen.fillStyle = "#3b2a22"; pen.fillRect(-scale / 2, -thick * scale / 2 - scale / 2, length + scale, (thick + 1) * scale);
        pen.fillStyle = "#c9a26a"; pen.fillRect(0, -thick * scale / 2, length, thick * scale);
        if (thick > 1.5) {
          pen.fillStyle = "#8c6b45";
          for (let x = 2 * scale; x < length; x += 6 * scale) pen.fillRect(x, -thick * scale / 2, 2 * scale, thick * scale / 2);
        }
        pen.restore();
      };
      // Each plank lies on the deck rope, with a handrail and a strand at its left end; a snapped joint leaves a gap.
      for (let i = 0; i < PLANKS; i++) {
        const id = `plank-${i}`;
        rope(worldOf(id, { x: -half, y: RAIL }), worldOf(id, { x: -half, y: 4 }), 1);
        rope(worldOf(id, { x: -half, y: RAIL }), worldOf(id, { x: half, y: RAIL }), 1.5);
        rope(worldOf(id, { x: -half, y: 5 }), worldOf(id, { x: half, y: 5 }), 2);
      }
      const post = (at: Point, outward: number, last: string) => {
        if (!loads.has(last)) return;
        rope({ x: at.x + outward * 4, y: at.y + 3 }, { x: at.x, y: at.y + 5 }, 2);
        rope({ x: at.x + outward * 4, y: at.y + RAIL - 2 }, { x: at.x, y: at.y + RAIL }, 1.5);
      };
      post(LEFT, -1, "deck-0");
      post(RIGHT, 1, `deck-${PLANKS}`);
      if (!showLoads) return;
      const limit = values.limit, size = 6 * scale;
      for (const [name, force] of loads) {
        if (!(name.startsWith("deck") || name.startsWith("chain"))) continue;
        const at = screen(anchorOf(name));
        pen.fillStyle = "#1d1a22";
        pen.fillRect(Math.round(at.x - size / 2 - scale), Math.round(at.y - size / 2 - scale), Math.round(size + 2 * scale), Math.round(size + 2 * scale));
        pen.fillStyle = loadColor(force / limit);
        pen.fillRect(Math.round(at.x - size / 2), Math.round(at.y - size / 2), Math.round(size), Math.round(size));
      }
    }

    /** Moves the next crate of the chosen kind, or the whole puppet, to a point and lets it fall from rest. */
    function dropAt(point: Point): void {
      let at = { x: Math.max(24, Math.min(616, point.x)), y: Math.max(20, Math.min(330, point.y)) };
      const clear = (p: Point) => [...poses].every(([id, body]) => id.startsWith("puppet") && values.load === "puppet" || Math.hypot(body.x - p.x, body.y - p.y) > 24);
      while (!clear(at) && at.y > 20) at = { x: at.x, y: at.y - 8 };
      const ids: string[] = [], rows: number[] = [];
      if (values.load === "puppet") {
        for (const part of PUPPET) { ids.push(`puppet-${part}`); rows.push(at.x + STANDING[part].x, at.y + STANDING[part].y, 0, 0, 0, 0, 1); }
      } else {
        const id = `${values.load}-${next[values.load] % POOL + 1}`;
        next[values.load]++;
        ids.push(id); rows.push(at.x, at.y, 0, 0, 0, 0, 1);
      }
      const targets = new Uint32Array(ids.flatMap(id => [entity[id]!.entityId, entity[id]!.entityGeneration]));
      engine.setUnifiedPhysicsPoses(targets, new Float32Array(rows));
      engine.setUnifiedPhysicsVelocities(targets, new Float32Array(ids.length * 6));
      engine.setUnifiedPhysicsSleeping(targets, false);
      host.event({ kind: text.events.drop, detail: `${values.load === "puppet" ? "puppet" : ids[0]} · ${Math.round(at.x)}, ${Math.round(at.y)}`, tone: "info" });
    }

    const release = () => {
      if (drag && canvas.hasPointerCapture(drag.pointer)) canvas.releasePointerCapture(drag.pointer);
      drag = undefined;
    };
    const point = (event: PointerEvent) => {
      const at = view.pointerToWorld(event);
      return { x: Math.max(16, Math.min(624, at.x)), y: Math.max(16, Math.min(370, at.y)) };
    };
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "Enter Space");
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      canvas.focus({ preventScroll: true });
      const at = view.pointerToWorld(event);
      let best: string | undefined, nearest = Infinity;
      for (const id of BODIES) {
        const body = poses.get(id)!, distance = Math.hypot(at.x - body.x, at.y - body.y);
        if (distance < reach(id) && distance < nearest) { best = id; nearest = distance; }
      }
      if (!best) { dropAt(at); return; }
      drag = { pointer: event.pointerId, target: best, point: point(event) };
      canvas.setPointerCapture(event.pointerId);
    }, { signal });
    canvas.addEventListener("pointermove", event => { if (drag?.pointer === event.pointerId) drag.point = point(event); }, { signal });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      canvas.addEventListener(type, event => { if (drag?.pointer === event.pointerId) release(); }, { signal });
    }
    canvas.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) dropAt({ x: 320, y: 60 });
    }, { signal });

    function apply(): void {
      release();
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = documentFor(values);
        dataScene!.reapply(next); bind(); last = -Infinity;
        host.showScene(next, "plank-8");
      });
    }
    /** The limit goes into the same joints: the bridge keeps hanging as it is, and joints that already broke stay broken. */
    function updateLimits(): void {
      const document = documentFor(values) as unknown as Document, ids = dataScene!.result.entityHandles;
      spec = document.physics.joints;
      for (const [name, joint] of Object.entries(spec)) {
        if (!loads.has(name) || !(name.startsWith("deck") || name.startsWith("chain"))) continue;
        engine.updateUnifiedPhysicsJoint(jointHandles[name]!, { ...joint, bodyA: ids[joint.bodyA]!, bodyB: ids[joint.bodyB]! } as UnifiedPhysicsJointOptions);
      }
      last = -Infinity;
      host.showScene(document, "plank-8");
    }
    const load = controls.choice({ label: text.load, value: DEFAULTS.load,
      options: LOADS.map(value => ({ value, text: text.loads[value] })),
      onChange(value) { values = { ...values, load: value as Load }; } });
    const breaking = controls.toggle({ label: text.breaks, value: DEFAULTS.breaks, onChange(value) { values = { ...values, breaks: value }; updateLimits(); } });
    const limit = controls.slider({ label: text.limit, min: MIN_LIMIT, max: 120000, step: 5000, value: DEFAULTS.limit,
      onInput(value) { values = { ...values, limit: value }; updateLimits(); } });
    const slack = controls.slider({ label: text.slack, min: 2, max: 16, step: 2, value: DEFAULTS.slack, unit: "%",
      onInput(value) { values = { ...values, slack: value }; apply(); } });
    controls.hint(text.hint);
    owner.own(() => { cancelAnimationFrame(queued); release(); });
    bind();
    host.showScene(documentFor(values), "plank-8");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        showDisplay();
        load.set(DEFAULTS.load); breaking.set(DEFAULTS.breaks); limit.set(DEFAULTS.limit); slack.set(DEFAULTS.slack);
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
