import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import {
  resolveBehaviorRecipeDocument, type BehaviorRecipeDocumentSpec, type BehaviorStateMachineDocumentSpec, type BehaviorStateMachineRuntimeInstallPlan,
  type GameplayEntityHandle, type SceneAuthoringDocumentSpec,
} from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { behaviorFsmControls as text } from "./messages";
import scene from "./scene.json";

const machine = scene.behaviorStateMachines as BehaviorStateMachineDocumentSpec;
type State = keyof typeof scene.behaviorStateMachines.machines.guard.states;
const defaults = scene.variables[0]!.default;

function documentFor(alarm: number) {
  return { ...scene, variables: scene.variables.map(variable => ({ ...variable, default: alarm })) };
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let alarm = defaults, last = -Infinity, resetFrame = 0, transitions = 0;
    let guard: GameplayEntityHandle, plan: BehaviorStateMachineRuntimeInstallPlan;
    let state: State | undefined;
    const url = (name: string) => new URL(`examples/behavior-fsm/${name}.png`, document.baseURI).href;
    const spec = (alarm: number) => documentFor(alarm) as unknown as SceneAuthoringDocumentSpec;
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      engine: { includeGameplayEvents: true, fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      dataScene: spec(alarm), assets: { textures: Object.fromEntries(["hall", "guard", "visitor", "marker"].map(name => [name, url(name)])) },
      onFrame({ frame, rendererStats, fps }) {
        let changed = false;
        for (const event of frame.gameplayEvents) {
          if (event.kind !== "behaviorStateChanged" || event.actorId !== guard.entityId || event.actorGeneration !== guard.entityGeneration) continue;
          transitions++;
          changed = true;
        }
        if (changed) { applyState(); last = -Infinity; }
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        const at = engine.queryGameplayPositions([guard])[0];
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.alarm, value: Number(runtime.dataScene?.variables.get("alarm")) },
            { label: text.state, value: state ? text[state] : text.unavailable },
            { label: text.transitions, value: transitions },
            { label: text.position, value: at ? `${Math.round(at.x)}, ${Math.round(at.y)}` : "—" },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected the patrol Data Scene.");
    const recipes = resolveBehaviorRecipeDocument(scene.behaviorRecipes as BehaviorRecipeDocumentSpec);
    const options = { ids: scene.ids };
    function install(): void {
      const handles = runtime.dataScene!.result.entityHandles;
      guard = handles.guard!;
      const installed = engine.installBehaviorStateMachineRuntime(machine, "guard", guard, { ...options, behaviorRecipes: recipes });
      if (!installed.applied) throw new Error("Could not install the guard state machine.");
      plan = installed.plan;
      applyState();
    }
    function applyState(): void {
      const current = engine.createBehaviorStateMachineCurrentStateCommandPlan(machine, recipes, plan, guard, { entity: "guard" });
      // applyBehaviorStateMachineStateCommands(..., { mode: "replaceSupported" }) would clear the previous state first,
      // but it only knows the guard's handle, so the patrol's seek toward the west and east markers cannot resolve.
      // Plain apply overwrites movement; the patrol timer stays installed in chase, where no transition listens to it.
      engine.applyGameplayBehaviorCommands(current.commands, runtime.dataScene!.result.entityHandles, options);
      state = current.state as State;
    }

    const control = controls.slider({ label: text.alarm, min: 0, max: 100, step: 1, value: alarm, onInput(value) {
      alarm = value;
      dataScene.variables.set("alarm", value);
      host.showScene(documentFor(alarm), "guard");
    } });
    install();
    host.showScene(documentFor(alarm), "guard");
    owner.own(() => cancelAnimationFrame(resetFrame));
    runtime.start();
    return {
      reset() {
        if (resetFrame) return;
        resetFrame = requestAnimationFrame(() => {
          resetFrame = 0;
          if (signal.aborted) return;
          alarm = defaults; transitions = 0; last = -Infinity;
          control.set(alarm);
          dataScene.reapply(spec(alarm));
          install();
          host.showScene(documentFor(alarm), "guard");
        });
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
