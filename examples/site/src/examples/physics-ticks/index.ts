import { createFerrumRuntime, UNIFIED_PHYSICS_STATE_LAYOUT as BODY, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { physicsTicksControls as text } from "./messages";
import scene from "./scene.json";

// An air hockey table in an arcade: three pucks glide without friction while the physics runs at 10, 30 or 60 ticks a
// second. The screen draws about 60 frames a second either way. Without display interpolation every frame draws the
// pucks where the last tick left them, so at 10 Hz a puck holds still for several frames and then jumps. With it, the
// engine draws them between the last two ticks: the motion is smooth, but the picture is up to one tick behind. The
// example reads where each puck was drawn from the frame's render commands and compares it with the physics.
// Art: scripts/assets/build-example-physics-ticks.mjs (2×).

const RATES = [10, 30, 60] as const;
type Rate = typeof RATES[number];
const DEFAULTS = { rate: 60 as Rate, interpolate: false, speed: 480 };
const PUCKS = ["puck-1", "puck-2", "puck-3"] as const;
const INK = ["#ff6a74", "#4fe0d6", "#ffc24a"];
/** The playing surface inside the rails; a press outside it does nothing. */
const SURFACE = { left: 64, right: 576, top: 56, bottom: 328 };
/** The tick board's lamps in the top border: the lit one moves on by one every physics tick. */
const LAMPS = { count: 12, x: 256, gap: 12, y: 16, size: 8 };
/** Tick positions kept per puck for the overlay. */
const TRAIL = 16;
/** The numbers in the status bar cover the last second. */
const WINDOW_MS = 1000;

function documentFor(rate: Rate): SceneAuthoringDocumentSpec {
  return { ...scene, physics: { ...scene.physics, stepSeconds: 1 / rate } } as unknown as SceneAuthoringDocumentSpec;
}

interface Sample { at: number; ticks: number; still: number; moved: number; jump: number; lag: number }

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, queued = 0, last = -Infinity, showTicks = true, lamp = 0;
    let handles: Record<string, PhysicsEntityHandle> = {};
    let pairs = new Uint32Array(PUCKS.length * 2);
    /** Where each puck was after each recent tick, newest last. */
    let trails: { x: number; y: number }[][] = PUCKS.map(() => []);
    /** Where each puck was drawn last frame. */
    let drawn: ({ x: number; y: number } | undefined)[] = PUCKS.map(() => undefined);
    let samples: Sample[] = [];
    let carry: Float32Array | undefined;
    const sheet = document.createElement("canvas");
    Object.assign(sheet.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    sheet.className = "tick-marks";
    sheet.setAttribute("aria-hidden", "true");
    host.overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to mark the ticks.");
    const pen = context;
    const url = (id: string) => new URL(`examples/physics-ticks/${id}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(values.rate),
      assets: { textures: { table: url("table"), pucks: url("pucks") } },
      onFrame({ frame, rendererStats, fps }) {
        const steps = frame.physics.fixedSteps;
        lamp = (lamp + steps) % LAMPS.count;
        if (steps > 0) track();
        const view = runtime.renderer.viewportSize();
        measure(steps, frame.renderCommandBuffer, frame.cameraX - view.width / 2, frame.cameraY - view.height / 2);
        draw();
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        samples = samples.filter(sample => now - sample.at <= WINDOW_MS);
        const frames = samples.length || 1, moved = samples.reduce((sum, sample) => sum + sample.moved, 0) || 1;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.rate, value: `${values.rate} Hz` },
            { label: text.ticksPerSecond, value: samples.reduce((sum, sample) => sum + sample.ticks, 0) },
            { label: text.stillFrames, value: `${Math.round(100 * samples.reduce((sum, sample) => sum + sample.still, 0) / (frames * PUCKS.length))}%` },
            { label: text.biggestJump, value: `${Math.round(Math.max(0, ...samples.map(sample => sample.jump)))} px` },
            { label: text.drawLag, value: `${Math.round(samples.reduce((sum, sample) => sum + sample.lag, 0) / moved)} px` },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for the air hockey table.");
    const { view } = dataScene;
    const commands = engine.createRenderCommandAccessor();
    const puckTexture = engine.textureId("pucks");

    /** After each apply: new handles, the clock at the chosen rate, and the pucks back where they were, if they were. */
    function setup(): void {
      handles = dataScene!.result.entityHandles;
      pairs = new Uint32Array(PUCKS.flatMap(id => [handles[id]!.entityId, handles[id]!.entityGeneration]));
      engine.configureFixedTimestep({ enabled: true, stepSeconds: 1 / values.rate, interpolate: values.interpolate });
      if (carry) {
        const poses = new Float32Array(PUCKS.length * 7), velocities = new Float32Array(PUCKS.length * 6);
        PUCKS.forEach((_, row) => {
          poses.set([carry![row * 4]!, carry![row * 4 + 1]!, 0, 0, 0, 0, 1], row * 7);
          velocities.set([carry![row * 4 + 2]!, carry![row * 4 + 3]!, 0, 0, 0, 0], row * 6);
        });
        engine.setUnifiedPhysicsPoses(pairs, poses);
        engine.setUnifiedPhysicsVelocities(pairs, velocities);
        carry = undefined;
      }
      trails = PUCKS.map(() => []);
      drawn = PUCKS.map(() => undefined);
      samples = [];
    }
    /** Every puck's position and velocity, four numbers a puck. */
    function states(): Float32Array {
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(pairs);
      const out = new Float32Array(PUCKS.length * 4);
      PUCKS.forEach((_, row) => out.set([
        floats[row * stride + BODY.position]!, floats[row * stride + BODY.position + 1]!,
        floats[row * stride + BODY.linearVelocity]!, floats[row * stride + BODY.linearVelocity + 1]!,
      ], row * 4));
      return out;
    }
    /**
     * After a frame that ran ticks: the pucks' new positions join their trails, and the table keeps every puck at the
     * chosen speed, so that the numbers compare between rates.
     */
    function track(): void {
      const now = states(), velocities = new Float32Array(PUCKS.length * 6);
      let changed = false;
      PUCKS.forEach((_, row) => {
        const trail = trails[row]!;
        trail.push({ x: now[row * 4]!, y: now[row * 4 + 1]! });
        if (trail.length > TRAIL) trail.shift();
        const vx = now[row * 4 + 2]!, vy = now[row * 4 + 3]!, speed = Math.hypot(vx, vy);
        const scale = speed > 1 ? values.speed / speed : 0;
        if (Math.abs(scale - 1) > 0.01) changed = true;
        velocities.set(scale ? [vx * scale, vy * scale, 0, 0, 0, 0] : [values.speed, 0, 0, 0, 0, 0], row * 6);
      });
      if (changed) engine.setUnifiedPhysicsVelocities(pairs, velocities);
    }
    /** Where this frame drew each puck, how far that is from the last frame's spot and from the newest tick. */
    function measure(steps: number, buffer: Parameters<typeof commands.bind>[0], left: number, top: number): void {
      const now: ({ x: number; y: number } | undefined)[] = PUCKS.map(() => undefined);
      commands.bind(buffer);
      for (let index = 0; index < buffer.commandCount; index++) {
        commands.select(index);
        if (commands.textureId !== puckTexture) continue;
        const row = Math.round(commands.u0 * PUCKS.length);
        now[row] = { x: left + commands.x + commands.width / 2, y: top + commands.y + commands.height / 2 };
      }
      const sample: Sample = { at: performance.now(), ticks: steps, still: 0, moved: 0, jump: 0, lag: 0 };
      now.forEach((at, row) => {
        const before = drawn[row], tick = trails[row]!.at(-1);
        if (!at || !before) return;
        const jump = Math.hypot(at.x - before.x, at.y - before.y);
        if (jump < 0.05) sample.still++;
        sample.jump = Math.max(sample.jump, jump);
        if (tick) { sample.lag += Math.hypot(at.x - tick.x, at.y - tick.y); sample.moved++; }
      });
      drawn = now;
      samples.push(sample);
    }
    /** The tick board's lit lamp, and a dot for each puck's recent ticks with a ring around the newest. */
    function draw(): void {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      if (sheet.width !== canvas.width) sheet.width = canvas.width;
      if (sheet.height !== canvas.height) sheet.height = canvas.height;
      pen.setTransform(sheet.width / width, 0, 0, sheet.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      const snapshot = view.snapshot();
      const screen = (point: { x: number; y: number }) => view.worldToScreen(point, snapshot);
      const unit = (screen({ x: 100, y: 0 }).x - screen({ x: 0, y: 0 }).x) / 100;
      const bulb = screen({ x: LAMPS.x + lamp * LAMPS.gap, y: LAMPS.y });
      pen.fillStyle = "#ffb43a";
      pen.shadowColor = "#ff8a1a"; pen.shadowBlur = 8 * unit;
      pen.fillRect(bulb.x - LAMPS.size / 2 * unit, bulb.y - LAMPS.size / 2 * unit, LAMPS.size * unit, LAMPS.size * unit);
      pen.shadowBlur = 0;
      if (!showTicks) return;
      trails.forEach((trail, row) => {
        pen.fillStyle = INK[row]!; pen.strokeStyle = INK[row]!;
        trail.forEach((tick, index) => {
          const at = screen(tick), newest = index === trail.length - 1;
          pen.globalAlpha = newest ? 1 : 0.3 + 0.6 * index / TRAIL;
          pen.beginPath();
          if (newest) { pen.lineWidth = 2.5 * unit; pen.arc(at.x, at.y, 21 * unit, 0, Math.PI * 2); pen.stroke(); }
          else { pen.arc(at.x, at.y, 2.5 * unit, 0, Math.PI * 2); pen.fill(); }
        });
      });
      pen.globalAlpha = 1;
    }

    // Input: pressing the table sends the nearest puck toward the press at the chosen speed.
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      event.preventDefault();
      const at = view.pointerToWorld(event);
      if (at.x < SURFACE.left || at.x > SURFACE.right || at.y < SURFACE.top || at.y > SURFACE.bottom) return;
      const now = states();
      let nearest = 0;
      PUCKS.forEach((_, row) => {
        const distance = Math.hypot(now[row * 4]! - at.x, now[row * 4 + 1]! - at.y);
        if (distance < Math.hypot(now[nearest * 4]! - at.x, now[nearest * 4 + 1]! - at.y)) nearest = row;
      });
      const dx = at.x - now[nearest * 4]!, dy = at.y - now[nearest * 4 + 1]!, length = Math.hypot(dx, dy);
      if (length < 1) return;
      const velocities = new Float32Array(PUCKS.length * 6);
      PUCKS.forEach((_, row) => velocities.set(row === nearest
        ? [dx / length * values.speed, dy / length * values.speed, 0, 0, 0, 0]
        : [now[row * 4 + 2]!, now[row * 4 + 3]!, 0, 0, 0, 0], row * 6));
      engine.setUnifiedPhysicsVelocities(pairs, velocities);
      host.event({ kind: text.hit, detail: PUCKS[nearest]!, tone: "info" });
    }, { signal });

    /** A new rate rebuilds the scene with its step; the pucks carry on from where they were. */
    function apply(keep: boolean): void {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        carry = keep ? states() : undefined;
        const document = documentFor(values.rate);
        dataScene!.reapply(document);
        setup();
        last = -Infinity;
        host.showScene(document, "puck-1");
      });
    }
    owner.own(() => cancelAnimationFrame(queued));
    const rate = controls.choice({ label: text.rateChoice, value: String(DEFAULTS.rate),
      options: RATES.map(hz => ({ value: String(hz), text: { ko: `${hz} Hz`, en: `${hz} Hz` } })),
      onChange(value) {
        const before = values.rate;
        values = { ...values, rate: Number(value) as Rate };
        if (before === values.rate) return;
        host.event({ kind: text.rateChanged, detail: `${before} Hz → ${values.rate} Hz`, tone: "info" });
        apply(true);
      } });
    const interpolate = controls.toggle({ label: text.interpolate, value: DEFAULTS.interpolate,
      onChange(value) {
        values = { ...values, interpolate: value };
        engine.configureFixedTimestep({ enabled: true, stepSeconds: 1 / values.rate, interpolate: value });
        samples = [];
        host.event({ kind: text.interpolationChanged, detail: value ? text.on : text.off, tone: value ? "enter" : "exit" });
      } });
    const speed = controls.slider({ label: text.speed, min: 160, max: 800, step: 40, value: DEFAULTS.speed,
      onInput(value) { values = { ...values, speed: value }; samples = []; } });
    controls.hint(text.hint);
    const resetDisplay = () => {
      showTicks = true;
      host.display([{ label: text.showTicks, value: true, onChange: value => { showTicks = value; } }]);
    };
    resetDisplay();
    setup();
    host.showScene(documentFor(values.rate), "puck-1");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        rate.set(String(DEFAULTS.rate)); interpolate.set(DEFAULTS.interpolate); speed.set(DEFAULTS.speed);
        resetDisplay();
        apply(false);
      },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
