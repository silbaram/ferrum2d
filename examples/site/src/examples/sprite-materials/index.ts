import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import type { SpriteMaterialPresetInput } from "@ferrum2d/ferrum-web/labs";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { spriteMaterialsControls as text } from "./messages";
import scene from "./scene.json";

const modes = ["original", "palette", "hit", "outline"] as const;
type Mode = typeof modes[number];
const clearColor: [number, number, number, number] = [.085, .16, .22, 1];
const documentFor = (mode: Mode) => ({ ...scene, variables: [{ ...scene.variables[0], default: modes.indexOf(mode) }] }) as unknown as SceneAuthoringDocumentSpec;

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let active: Mode = "original", last = -Infinity;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      webgl2: { clearColor }, webgpu: { clearColor },
      dataScene: documentFor(active),
      assets: {
        textures: { scout: new URL("examples/sprite-materials/scout.png", document.baseURI).href },
        textureOptions: { scout: { colorSpace: "none" } },
      },
      onFrame({ frame, rendererStats, fps }) {
        const now = performance.now();
        if (rendererBackend === "custom" || now - last < 200) return;
        last = now;
        host.report({ renderer: rendererBackend, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, extra: [{ label: text.material, value: text[active] }] });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, renderer, rendererBackend, dataScene } = runtime;
    if (!dataScene || !renderer.setSpriteMaterial) throw new Error("Expected a Data Scene and sprite materials.");
    const materials: Record<Mode, SpriteMaterialPresetInput> = {
      original: false,
      palette: { paletteSwap: [{ textureId: engine.textureId("scout"), colors: [
        { from: "#46768b", to: "#cc8154" }, { from: "#b6c3bd", to: "#ffcc79" },
      ] }] },
      hit: { colorMix: { color: [1, .15, .1, 1], amount: .8, preserveAlpha: true } },
      outline: { outline: { color: [.35, .85, 1, 1], thickness: 2, directions: "eight" } },
    };
    function apply(mode: Mode): void {
      renderer.setSpriteMaterial!(materials[mode]);
      active = mode;
      dataScene!.variables.set("material", modes.indexOf(mode));
      host.showScene(documentFor(mode), "scout");
      last = -Infinity;
    }
    const choice = controls.choice({ label: text.material, value: active, options: modes.map(value => ({ value, text: text[value] })),
      onChange(value) { apply(value as Mode); } });
    apply(active);
    runtime.start();
    return { reset() { choice.set("original"); apply("original"); }, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}
