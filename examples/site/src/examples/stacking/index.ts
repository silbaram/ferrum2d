import {
  createFerrumRuntime, UNIFIED_PHYSICS_CONTACT_LAYOUT as CONTACT, UNIFIED_PHYSICS_OBSERVATION_LAYOUT as SOLVED,
  UNIFIED_PHYSICS_STATE_LAYOUT as BODY, type PhysicsEntityHandle,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { stackingControls as text } from "./messages";
import scene from "./scene.json";

// A freight weighing room: crates stack on a platform scale and on the floor. Every frame the example asks the engine for
// the contact patches between the crates (points) and for the impulses the solver applied in the last tick (arrows), and
// the scale adds up the impulses on its plate to read the mass resting on it.
// Art: scripts/assets/build-example-stacking.mjs (2×).

const MATERIALS = { wood: { mass: 5, color: "#f2b46e" }, steel: { mass: 15, color: "#cfe0ea" } } as const;
type Material = keyof typeof MATERIALS;
const KINDS = Object.keys(MATERIALS) as Material[];
const SHAPES = ["column", "pyramid", "stairs"] as const;
type ShapeName = typeof SHAPES[number];
const DEFAULTS = { shape: "column" as ShapeName, material: "wood" as Material };
type Values = typeof DEFAULTS;
const STEP = scene.physics.stepSeconds;
const GRAVITY = scene.physics.gravity[1]!;
const HALF = 16;
const PLATE = { x: 232, top: 320, halfWidth: 96 };
const DIAL = { x: 64, y: 200, radius: 30, max: 60 };
const ROOM = { left: 16 + HALF, right: 624 - HALF, top: 24, bottom: 344 - HALF };
const KEY_DROP = { x: PLATE.x, y: 40 };
/** The crate stacks each choice builds on the plate, bottom first. The stairs lean 5 to the right per crate. */
const STACKS: Record<ShapeName, readonly { x: number; y: number }[]> = {
  column: [0, 1, 2, 3, 4].map(level => ({ x: PLATE.x, y: PLATE.top - HALF - level * 32 })),
  pyramid: [[-36, 0], [0, 0], [36, 0], [-18, 1], [18, 1], [0, 2]].map(([dx, level]) => ({ x: PLATE.x + dx!, y: PLATE.top - HALF - level! * 32 })),
  stairs: [0, 1, 2, 3, 4].map(level => ({ x: PLATE.x - 10 + level * 5, y: PLATE.top - HALF - level * 32 })),
};
const FIXED = new Set(["floor", "left-wall", "right-wall", "scale-plate"]);
const BOXES = 1 | 2;
/** Moving average of the scale over this many ticks, so the needle settles instead of shaking with the solver. */
const AVERAGE = 20;
/** One wooden crate's weight, the unit of the arrows' length. */
const WOOD_WEIGHT = MATERIALS.wood.mass * GRAVITY;

type Point = { x: number; y: number };
interface Arrow extends Point { dx: number; dy: number; force: number }
interface Instance { id: string; x: number; y: number; props: { components: { body?: { kind: string } } } }
const instances = scene.sceneComposition.fragments.main.instances as unknown as Instance[];
const CRATES = instances.filter(item => item.props.components.body?.kind === "dynamic").map(item => item.id);
const materialOf = (id: string) => id.split("-")[0] as Material;
const SETTINGS = { kind: "dynamic", gravityScale: 1, linearDamping: 0, angularDamping: 0, canSleep: false, ccd: false, lockRotation: false } as const;

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, queued = 0, last = -Infinity, showPoints = true, showArrows = true;
    let handles: Record<string, PhysicsEntityHandle> = {}, names = new Map<string, string>();
    /** Crates in the room in the order they arrived; the rest wait outside, switched off. */
    let inRoomNow: string[] = [];
    let readings: number[] = [], scale = 0, strongest = 0;
    let points: Point[] = [], arrows: Arrow[] = [], manifolds = 0, contactPoints = 0;
    const sheet = document.createElement("canvas");
    Object.assign(sheet.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    sheet.className = "contact-marks";
    sheet.setAttribute("aria-hidden", "true");
    host.overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the contacts.");
    const pen = context;
    const url = (file: string) => new URL(`examples/stacking/${file}`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: scene as unknown as SceneAuthoringDocumentSpec,
      assets: { textures: Object.fromEntries(["room", "crates"].map(id => [id, url(`${id}.png`)])) },
      onFrame({ frame, rendererStats, fps }) {
        if (frame.physics.fixedSteps > 0) solved();
        touching();
        draw();
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.scale, value: scale.toFixed(1) },
            { label: text.strongest, value: strongest.toFixed(1) },
            { label: text.manifolds, value: manifolds },
            { label: text.points, value: contactPoints },
            { label: text.crates, value: inRoomNow.length },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for stacking.");
    const { view } = dataScene;
    const pair = (...ids: string[]) => new Uint32Array(ids.flatMap(id => [handles[id]!.entityId, handles[id]!.entityGeneration]));
    const nameOf = (words: Uint32Array, at: number) => names.get(`${words[at + 1]}:${words[at + 2]}`);

    /** After each apply: new handles, one tick per frame, and the chosen stack on the plate. */
    function setup(): void {
      handles = dataScene!.result.entityHandles;
      names = new Map(Object.entries(handles).map(([id, handle]) => [`${handle.entityId}:${handle.entityGeneration}`, id]));
      // The solver's impulses hold only the last tick, so at most one tick per frame keeps every tick readable.
      engine.configureFixedTimestep({ enabled: true, stepSeconds: STEP, maxStepsPerUpdate: 1 });
      build(values.shape);
    }
    /** Switches a crate on at a spot, at rest, or off and out of the room. */
    function place(id: string, at: Point | undefined, parkIndex = 0): void {
      engine.setUnifiedPhysicsBodyOptions(handles[id]!, { ...SETTINGS, enabled: at !== undefined });
      const spot = at ?? { x: -60 - parkIndex * 48, y: -120 };
      engine.setUnifiedPhysicsPoses(pair(id), new Float32Array([spot.x, spot.y, 0, 0, 0, 0, 1]));
      engine.setUnifiedPhysicsVelocities(pair(id), new Float32Array(6));
    }
    /** The chosen stack of wooden crates on the plate; every other crate waits outside. */
    function build(shape: ShapeName): void {
      const stack = STACKS[shape], woods = CRATES.filter(id => materialOf(id) === "wood");
      inRoomNow = stack.map((_, index) => woods[index]!);
      let parked = 0;
      for (const id of CRATES) {
        const index = inRoomNow.indexOf(id);
        place(id, index >= 0 ? stack[index] : undefined, index >= 0 ? 0 : parked++);
      }
      readings = []; scale = 0; strongest = 0; arrows = []; points = [];
    }
    /** The last tick's solved impulses: the scale adds the vertical part on its plate, and each contact gets an arrow. */
    function solved(): void {
      const { impulses } = engine.queryUnifiedPhysicsObservations();
      const { words, floats, stride, count } = impulses;
      let plate = 0;
      const merged = new Map<string, Arrow>();
      for (let row = 0; row < count; row++) {
        const at = row * stride, first = nameOf(words, at + SOLVED.first), second = nameOf(words, at + SOLVED.second);
        if (!first || !second) continue;
        const impulse = floats[at + SOLVED.normalImpulse]!;
        const nx = floats[at + SOLVED.impulseNormal]!, ny = floats[at + SOLVED.impulseNormal + 1]!;
        if (first === "scale-plate" || second === "scale-plate") plate += impulse * Math.abs(ny);
        // The normal points from the first body to the second, and the second is pushed along it. Draw the push on a
        // crate: on the moving body against a fixed one, and on the upper crate between two.
        const flip = FIXED.has(second) || (!FIXED.has(first) && ny > 0);
        const x = floats[at + SOLVED.impulsePoint]!, y = floats[at + SOLVED.impulsePoint + 1]!;
        // A planar world solves each face at two points, one per front-and-back pair; rows at one spot still add up.
        const key = `${Math.round(x)}:${Math.round(y)}:${first}:${second}`;
        const arrow = merged.get(key) ?? { x, y, dx: flip ? -nx : nx, dy: flip ? -ny : ny, force: 0 };
        arrow.force += impulse / STEP;
        merged.set(key, arrow);
      }
      arrows = [...merged.values()].filter(arrow => arrow.force > 1);
      strongest = arrows.reduce((most, arrow) => Math.max(most, arrow.force / GRAVITY), 0);
      readings.push(plate / STEP / GRAVITY);
      if (readings.length > AVERAGE) readings.shift();
      scale = readings.reduce((sum, value) => sum + value, 0) / readings.length;
    }
    /** The current contact patches between a crate and anything, read from the geometry, not the solver. */
    function touching(): void {
      const { manifolds: patches, points: witnesses } = engine.queryUnifiedPhysicsContactManifolds({ categoryA: BOXES });
      manifolds = patches.count;
      contactPoints = witnesses.count;
      const seen = new Map<string, Point>();
      for (let row = 0; row < witnesses.count; row++) {
        const at = row * witnesses.stride, f = witnesses.floats;
        const x = (f[at + CONTACT.firstPoint]! + f[at + CONTACT.secondPoint]!) / 2;
        const y = (f[at + CONTACT.firstPoint + 1]! + f[at + CONTACT.secondPoint + 1]!) / 2;
        seen.set(`${Math.round(x)}:${Math.round(y)}`, { x, y });
      }
      points = [...seen.values()];
    }
    /** Contact points, force arrows, and the scale's needle, in screen pixels. */
    function draw(): void {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      if (sheet.width !== canvas.width) sheet.width = canvas.width;
      if (sheet.height !== canvas.height) sheet.height = canvas.height;
      pen.setTransform(sheet.width / width, 0, 0, sheet.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      const snapshot = view.snapshot();
      const screen = (point: Point) => view.worldToScreen(point, snapshot);
      const unit = (screen({ x: 100, y: 0 }).x - screen({ x: 0, y: 0 }).x) / 100;
      pen.lineCap = "round";
      pen.lineJoin = "round";
      if (showArrows) for (const arrow of arrows) {
        // Length grows with the square root of the force, one wooden crate's weight being 14.
        const length = Math.min(64, 14 * Math.sqrt(arrow.force / WOOD_WEIGHT)) * unit;
        const from = screen(arrow), to = { x: from.x + arrow.dx * length, y: from.y + arrow.dy * length };
        const strength = Math.min(1, arrow.force / (6 * WOOD_WEIGHT));
        const color = `rgb(${Math.round(120 + 135 * strength)}, ${Math.round(220 - 110 * strength)}, ${Math.round(140 - 90 * strength)})`;
        pen.strokeStyle = "#11161b";
        pen.lineWidth = 4.5 * unit;
        pen.beginPath(); pen.moveTo(from.x, from.y); pen.lineTo(to.x, to.y); pen.stroke();
        pen.strokeStyle = color;
        pen.lineWidth = 2.2 * unit;
        pen.beginPath(); pen.moveTo(from.x, from.y); pen.lineTo(to.x, to.y); pen.stroke();
        const head = Math.min(6 * unit, length * 0.6), angle = Math.atan2(to.y - from.y, to.x - from.x);
        pen.beginPath();
        pen.moveTo(to.x + Math.cos(angle) * head * 0.4, to.y + Math.sin(angle) * head * 0.4);
        pen.lineTo(to.x - head * Math.cos(angle - 0.55), to.y - head * Math.sin(angle - 0.55));
        pen.lineTo(to.x - head * Math.cos(angle + 0.55), to.y - head * Math.sin(angle + 0.55));
        pen.closePath();
        pen.fillStyle = color;
        pen.fill();
      }
      if (showPoints) for (const point of points) {
        const at = screen(point);
        pen.fillStyle = "#11161b";
        pen.beginPath(); pen.arc(at.x, at.y, 3.6 * unit, 0, Math.PI * 2); pen.fill();
        pen.fillStyle = "#ffe36b";
        pen.beginPath(); pen.arc(at.x, at.y, 2.2 * unit, 0, Math.PI * 2); pen.fill();
      }
      // The needle sweeps 4° per unit of mass from 0 at the lower left, and stops a little past 60.
      const angle = (-120 + Math.min(DIAL.max + 2, Math.max(0, scale)) * 4) * Math.PI / 180;
      const hub = screen({ x: DIAL.x, y: DIAL.y });
      const tip = screen({ x: DIAL.x + Math.sin(angle) * DIAL.radius, y: DIAL.y - Math.cos(angle) * DIAL.radius });
      pen.strokeStyle = "#c4443a";
      pen.lineWidth = 2.5 * unit;
      pen.beginPath(); pen.moveTo(hub.x, hub.y); pen.lineTo(tip.x, tip.y); pen.stroke();
      pen.fillStyle = "#23292e";
      pen.beginPath(); pen.arc(hub.x, hub.y, 3.5 * unit, 0, Math.PI * 2); pen.fill();
    }
    /** The crate under a point, if any; the crates' own rotation counts. */
    function crateAt(at: Point): string | undefined {
      if (!inRoomNow.length) return undefined;
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(pair(...inRoomNow));
      for (let row = inRoomNow.length - 1; row >= 0; row--) {
        const x = floats[row * stride + BODY.position]!, y = floats[row * stride + BODY.position + 1]!;
        const z = floats[row * stride + BODY.rotation + 2]!, w = floats[row * stride + BODY.rotation + 3]!;
        const turn = Math.atan2(2 * w * z, w * w - z * z), dx = at.x - x, dy = at.y - y;
        const lx = dx * Math.cos(turn) + dy * Math.sin(turn), ly = -dx * Math.sin(turn) + dy * Math.cos(turn);
        if (Math.abs(lx) <= HALF && Math.abs(ly) <= HALF) return inRoomNow[row];
      }
      return undefined;
    }
    /** The spot moves up until the crate does not overlap another crate or the plate. */
    function clearSpot(at: Point): Point {
      const spot = { x: Math.max(ROOM.left, Math.min(ROOM.right, at.x)), y: Math.max(ROOM.top, Math.min(ROOM.bottom, at.y)) };
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(pair(...inRoomNow));
      const boxes = inRoomNow.map((_, row) => ({ x: floats[row * stride + BODY.position]!, y: floats[row * stride + BODY.position + 1]!, half: HALF * 1.42 }));
      boxes.push({ x: PLATE.x, y: PLATE.top + 6, half: 0 });
      for (let tries = 0; tries < 40; tries++) {
        const blocked = boxes.find(box => box.half
          ? Math.abs(box.x - spot.x) < box.half + HALF && Math.abs(box.y - spot.y) < box.half + HALF
          : Math.abs(box.x - spot.x) < PLATE.halfWidth + HALF && Math.abs(box.y - spot.y) < 6 + HALF);
        if (!blocked || spot.y <= ROOM.top) break;
        spot.y = Math.max(ROOM.top, (blocked.half ? blocked.y - blocked.half : blocked.y - 6) - HALF - 1);
      }
      return spot;
    }
    /** Takes a waiting crate of the chosen material (or the oldest one in the room) and lets it fall from the spot. */
    function drop(at: Point): void {
      const kind = values.material, waiting = CRATES.filter(id => materialOf(id) === kind && !inRoomNow.includes(id));
      const id = waiting[0] ?? inRoomNow.find(name => materialOf(name) === kind)!;
      inRoomNow = inRoomNow.filter(name => name !== id);
      place(id, clearSpot(at));
      inRoomNow.push(id);
      host.event({ kind: text.dropped, detail: `${id} · ${MATERIALS[kind].mass}`, tone: "enter" });
    }
    /** Lifts a crate out of the room; the ones on it fall into its place. */
    function lift(id: string): void {
      inRoomNow = inRoomNow.filter(name => name !== id);
      place(id, undefined, CRATES.indexOf(id));
      host.event({ kind: text.lifted, detail: `${id} · ${MATERIALS[materialOf(id)].mass}`, tone: "exit" });
    }

    // Input: press a crate to lift it out, press anywhere else to drop one there; Enter or Space drops one over the plate.
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "Enter Space");
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      event.preventDefault();
      const at = view.pointerToWorld(event), crate = crateAt(at);
      if (crate) lift(crate); else drop(at);
    }, { signal });
    canvas.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) drop(KEY_DROP);
    }, { signal });

    function apply(): void {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        dataScene!.reapply(scene as unknown as SceneAuthoringDocumentSpec);
        setup();
        last = -Infinity;
        host.showScene(scene, "scale-plate");
      });
    }
    owner.own(() => cancelAnimationFrame(queued));
    const shape = controls.choice({ label: text.shape, value: DEFAULTS.shape,
      options: SHAPES.map(name => ({ value: name, text: text.shapes[name] })),
      onChange(value) { values = { ...values, shape: value as ShapeName }; build(values.shape); } });
    const material = controls.choice({ label: text.material, value: DEFAULTS.material,
      options: KINDS.map(kind => ({ value: kind, text: text.materials[kind] })),
      onChange(value) { values = { ...values, material: value as Material }; } });
    controls.hint(text.hint);
    const resetDisplay = () => {
      showPoints = true; showArrows = true;
      host.display([
        { label: text.showPoints, value: true, onChange: value => { showPoints = value; } },
        { label: text.showArrows, value: true, onChange: value => { showArrows = value; } },
      ]);
    };
    resetDisplay();
    setup();
    host.showScene(scene, "scale-plate");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        shape.set(DEFAULTS.shape); material.set(DEFAULTS.material);
        resetDisplay();
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
