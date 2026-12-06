import {
  createFerrumRuntime, UNIFIED_PHYSICS_STATE_LAYOUT as BODY, type PhysicsEntityHandle, type UnifiedPhysicsCollider,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import type { LocalizedText } from "../../locale";
import { collisionFiltersControls as text } from "./messages";
import scene from "./scene.json";

// A marble sorter in a glass workshop: marbles roll along a shelf with three glass gates, and each gate lets only its own
// color through to the jar below. Every marble's collider has a category bit for its color, and each gate's mask leaves
// out the bit of the color it lets through. The example changes these bits at run time with updateUnifiedPhysicsCollider.
// Art: scripts/assets/build-example-collision-filters.mjs (2×).

const KINDS = ["red", "blue", "yellow", "green", "ghost"] as const;
type Kind = typeof KINDS[number];
type GateColor = Exclude<Kind, "ghost">;
const COLORS: readonly GateColor[] = ["red", "blue", "yellow", "green"];
/** Category bits of the marbles; the ghost has none, so nothing can collide with it. */
const CATEGORY: Record<Kind, number> = { red: 1, blue: 2, yellow: 4, green: 8, ghost: 0 };
const MARBLES = 1 | 2 | 4 | 8;
const GATE = 16;
const FRAME = 32;
const INK: Record<GateColor, string> = { red: "#e0453f", blue: "#3f86e0", yellow: "#f0c030", green: "#3fbf5c" };
const CHOICES = ["mixed", ...KINDS] as const;
type Choice = typeof CHOICES[number];
const DEFAULTS = { choice: "mixed" as Choice, feed: true, bump: true };
/** One marble every this many physics ticks while the feed is on. */
const FEED_TICKS = 42;
const HOPPER = { x: 56, y: 104, speed: 168 };
const GATES = [{ id: "gate-1", x: 178 }, { id: "gate-2", x: 298 }, { id: "gate-3", x: 418 }] as const;
const GATE_START: readonly GateColor[] = ["red", "blue", "yellow"];
const SHELF_Y = 116;
/** Jars by their inside, and the color each was made for. A marble counts once its center is below the jar's rim. */
const JARS = [
  { id: "red", left: 144, right: 228, color: "red" },
  { id: "blue", left: 264, right: 348, color: "blue" },
  { id: "yellow", left: 384, right: 468, color: "yellow" },
  { id: "end", left: 518, right: 610, color: "green" },
] as const;
type JarId = typeof JARS[number]["id"];
const RIM = 196;
const ROOM = { left: 24, right: 616, top: 24, bottom: 330 };
const MARBLE: UnifiedPhysicsCollider = { shape: { type: "sphere", radius: 8 }, friction: 0.3, restitution: 0.25, density: 0.002 };
const GATE_BODY: UnifiedPhysicsCollider = { shape: { type: "box", halfExtents: [28, 4, 8] }, friction: 0.4, restitution: 0.2, category: GATE };
const SETTINGS = { kind: "dynamic", gravityScale: 1, linearDamping: 0, angularDamping: 0, canSleep: true, ccd: false, lockRotation: false } as const;

interface Instance { id: string; props: { components: { body?: { kind: string } } } }
const instances = scene.sceneComposition.fragments.main.instances as unknown as Instance[];
const POOL = instances.filter(item => item.props.components.body?.kind === "dynamic").map(item => item.id);

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, queued = 0, last = -Infinity, showMasks = true;
    let handles: Record<string, PhysicsEntityHandle> = {};
    let gates: GateColor[] = [...GATE_START];
    /** Marbles in play, oldest first, with their kind and the jar they last sat in. */
    let live: { id: string; kind: Kind; jar?: JarId }[] = [];
    let ticks = 0, mixed = 0, ghostsOut = 0;
    let tally: Record<JarId, number> = { red: 0, blue: 0, yellow: 0, end: 0 }, wrong = 0;
    const sheet = document.createElement("canvas");
    Object.assign(sheet.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    sheet.className = "mask-marks";
    sheet.setAttribute("aria-hidden", "true");
    host.overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the gate masks.");
    const pen = context;
    const url = (file: string) => new URL(`examples/collision-filters/${file}`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: scene as unknown as SceneAuthoringDocumentSpec,
      assets: { textures: Object.fromEntries(["room", "gates", "marbles"].map(id => [id, url(`${id}.png`)])) },
      onFrame({ frame, rendererStats, fps }) {
        feed(frame.physics.fixedSteps);
        sort();
        draw();
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.next, value: text.kinds[nextKind(false)] },
            ...JARS.map(jar => ({ label: text.jars[jar.id], value: tally[jar.id] })),
            { label: text.wrong, value: wrong },
            { label: text.ghostsOut, value: ghostsOut },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for the marble sorter.");
    const { view } = dataScene;
    const pair = (...ids: string[]) => new Uint32Array(ids.flatMap(id => [handles[id]!.entityId, handles[id]!.entityGeneration]));
    const colliderOf = (id: string) => {
      const [collider] = engine.queryUnifiedPhysicsColliders(handles[id]!);
      if (!collider) throw new Error(`${id} has no collider.`);
      return collider;
    };
    const marbleMask = (kind: Kind) => kind === "ghost" ? 0 : (values.bump ? MARBLES : 0) | GATE | FRAME;

    /** After each apply: new handles, the gates in their first colors, and every marble waiting outside. */
    function setup(): void {
      handles = dataScene!.result.entityHandles;
      gates = [...GATE_START];
      GATES.forEach((_, index) => paintGate(index));
      live = [];
      POOL.forEach((id, index) => park(id, index));
      ticks = 0; mixed = 0; ghostsOut = 0;
      tally = { red: 0, blue: 0, yellow: 0, end: 0 }; wrong = 0;
    }
    /** A gate collides with every marble except its own color: its mask leaves that one bit out. */
    function paintGate(index: number): void {
      const { id } = GATES[index]!, color = gates[index]!;
      engine.updateUnifiedPhysicsCollider(handles[id]!, colliderOf(id), { ...GATE_BODY, mask: MARBLES & ~CATEGORY[color] });
      engine.updateDataSceneSpriteAnimations([{ entity: handles[id]!, clip: COLORS.indexOf(color) }]);
    }
    function park(id: string, index: number): void {
      engine.setUnifiedPhysicsBodyOptions(handles[id]!, { ...SETTINGS, enabled: false });
      engine.setUnifiedPhysicsPoses(pair(id), new Float32Array([-40 - (index % 12) * 20, -60 - Math.floor(index / 12) * 20, 0, 0, 0, 0, 1]));
      engine.setUnifiedPhysicsVelocities(pair(id), new Float32Array(6));
    }
    /** The kind the next marble takes; the mixed feed goes round the four colors. */
    function nextKind(advance: boolean): Kind {
      if (values.choice !== "mixed") return values.choice;
      const kind = COLORS[mixed % COLORS.length]!;
      if (advance) mixed++;
      return kind;
    }
    /** Takes a waiting marble, or the oldest one in play, gives it a kind, and lets it go at a spot. */
    function release(at: { x: number; y: number }, speed: number): void {
      const kind = nextKind(true);
      const waiting = POOL.find(id => !live.some(marble => marble.id === id));
      const id = waiting ?? live[0]!.id;
      live = live.filter(marble => marble.id !== id);
      engine.setUnifiedPhysicsBodyOptions(handles[id]!, { ...SETTINGS, enabled: true });
      engine.updateUnifiedPhysicsCollider(handles[id]!, colliderOf(id), { ...MARBLE, category: CATEGORY[kind], mask: marbleMask(kind) });
      engine.updateDataSceneSpriteAnimations([{ entity: handles[id]!, clip: KINDS.indexOf(kind) }]);
      engine.setUnifiedPhysicsPoses(pair(id), new Float32Array([at.x, at.y, 0, 0, 0, 0, 1]));
      engine.setUnifiedPhysicsVelocities(pair(id), new Float32Array([speed, 0, 0, 0, 0, 0]));
      live.push({ id, kind });
      // A marble taken from a jar leaves the ones that rested on it asleep in the air.
      if (!waiting) wake();
    }
    function feed(steps: number): void {
      if (!values.feed) { ticks = 0; return; }
      ticks += steps;
      while (ticks >= FEED_TICKS) { ticks -= FEED_TICKS; release(HOPPER, HOPPER.speed); }
    }
    const wake = () => { if (live.length) engine.setUnifiedPhysicsSleeping(pair(...live.map(marble => marble.id)), false); };
    /** Which jar each marble sits in, the ghosts that fell out of the room, and a line for every new arrival. */
    function sort(): void {
      tally = { red: 0, blue: 0, yellow: 0, end: 0 }; wrong = 0;
      if (!live.length) return;
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(pair(...live.map(marble => marble.id)));
      const gone: string[] = [];
      live.forEach((marble, row) => {
        const x = floats[row * stride + BODY.position]!, y = floats[row * stride + BODY.position + 1]!;
        if (y > 420) { gone.push(marble.id); return; }
        // A ghost only passes through a jar on its way out of the room.
        const jar = y > RIM && marble.kind !== "ghost" ? JARS.find(item => x >= item.left && x <= item.right) : undefined;
        if (!jar) return;
        tally[jar.id]++;
        if (jar.color !== marble.kind) wrong++;
        if (marble.jar !== jar.id) {
          marble.jar = jar.id;
          host.event({ kind: text.arrived, detail: both(text.kinds[marble.kind], text.jars[jar.id], " → "), tone: jar.color === marble.kind ? "enter" : "info" });
        }
      });
      for (const id of gone) {
        const marble = live.find(item => item.id === id)!;
        live = live.filter(item => item.id !== id);
        park(id, POOL.indexOf(id));
        if (marble.kind === "ghost") {
          ghostsOut++;
          host.event({ kind: text.escaped, detail: id, tone: "exit" });
        }
      }
    }
    const both = (a: LocalizedText, b: LocalizedText, joint: string): LocalizedText => ({ ko: a.ko + joint + b.ko, en: a.en + joint + b.en });
    /** Under each gate, the four marble colors: a solid dot is a bit in the gate's mask (blocked), a ring is let through. */
    function draw(): void {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      if (sheet.width !== canvas.width) sheet.width = canvas.width;
      if (sheet.height !== canvas.height) sheet.height = canvas.height;
      pen.setTransform(sheet.width / width, 0, 0, sheet.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      if (!showMasks) return;
      const snapshot = view.snapshot();
      const screen = (point: { x: number; y: number }) => view.worldToScreen(point, snapshot);
      const unit = (screen({ x: 100, y: 0 }).x - screen({ x: 0, y: 0 }).x) / 100;
      GATES.forEach((gate, index) => {
        const mask = MARBLES & ~CATEGORY[gates[index]!];
        const plate = screen({ x: gate.x - 25, y: SHELF_Y + 12 });
        pen.fillStyle = "rgba(17, 22, 27, 0.72)";
        pen.beginPath(); pen.roundRect(plate.x, plate.y, 50 * unit, 14 * unit, 4 * unit); pen.fill();
        COLORS.forEach((color, slot) => {
          const at = screen({ x: gate.x - 18 + slot * 12, y: SHELF_Y + 19 });
          pen.beginPath(); pen.arc(at.x, at.y, 4 * unit, 0, Math.PI * 2);
          if (mask & CATEGORY[color]) { pen.fillStyle = INK[color]; pen.fill(); }
          else { pen.strokeStyle = INK[color]; pen.lineWidth = 1.6 * unit; pen.stroke(); }
        });
      });
    }
    const gateAt = (at: { x: number; y: number }) => GATES.findIndex(gate => Math.abs(at.x - gate.x) <= 30 && Math.abs(at.y - SHELF_Y) <= 14);
    /** The next color in turn, so pressing a gate goes red, blue, yellow, green and round again. */
    function turnGate(index: number): void {
      gates[index] = COLORS[(COLORS.indexOf(gates[index]!) + 1) % COLORS.length]!;
      paintGate(index);
      wake();
      host.event({ kind: text.turned, detail: both({ ko: GATES[index]!.id, en: GATES[index]!.id }, text.choices[gates[index]!], " · "), tone: "info" });
    }

    // Input: press a gate to change the color it lets through, press anywhere else to drop a marble there; Enter or
    // Space lets one roll from the funnel.
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "Enter Space");
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      event.preventDefault();
      const at = view.pointerToWorld(event), gate = gateAt(at);
      if (gate >= 0) turnGate(gate);
      else release({ x: Math.max(ROOM.left, Math.min(ROOM.right, at.x)), y: Math.max(ROOM.top, Math.min(ROOM.bottom, at.y)) }, 0);
    }, { signal });
    canvas.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) release(HOPPER, HOPPER.speed);
    }, { signal });

    function apply(): void {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        dataScene!.reapply(scene as unknown as SceneAuthoringDocumentSpec);
        setup();
        last = -Infinity;
        host.showScene(scene, "gate-1");
      });
    }
    owner.own(() => cancelAnimationFrame(queued));
    const choice = controls.choice({ label: text.choice, value: DEFAULTS.choice,
      options: CHOICES.map(name => ({ value: name, text: text.choices[name] })),
      onChange(value) { values = { ...values, choice: value as Choice }; } });
    const feedToggle = controls.toggle({ label: text.feed, value: DEFAULTS.feed,
      onChange(value) { values = { ...values, feed: value }; } });
    const bump = controls.toggle({ label: text.bump, value: DEFAULTS.bump,
      onChange(value) {
        values = { ...values, bump: value };
        // Every marble in play changes its mask at once; sleeping ones are woken to fall through each other.
        for (const marble of live) {
          engine.updateUnifiedPhysicsCollider(handles[marble.id]!, colliderOf(marble.id),
            { ...MARBLE, category: CATEGORY[marble.kind], mask: marbleMask(marble.kind) });
        }
        wake();
      } });
    controls.hint(text.hint);
    const resetDisplay = () => {
      showMasks = true;
      host.display([{ label: text.showMasks, value: true, onChange: value => { showMasks = value; } }]);
    };
    resetDisplay();
    setup();
    host.showScene(scene, "gate-1");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        choice.set(DEFAULTS.choice); feedToggle.set(DEFAULTS.feed); bump.set(DEFAULTS.bump);
        resetDisplay();
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
