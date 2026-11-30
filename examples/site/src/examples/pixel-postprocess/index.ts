import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { pixelPostprocessControls as text } from "./messages";
import scene from "./scene.json";

const defaults = { pixelPass: false, levels: 6, dither: 65, scanline: 22, paletteSwap: false };
type Settings = typeof defaults;
function documentFor(settings: Settings): SceneAuthoringDocumentSpec {
  return { ...scene, variables: scene.variables.map(variable => ({ ...variable, default: settings[variable.name as keyof Settings] })) } as unknown as SceneAuthoringDocumentSpec;
}
const colors = [
  { from: "#5ca6a5", to: "#da8e8c" }, { from: "#377584", to: "#7b537d" }, { from: "#ffc56d", to: "#c3f2ae" },
];

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let settings = { ...defaults }, active = { ...defaults }, queued = 0, last = -Infinity;
    const url = (id: string) => new URL(`examples/pixel-postprocess/${id}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(settings), assets: {
        textures: { horizon: url("horizon"), beacon: url("beacon") },
        textureOptions: { beacon: { colorSpace: "none" } },
      },
      onFrame({ frame, rendererStats, fps }) {
        const now = performance.now();
        if (rendererBackend === "custom" || now - last < 200) return;
        last = now;
        host.report({ renderer: rendererBackend, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, extra: [
            { label: text.passes, value: rendererStats.postProcessPassCount },
            { label: text.levels, value: active.pixelPass ? active.levels : "—" },
            { label: text.swapped, value: active.paletteSwap ? colors.length : 0 },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, renderer, rendererBackend, dataScene } = runtime;
    if (!dataScene || !renderer.setPostProcess || !renderer.setSpriteMaterial) throw new Error("Expected a Data Scene and pixel post-processing.");
    const palette = { paletteSwap: [{ textureId: engine.textureId("beacon"), colors }] };
    function apply(): void {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        if (settings.paletteSwap !== active.paletteSwap) renderer.setSpriteMaterial!(settings.paletteSwap ? palette : false);
        renderer.setPostProcess!(settings.pixelPass ? { kind: "pixelArt", levels: settings.levels,
          dither: settings.dither / 100, scanlineIntensity: settings.scanline / 100 } : false);
        active = { ...settings };
        for (const [key, value] of Object.entries(active)) dataScene!.variables.set(key, value);
        host.showScene(documentFor(active), "beacon");
        last = -Infinity;
      });
    }
    owner.own(() => cancelAnimationFrame(queued));
    function toggle(key: "pixelPass" | "paletteSwap") {
      return controls.toggle({ label: text[key], value: settings[key], onChange(value) { settings[key] = value; apply(); } });
    }
    function slider(key: "levels" | "dither" | "scanline", min: number, max: number) {
      return controls.slider({ label: text[key], value: settings[key], min, max, step: 1, unit: key === "levels" ? "" : "%",
        onInput(value) { settings[key] = value; apply(); } });
    }
    const pass = toggle("pixelPass"), levels = slider("levels", 2, 16), dither = slider("dither", 0, 100);
    const scanline = slider("scanline", 0, 100), swap = toggle("paletteSwap");
    host.showScene(documentFor(active), "beacon");
    runtime.start();
    return { reset() {
      settings = { ...defaults };
      pass.set(settings.pixelPass); levels.set(settings.levels); dither.set(settings.dither);
      scanline.set(settings.scanline); swap.set(settings.paletteSwap); apply();
    }, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}
