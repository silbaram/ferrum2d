import {
  createFerrumRuntime, UNIFIED_PHYSICS_STATE_LAYOUT as BODY, type PhysicsEntityHandle, type RuntimeCheckpoint,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import type { LocalizedText } from "../../locale";
import { rewindControls as text } from "./messages";
import scene from "./scene.json";

// A domino run on a science museum stand: a steel ball rolls down a ramp into a row of dominoes, the last one knocks a
// glass ball off the shelf, and that ball rolls down a second ramp into the last row, whose final domino falls on a
// desk bell. The first eight seconds after a reset are the record: the example keeps every body's pose at each tick and
// a runtime checkpoint every half second. Rewinding restores a checkpoint, and as the run plays again the example
// compares every pose with the record bit for bit. The physics is deterministic, so they match until something the
// record does not have, a push, changes the run. Art: scripts/assets/build-example-rewind.mjs (2×).

const TICKS_PER_SECOND = Math.round(1 / scene.physics.stepSeconds);
/** The record covers this many ticks after a reset. */
const RECORD_TICKS = 8 * TICKS_PER_SECOND;
/** A checkpoint every this many ticks while the run follows the record. */
const CHECKPOINT_TICKS = TICKS_PER_SECOND / 2;
interface Instance { id: string; props: { components: { body?: { kind: string; collider: { shape: { type: string; radius?: number; halfExtents?: number[] } } } } } }
const instances = scene.sceneComposition.fragments.main.instances as unknown as Instance[];
const BODIES = instances.filter(item => item.props.components.body?.kind === "dynamic").map(item => {
  const { shape } = item.props.components.body!.collider;
  return { id: item.id, radius: shape.radius, half: shape.halfExtents };
});
const LAST = "domino-12";
/** The last domino counts as fallen on the bell past this angle. */
const FALLEN = 1;
/** Four numbers a body: x, y and the two quaternion parts that turn it in the plane. */
const POSE = 4;
/** The timeline on the replay screen, in world units. */
const TIMELINE = { left: 244, right: 596, y: 28, height: 10 };
const BELL = { x: 610, y: 330 };

const seconds = (tick: number) => (tick / TICKS_PER_SECOND).toFixed(2);
const time = (tick: number): LocalizedText => ({ ko: `${seconds(tick)}초`, en: `${seconds(tick)} s` });

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let queued = 0, last = -Infinity, paused = false, showOutlines = true, dragged = -Infinity, ringUntil = 0;
    let handles: Record<string, PhysicsEntityHandle> = {};
    let pairs = new Uint32Array(BODIES.length * 2);
    /** Ticks since the reset. A rewind sets it back to the checkpoint's tick. */
    let tick = 0;
    /** The record: every body's pose at each tick the first run reached, up to RECORD_TICKS. */
    let record = new Map<number, Float32Array>();
    let recordEnd = 0;
    let checkpoints: { tick: number; checkpoint: RuntimeCheckpoint }[] = [];
    let captureDue = false;
    /** True while the run follows the record: after a reset or a rewind, until a push. */
    let onRecord = true;
    /** Since the last rewind: the ticks that matched the record, and the first that did not. */
    let compare: { from: number; matched: number; diverged?: number; done: boolean } | undefined;
    let pushes: number[] = [];
    let bellAt: number | undefined, recordBell: number | undefined;
    const sheet = document.createElement("canvas");
    Object.assign(sheet.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    sheet.className = "rewind-marks";
    sheet.setAttribute("aria-hidden", "true");
    host.overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the timeline.");
    const pen = context;
    const url = (id: string) => new URL(`examples/rewind/${id}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: scene as unknown as SceneAuthoringDocumentSpec,
      assets: { textures: { room: url("room"), dominoes: url("dominoes"), balls: url("balls") } },
      onFrame({ frame, rendererStats, fps }) {
        const steps = frame.physics.fixedSteps;
        if (steps > 0) advance(steps);
        draw();
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        if (now - dragged > 600) slider.set(Math.min(RECORD_TICKS, Math.floor(tick / CHECKPOINT_TICKS) * CHECKPOINT_TICKS) / TICKS_PER_SECOND);
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.time, value: time(tick) },
            { label: text.checkpoints, value: checkpoints.length },
            { label: text.recordLength, value: time(recordEnd) },
            { label: text.compare, value: comparison() },
            { label: text.bell, value: bellAt === undefined ? text.notYet : time(bellAt) },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    owner.own(() => { for (const entry of checkpoints) entry.checkpoint.dispose(); });
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for the domino run.");
    const { view } = dataScene;

    function comparison(): LocalizedText {
      if (compare?.diverged !== undefined) return { ko: `다름 ${seconds(compare.diverged)}초부터`, en: `differs from ${seconds(compare.diverged)} s` };
      if (compare) return { ko: `일치 ${compare.matched}틱`, en: `${compare.matched} ticks match` };
      if (!onRecord) return text.offRecord;
      return tick > RECORD_TICKS ? text.recordDone : text.recording;
    }
    /** Every body's pose, four numbers a body. */
    function poses(): Float32Array {
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(pairs);
      const out = new Float32Array(BODIES.length * POSE);
      BODIES.forEach((_, row) => out.set([
        floats[row * stride + BODY.position]!, floats[row * stride + BODY.position + 1]!,
        floats[row * stride + BODY.rotation + 2]!, floats[row * stride + BODY.rotation + 3]!,
      ], row * POSE));
      return out;
    }
    const same = (a: Float32Array, b: Float32Array) => a.every((value, index) => Object.is(value, b[index]));
    const angleOf = (pose: Float32Array, row: number) => 2 * Math.atan2(pose[row * POSE + 2]!, pose[row * POSE + 3]!);

    /**
     * After a frame that ran ticks: check the poses against the record since the last rewind, extend the record while
     * the run follows it, ask for a checkpoint, and listen for the bell.
     */
    function advance(steps: number): void {
      tick += steps;
      const now = poses();
      if (compare && !compare.done && compare.diverged === undefined) {
        const before = tick <= recordEnd ? record.get(tick) : undefined;
        if (before && same(now, before)) compare.matched++;
        else if (before) {
          compare.diverged = tick; onRecord = false;
          host.event({ kind: text.diverged, detail: time(tick), tone: "exit" });
        }
        if (compare.diverged === undefined && tick >= recordEnd) {
          compare.done = true;
          const from = seconds(compare.from), to = seconds(recordEnd), ticks = compare.matched;
          host.event({ kind: text.matched, detail: { ko: `${from} → ${to}초 · ${ticks}틱`, en: `${from} → ${to} s · ${ticks} ticks` }, tone: "enter" });
        }
      }
      if (onRecord && tick > recordEnd && tick <= RECORD_TICKS) {
        record.set(tick, now);
        recordEnd = tick;
        if (tick >= (checkpoints.at(-1)?.tick ?? 0) + CHECKPOINT_TICKS) captureDue = true;
      }
      if (bellAt === undefined && Math.abs(angleOf(now, BODIES.findIndex(body => body.id === LAST))) > FALLEN) {
        bellAt = tick;
        if (onRecord && recordBell === undefined) recordBell = tick;
        ringUntil = performance.now() + 700;
        host.event({ kind: text.rang, detail: time(tick), tone: "info" });
      }
      if (captureDue) { captureDue = false; queueMicrotask(capture); }
    }
    /** Checkpoints need the loop stopped: pause, take one, and go on (the loop skips a frame). */
    function capture(): void {
      if (signal.aborted) return;
      runtime.pause();
      try { checkpoints.push({ tick, checkpoint: engine.captureRuntimeCheckpoint() }); }
      finally { runtime.resume(); }
    }
    /** Back to the last checkpoint at or before a tick; the run then follows the record again. */
    function rewind(target: number): void {
      const entry = [...checkpoints].reverse().find(item => item.tick <= Math.max(0, target)) ?? checkpoints[0]!;
      const from = tick;
      runtime.pause();
      try {
        engine.restoreRuntimeCheckpoint(entry.checkpoint);
        if (paused) dataScene!.pause();
      } finally { runtime.resume(); }
      tick = entry.tick; onRecord = true; captureDue = false;
      compare = { from: tick, matched: 0, done: tick >= recordEnd };
      pushes = pushes.filter(at => at <= tick);
      if (bellAt !== undefined && bellAt > tick) bellAt = undefined;
      host.event({ kind: text.rewound, detail: { ko: `${seconds(from)} → ${seconds(tick)}초`, en: `${seconds(from)} → ${seconds(tick)} s` }, tone: "info" });
    }
    /** A push the record does not have: the body under the press starts toppling to the right. */
    function push(at: { x: number; y: number }): void {
      const now = poses();
      let nearest = -1, best = 26;
      BODIES.forEach((_, row) => {
        const distance = Math.hypot(now[row * POSE]! - at.x, now[row * POSE + 1]! - at.y);
        if (distance < best) { best = distance; nearest = row; }
      });
      if (nearest < 0) return;
      const id = BODIES[nearest]!.id, pair = new Uint32Array([handles[id]!.entityId, handles[id]!.entityGeneration]);
      engine.setUnifiedPhysicsSleeping(pair, false);
      engine.setUnifiedPhysicsVelocities(pair, new Float32Array(BODIES[nearest]!.radius ? [160, -60, 0, 0, 0, 0] : [60, 0, 0, 0, 0, 5]));
      pushes.push(tick); onRecord = false; compare = undefined;
      host.event({ kind: text.pushed, detail: { ko: `${id} · ${seconds(tick)}초`, en: `${id} · ${seconds(tick)} s` }, tone: "info" });
    }

    /** The timeline on the replay screen, the bell's flash, and the record's poses as outlines. */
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
      const at = (ticks: number) => screen({ x: TIMELINE.left + (TIMELINE.right - TIMELINE.left) * Math.min(ticks, RECORD_TICKS) / RECORD_TICKS, y: TIMELINE.y });
      const bar = (from: number, to: number, color: string, size: number) => {
        const a = at(from), b = at(to);
        pen.fillStyle = color;
        pen.fillRect(a.x, a.y - size / 2 * unit, Math.max(1, b.x - a.x), size * unit);
      };
      bar(0, RECORD_TICKS, "#1f3238", TIMELINE.height);
      bar(0, recordEnd, "#2f6f78", TIMELINE.height);
      if (compare) bar(compare.from, compare.diverged ?? Math.min(tick, RECORD_TICKS), "#5fd08a", TIMELINE.height * 0.5);
      pen.fillStyle = "#cfe8ec";
      for (const entry of checkpoints) { const mark = at(entry.tick); pen.fillRect(mark.x - 0.5 * unit, mark.y - 7 * unit, unit, 3 * unit); }
      const marks: [number | undefined, string][] = [[recordBell, "#f0c040"], [compare?.diverged, "#ff5a5a"], ...pushes.map(push => [push, "#ff9a3a"] as [number, string])];
      for (const [mark, color] of marks) {
        if (mark === undefined) continue;
        const point = at(mark);
        pen.fillStyle = color;
        pen.beginPath(); pen.moveTo(point.x, point.y + 4 * unit); pen.lineTo(point.x - 3 * unit, point.y + 9 * unit); pen.lineTo(point.x + 3 * unit, point.y + 9 * unit); pen.fill();
      }
      const cursor = at(tick);
      pen.fillStyle = "#ffffff";
      pen.fillRect(cursor.x - unit, cursor.y - 8 * unit, 2 * unit, 16 * unit);
      if (performance.now() < ringUntil) {
        const bell = screen(BELL);
        pen.strokeStyle = "rgba(255, 220, 120, 0.85)"; pen.lineWidth = 2 * unit;
        for (const radius of [12, 20]) { pen.beginPath(); pen.arc(bell.x, bell.y, radius * unit, Math.PI * 1.1, Math.PI * 1.9); pen.stroke(); }
      }
      if (!showOutlines) return;
      // A frame can run two ticks, so the record may skip the current one; take the latest recorded tick.
      let pose: Float32Array | undefined;
      for (let back = tick; !pose && back >= Math.max(0, tick - 4); back--) pose = record.get(back);
      if (!pose || tick > recordEnd) return;
      pen.strokeStyle = "rgba(255, 255, 255, 0.75)"; pen.lineWidth = 1.2 * unit;
      BODIES.forEach((body, row) => {
        const centre = screen({ x: pose[row * POSE]!, y: pose[row * POSE + 1]! });
        pen.beginPath();
        if (body.radius) pen.arc(centre.x, centre.y, body.radius * unit, 0, Math.PI * 2);
        else {
          const angle = angleOf(pose, row), [hx, hy] = body.half!;
          const corners = [[-hx!, -hy!], [hx!, -hy!], [hx!, hy!], [-hx!, hy!]].map(([x, y]) => ({
            x: centre.x + (x! * Math.cos(angle) - y! * Math.sin(angle)) * unit,
            y: centre.y + (x! * Math.sin(angle) + y! * Math.cos(angle)) * unit,
          }));
          corners.forEach((corner, index) => index ? pen.lineTo(corner.x, corner.y) : pen.moveTo(corner.x, corner.y));
          pen.closePath();
        }
        pen.stroke();
      });
    }

    /** After each apply: new handles, a fresh record, and the first checkpoint at tick 0. */
    function setup(): void {
      handles = dataScene!.result.entityHandles;
      pairs = new Uint32Array(BODIES.flatMap(body => [handles[body.id]!.entityId, handles[body.id]!.entityGeneration]));
      for (const entry of checkpoints) entry.checkpoint.dispose();
      tick = 0; onRecord = true; compare = undefined; pushes = []; bellAt = undefined; recordBell = undefined; captureDue = false;
      record = new Map([[0, poses()]]); recordEnd = 0;
      checkpoints = [{ tick: 0, checkpoint: engine.captureRuntimeCheckpoint() }];
    }

    // Input: pressing a domino or a ball pushes it; with the view focused, the left arrow rewinds one second.
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "ArrowLeft");
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      event.preventDefault();
      push(view.pointerToWorld(event));
    }, { signal });
    canvas.addEventListener("keydown", event => {
      if (event.key !== "ArrowLeft") return;
      event.preventDefault();
      rewind(tick - TICKS_PER_SECOND);
    }, { signal });

    function apply(): void {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        runtime.pause();
        try {
          dataScene!.reapply(scene as unknown as SceneAuthoringDocumentSpec);
          setup();
          if (paused) dataScene!.pause();
        } finally { runtime.resume(); }
        last = -Infinity;
        host.showScene(scene, "domino-1");
      });
    }
    owner.own(() => cancelAnimationFrame(queued));
    const slider = controls.slider({ label: text.rewindTo, min: 0, max: RECORD_TICKS / TICKS_PER_SECOND, step: 0.5, value: 0, unit: "s",
      onInput(value) { dragged = performance.now(); rewind(Math.round(value * TICKS_PER_SECOND)); } });
    controls.hint(text.hint);
    const resetDisplay = () => {
      showOutlines = true;
      host.display([{ label: text.showOutlines, value: true, onChange: value => { showOutlines = value; } }]);
    };
    resetDisplay();
    setup();
    host.showScene(scene, "domino-1");
    runtime.start();
    return {
      setPaused(next) {
        paused = next;
        if (paused) dataScene.pause(); else dataScene.resume();
      },
      reset() {
        slider.set(0); dragged = -Infinity;
        resetDisplay();
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
