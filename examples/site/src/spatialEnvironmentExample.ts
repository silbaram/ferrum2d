import { createFerrumRuntime, loadSpatialGlb, type SpatialEnvironmentSpec, type SpatialRendererStats } from "@ferrum2d/ferrum-web/core";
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
  metrics(stats: SpatialRendererStats, environment: SpatialEnvironmentSpec | undefined, peakShadowPasses: number): EngineNumbers["extra"];
}

/** Apply the registered model before the first frame and keep environment edits and camera orbit in sync. */
export async function startSpatialEnvironment(host: ExampleHost, example: EnvironmentExample): Promise<ExampleSession> {
  const { canvas, signal } = host;
  const owner = createOwner(signal);
  const url = (file: string) => new URL(`examples/${example.folder}/${file}`, document.baseURI).href;
  try {
    const model = await loadSpatialGlb(url(example.model + ".glb"), { materialProfile: "diffuse", signal });
    signal.throwIfAborted();
    const initial = example.initial;
    let lastReport = -Infinity, peakShadowPasses = 0;
    const clearColor: [number, number, number, number] = [.05, .09, .14, 1];
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: { ...initial, spatial: { ...initial.spatial, models: {} } },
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
          drawCalls: rendererStats.drawCalls, extra: example.metrics(stats, dataScene.document().spatial?.environment, peakShadowPasses) });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    if (!runtime.dataScene || runtime.rendererBackend === "custom") throw new Error("Expected a runtime-owned renderer.");
    const renderer = runtime.rendererBackend, dataScene = runtime.dataScene;
    if (!runtime.engine.registerDataSceneSpatialModel(example.model, model)) throw new Error("Spatial model registration failed.");
    // The runtime port omits preloadSpatialModels; see the SDK candidate for model registration at startup.
    if (runtime.renderer instanceof WebGPURenderer) await runtime.renderer.preloadSpatialModels([model]);
    signal.throwIfAborted();
    let queued = 0;
    const settings = example.controls(host.controls, () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = settings.document();
        view.reapply(next, false);
        peakShadowPasses = 0;
        lastReport = -Infinity;
      });
    });
    owner.own(() => cancelAnimationFrame(queued));
    const view = bindSpatialExample(host, runtime, initial, example.focus);
    view.reapply(initial, false);
    runtime.start();
    return { reset() { view.resetOrbit(); settings.reset(); }, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}
