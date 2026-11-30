import { createFerrumRuntime, loadSpatialGlb } from "@ferrum2d/ferrum-web/core";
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
    const model = await loadSpatialGlb(asset("cart.glb"), { materialProfile: "diffuse", signal });
    signal.throwIfAborted();
    let lastReport = -Infinity;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      // The runtime owns the engine. The model and its link need registration before they can be applied.
      dataScene: { ...initial, spatial: { ...initial.spatial, models: {}, attachments: {} } },
      engine: { physicsBackend: "legacy" },
      webgl2: { clearColor }, webgpu: { clearColor }, assets: { textures: { cargo: asset("cargo.png") } },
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
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    if (!runtime.dataScene || runtime.rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const { dataScene, engine, rendererBackend } = runtime;
    if (!engine.registerDataSceneSpatialModel("cart", model)) throw new Error("Could not register the cart model.");

    let x = 0, degrees = 0, attached = true, resetCamera = false, queued = 0;
    function install(): void {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        // A detached cargo starts at the last pose reported by the engine.
        const free = attached ? undefined : engine.getPhysicsEntity(dataScene.result.entityHandles.cargo!);
        const rotationRadians = degrees * Math.PI / 180;
        const document: SpatialSceneDocument = {
          ...initial,
          sceneComposition: { ...initial.sceneComposition, fragments: { dock: { instances: [
            { ...cart!, x, rotationRadians },
            free ? { ...cargo!, x: free.x, y: free.y } : cargo!,
          ] } } },
          spatial: { ...initial.spatial, attachments: attached ? initial.spatial.attachments : {} },
        };
        const result = view.reapply(document, resetCamera);
        // Legacy heightSpan bodies take their native yaw from the live setter.
        if (degrees !== 0 && !engine.setPhysicsBodyRotation(result.entityHandles.cart!, rotationRadians)) {
          throw new Error("Could not rotate the cart body.");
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
