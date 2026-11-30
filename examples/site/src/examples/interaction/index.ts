import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, siteUi, type ExampleHost, type ExampleSession } from "../../example";
import { translate } from "../../locale";
import { interactionControls as text } from "./messages";
import scene from "./scene.json";

const document = scene as unknown as SceneAuthoringDocumentSpec;
const targets = (["switch", "door"] as const).map(id => ({
  ...scene.sceneComposition.fragments.main.instances.find(instance => instance.id === id)!,
  id,
  radius: scene.behaviorRecipes.entities[id].recipes[0]!.radius,
}));
type Target = (typeof targets)[number];

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { signal, canvas } = host;
  const owner = createOwner(signal);
  try {
    let last = -Infinity, inside = false, queued = false, release = false;
    let nearest: Target | undefined, distance = Infinity;
    let unlocked = false, opened = false;
    const url = (name: string) => new URL(`examples/interaction/${name}.png`, window.document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: document,
      uiParent: host.overlay, ui: siteUi,
      assets: { textures: { floor: url("floor"), operator: url("operator"), switch: url("switch"), door: url("door"), zone: url("zone") } },
      engine: { includeCollisionEvents: true, fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      inputTransform(input) {
        if (release) { release = false; return { ...input, space: false }; }
        if (queued) { queued = false; release = true; return { ...input, space: true }; }
        return input;
      },
      hud: {
        panelId: "action", region: "top-left",
        components: () => [{
          id: "prompt", type: "message",
          text: translate(!nearest || distance > nearest.radius ? text.approach
            : nearest.id === "switch" ? (unlocked ? text.used : text.actSwitch)
              : opened ? text.opened : unlocked ? text.actDoor : text.lockedDoor),
        }],
      },
      onFrame({ frame, rendererStats, fps }) {
        const { dataScene, rendererBackend: renderer } = runtime;
        if (!dataScene || renderer === "custom") return;
        const handles = dataScene.result.entityHandles;
        const actor = handles.operator!, zone = handles.zone!;
        for (const event of frame.collisionEvents) {
          const actorA = event.aId === actor.entityId && event.aGeneration === actor.entityGeneration;
          const actorB = event.bId === actor.entityId && event.bGeneration === actor.entityGeneration;
          const zoneA = event.aId === zone.entityId && event.aGeneration === zone.entityGeneration;
          const zoneB = event.bId === zone.entityId && event.bGeneration === zone.entityGeneration;
          if (actorA && zoneB || actorB && zoneA) {
            if (event.kind === "trigger-enter") inside = true;
            if (event.kind === "trigger-exit") inside = false;
          }
        }
        readDistance();
        unlocked = dataScene.variables.get("unlocked") === true;
        opened = Number(dataScene.variables.get("uses")) > 0;
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.nearest, value: nearest ? text[nearest.id] : "—" },
            { label: text.distance, value: Number.isFinite(distance) ? distance.toFixed(1) : "—" },
            { label: text.door, value: opened ? text.opened : unlocked ? text.unlocked : text.locked },
            { label: text.zone, value: Number(inside) },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { dataScene, engine, rendererBackend: renderer } = runtime;
    if (!dataScene || renderer === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const { result, view } = dataScene;
    function readDistance(): void {
      const actor = runtime.dataScene?.result.entityHandles.operator;
      const position = actor && engine.getPhysicsEntity(actor);
      if (!position) return;
      distance = Infinity;
      for (const target of targets) {
        const next = Math.hypot(position.x - target.x, position.y - target.y);
        if (next < distance) { distance = next; nearest = target; }
      }
    }
    function installInput(): void {
      if (!engine.setInputActionBinding(scene.gameplay.interactionInputActionId, 0, { control: "space", activation: "pressed" })) {
        throw new Error("Could not bind the interaction action.");
      }
    }
    canvas.tabIndex = 0;
    canvas.addEventListener("pointerdown", event => {
      canvas.focus({ preventScroll: true });
      const point = view.pointerToWorld(event);
      if (!point) return;
      const target = targets.find(({ x, y }) => Math.abs(x - point.x) <= 28 && Math.abs(y - point.y) <= 36);
      readDistance();
      if (target && target === nearest && distance <= target.radius) {
        queued = true;
        return;
      }
      engine.moveDataSceneActorTo({ ...point, speed: 250, arrivalRadius: 1, cancelOnInput: false });
    }, { signal });
    host.controls.hint(text.hint);
    host.showScene(document, "switch");
    if (!result.entityHandles.operator) throw new Error("Missing interaction actor.");
    installInput();
    runtime.start();
    let resetFrame = 0;
    owner.own(() => cancelAnimationFrame(resetFrame));
    return {
      reset() {
        if (resetFrame) return;
        resetFrame = requestAnimationFrame(() => {
          resetFrame = 0;
          if (signal.aborted) return;
          dataScene.reapply(document);
          runtime.input.clear();
          installInput();
          queued = release = inside = unlocked = opened = false;
          last = -Infinity;
          host.showScene(document, "switch");
        });
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
