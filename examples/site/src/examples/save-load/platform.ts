import {
  BrowserPlatformHost, createFerrumRuntime, createRenderer, WebGL2Renderer,
  type FerrumEngine, type FerrumRuntime, type FrameState,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import type { EngineNumbers, ExampleHost } from "../../example";
import scene from "./scene.json";

// File admission needs a separate canvas and resource host so a failed open leaves the room visible.
export async function makeRoom(host: ExampleHost, canvas: HTMLCanvasElement, report: (frame: EngineNumbers) => void) {
  const renderer = await createRenderer(canvas, { preferred: host.renderer, shaderPreparation: { signal: host.signal } });
  const assets = new BrowserPlatformHost(renderer);
  let runtime: FerrumRuntime | undefined;
  let previousReport = -Infinity;
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    runtime?.destroy();
    assets.destroy();
    renderer.destroy();
    renderer.releaseContext();
    if (canvas !== host.canvas) canvas.remove();
  }
  const callbacks = {
    "frame.viewportProvider": () => renderer.viewportSize(),
    "frame.onFrame": (frame: FrameState) => {
      if (host.signal.aborted) return;
      renderer.render();
      renderer.renderCommands(frame.renderCommandBuffer);
      const stats = renderer.renderPostProcess();
      const now = performance.now();
      if (now - previousReport < 200) return;
      previousReport = now;
      report({ renderer: renderer instanceof WebGL2Renderer ? "webgl2" : "webgpu", entities: frame.entityCount,
        fps: frame.frameTimeMs > 0 ? 1000 / frame.frameTimeMs : 0, commands: stats.renderCommandCount,
        drawCalls: stats.drawCalls, textures: renderer.resourceStats().textureCount });
    },
  };
  return {
    assets, callbacks, canvas, dispose,
    get runtime() {
      if (!runtime) throw Error("The room has no runtime");
      return runtime;
    },
    async connect(engine: FerrumEngine, initial = false) {
      const textures = Object.fromEntries(["barn", "key", "gate"].map(name =>
        [name, new URL(`examples/save-load/${name}.png`, document.baseURI).href]));
      runtime = await createFerrumRuntime({ canvas, renderer, engineInstance: engine, assetHost: assets,
        inputOptions: { enabled: false }, signal: host.signal, ui: false,
        ...(initial ? { assets: { textures }, dataScene: scene as unknown as SceneAuthoringDocumentSpec } : {}),
      });
    },
  };
}
