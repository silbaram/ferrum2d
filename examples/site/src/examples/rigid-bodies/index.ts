import { createFerrumRuntime, UNIFIED_PHYSICS_STATE_LAYOUT as STATE } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, onCanvasActivate, type ExampleHost, type ExampleSession } from "../../example";
import { rigidBodiesControls as text } from "./messages";
import scene from "./scene.json";

const TESTS = { rebound: text.rebound, friction: text.friction, mass: text.mass };
type Comparison = keyof typeof TESTS;
const DEFAULTS = { comparison: "rebound" as Comparison, impulse: scene.variables[0]!.default };
const CRATE_IDS = ["amber-crate", "mint-crate"];
const START_X = 86;

function documentFor(values: typeof DEFAULTS): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  document.variables[0]!.default = values.impulse;
  for (const [index, id] of CRATE_IDS.entries()) {
    const item = document.sceneComposition.fragments.main.instances.find(entry => entry.id === id)!;
    const collider = item.props.components.body!.collider;
    collider.restitution = values.comparison === "rebound" ? [0.9, 0.15][index]! : 0;
    collider.friction = values.comparison === "friction" ? [0.02, 0.95][index]! : 0.35;
    collider.density = values.comparison === "mass" && index === 1 ? 0.002 : 0.001;
  }
  return document as unknown as SceneAuthoringDocumentSpec;
}

const readPair = (floats: Float32Array, stride: number, offset: number) => [floats[offset]!, floats[stride + offset]!];
const roundPair = (pair: number[]) => pair.map(value => Math.round(value)).join(" / ");

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, last = -Infinity, queued = 0, launchRequested = false;
    let handles = new Uint32Array(4), launchTime: number | undefined, running = false;
    let initial = [0, 0], rebound = [0, 0];
    const trace = document.createElement("canvas");
    trace.className = "rigid-body-traces";
    trace.width = scene.display.fit.width;
    trace.height = scene.display.fit.height;
    trace.setAttribute("aria-hidden", "true");
    host.overlay.append(trace);
    owner.own(() => trace.remove());
    const pen = trace.getContext("2d");
    if (!pen) throw new Error("Canvas 2D is required to draw the crate trajectories.");
    const resetDisplay = () => {
      trace.hidden = false;
      host.display([{ label: text.traces, value: true, onChange: show => { trace.hidden = !show; } }]);
    };
    resetDisplay();
    const origins = CRATE_IDS.map(id => {
      const { x, y } = scene.sceneComposition.fragments.main.instances.find(item => item.id === id)!;
      return { x, y };
    });
    let previous = origins;
    const url = (file: string) => new URL(`examples/rigid-bodies/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(values), assets: { textures: { track: url("track"), rail: url("rail"), amber: url("amber"), mint: url("mint") } },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame: ({ frame, fps, rendererStats }) => {
        const state = engine.queryUnifiedPhysicsBodyStates(handles);
        const x = readPair(state.floats, state.stride, STATE.position);
        if (running) {
          const y = readPair(state.floats, state.stride, STATE.position + 1);
          for (const [i, point] of previous.entries()) {
            pen.beginPath();
            pen.strokeStyle = i === 0 ? "#f7be75" : "#87e2c3";
            pen.lineWidth = 2;
            pen.moveTo(point.x, point.y);
            pen.lineTo(x[i]!, y[i]!);
            pen.stroke();
          }
          previous = x.map((position, i) => ({ x: position, y: y[i]! }));
          const vy = readPair(state.floats, state.stride, STATE.linearVelocity + 1);
          rebound = rebound.map((speed, i) => Math.max(speed, -vy[i]!));
          launchTime ??= frame.timeSeconds;
          if (frame.timeSeconds - launchTime >= 1.75) {
            dataSceneControls.pause();
            running = false;
          }
        }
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
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const dataSceneControls = dataScene;
    const resetRun = (launch: boolean) => {
      handles = new Uint32Array(CRATE_IDS.flatMap(id => {
        const body = dataScene.result.entityHandles[id]!;
        return [body.entityId, body.entityGeneration];
      }));
      pen.clearRect(0, 0, trace.width, trace.height);
      previous = origins;
      initial = [0, 0]; rebound = [0, 0]; launchTime = undefined; running = launch; last = -Infinity;
      if (launch) {
        const impulse = Number(dataScene.variables.get("test.impulse"));
        engine.applyUnifiedPhysicsImpulses(handles, new Float32Array([impulse, 0, 0, 0, 0, 0, impulse, 0, 0, 0, 0, 0]));
        const state = engine.queryUnifiedPhysicsBodyStates(handles);
        initial = readPair(state.floats, state.stride, STATE.linearVelocity);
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
        host.showScene(document, "amber-crate");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const comparison = controls.choice({
      label: text.test, value: DEFAULTS.comparison,
      options: Object.entries(TESTS).map(([value, label]) => ({ value, text: label })),
      onChange: value => { values.comparison = value as Comparison; apply(); },
    });
    const impulse = controls.slider({
      label: text.impulse, min: 1152, max: 3456, step: 384, value: DEFAULTS.impulse,
      onInput: value => { values.impulse = value; apply(); },
    });
    controls.hint(text.hint);
    onCanvasActivate(canvas, signal, () => apply(true));
    resetRun(false);
    host.showScene(documentFor(values), "amber-crate");
    runtime.start();
    return {
      reset() {
        resetDisplay();
        values = { ...DEFAULTS };
        comparison.set(DEFAULTS.comparison); impulse.set(DEFAULTS.impulse);
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
