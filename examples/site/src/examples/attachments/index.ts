import { createFerrumRuntime, loadSpatialGlb } from "@ferrum2d/ferrum-web/core";
import { WebGPURenderer } from "@ferrum2d/ferrum-web/labs";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { bindSpatialExample, type SpatialSceneDocument } from "../../spatialExample";
import { attachmentsControls as text } from "./messages";
import scene from "./scene.json";

const initial = scene as unknown as SpatialSceneDocument;
const [cart, cargo] = initial.sceneComposition.fragments!.dock!.instances!;
const clearColor: [number, number, number, number] = [.05, .11, .16, 1];

function coordinate(value: number): string {
  return (Math.round(value * 10) / 10).toFixed(1);
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  const asset = (file: string) => new URL(`examples/attachments/${file}`, document.baseURI).href;
  try {
    // The scene's models name these assets: the cart and the crate it carries.
    const assets = ["cart", "crate"] as const;
    const models = await Promise.all(assets.map(name => loadSpatialGlb(asset(`${name}.glb`), { materialProfile: "diffuse", signal })));
    signal.throwIfAborted();
    let lastReport = -Infinity;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      // The runtime applies its first scene before the models can be registered on its engine. Start without the
      // models, and without the link, because a root parent must be an authored model or billboard.
      dataScene: { ...initial, spatial: { ...initial.spatial, models: {}, attachments: {} } },
      // A spatial document with heightSpan bodies selects this path; pinning it keeps heightSpan readable.
      engine: { physicsBackend: "legacy" },
      webgl2: { clearColor }, webgpu: { clearColor }, assets: { textures: { blank: asset("blank.png") } },
      onFrame({ frame, fps, rendererStats }) {
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const root = engine.getPhysicsEntity(dataScene.result.entityHandles.cart!);
        const child = engine.getPhysicsEntity(dataScene.result.entityHandles.cargo!);
        host.report({ renderer: rendererBackend, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, extra: [
            { label: text.activeLinks, value: Object.keys(dataScene.document().spatial?.attachments ?? {}).length },
            { label: text.cartPose, value: root ? `${coordinate(root.x)} / ${Math.round(root.rotationRadians * 180 / Math.PI)}°` : "—" },
            { label: text.cargoPose, value: child?.heightSpan ? [child.x, child.y, child.heightSpan.elevation].map(coordinate).join(", ") : "—" },
            { label: text.models, value: rendererStats.spatial?.visibleModelCount ?? "—" },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    if (!runtime.dataScene || runtime.rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const { dataScene, engine, rendererBackend } = runtime;
    assets.forEach((name, index) => {
      if (!engine.registerDataSceneSpatialModel(name, models[index]!)) throw new Error(`Could not register the ${name} model.`);
    });
    // WebGPU draws only models uploaded before the scene uses them; WebGL2 uploads on the first draw.
    // The runtime's renderer port does not list preloadSpatialModels, so check the WebGPU class from /labs.
    if (runtime.renderer instanceof WebGPURenderer) await runtime.renderer.preloadSpatialModels(models);
    signal.throwIfAborted();

    let x = 0, degrees = 0, attached = true, resetCamera = false, queued = 0;
    function install(): void {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        // Reapplying respawns both bodies. A detached crate keeps its last x, y and turn from the engine;
        // its elevation comes from the authored heightSpan.
        const free = attached ? undefined : engine.getPhysicsEntity(dataScene.result.entityHandles.cargo!);
        const rotationRadians = degrees * Math.PI / 180;
        const document: SpatialSceneDocument = {
          ...initial,
          sceneComposition: { ...initial.sceneComposition, fragments: { dock: { instances: [
            { ...cart!, x },
            free ? { ...cargo!, x: free.x, y: free.y } : cargo!,
          ] } } },
          spatial: { ...initial.spatial, attachments: attached ? initial.spatial.attachments : {} },
        };
        const result = view.reapply(document, resetCamera);
        // An instance's rotationRadians turns only its sprite and collider, not the body yaw that the model and the
        // link follow. Setting both would turn the collider twice, so the turn is applied to the body only.
        // See "공간 부모의 초기 바디 회전" in docs/planning/feature-candidates.md.
        if (degrees !== 0 && !engine.setPhysicsBodyRotation(result.entityHandles.cart!, rotationRadians)) {
          throw new Error("Could not rotate the cart body.");
        }
        if (free?.rotationRadians && !engine.setPhysicsBodyRotation(result.entityHandles.cargo!, free.rotationRadians)) {
          throw new Error("Could not keep the crate's turn.");
        }
        resetCamera = false;
        lastReport = -Infinity;
      });
    }
    owner.own(() => cancelAnimationFrame(queued));

    const position = controls.slider({ label: text.position, min: -64, max: 64, step: 1, value: x,
      onInput(value) { x = value; install(); } });
    const rotation = controls.slider({ label: text.rotation, min: -180, max: 180, step: 1, value: degrees, unit: "°",
      onInput(value) { degrees = value; install(); } });
    const link = controls.toggle({ label: text.attach, value: attached,
      onChange(value) { attached = value; install(); } });
    const view = bindSpatialExample(host, runtime, initial, "cargo");
    view.reapply(initial, false);
    runtime.start();
    return {
      reset() {
        x = degrees = 0;
        attached = resetCamera = true;
        position.set(x);
        rotation.set(degrees);
        link.set(attached);
        install();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
