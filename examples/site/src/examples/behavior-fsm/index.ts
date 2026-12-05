import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import {
  resolveBehaviorRecipeDocument, type BehaviorRecipeDocumentSpec, type BehaviorStateMachineDocumentSpec, type BehaviorStateMachineRuntimeInstallPlan,
  type GameplayEntityHandle, type SceneAuthoringDocumentSpec,
} from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { siteLocale, translate } from "../../locale";
import { behaviorFsmControls as text } from "./messages";
import scene from "./scene.json";

// A museum gallery at night. The guard runs a state machine authored in the scene file: two patrol states that swap on
// a timer, a search state that walks to the jewel's display case, and a chase state that follows the thief. The alarm
// variable picks between them (25 and 50 are the thresholds), and each state names the behavior recipes it uses. When
// the engine changes state it sends an event, and the example applies the new state's recipes. Tap the floor to walk
// the thief somewhere else. A sign over the guard's head shows "?" while searching and "!" while chasing.
// Art: scripts/assets/build-example-behavior-fsm.mjs (2×).

const machine = scene.behaviorStateMachines as BehaviorStateMachineDocumentSpec;
type State = keyof typeof scene.behaviorStateMachines.machines.guard.states;
const STATES = Object.keys(scene.behaviorStateMachines.machines.guard.states) as State[];
const defaults = scene.variables[0]!.default;
/** Walker clips: stand and walk for facing down, up, and right; left mirrors right. */
const pose = (row: number) => ({ down: { clip: row }, up: { clip: row + 2 }, left: { clip: row + 4, flipX: true }, right: { clip: row + 4 } });
const ALERT_CLIP: Partial<Record<State, number>> = { chase: 0, search: 1 };
const OFFSTAGE = -64;

function documentFor(alarm: number) {
  return { ...scene, variables: scene.variables.map(variable => ({ ...variable, default: alarm })) };
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { signal, controls, canvas } = host;
  const owner = createOwner(signal);
  try {
    let alarm = defaults, last = -Infinity, resetFrame = 0, transitions = 0;
    let guard: GameplayEntityHandle, plan: BehaviorStateMachineRuntimeInstallPlan;
    let state: State | undefined;
    /** The guard's last position and the walker clip shown for it. */
    let walked: { x: number; y: number } | undefined, facing = { clip: 0, flipX: false }, alertClip = -1;
    const url = (name: string) => new URL(`examples/behavior-fsm/${name}.png`, document.baseURI).href;
    const spec = (alarm: number) => documentFor(alarm) as unknown as SceneAuthoringDocumentSpec;
    // The state chart lists the four states with the rule that leads into each; the current one is lit.
    const chart = document.createElement("ol");
    chart.className = "fsm-chart";
    chart.setAttribute("aria-label", translate(text.chart));
    const chips = new Map(STATES.map(id => {
      const chip = document.createElement("li");
      const name = document.createElement("b"), rule = document.createElement("span");
      chip.append(name, rule);
      chart.append(chip);
      return [id, { chip, name, rule }] as const;
    }));
    const label = () => {
      chart.setAttribute("aria-label", translate(text.chart));
      for (const [id, parts] of chips) { parts.name.textContent = translate(text[id]); parts.rule.textContent = translate(text.rules[id]); }
    };
    host.overlay.append(chart);
    owner.own(() => chart.remove());
    let labelled = "";
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      engine: { includeGameplayEvents: true, fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      dataScene: spec(alarm), assets: { textures: Object.fromEntries(["museum", "guard", "thief", "marker", "alert"].map(name => [name, url(name)])) },
      onFrame({ frame, rendererStats, fps }) {
        let changed = false;
        for (const event of frame.gameplayEvents) {
          if (event.kind !== "behaviorStateChanged" || event.actorId !== guard.entityId || event.actorGeneration !== guard.entityGeneration) continue;
          transitions++;
          changed = true;
        }
        if (changed) { applyState(); last = -Infinity; }
        const at = engine.queryGameplayPositions([guard])[0];
        if (at) follow(at);
        if (labelled !== siteLocale()) { labelled = siteLocale(); label(); }
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        const thief = engine.getPhysicsEntity(handle("thief"));
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.alarm, value: Number(runtime.dataScene?.variables.get("alarm")) },
            { label: text.state, value: state ? text[state] : text.unavailable },
            { label: text.transitions, value: transitions },
            { label: text.position, value: at ? `${Math.round(at.x)}, ${Math.round(at.y)}` : "—" },
            { label: text.thief, value: thief ? `${Math.round(thief.x)}, ${Math.round(thief.y)}` : "—" },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected the museum Data Scene.");
    const { view } = dataScene;
    const handle = (id: string) => runtime.dataScene!.result.entityHandles[id]!;
    const recipes = resolveBehaviorRecipeDocument(scene.behaviorRecipes as BehaviorRecipeDocumentSpec);
    const options = { ids: scene.ids };
    function install(): void {
      guard = handle("guard");
      const installed = engine.installBehaviorStateMachineRuntime(machine, "guard", guard, { ...options, behaviorRecipes: recipes });
      if (!installed.applied) throw new Error("Could not install the guard state machine.");
      plan = installed.plan;
      if (!engine.configureDataSceneMovementAnimation({ idle: pose(0), walk: pose(1) })) throw new Error("The thief's walk animation was not accepted.");
      walked = undefined; facing = { clip: 0, flipX: false }; alertClip = -1;
      applyState();
    }
    function applyState(): void {
      const current = engine.createBehaviorStateMachineCurrentStateCommandPlan(machine, recipes, plan, guard, { entity: "guard" });
      // applyBehaviorStateMachineStateCommands(..., { mode: "replaceSupported" }) would clear the previous state first,
      // but it only knows the guard's handle, so the seeks toward the markers and the case cannot resolve.
      // Plain apply overwrites movement; the patrol timer stays installed in search and chase, where no transition listens to it.
      engine.applyGameplayBehaviorCommands(current.commands, runtime.dataScene!.result.entityHandles, options);
      state = current.state as State;
      for (const [id, parts] of chips) parts.chip.toggleAttribute("data-active", id === state);
    }
    /** Turns the guard's walker toward where it moved, and keeps the sign over its head. */
    function follow(at: { x: number; y: number }): void {
      if (walked) {
        const dx = at.x - walked.x, dy = at.y - walked.y, moving = Math.hypot(dx, dy) > .2;
        const row = Math.abs(dx) > Math.abs(dy) ? 4 : dy < 0 ? 2 : 0;
        const next = moving
          ? { clip: row + 1, flipX: row === 4 && dx < 0 }
          : { clip: facing.clip - (facing.clip % 2), flipX: facing.flipX };
        if (next.clip !== facing.clip || next.flipX !== facing.flipX) {
          facing = next;
          engine.updateDataSceneSpriteAnimations([{ entity: guard, clip: next.clip, flipX: next.flipX }]);
        }
      }
      walked = { x: at.x, y: at.y };
      const clip = state ? ALERT_CLIP[state] ?? -1 : -1;
      if (clip !== alertClip && clip >= 0) engine.updateDataSceneSpriteAnimations([{ entity: handle("alert"), clip }]);
      alertClip = clip;
      if (clip >= 0) engine.setPhysicsBodyPosition(handle("alert"), at.x, at.y - 38);
      else engine.setPhysicsBodyPosition(handle("alert"), OFFSTAGE, OFFSTAGE);
    }

    const control = controls.slider({ label: text.alarm, min: 0, max: 100, step: 1, value: alarm, onInput(value) {
      alarm = value;
      dataScene.variables.set("alarm", value);
      host.showScene(documentFor(alarm), "guard");
    } });
    const display = () => host.display([{ label: text.chart, value: true, onChange: shown => { chart.hidden = !shown; } }]);
    display();
    controls.hint(text.hint);
    canvas.dataset.cursor = "pointer";
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary) return;
      const target = view.pointerToWorld({ x: event.clientX, y: event.clientY });
      if (!engine.moveDataSceneActorTo({ x: target.x, y: target.y, speed: 140, arrivalRadius: 2, cancelOnInput: false })) engine.cancelDataSceneMove();
    }, { signal });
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
          chart.hidden = false; display();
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
