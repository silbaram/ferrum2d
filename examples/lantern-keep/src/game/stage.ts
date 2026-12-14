import {
  BrowserPlatformHost, createFerrumRuntime, createRenderer, InputManager,
  type FerrumEngine, type FerrumRuntime, type FrameState,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";

/** Space or E talks, pulls and lights; WASD or the arrow keys walk. */
export const KEY_BINDINGS = {
  w: ["KeyW", "ArrowUp"], a: ["KeyA", "ArrowLeft"], s: ["KeyS", "ArrowDown"], d: ["KeyD", "ArrowRight"],
  space: ["Space", "KeyE"], enter: ["Enter"], mouseLeft: [],
};
const TEXTURES = ["room-gatehouse", "room-hall", "room-vault", "hero", "wisp", "keeper", "shard", "lever", "gate", "beacon"];
/** Texture names the rooms use, with their files relative to the page. The Studio page draws them too. */
export const TEXTURE_FILES: Readonly<Record<string, string>> = Object.fromEntries(TEXTURES.map(name => [name, `assets/${name}.png`]));
/** Collision events tell the game about doors and wisps; a fixed step keeps the speed the same on every display. */
export const ENGINE_OPTIONS = { includeCollisionEvents: true, fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } } as const;

/**
 * One canvas, renderer, asset host and input for one Engine. Opening a save builds a second stage beside the
 * running one, so a refused file leaves the game as it was (see save.ts).
 */
export interface Stage {
  readonly canvas: HTMLCanvasElement;
  readonly assets: BrowserPlatformHost;
  readonly input: InputManager;
  readonly callbacks: {
    "frame.onFrame": (frame: FrameState) => void;
    "frame.inputProvider": () => ReturnType<InputManager["snapshot"]>;
    "frame.viewportProvider": () => { width: number; height: number };
  };
  readonly runtime: FerrumRuntime;
  /** Creates the runtime for `engine`; the first stage also loads the textures and applies the first room. */
  connect(engine: FerrumEngine, first?: SceneAuthoringDocumentSpec): Promise<void>;
  show(visible: boolean): void;
  dispose(): void;
}

export async function createStage(parent: HTMLElement, onFrame: (stage: Stage, frame: FrameState) => void, signal: AbortSignal): Promise<Stage> {
  const canvas = document.createElement("canvas");
  canvas.className = "game-canvas";
  canvas.tabIndex = 0;
  parent.append(canvas);
  const renderer = await createRenderer(canvas, { preferred: "webgl2", shaderPreparation: { signal } }).catch(error => { canvas.remove(); throw error; });
  const assets = new BrowserPlatformHost(renderer);
  const input = new InputManager(canvas, { keyBindings: KEY_BINDINGS });
  let runtime: FerrumRuntime | undefined;
  let disposed = false;
  const stage: Stage = {
    canvas, assets, input,
    callbacks: {
      "frame.onFrame": frame => {
        if (disposed) return;
        renderer.render();
        renderer.renderCommands(frame.renderCommandBuffer);
        renderer.renderPostProcess();
        if (runtime) onFrame(stage, frame);
      },
      "frame.inputProvider": () => input.snapshot(),
      "frame.viewportProvider": () => renderer.viewportSize(),
    },
    get runtime() {
      if (!runtime) throw new Error("The stage has no runtime yet.");
      return runtime;
    },
    async connect(engine, first) {
      runtime = await createFerrumRuntime({
        canvas, renderer, engineInstance: engine, assetHost: assets, input, signal, ui: false,
        ...(first ? {
          assets: { textures: Object.fromEntries(Object.entries(TEXTURE_FILES).map(([name, file]) => [name, new URL(file, document.baseURI).href])) },
          dataScene: first,
        } : {}),
      });
    },
    show(visible) { canvas.style.visibility = visible ? "visible" : "hidden"; },
    dispose() {
      if (disposed) return;
      disposed = true;
      runtime?.destroy();
      input.destroy();
      assets.destroy();
      renderer.destroy();
      renderer.releaseContext();
      canvas.remove();
    },
  };
  return stage;
}
