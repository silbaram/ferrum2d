import { createFerrumRuntime, UNIFIED_PHYSICS_STATE_LAYOUT as STATE } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, onCanvasActivate, type ExampleHost, type ExampleSession } from "../../example";
import { rigidBodiesControls as text } from "./messages";
import scene from "./scene.json";

// Rigid bodies in a test hall: two lanes launch the object each lane picks with the same impulse. Each object is a
// material (shape, restitution, friction, density); an L-shaped beam made of two boxes (a compound collider) stands in
// its way, and a wedge (a convex hull) at the far end turns it back. Bodies that come to rest fall asleep.
// Art: scripts/assets/build-example-rigid-bodies.mjs (shown at 2×).

/** The six test objects: their props.png cell, shape and material. At impulse 2304 a 30 × 30 crate of density 0.001
 * starts at 160; the densities give round launch speeds from there. In a contact the engine uses the geometric mean
 * of the two frictions and the larger restitution. Floors, walls and wedges have friction 1 and restitution 0, so an
 * object's friction f acts as √f (the ice's 0.0025 as 0.05) and its restitution as is. */
const MATERIALS = {
  crate: { cell: 0, round: false, restitution: 0.1, friction: 0.6, density: 0.001 },
  ball: { cell: 1, round: true, restitution: 0.85, friction: 0.9, density: 0.001 },
  ice: { cell: 2, round: false, restitution: 0.05, friction: 0.0025, density: 0.001 },
  drum: { cell: 3, round: false, restitution: 0.15, friction: 0.4, density: 0.004 },
  stone: { cell: 4, round: true, restitution: 0.2, friction: 0.8, density: 0.002 },
  paper: { cell: 5, round: false, restitution: 0.1, friction: 0.5, density: 0.0005 },
} as const;
type Material = keyof typeof MATERIALS;
const CELLS = 6;
const LANES = ["upper", "lower"] as const;
type Lane = typeof LANES[number];
const DEFAULTS = { upper: "ball" as Material, lower: "crate" as Material, impulse: scene.variables[0]!.default, sleep: true };
type Values = typeof DEFAULTS;
/** The bodies read every frame: the two test objects first, then the two beams. */
const BODIES = ["upper-object", "lower-object", "upper-beam", "lower-beam"] as const;
const START_X = 86;
/** A run draws paths until every body sleeps, or for this many seconds. */
const RUN_SECONDS = 8;

interface Body {
  kind: string; canSleep?: boolean;
  collider: { shape: { type: string; halfExtents?: number[]; radius?: number }; restitution?: number; friction?: number; density?: number };
}
interface Instance { id: string; x: number; y: number; props: { components: { visual: { frame?: Record<string, number> }; body?: Body } } }

function documentFor(values: Values): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene) as unknown as { variables: { default: number }[]; sceneComposition: { fragments: { main: { instances: Instance[] } } } };
  document.variables[0]!.default = values.impulse;
  for (const instance of document.sceneComposition.fragments.main.instances) {
    const body = instance.props.components.body;
    if (body?.kind !== "dynamic") continue;
    body.canSleep = values.sleep;
    const lane = LANES.find(name => instance.id === `${name}-object`);
    if (!lane) continue;
    const material = MATERIALS[values[lane]];
    // The cell's U range picks the picture; round objects get a sphere of the same size as the box.
    instance.props.components.visual.frame = {
      u0: Math.round(material.cell / CELLS * 1e6) / 1e6, v0: 0, u1: Math.round((material.cell + 1) / CELLS * 1e6) / 1e6, v1: 1,
    };
    body.collider.shape = material.round ? { type: "sphere", radius: 15 } : { type: "box", halfExtents: [15, 15, 8] };
    body.collider.restitution = material.restitution;
    body.collider.friction = material.friction;
    body.collider.density = material.density;
  }
  return document as unknown as SceneAuthoringDocumentSpec;
}

const readPair = (floats: Float32Array, stride: number, offset: number) => [floats[offset]!, floats[stride + offset]!];
const roundPair = (pair: number[]) => pair.map(value => Math.round(value)).join(" / ");
const PATH_COLORS = ["#f7be75", "#87e2c3"];

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, last = -Infinity, queued = 0, launchRequested = false;
    let handles = new Uint32Array(BODIES.length * 2), launchTime: number | undefined, running = false;
    let initial = [0, 0], rebound = [0, 0], asleep: boolean[] = BODIES.map(() => false);
    // Two overlay canvases in scene units: the paths stay until the next run; the sleep marks are redrawn every frame.
    const layer = (className: string) => {
      const sheet = document.createElement("canvas");
      sheet.className = className;
      sheet.width = scene.display.fit.width;
      sheet.height = scene.display.fit.height;
      sheet.setAttribute("aria-hidden", "true");
      host.overlay.append(sheet);
      owner.own(() => sheet.remove());
      const pen = sheet.getContext("2d");
      if (!pen) throw new Error("Canvas 2D is required to draw the paths and sleep marks.");
      pen.imageSmoothingEnabled = false;
      return { sheet, pen };
    };
    const paths = layer("rigid-body-traces"), marks = layer("rigid-body-marks");
    const url = (file: string) => new URL(`examples/rigid-bodies/${file}.png`, document.baseURI).href;
    const sleepMark = new Image();
    sleepMark.src = url("sleep");
    const resetDisplay = () => {
      paths.sheet.hidden = false; marks.sheet.hidden = false;
      host.display([
        { label: text.traces, value: true, onChange: show => { paths.sheet.hidden = !show; } },
        { label: text.sleepMarks, value: true, onChange: show => { marks.sheet.hidden = !show; } },
      ]);
    };
    resetDisplay();
    const origins = LANES.map(lane => {
      const { x, y } = scene.sceneComposition.fragments.main.instances.find(item => item.id === `${lane}-object`)!;
      return { x, y };
    });
    let previous = origins;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(values),
      assets: { textures: Object.fromEntries(["hall", "girder", "props", "lbeam", "ramp"].map(name => [name, url(name)])) },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame: ({ frame, fps, rendererStats }) => {
        const state = engine.queryUnifiedPhysicsBodyStates(handles);
        const { floats, words, stride } = state;
        const x = readPair(floats, stride, STATE.position);
        const y = readPair(floats, stride, STATE.position + 1);
        const sleeping = BODIES.map((_, row) => (words[row * stride + STATE.flags]! & STATE.sleepingFlag) !== 0);
        if (running) {
          for (const [i, point] of previous.entries()) {
            paths.pen.beginPath();
            paths.pen.strokeStyle = PATH_COLORS[i]!;
            paths.pen.lineWidth = 2;
            paths.pen.moveTo(point.x, point.y);
            paths.pen.lineTo(x[i]!, y[i]!);
            paths.pen.stroke();
          }
          previous = x.map((position, i) => ({ x: position, y: y[i]! }));
          const vy = readPair(floats, stride, STATE.linearVelocity + 1);
          rebound = rebound.map((speed, i) => Math.max(speed, -vy[i]!));
          launchTime ??= frame.timeSeconds;
          if (sleeping.every(Boolean) || frame.timeSeconds - launchTime >= RUN_SECONDS) running = false;
          // The engine reports when each body falls asleep and wakes; a run is when they matter.
          BODIES.forEach((id, i) => {
            if (sleeping[i] !== asleep[i]) host.event({ kind: sleeping[i] ? text.events.sleep : text.events.wake, detail: id, tone: sleeping[i] ? "exit" : "enter" });
          });
        }
        asleep = sleeping;
        drawMarks(frame.timeSeconds, floats, stride);
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.start, value: roundPair(initial) },
            { label: text.peak, value: roundPair(rebound) },
            { label: text.travel, value: roundPair(x.map(position => position - START_X)) },
            { label: text.asleep, value: `${sleeping.filter(Boolean).length} / ${BODIES.length}` },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;

    /** A blinking mark over each sleeping body, from sleep.png's two cells at 2×. */
    function drawMarks(time: number, floats: Float32Array, stride: number): void {
      marks.pen.clearRect(0, 0, marks.sheet.width, marks.sheet.height);
      if (!sleepMark.complete || !sleepMark.naturalWidth) return;
      const cell = Math.floor(time * 2.5) % 2;
      asleep.forEach((sleeping, row) => {
        if (!sleeping) return;
        const x = floats[row * stride + STATE.position]!, y = floats[row * stride + STATE.position + 1]!;
        marks.pen.drawImage(sleepMark, cell * 8, 0, 8, 8, Math.round(x - 8), Math.round(y - 48), 16, 16);
      });
    }
    const resetRun = (launch: boolean) => {
      handles = new Uint32Array(BODIES.flatMap(id => {
        const body = dataScene.result.entityHandles[id]!;
        return [body.entityId, body.entityGeneration];
      }));
      paths.pen.clearRect(0, 0, paths.sheet.width, paths.sheet.height);
      previous = origins;
      initial = [0, 0]; rebound = [0, 0]; launchTime = undefined; running = launch; last = -Infinity;
      asleep = BODIES.map(() => false);
      if (launch) {
        const impulse = Number(dataScene.variables.get("test.impulse"));
        // One row per body: linear XYZ then angular XYZ. Only the two test objects are pushed.
        engine.applyUnifiedPhysicsImpulses(handles.subarray(0, 4), new Float32Array([impulse, 0, 0, 0, 0, 0, impulse, 0, 0, 0, 0, 0]));
        const state = engine.queryUnifiedPhysicsBodyStates(handles);
        initial = readPair(state.floats, state.stride, STATE.linearVelocity);
        host.event({ kind: text.events.launch, detail: `${values.upper} / ${values.lower} · ${impulse}`, tone: "info" });
      } else dataScene.pause();
    };
    const apply = (launch = false) => {
      launchRequested = launch;
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        resetRun(launchRequested);
        if (launchRequested) dataScene.resume();
        host.showScene(document, "upper-object");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const options = Object.keys(MATERIALS).map(value => ({ value, text: text.materials[value as Material] }));
    const lanes = Object.fromEntries(LANES.map(lane => [lane, controls.choice({
      label: text[lane], value: DEFAULTS[lane], options,
      onChange: value => { values = { ...values, [lane]: value as Material }; apply(); },
    })])) as Record<Lane, ReturnType<typeof controls.choice>>;
    const impulse = controls.slider({
      label: text.impulse, min: 1152, max: 3456, step: 384, value: DEFAULTS.impulse,
      onInput: value => { values = { ...values, impulse: value }; apply(); },
    });
    const sleep = controls.toggle({ label: text.sleep, value: DEFAULTS.sleep, onChange: value => { values = { ...values, sleep: value }; apply(); } });
    controls.hint(text.hint);
    onCanvasActivate(canvas, signal, () => apply(true));
    resetRun(false);
    host.showScene(documentFor(values), "upper-object");
    runtime.start();
    return {
      reset() {
        resetDisplay();
        values = { ...DEFAULTS };
        lanes.upper.set(DEFAULTS.upper); lanes.lower.set(DEFAULTS.lower); impulse.set(DEFAULTS.impulse); sleep.set(DEFAULTS.sleep);
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
