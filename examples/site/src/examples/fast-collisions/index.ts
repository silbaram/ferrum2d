import { createFerrumRuntime, UNIFIED_PHYSICS_STATE_LAYOUT as BODY, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { translate } from "../../locale";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { fastCollisionsControls as text } from "./messages";
import scene from "./scene.json";

// A glass test lab: three launchers fire a ball each at the same speed into glass panes 4, 16 and 40 thick. Without
// continuous collision the engine only checks where a ball is after each physics step. Each launch places the balls so
// that the panes stand halfway between two step positions, the spot a step check misses most easily: a ball then skips
// its pane exactly when one step is longer than the pane plus the ball's diameter, so faster shots skip thicker panes.
// The overlay marks every step's position, which shows why. Art: scripts/assets/build-example-fast-collisions.mjs (2×).

const START_SPEED = scene.variables[0]!.default;
const STEP = scene.physics.stepSeconds;
const items = scene.sceneComposition.fragments.main.instances;
const LANES = [1, 2, 3].map(lane => {
  const pane = items.find(item => item.id === `pane-${lane}`)!, ball = items.find(item => item.id === `ball-${lane}`)!;
  return { lane, y: ball.y, start: ball.x, pane: pane.x, half: pane.props.components.visual.width / 2 };
});
const BALL_RADIUS = 6;
/** All three panes stand at the same x. */
const PANE_X = LANES[0]!.pane;
/** How far past the halfway point the step grid sits (see launchX). */
const NUDGE = .25;
/**
 * Where a launch puts the balls: at or behind the muzzle, on a step grid with the panes halfway between two steps.
 * The grid sits a hair (NUDGE) later, so that a step never lands with the ball's centre exactly on a pane's face,
 * where the engine can push it either way. At the slider's speeds this changes no outcome.
 */
function launchX(speed: number): number {
  const stride = speed * STEP, before = PANE_X - stride / 2 + NUDGE;
  return before - Math.ceil((before - LANES[0]!.start) / stride) * stride;
}
/** The buffer wall at the lab's right end: a ball that got past its pane is stopped here by the example. */
const BUFFER = 592;
const FLASH_MS = 160;

function documentFor(ccd: boolean, speed: number, launch: boolean): SceneAuthoringDocumentSpec {
  const instances = items.map(item => item.id.startsWith("ball-") ? { ...item, x: launch ? launchX(speed) : item.x, props: { components: {
    ...item.props.components, body: { ...item.props.components.body, ccd, linearVelocity: [launch ? speed : 0, 0, 0] },
  } } } : item);
  return { ...scene, variables: [{ ...scene.variables[0], default: speed }], physics: { ...scene.physics, continuous: ccd },
    sceneComposition: { ...scene.sceneComposition, fragments: { main: { instances } } },
  } as unknown as SceneAuthoringDocumentSpec;
}

type Outcome = "moving" | "passed" | "stopped";

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let ccd = false, speed = START_SPEED, queuedLaunch = false, queued = 0, simulated = 0, last = -Infinity, flashUntil = 0;
    let phase: "ready" | "moving" | "done" = "ready";
    let handles = new Uint32Array(6), entity: Record<string, PhysicsEntityHandle> = {};
    let outcomes: Outcome[] = LANES.map(() => "moving");
    /** Where each ball was after each physics step of the current launch. */
    let steps: { x: number; vx: number }[][] = LANES.map(() => []);
    const show = { steps: true, trails: true };
    const url = (id: string) => new URL(`examples/fast-collisions/${id}.png`, document.baseURI).href;
    const sheet = document.createElement("canvas");
    sheet.className = "fast-collision-steps";
    sheet.setAttribute("aria-hidden", "true");
    host.overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to mark the steps.");
    const pen = context;
    const trail = new Image();
    trail.src = url("trail");
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(ccd, speed, false),
      assets: { textures: Object.fromEntries(["lab", "cannon", "ball", "pane"].map(id => [id, url(id)])) },
      onFrame({ frame, rendererStats, fps }) {
        if (phase === "moving") track(frame.physics.fixedConsumedSeconds);
        if (flashUntil && performance.now() >= flashUntil) { flashUntil = 0; light(false); }
        draw();
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.run, value: text[phase] },
            { label: text.through, value: outcomes.filter(outcome => outcome === "passed").length },
            { label: text.blocked, value: outcomes.filter(outcome => outcome === "stopped").length },
            { label: text.stride, value: (speed * STEP).toFixed(1) },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for CCD.");
    const { view } = dataScene;
    const pair = (id: string) => new Uint32Array([entity[id]!.entityId, entity[id]!.entityGeneration]);

    function bind(): void {
      const result = runtime.dataScene!.result;
      entity = Object.fromEntries(items.filter(item => /^(ball|pane|cannon)-/.test(item.id)).map(item => [item.id, result.entityHandles[item.id]!]));
      handles = new Uint32Array(LANES.flatMap(({ lane }) => [entity[`ball-${lane}`]!.entityId, entity[`ball-${lane}`]!.entityGeneration]));
    }
    const light = (on: boolean) => engine.updateDataSceneSpriteAnimations(LANES.map(({ lane }) => ({ entity: entity[`cannon-${lane}`]!, clip: on ? 1 : 0 })));
    /** Records each step's position (several steps in one frame are spread evenly while the speed is unchanged),
     * decides each lane, and stops a ball that got past its pane at the buffer wall. */
    function track(consumed: number): void {
      const count = Math.round(consumed / STEP);
      if (count <= 0) return;
      simulated += consumed;
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(handles);
      LANES.forEach((lane, index) => {
        const x = floats[index * stride + BODY.position]!, vx = floats[index * stride + BODY.linearVelocity]!;
        const trace = steps[index]!, previous = trace.at(-1) ?? { x: launchX(speed), vx };
        if (Math.abs(previous.vx - vx) < 1) for (let k = 1; k < count; k++) trace.push({ x: previous.x + (x - previous.x) * k / count, vx });
        trace.push({ x, vx });
        if (outcomes[index] === "moving") {
          if (x - BALL_RADIUS > lane.pane + lane.half) decide(index, "passed");
          else if (x < lane.pane && Math.abs(vx) < 1) decide(index, "stopped");
        }
        if (outcomes[index] === "passed" && x > BUFFER) catchAtBuffer(index);
      });
      // A trial ends when every ball has stopped at its pane or been caught at the buffer wall.
      const settled = outcomes.every((outcome, index) => outcome === "stopped" || (outcome === "passed" && steps[index]!.at(-1)!.x >= BUFFER));
      if (settled || simulated >= Math.max(0.5, 1.5 * (BUFFER - launchX(speed)) / speed)) {
        runtime.dataScene!.pause();
        phase = "done";
        last = -Infinity;
      }
    }
    function decide(index: number, outcome: Outcome): void {
      outcomes[index] = outcome;
      const lane = LANES[index]!;
      if (outcome === "stopped") engine.updateDataSceneSpriteAnimations([{ entity: entity[`pane-${lane.lane}`]!, clip: 1 }]);
      host.event({ kind: text.events[outcome as "passed" | "stopped"], detail: `${translate(text.lane)} ${lane.lane} · ${lane.half * 2}`,
        tone: outcome === "passed" ? "exit" : "enter" });
    }
    function catchAtBuffer(index: number): void {
      const id = `ball-${LANES[index]!.lane}`;
      engine.setUnifiedPhysicsPoses(pair(id), new Float32Array([BUFFER, LANES[index]!.y, 0, 0, 0, 0, 1]));
      engine.setUnifiedPhysicsVelocities(pair(id), new Float32Array(6));
      steps[index]!.at(-1)!.x = BUFFER;
    }
    /** Step marks as rings, the trail between the last two steps, and each pane's thickness under it. */
    function draw(): void {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      if (sheet.width !== canvas.width) sheet.width = canvas.width;
      if (sheet.height !== canvas.height) sheet.height = canvas.height;
      pen.setTransform(sheet.width / width, 0, 0, sheet.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      const snapshot = view.snapshot();
      const screen = (x: number, y: number) => view.worldToScreen({ x, y }, snapshot);
      const scale = screen(100, 0).x - screen(0, 0).x;
      const unit = scale / 100;
      // A canvas font cannot read CSS variables, so resolve the site's UI font first.
      pen.font = `${Math.max(10, 11 * unit)}px ${getComputedStyle(canvas).getPropertyValue("--ff-ui") || "sans-serif"}`;
      pen.textAlign = "center";
      LANES.forEach((lane, index) => {
        const label = screen(lane.pane, lane.y + 44);
        pen.fillStyle = "#cfe3ee";
        // The thickness, and the step length past which the pane is skipped (the pane plus the ball's diameter).
        const limit = translate(text.skips).replace("{step}", String(lane.half * 2 + BALL_RADIUS * 2));
        pen.fillText(`${translate(text.thickness)} ${lane.half * 2} · ${limit}`, label.x, label.y);
        const trace = steps[index]!;
        if (show.trails && trace.length > 1 && trail.complete && trail.naturalWidth) {
          const a = screen(trace.at(-2)!.x, lane.y), b = screen(trace.at(-1)!.x, lane.y);
          const length = Math.min(b.x - a.x, 96 * unit);
          if (length > 2) {
            pen.imageSmoothingEnabled = false;
            pen.drawImage(trail, b.x - length, b.y - 4 * unit, length, 8 * unit);
          }
        }
        if (!show.steps) return;
        pen.strokeStyle = "#ffd27a";
        pen.lineWidth = Math.max(1, unit);
        for (const step of trace) {
          const at = screen(step.x, lane.y);
          pen.beginPath();
          pen.arc(at.x, at.y, BALL_RADIUS * unit, 0, Math.PI * 2);
          pen.stroke();
        }
      });
    }
    function apply(launch: boolean): void {
      queuedLaunch = launch;
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = documentFor(ccd, speed, queuedLaunch);
        runtime.dataScene!.reapply(next);
        bind();
        simulated = 0;
        outcomes = LANES.map(() => "moving");
        steps = LANES.map(() => queuedLaunch ? [{ x: launchX(speed), vx: speed }] : []);
        phase = queuedLaunch ? "moving" : "ready";
        if (queuedLaunch) {
          runtime.dataScene!.resume();
          light(true);
          flashUntil = performance.now() + FLASH_MS;
          host.event({ kind: text.events.launch, detail: `${speed} · ${translate(ccd ? text.on : text.off)}`, tone: "info" });
        }
        last = -Infinity;
        host.showScene(next, "ball-1");
      });
    }
    const continuous = controls.toggle({ label: text.ccd, value: ccd, onChange(value) { ccd = value; apply(false); } });
    // The engine caps a dynamic body's speed at 400 × lengthUnit (6400 here), so the slider stops below it.
    const velocity = controls.slider({ label: text.speed, min: 300, max: 6000, step: 300, value: speed,
      onInput(value) { speed = value; apply(false); },
    });
    const trigger = controls.choice({ label: text.run, value: "", options: [{ value: "launch", text: text.launch }],
      onChange() { apply(true); trigger.set(""); },
    });
    canvas.addEventListener("pointerdown", event => { if (event.button === 0) apply(true); }, { signal });
    owner.own(() => cancelAnimationFrame(queued));
    controls.hint(text.hint);
    const resetDisplay = () => {
      show.steps = show.trails = true;
      host.display([
        { label: text.stepMarks, value: true, onChange: value => { show.steps = value; } },
        { label: text.trails, value: true, onChange: value => { show.trails = value; } },
      ]);
    };
    resetDisplay();
    bind();
    host.showScene(documentFor(ccd, speed, false), "ball-1");
    runtime.start();
    return {
      reset() { speed = START_SPEED; ccd = false; velocity.set(speed); continuous.set(false); resetDisplay(); apply(false); },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
