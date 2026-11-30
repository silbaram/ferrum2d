import { createFerrumRuntime, UNIFIED_PHYSICS_STATE_LAYOUT as BODY } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { fastCollisionsControls as text } from "./messages";
import scene from "./scene.json";

const START_SPEED = scene.variables[0]!.default;
const items = scene.sceneComposition.fragments.main.instances;
const wall = items.find(item => item.id === "wall")!;
const balls = items.filter(item => item.id.startsWith("ball-"));
const WALL_HALF = 3, BALL_RADIUS = 6;

function documentFor(ccd: boolean, speed: number, launch: boolean): SceneAuthoringDocumentSpec {
  const instances = items.map(item => item.id.startsWith("ball-") ? { ...item, props: { components: {
    ...item.props.components, body: { ...item.props.components.body, ccd, linearVelocity: [launch ? speed : 0, 0, 0] },
  } } } : item);
  return { ...scene, variables: [{ ...scene.variables[0], default: speed }], physics: { ...scene.physics, continuous: ccd },
    sceneComposition: { ...scene.sceneComposition, fragments: { main: { instances } } },
  } as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let ccd = false, speed = START_SPEED, queuedLaunch = false, queued = 0, simulated = 0, last = -Infinity;
    let through = 0, blocked = 0, phase: "ready" | "moving" | "done" = "ready";
    let handles: Uint32Array;
    const url = (id: string) => new URL(`examples/fast-collisions/${id}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(ccd, speed, false), assets: { textures: { range: url("range"), wall: url("wall"), ball: url("ball") } },
      onFrame({ frame, rendererStats, fps }) {
        const bodies = engine.queryUnifiedPhysicsBodyStates(handles);
        const positions = balls.map((_, i) => bodies.floats[i * bodies.stride + BODY.position]!);
        if (phase === "moving") {
          simulated += frame.physics.fixedConsumedSeconds;
          through = positions.filter(x => x - BALL_RADIUS > wall.x + WALL_HALF).length;
          blocked = positions.filter((x, i) => x < wall.x && x > wall.x - 20
            && Math.abs(bodies.floats[i * bodies.stride + BODY.linearVelocity]!) < 1).length;
          // Slow launches need longer to reach the wall; stop well after any ball could have arrived.
          if (through + blocked === balls.length || simulated >= Math.max(.2, 1.5 * (wall.x - balls[0]!.x) / speed)) {
            runtime.dataScene!.pause();
            phase = "done";
            last = -Infinity;
          }
        }
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [{ label: text.run, value: text[phase] }, { label: text.through, value: through },
          { label: text.blocked, value: blocked }, { label: text.x, value: Math.round(positions[0]!) }],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for CCD.");
    function bind(): void {
      const result = runtime.dataScene!.result;
      handles = new Uint32Array(balls.flatMap(ball => {
        const h = result.entityHandles[ball.id]!;
        return [h.entityId, h.entityGeneration];
      }));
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
        simulated = through = blocked = 0;
        phase = queuedLaunch ? "moving" : "ready";
        if (queuedLaunch) runtime.dataScene!.resume();
        last = -Infinity;
        host.showScene(next, "ball-1");
      });
    }
    const continuous = controls.toggle({ label: text.ccd, value: ccd, onChange(value) { ccd = value; apply(false); } });
    const velocity = controls.slider({ label: text.speed, min: 300, max: 12000, step: 300, value: speed,
      onInput(value) { speed = value; apply(false); },
    });
    const trigger = controls.choice({ label: text.run, value: "", options: [{ value: "launch", text: text.launch }],
      onChange() { apply(true); trigger.set(""); },
    });
    canvas.addEventListener("pointerdown", event => { if (event.button === 0) apply(true); }, { signal });
    owner.own(() => cancelAnimationFrame(queued));
    controls.hint(text.hint);
    bind();
    host.showScene(documentFor(ccd, speed, false), "ball-1");
    runtime.start();
    return { reset() { speed = START_SPEED; ccd = false; velocity.set(speed); continuous.set(false); apply(false); }, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}
