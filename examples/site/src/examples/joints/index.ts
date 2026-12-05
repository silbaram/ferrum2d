import {
  createFerrumRuntime, UNIFIED_PHYSICS_JOINT_LAYOUT as JOINT, UNIFIED_PHYSICS_STATE_LAYOUT as BODY,
  type PhysicsEntityHandle, type UnifiedPhysicsJointHandle, type UnifiedPhysicsJointOptions,
} from "@ferrum2d/ferrum-web/core";
import type { DataScenePhysicsJointSpec, SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { jointsControls as text } from "./messages";
import scene from "./scene.json";

// Joints in a machine workshop. A pendulum's joint is the example's choice; a sign hangs on two ropes that can snap;
// a motor turns a big gear that drives a small one through a gear joint; a seesaw turns on a limited hinge; and an
// elevator cab slides on a rail (prismatic) while a pulley joint hangs it against a counterweight. Ropes, rods and
// springs are drawn over the scene from the bodies' poses. Art: scripts/assets/build-example-joints.mjs (2×).

type Joints = Record<string, DataScenePhysicsJointSpec>;
const JOINTS = scene.physics.joints as unknown as Joints;
const PENDULUM = 130;
const HOOK = 16;
const PENDULUM_KINDS = {
  revolute: JOINTS.pendulum!,
  distance: { ...JOINTS.pendulum!, kind: { type: "distance", length: PENDULUM - HOOK }, localFrameA: {}, localFrameB: { position: [0, -HOOK, 0] } },
  rope: { ...JOINTS.pendulum!, kind: { type: "rope", maxLength: PENDULUM - HOOK }, localFrameA: {}, localFrameB: { position: [0, -HOOK, 0] } },
  spring: { ...JOINTS.pendulum!, kind: { type: "spring", restLength: PENDULUM - HOOK, stiffness: 200, damping: 6 }, localFrameA: {}, localFrameB: { position: [0, -HOOK, 0] } },
  fixed: { ...JOINTS.pendulum!, kind: { type: "fixed" }, localFrameA: { position: [0, PENDULUM, 0] }, localFrameB: {} },
} satisfies Record<string, DataScenePhysicsJointSpec>;
type PendulumKind = keyof typeof PENDULUM_KINDS;
/** A rope snaps when its solver reaction passes this force. Each rope holds about 3200 while the sign hangs and up to
 * about 13000 in the first tick after the scene is applied, so only a hard pull breaks it. */
const SNAP_FORCE = 30000;
const CAB_DENSITY = 0.001;
const DEFAULTS = { pendulum: "revolute" as PendulumKind, motor: 1, load: 1, snap: false };
type Values = typeof DEFAULTS;

interface Instance { id: string; props: { components: { body?: { collider: { density?: number } } } } }
function documentFor(values: Values): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene) as unknown as { physics: { joints: Joints }; sceneComposition: { fragments: { main: { instances: Instance[] } } } };
  const joints = document.physics.joints;
  joints.pendulum = structuredClone(PENDULUM_KINDS[values.pendulum]) as DataScenePhysicsJointSpec;
  for (const name of ["sign-rope-left", "sign-rope-right"]) {
    if (values.snap) joints[name]!.breakForce = SNAP_FORCE; else delete joints[name]!.breakForce;
  }
  const motor = joints["gear-motor"]!.kind as { motor: { targetVelocity: number } };
  motor.motor.targetVelocity = values.motor;
  const cab = document.sceneComposition.fragments.main.instances.find(item => item.id === "cab")!;
  cab.props.components.body!.collider.density = Math.round(CAB_DENSITY * values.load * 1e6) / 1e6;
  return document as unknown as SceneAuthoringDocumentSpec;
}

/** Bodies read every frame, in this order. */
const BODIES = ["pendulum-anchor", "pendulum-weight", "sign", "gear-big", "gear-small", "seesaw", "cab", "counterweight", "sign-left", "sign-right"] as const;
type BodyName = typeof BODIES[number];
/** What a press can pick up, and how near it must be. The pendulum's bolt is moved directly; the rest are pulled. */
const DRAGGABLE: Partial<Record<BodyName, number>> = { "pendulum-weight": 30, "pendulum-anchor": 24, sign: 40, seesaw: 60, cab: 36, counterweight: 30 };
const CAB_START_Y = 232;
type Point = { x: number; y: number };
type Pose = Point & { angle: number; vx: number; vy: number; spin: number };

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, queued = 0, last = -Infinity;
    let handles = new Uint32Array(BODIES.length * 2), entity: Record<string, PhysicsEntityHandle> = {};
    let jointIds = new Map<string, string>(), jointHandles: Record<string, UnifiedPhysicsJointHandle> = {};
    let poses = new Map<BodyName, Pose>(), alive = new Set<string>();
    let drag: { pointer: number; target: BodyName; point: Point } | undefined;
    const impulse = new Float32Array(6);
    const target = new Float32Array([0, 0, 0, 0, 0, 0, 1]);
    const lines = document.createElement("canvas");
    Object.assign(lines.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    lines.setAttribute("aria-hidden", "true");
    host.overlay.append(lines);
    owner.own(() => lines.remove());
    const context = lines.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the ropes and springs.");
    const pen = context;
    const url = (id: string) => new URL(`examples/joints/${id}.png`, document.baseURI).href;
    const picture = (id: string) => { const image = new Image(); image.src = url(id); return image; };
    const chain = picture("chain"), coil = picture("spring");
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(values),
      assets: { textures: Object.fromEntries(["workshop", "anchor", "weight", "plank", "gear-big", "gear-small", "pulley", "rail", "cab", "sign"].map(id => [id, url(id)])) },
      onFrame({ frame, rendererStats, fps }) {
        read();
        pull(frame.physics.fixedConsumedSeconds);
        snaps();
        draw();
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        const anchor = poses.get("pendulum-anchor")!, weight = poses.get("pendulum-weight")!;
        const big = poses.get("gear-big")!, small = poses.get("gear-small")!, cab = poses.get("cab")!;
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.pendulum, value: text.kinds[values.pendulum] },
            { label: text.count, value: alive.size },
            { label: text.gap, value: Math.hypot(weight.x - anchor.x, weight.y - anchor.y).toFixed(1) },
            { label: text.gears, value: `${big.spin.toFixed(2)} / ${small.spin.toFixed(2)}` },
            { label: text.lift, value: Math.round(CAB_START_Y - cab.y) },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for joints.");
    const { view } = dataScene;
    function bind(): void {
      const result = dataScene!.result;
      entity = Object.fromEntries(BODIES.map(id => [id, result.entityHandles[id]!]));
      handles = new Uint32Array(BODIES.flatMap(id => [entity[id]!.entityId, entity[id]!.entityGeneration]));
      jointHandles = { ...result.physicsJoints! } as Record<string, UnifiedPhysicsJointHandle>;
      jointIds = new Map(Object.entries(jointHandles).map(([name, joint]) => [`${joint.slot}:${joint.generation}`, name]));
      // Applying the scene builds a new world, so joint events are turned on again for it.
      engine.setUnifiedPhysicsJointEventsEnabled(true);
      engine.drainUnifiedPhysicsJointEvents();
      read();
    }
    /** Copies every body's pose and velocity, and which joints are still alive. */
    function read(): void {
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(handles);
      poses = new Map(BODIES.map((id, row) => {
        const at = row * stride;
        const z = floats[at + BODY.rotation + 2]!, w = floats[at + BODY.rotation + 3]!;
        return [id, {
          x: floats[at + BODY.position]!, y: floats[at + BODY.position + 1]!, angle: 2 * Math.atan2(z, w),
          vx: floats[at + BODY.linearVelocity]!, vy: floats[at + BODY.linearVelocity + 1]!, spin: floats[at + BODY.angularVelocity + 2]!,
        }];
      }));
      const live = engine.queryUnifiedPhysicsJointStates();
      alive = new Set();
      for (let row = 0; row < live.count; row++) {
        const name = jointIds.get(`${live.words[row * live.stride + JOINT.joint]}:${live.words[row * live.stride + JOINT.joint + 1]}`);
        if (name) alive.add(name);
      }
    }
    /** A dragged bolt goes where the pointer is; a dragged body is pulled toward it by a damped spring of impulses. */
    function pull(dt: number): void {
      if (!drag) return;
      const pair = (id: BodyName) => new Uint32Array([entity[id]!.entityId, entity[id]!.entityGeneration]);
      if (drag.target === "pendulum-anchor") {
        target[0] = drag.point.x; target[1] = drag.point.y;
        engine.setUnifiedPhysicsKinematicTargets(pair(drag.target), target);
        return;
      }
      if (dt <= 0) return;
      const body = poses.get(drag.target)!;
      const force = (error: number, velocity: number) => Math.max(-6000, Math.min(6000, error * 80 - velocity * 14)) * dt;
      impulse[0] = force(drag.point.x - body.x, body.vx) * 20;
      impulse[1] = force(drag.point.y - body.y, body.vy) * 20;
      engine.applyUnifiedPhysicsImpulses(pair(drag.target), impulse);
    }
    /** Broken joints arrive as events with the reason; the ropes are the ones that can snap. */
    function snaps(): void {
      const events = engine.drainUnifiedPhysicsJointEvents();
      for (let row = 0; row < events.count; row++) {
        const at = row * events.stride;
        const name = jointIds.get(`${events.words[at + JOINT.joint]}:${events.words[at + JOINT.joint + 1]}`) ?? "?";
        const code = events.words[at + JOINT.code]!;
        if (code <= JOINT.forceAndTorqueBreak) {
          host.event({ kind: text.events.snap, detail: `${name} · ${Math.round(events.floats[at + JOINT.force]!)}`, tone: "exit" });
        }
      }
    }
    const worldOf = (id: BodyName, local: Point = { x: 0, y: 0 }): Point => {
      const body = poses.get(id)!, c = Math.cos(body.angle), s = Math.sin(body.angle);
      return { x: body.x + local.x * c - local.y * s, y: body.y + local.x * s + local.y * c };
    };
    /** Ropes as chain links, the pendulum's rigid joints as a rod, and its spring as a stretched coil. */
    function draw(): void {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      if (lines.width !== canvas.width) lines.width = canvas.width;
      if (lines.height !== canvas.height) lines.height = canvas.height;
      pen.setTransform(lines.width / width, 0, 0, lines.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      pen.imageSmoothingEnabled = false;
      const snapshot = view.snapshot();
      const screen = (point: Point) => view.worldToScreen(point, snapshot);
      const scale = (screen({ x: 100, y: 0 }).x - screen({ x: 0, y: 0 }).x) / 100;
      const segment = (from: Point, to: Point, paint: (length: number) => void) => {
        const a = screen(from), b = screen(to);
        pen.save();
        pen.translate(a.x, a.y);
        pen.rotate(Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2);
        paint(Math.hypot(b.x - a.x, b.y - a.y));
        pen.restore();
      };
      const rope = (from: Point, to: Point) => segment(from, to, length => {
        if (!chain.complete || !chain.naturalWidth) return;
        const link = 16 * scale;
        for (let y = 0; y < length; y += link) {
          const part = Math.min(1, (length - y) / link);
          pen.drawImage(chain, 0, 0, 4, 8 * part, -4 * scale, y, 8 * scale, link * part);
        }
      });
      const rod = (from: Point, to: Point) => segment(from, to, length => { pen.fillStyle = "#8a8f96"; pen.fillRect(-3 * scale, 0, 6 * scale, length); });
      const spring = (from: Point, to: Point) => segment(from, to, length => {
        if (coil.complete && coil.naturalWidth) pen.drawImage(coil, -8 * scale, 0, 16 * scale, length);
      });
      const anchor = worldOf("pendulum-anchor"), hook = worldOf("pendulum-weight", { x: 0, y: -HOOK });
      if (alive.has("pendulum")) {
        if (values.pendulum === "rope") rope(anchor, hook);
        else if (values.pendulum === "spring") spring(anchor, hook);
        else rod(anchor, values.pendulum === "distance" ? hook : worldOf("pendulum-weight"));
      }
      if (alive.has("sign-rope-left")) rope(worldOf("sign-left"), worldOf("sign", { x: -24, y: -20 }));
      if (alive.has("sign-rope-right")) rope(worldOf("sign-right"), worldOf("sign", { x: 24, y: -20 }));
      // The pulley's two ground points sit on either side of the wheel; each rope runs from a hook to one of them.
      const pulley = JOINTS["elevator-rope"]!.kind as unknown as { groundA: number[]; groundB: number[] };
      rope(worldOf("cab", { x: 0, y: -HOOK }), { x: pulley.groundA[0]!, y: pulley.groundA[1]! });
      rope(worldOf("counterweight", { x: 0, y: -HOOK }), { x: pulley.groundB[0]!, y: pulley.groundB[1]! });
    }

    const drop = () => {
      if (drag && canvas.hasPointerCapture(drag.pointer)) canvas.releasePointerCapture(drag.pointer);
      drag = undefined;
    };
    const point = (event: PointerEvent) => {
      const at = view.pointerToWorld(event);
      return { x: Math.max(30, Math.min(610, at.x)), y: Math.max(30, Math.min(340, at.y)) };
    };
    canvas.addEventListener("pointerdown", event => {
      if (event.button !== 0 || drag) return;
      const at = view.pointerToWorld(event);
      let best: BodyName | undefined, nearest = Infinity;
      for (const [id, reach] of Object.entries(DRAGGABLE) as [BodyName, number][]) {
        const body = poses.get(id)!, distance = Math.hypot(at.x - body.x, at.y - body.y);
        if (distance < reach && distance < nearest) { best = id; nearest = distance; }
      }
      if (!best) return;
      drag = { pointer: event.pointerId, target: best, point: point(event) };
      canvas.setPointerCapture(event.pointerId);
    }, { signal });
    canvas.addEventListener("pointermove", event => { if (drag?.pointer === event.pointerId) drag.point = point(event); }, { signal });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      canvas.addEventListener(type, event => { if (drag?.pointer === event.pointerId) drop(); }, { signal });
    }
    function apply(): void {
      drop();
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = documentFor(values);
        dataScene!.reapply(next); bind(); last = -Infinity;
        host.showScene(next, "pendulum-weight");
      });
    }
    /** The motor changes in place: the same joint gets new settings, and the machines keep moving. */
    function updateMotor(): void {
      const spec = documentFor(values) as unknown as { physics: { joints: Joints } };
      const motor = spec.physics.joints["gear-motor"]!, ids = dataScene!.result.entityHandles;
      engine.updateUnifiedPhysicsJoint(jointHandles["gear-motor"]!,
        { ...motor, bodyA: ids[motor.bodyA]!, bodyB: ids[motor.bodyB]! } as UnifiedPhysicsJointOptions);
      host.showScene(spec as unknown as SceneAuthoringDocumentSpec, "gear-big");
    }
    const pendulum = controls.choice({ label: text.pendulum, value: DEFAULTS.pendulum,
      options: (Object.keys(PENDULUM_KINDS) as PendulumKind[]).map(value => ({ value, text: text.kinds[value] })),
      onChange(value) { values = { ...values, pendulum: value as PendulumKind }; apply(); } });
    const motor = controls.slider({ label: text.motor, min: -3, max: 3, step: 0.5, value: DEFAULTS.motor, unit: "rad/s",
      onInput(value) { values = { ...values, motor: value }; updateMotor(); } });
    const load = controls.slider({ label: text.load, min: 0.5, max: 2, step: 0.25, value: DEFAULTS.load, unit: "×",
      onInput(value) { values = { ...values, load: value }; apply(); } });
    const snap = controls.toggle({ label: text.snap, value: DEFAULTS.snap, onChange(value) { values = { ...values, snap: value }; apply(); } });
    controls.hint(text.hint);
    owner.own(() => { cancelAnimationFrame(queued); drop(); });
    bind();
    host.showScene(documentFor(values), "pendulum-weight");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        pendulum.set(DEFAULTS.pendulum); motor.set(DEFAULTS.motor); load.set(DEFAULTS.load); snap.set(DEFAULTS.snap);
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
