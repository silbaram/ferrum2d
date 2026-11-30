import { createFerrumRuntime, loadSpatialGlb, type SpatialRendererStats } from "@ferrum2d/ferrum-web/core";
import { WebGPURenderer } from "@ferrum2d/ferrum-web/labs";
import { createOwner, type EngineNumbers, type ExampleControls, type ExampleHost, type ExampleSession } from "./example";
import { bindSpatialExample, type SpatialSceneDocument } from "./spatialExample";

interface EnvironmentExample {
  initial: SpatialSceneDocument;
  focus: string;
  folder: string;
  model: string;
  texture: string;
  controls(controls: ExampleControls, apply: () => void): { document(): SpatialSceneDocument; reset(): void };
  metrics(stats: SpatialRendererStats, scene: SpatialSceneDocument, peakShadowPasses: number): EngineNumbers["extra"];
}

/** Apply the registered model before the first frame and keep environment edits and camera orbit in sync. */
export async function startSpatialEnvironment(host: ExampleHost, example: EnvironmentExample): Promise<ExampleSession> {
  const { canvas, signal } = host;
  const owner = createOwner(signal);
  const url = (file: string) => new URL(`examples/${example.folder}/${file}`, document.baseURI).href;
  try {
    const model = await loadSpatialGlb(url(example.model + ".glb"), { materialProfile: "diffuse", signal });
    signal.throwIfAborted();
    let current = example.initial, lastReport = -Infinity, peakShadowPasses = 0;
    const clearColor: [number, number, number, number] = [.05, .09, .14, 1];
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: { ...current, spatial: { ...current.spatial, models: {} } },
      assets: { textures: { [example.texture]: url(example.texture + ".png") } },
      webgl2: { clearColor }, webgpu: { clearColor },
      onFrame({ frame, fps, rendererStats }) {
        const stats = rendererStats.spatial;
        if (!stats) return;
        peakShadowPasses = Math.max(peakShadowPasses, stats.shadowPassCount);
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, extra: example.metrics(stats, current, peakShadowPasses) });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    if (runtime.rendererBackend === "custom") throw new Error("Expected a runtime-owned renderer.");
    const renderer = runtime.rendererBackend;
    if (!runtime.engine.registerDataSceneSpatialModel(example.model, model)) throw new Error("Spatial model registration failed.");
    if (runtime.renderer instanceof WebGPURenderer) await runtime.renderer.preloadSpatialModels([model]);
    signal.throwIfAborted();
    let queued = 0, resetCamera = false;
    const settings = example.controls(host.controls, () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = settings.document();
        view.reapply(next, resetCamera);
        current = next;
        peakShadowPasses = 0;
        lastReport = -Infinity;
        resetCamera = false;
      });
    });
    owner.own(() => cancelAnimationFrame(queued));
    const view = bindSpatialExample(host, runtime, current, example.focus);
    view.reapply(current, false);
    runtime.start();
    return { reset() { resetCamera = true; settings.reset(); }, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}
