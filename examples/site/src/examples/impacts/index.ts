import {
  BrowserPlatformHost, createFerrumRuntime, UNIFIED_PHYSICS_STATE_LAYOUT as BODY,
  type PhysicsEntityHandle, type PhysicsImpactFeedbackProfile,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { impactsControls as text } from "./messages";
import scene from "./scene.json";

// A loading-dock storeroom: the visitor drops or throws wooden, steel and glass crates. Each material is one collision
// category with its own impact profile (sound, debris particles); the Rust engine decides which hits play an effect and
// spawns the particles, and the browser plays the sound. This code reads every tick's contact impacts to mark each hit
// with its impulse and to tell the hits the threshold or the pair cooldown kept quiet.
// Art and sounds: scripts/assets/build-example-impacts.mjs (2×).

const MATERIALS = {
  wood: { category: 1, sound: "thud", preset: 31, volume: 0.8, color: "#f2b46e" },
  metal: { category: 2, sound: "clang", preset: 32, volume: 0.5, color: "#ffd86a" },
  glass: { category: 4, sound: "clink", preset: 33, volume: 0.6, color: "#a8eef7" },
} as const;
type Material = keyof typeof MATERIALS;
const KINDS = Object.keys(MATERIALS) as Material[];
/** The engine uses the first profile whose category is on either body, so a mixed pair sounds like glass, then steel. */
const ORDER: readonly Material[] = ["glass", "metal", "wood"];
const cell = (index: number) => ({ texture: "bits", uv: { u0: Math.round(index / 3 * 1e6) / 1e6, v0: 0, u1: Math.round((index + 1) / 3 * 1e6) / 1e6, v1: 1 } });
const PARTICLES = {
  wood: { ...cell(0), burstCount: 9, lifetime: [0.35, 0.7], speed: [60, 170], startSize: [10, 12], endSize: [6, 8],
    startColor: [1, 1, 1, 1], endColor: [1, 1, 1, 0], accelerationY: 700, damping: 0.6 },
  metal: { ...cell(1), burstCount: 12, lifetime: [0.15, 0.35], speed: [140, 320], startSize: [10, 12], endSize: [3, 4],
    startColor: [1, 1, 1, 1], endColor: [1, 0.55, 0.15, 0], accelerationY: 400, damping: 1.5 },
  glass: { ...cell(2), burstCount: 10, lifetime: [0.4, 0.8], speed: [80, 210], startSize: [10, 12], endSize: [6, 8],
    startColor: [1, 1, 1, 1], endColor: [1, 1, 1, 0], accelerationY: 900, damping: 0.4 },
} as const;
const variable = (name: string) => scene.variables.find(item => item.name === name)!.default;
const DEFAULTS = {
  material: "metal" as Material,
  threshold: variable("impact.minImpulse") as number,
  cooldown: variable("impact.cooldownSeconds") as number,
  sound: variable("impact.sound") as boolean,
};
type Values = typeof DEFAULTS;
const STEP = scene.physics.stepSeconds;
const HALF = 16;
/** Where a crate's center may be released: inside the columns, below the hoist beam, above the floor. */
const ROOM = { left: 16 + HALF, right: 624 - HALF, top: 30, bottom: 344 - HALF };
const SHELF = { x: 552, y: 246, halfWidth: 72, halfHeight: 6 };
const KEY_DROP = { x: 400, y: 40 };
const THROW = { scale: 4, max: 1400 };
const MARK_MS = 1400;
/** Contacts weaker than this are crates settling, not hits: no ring and no count. The threshold starts at 100, so every
 * contact the engine could play is still drawn. */
const SETTLING = 60;

type Point = { x: number; y: number };
type Outcome = "played" | "soft" | "cooling";
interface Mark extends Point { impulse: number; outcome: Outcome; material: Material; born: number }
interface Instance { id: string; x: number; y: number; props: { components: { body?: { kind: string; collider: { category: number } } } } }
const instances = scene.sceneComposition.fragments.main.instances as unknown as Instance[];
const CATEGORY = new Map(instances.filter(item => item.props.components.body).map(item => [item.id, item.props.components.body!.collider.category]));
const CRATES = instances.filter(item => item.props.components.body?.kind === "dynamic");
const inRoom = (item: Instance) => item.y > 0;

function documentFor(values: Values): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene) as unknown as { variables: { name: string; default: number | boolean }[] };
  const set = (name: string, value: number | boolean) => { document.variables.find(item => item.name === name)!.default = value; };
  set("impact.minImpulse", values.threshold);
  set("impact.cooldownSeconds", values.cooldown);
  set("impact.sound", values.sound);
  return document as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, queued = 0, last = -Infinity, showMarks = true;
    let handles: Record<string, PhysicsEntityHandle> = {}, names = new Map<string, string>();
    /** Crates waiting outside the room, by material, and the crates in the room in the order they arrived. */
    let parked: Record<Material, string[]> = { wood: [], metal: [], glass: [] }, inRoomNow: string[] = [];
    let counts = { played: 0, soft: 0, cooling: 0 }, peak = 0, activeCooldowns = 0, tick = 0;
    /** When each pair that played an effect leaves its cooldown, on the same tick clock as the engine's. */
    let coolingUntil = new Map<string, number>();
    let marks: Mark[] = [];
    let sounds: Record<Material, number> | undefined, audio: "idle" | "loading" | "ready" | "failed" = "idle";
    let drag: { pointer: number; from: Point; to: Point } | undefined;
    const sheet = document.createElement("canvas");
    Object.assign(sheet.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    sheet.className = "impact-marks";
    sheet.setAttribute("aria-hidden", "true");
    host.overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to mark the hits.");
    const pen = context;
    const url = (file: string) => new URL(`examples/impacts/${file}`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(values),
      assets: { textures: Object.fromEntries(["dock", "crates", "bits"].map(id => [id, url(`${id}.png`)])) },
      onFrame({ frame, rendererStats, fps }) {
        if (frame.physics.fixedSteps > 0) hits();
        draw();
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.played, value: counts.played },
            { label: text.soft, value: counts.soft },
            { label: text.cooling, value: counts.cooling },
            { label: text.active, value: activeCooldowns },
            { label: text.peak, value: Math.round(peak) },
            { label: text.crates, value: inRoomNow.length },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for impacts.");
    const { view } = dataScene;
    const pair = (id: string) => new Uint32Array([handles[id]!.entityId, handles[id]!.entityGeneration]);
    for (const kind of KINDS) engine.setParticlePreset(MATERIALS[kind].preset, PARTICLES[kind]);

    /** After each apply: new handles, the crates put to sleep, one tick per frame, and the profiles again. */
    function setup(): void {
      handles = dataScene!.result.entityHandles;
      names = new Map(Object.entries(handles).map(([id, handle]) => [`${handle.entityId}:${handle.entityGeneration}`, id]));
      parked = { wood: [], metal: [], glass: [] };
      inRoomNow = [];
      for (const crate of CRATES) {
        if (inRoom(crate)) inRoomNow.push(crate.id); else parked[crate.id.split("-")[0] as Material].push(crate.id);
      }
      // Every crate starts asleep: the parked ones wait outside, and the stacked ones rest until something hits them.
      engine.setUnifiedPhysicsSleeping(new Uint32Array(CRATES.flatMap(crate => [...pair(crate.id)])), true);
      // Contact impacts hold only the last tick, so at most one tick per frame keeps every hit readable.
      engine.configureFixedTimestep({ enabled: true, stepSeconds: STEP, maxStepsPerUpdate: 1 });
      // The same approach speed the engine's effects need, so the rings see every contact the engine weighs.
      engine.configurePhysicsContactImpacts({ minApproachSpeed: 1 });
      counts = { played: 0, soft: 0, cooling: 0 }; peak = 0; activeCooldowns = 0; marks = [];
      configure();
    }
    /** The profiles come from the scene variables; the first one matching a pair's categories plays. */
    function configure(): void {
      const threshold = Number(dataScene!.variables.get("impact.minImpulse"));
      const cooldown = Number(dataScene!.variables.get("impact.cooldownSeconds"));
      const sound = dataScene!.variables.get("impact.sound") === true;
      engine.configurePhysicsImpactFeedback(ORDER.map((kind): PhysicsImpactFeedbackProfile => ({
        categoryBits: MATERIALS[kind].category, minImpulse: threshold, cooldownSeconds: cooldown,
        particlePresetId: MATERIALS[kind].preset, volume: MATERIALS[kind].volume,
        ...(sound && sounds ? { soundId: sounds[kind] } : {}),
      })));
      // Configuring clears the engine's cooldowns, and the tick clock restarts with them.
      coolingUntil = new Map(); tick = 0;
    }
    const effectOf = (a: string, b: string) => {
      const categories = (CATEGORY.get(a) ?? 0) | (CATEGORY.get(b) ?? 0);
      return ORDER.find(kind => (MATERIALS[kind].category & categories) !== 0);
    };
    /** One tick's impacts: the strongest point of each pair decides, as in the engine; the engine says how many played. */
    function hits(): void {
      tick += 1;
      const rows = engine.queryPhysicsContactImpacts(), stats = engine.physicsImpactFeedbackStats();
      counts.played += stats.emitted;
      activeCooldowns = stats.activeCooldowns;
      const pairs = new Map<string, Point & { a: string; b: string; impulse: number }>();
      for (const row of rows) {
        const a = names.get(`${row.aEntityId}:${row.aEntityGeneration}`), b = names.get(`${row.bEntityId}:${row.bEntityGeneration}`);
        if (!a || !b) continue;
        const key = a < b ? `${a}|${b}` : `${b}|${a}`;
        const hit = pairs.get(key);
        if (!hit || row.normalImpulse > hit.impulse) pairs.set(key, { a, b, impulse: row.normalImpulse, x: row.pointX, y: row.pointY });
      }
      const now = tick * STEP, threshold = values.threshold, born = performance.now();
      let played = 0;
      for (const [key, hit] of [...pairs].sort((x, y) => y[1].impulse - x[1].impulse)) {
        const material = effectOf(hit.a, hit.b);
        if (!material || hit.impulse < SETTLING) continue;
        let outcome: Outcome;
        if (hit.impulse < threshold) outcome = "soft";
        else if ((coolingUntil.get(key) ?? -1) > now + 1e-9 || played >= stats.emitted) outcome = "cooling";
        else {
          outcome = "played";
          played += 1;
          coolingUntil.set(key, now + Math.max(values.cooldown, STEP));
          const [first, second] = hit.b.startsWith(material) && !hit.a.startsWith(material) ? [hit.b, hit.a] : [hit.a, hit.b];
          host.event({ kind: text.events[material], detail: `${first} ↔ ${second} · ${Math.round(hit.impulse)}`, tone: "info" });
        }
        if (outcome !== "played") counts[outcome] += 1;
        peak = Math.max(peak, hit.impulse);
        marks.push({ x: hit.x, y: hit.y, impulse: hit.impulse, outcome, material, born });
      }
      if (marks.length > 48) marks = marks.slice(-48);
      for (const [key, until] of coolingUntil) if (until <= now) coolingUntil.delete(key);
    }
    /** Hit rings with their impulse, and the throw arrow while dragging, drawn in screen pixels. */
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
      const now = performance.now();
      marks = marks.filter(mark => now - mark.born < MARK_MS);
      // A canvas font cannot read CSS variables, so resolve the site's UI font first.
      pen.font = `700 ${Math.max(11, 11 * unit)}px ${getComputedStyle(canvas).getPropertyValue("--ff-ui") || "sans-serif"}`;
      pen.textAlign = "center";
      pen.lineJoin = "round";
      if (showMarks) for (const mark of marks) {
        const fade = 1 - (now - mark.born) / MARK_MS, at = screen(mark);
        const color = mark.outcome === "soft" ? "#aab3bb" : MATERIALS[mark.material].color;
        const radius = (5 + Math.min(18, Math.sqrt(mark.impulse) * 0.7) + (1 - fade) * 8) * unit;
        pen.globalAlpha = fade * (mark.outcome === "soft" ? 0.7 : 1);
        pen.strokeStyle = color;
        pen.lineWidth = Math.max(1.5, (mark.outcome === "played" ? 2.5 : 1.5) * unit);
        pen.setLineDash(mark.outcome === "cooling" ? [4 * unit, 3 * unit] : []);
        pen.beginPath(); pen.arc(at.x, at.y, radius, 0, Math.PI * 2); pen.stroke();
        if (mark.impulse >= 1) {
          const label = String(Math.round(mark.impulse)), y = at.y - radius - 3 * unit;
          pen.setLineDash([]);
          pen.lineWidth = 3 * unit;
          pen.strokeStyle = "#11161b";
          pen.strokeText(label, at.x, y);
          pen.fillStyle = color;
          pen.fillText(label, at.x, y);
        }
      }
      pen.globalAlpha = 1;
      pen.setLineDash([]);
      if (!drag) return;
      const from = screen(drag.from), to = screen(drag.to), speed = throwSpeed(drag);
      pen.strokeStyle = MATERIALS[values.material].color;
      pen.lineWidth = Math.max(1.5, 2 * unit);
      pen.setLineDash([4 * unit, 3 * unit]);
      pen.strokeRect(from.x - HALF * unit, from.y - HALF * unit, 2 * HALF * unit, 2 * HALF * unit);
      pen.setLineDash([]);
      if (Math.hypot(speed.x, speed.y) < 1) return;
      pen.beginPath(); pen.moveTo(from.x, from.y); pen.lineTo(to.x, to.y); pen.stroke();
      const angle = Math.atan2(to.y - from.y, to.x - from.x), head = 8 * unit;
      pen.beginPath();
      pen.moveTo(to.x, to.y);
      pen.lineTo(to.x - head * Math.cos(angle - 0.5), to.y - head * Math.sin(angle - 0.5));
      pen.lineTo(to.x - head * Math.cos(angle + 0.5), to.y - head * Math.sin(angle + 0.5));
      pen.closePath();
      pen.fillStyle = MATERIALS[values.material].color;
      pen.fill();
      pen.fillText(String(Math.round(Math.hypot(speed.x, speed.y))), to.x, to.y - 10 * unit);
    }
    /** A drag sets the throw: four times the drag length per second, up to 1400 (the engine caps bodies at 6400). */
    function throwSpeed({ from, to }: { from: Point; to: Point }): Point {
      const dx = (to.x - from.x) * THROW.scale, dy = (to.y - from.y) * THROW.scale, length = Math.hypot(dx, dy);
      if (length < 40) return { x: 0, y: 0 };
      const scale = Math.min(1, THROW.max / length);
      return { x: Math.round(dx * scale), y: Math.round(dy * scale) };
    }
    /** The spot moves up until the crate does not overlap another crate or the shelf. */
    function clearSpot(at: Point, except: string): Point {
      const spot = { x: Math.max(ROOM.left, Math.min(ROOM.right, at.x)), y: Math.max(ROOM.top, Math.min(ROOM.bottom, at.y)) };
      const others = inRoomNow.filter(id => id !== except);
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(new Uint32Array(others.flatMap(id => [...pair(id)])));
      const boxes = others.map((_, row) => ({ x: floats[row * stride + BODY.position]!, y: floats[row * stride + BODY.position + 1]!, half: HALF * 1.42 }));
      boxes.push({ x: SHELF.x, y: SHELF.y, half: 0 });
      for (let tries = 0; tries < 40; tries++) {
        const blocked = boxes.find(box => box.half
          ? Math.abs(box.x - spot.x) < box.half + HALF && Math.abs(box.y - spot.y) < box.half + HALF
          : Math.abs(box.x - spot.x) < SHELF.halfWidth + HALF && Math.abs(box.y - spot.y) < SHELF.halfHeight + HALF);
        if (!blocked || spot.y <= ROOM.top) break;
        spot.y = Math.max(ROOM.top, (blocked.half ? blocked.y - blocked.half : blocked.y - SHELF.halfHeight) - HALF - 1);
      }
      return spot;
    }
    /** Takes a parked crate of the chosen material (or the oldest one in the room) and releases it at the spot. */
    function release(at: Point, velocity: Point): void {
      wakeAudio();
      const kind = values.material;
      let id = parked[kind].shift();
      if (!id) {
        id = inRoomNow.find(name => name.startsWith(`${kind}-`))!;
        inRoomNow = inRoomNow.filter(name => name !== id);
      }
      const spot = clearSpot(at, id);
      inRoomNow.push(id);
      engine.setUnifiedPhysicsPoses(pair(id), new Float32Array([spot.x, spot.y, 0, 0, 0, 0, 1]));
      engine.setUnifiedPhysicsSleeping(pair(id), false);
      engine.setUnifiedPhysicsVelocities(pair(id), new Float32Array([velocity.x, velocity.y, 0, 0, 0, 0]));
      peak = 0;
    }
    /** The first press is the gesture that lets the page play sound: unlock, load the three hits, then reconfigure. */
    function wakeAudio(): void {
      if (!values.sound || audio !== "idle") return;
      const assets = runtime.assetHost;
      if (!(assets instanceof BrowserPlatformHost)) { audio = "failed"; return; }
      audio = "loading";
      const unlocked = assets.unlockAudio();
      void (async () => {
        try {
          if (!await unlocked) throw new Error("Audio stayed locked.");
          await assets.loadAssets({ sounds: Object.fromEntries(KINDS.map(kind => [MATERIALS[kind].sound, url(`${MATERIALS[kind].sound}.wav`)])) }, undefined, { signal });
          signal.throwIfAborted();
          sounds = Object.fromEntries(KINDS.map(kind => [kind, assets.soundId(MATERIALS[kind].sound)])) as Record<Material, number>;
          audio = "ready";
          configure();
        } catch {
          if (!signal.aborted) audio = "failed";
        }
      })();
    }

    // Input: press to drop where pressed, drag and release to throw; Enter or Space drops from the top middle.
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "Enter Space");
    const world = (event: PointerEvent) => view.pointerToWorld(event);
    const endDrag = (event: PointerEvent, cancel: boolean) => {
      if (drag?.pointer !== event.pointerId) return;
      const done = drag;
      drag = undefined;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      if (!cancel) release(done.from, throwSpeed(done));
    };
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      canvas.focus({ preventScroll: true });
      const at = world(event);
      drag = { pointer: event.pointerId, from: at, to: at };
      canvas.setPointerCapture(event.pointerId);
      wakeAudio();
      event.preventDefault();
    }, { signal });
    canvas.addEventListener("pointermove", event => { if (drag?.pointer === event.pointerId) drag.to = world(event); }, { signal });
    canvas.addEventListener("pointerup", event => endDrag(event, false), { signal });
    canvas.addEventListener("pointercancel", event => endDrag(event, true), { signal });
    canvas.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) release(KEY_DROP, { x: 0, y: 0 });
    }, { signal });

    function apply(): void {
      drag = undefined;
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = documentFor(values);
        dataScene!.reapply(next);
        setup();
        last = -Infinity;
        host.showScene(next, "metal-1");
      });
    }
    owner.own(() => cancelAnimationFrame(queued));
    /** A setting goes into its scene variable and the profiles are rebuilt; the crates keep moving. */
    const retune = (name: string, value: number | boolean) => {
      dataScene.variables.set(name, value);
      configure();
      last = -Infinity;
      host.showScene(documentFor(values), "metal-1");
    };
    const material = controls.choice({ label: text.material, value: DEFAULTS.material,
      options: KINDS.map(kind => ({ value: kind, text: text.materials[kind] })),
      onChange(value) { values = { ...values, material: value as Material }; } });
    const threshold = controls.slider({ label: text.threshold, min: 100, max: 800, step: 20, value: DEFAULTS.threshold,
      onInput(value) { values = { ...values, threshold: value }; retune("impact.minImpulse", value); } });
    const cooldown = controls.slider({ label: text.cooldown, min: 0, max: 1, step: 0.05, value: DEFAULTS.cooldown, unit: "s",
      onInput(value) { values = { ...values, cooldown: value }; retune("impact.cooldownSeconds", value); } });
    const sound = controls.toggle({ label: text.sound, value: DEFAULTS.sound,
      onChange(value) { values = { ...values, sound: value }; if (value) wakeAudio(); retune("impact.sound", value); } });
    controls.hint(text.hint);
    const resetDisplay = () => {
      showMarks = true;
      host.display([{ label: text.marks, value: true, onChange: value => { showMarks = value; } }]);
    };
    resetDisplay();
    setup();
    host.showScene(documentFor(values), "metal-1");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        material.set(DEFAULTS.material); threshold.set(DEFAULTS.threshold); cooldown.set(DEFAULTS.cooldown); sound.set(DEFAULTS.sound);
        resetDisplay();
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
