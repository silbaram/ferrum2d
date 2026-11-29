import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { PostProcessStackInput } from "@ferrum2d/ferrum-web";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { postprocessControls as text } from "./messages";
import scene from "./scene.json";

const EFFECTS = [text.original, text.bloom, text.crt, text.vignette];
const DEFAULTS = { effect: 0, strength: 60 };

function documentFor(values: typeof DEFAULTS): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  document.variables[0]!.default = values.effect;
  document.variables[1]!.default = values.strength;
  return document as unknown as SceneAuthoringDocumentSpec;
}

function effectFor(effect: number, percent: number): PostProcessStackInput {
  if (percent === 0) return false;
  const amount = percent / 100;
  switch (effect) {
    case 1: return { kind: "bloom", threshold: 0.56, intensity: amount * 1.4, radius: 4 };
    case 2: return { kind: "crt", curvature: amount * 0.08, scanlineIntensity: amount * 0.55 };
    case 3: return { kind: "vignette", intensity: amount, radius: 0.44, softness: 0.32 };
    default: return false;
  }
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const owner = createOwner(host.signal);
  try {
    let values = { ...DEFAULTS }, active = { ...DEFAULTS }, queued = 0, last = -Infinity;
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, rendererPreference: host.renderer, signal: host.signal, releaseCanvasContext: true,
      autostart: false, dataScene: documentFor(values),
      assets: { textures: { skyline: new URL("examples/postprocess/skyline.png", document.baseURI).href } },
      onFrame: ({ frame, fps, rendererStats }) => {
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.effect, value: EFFECTS[active.effect]! },
            { label: text.strength, value: `${active.strength}%` },
            { label: text.passes, value: rendererStats.postProcessPassCount },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    host.signal.throwIfAborted();
    const { dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom" || !runtime.renderer.setPostProcess) {
      throw new Error("Expected a Data Scene and a renderer with post-processing.");
    }
    const renderer = rendererBackend;
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (host.signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        active = {
          effect: Number(dataScene.variables.get("screen.effect")),
          strength: Number(dataScene.variables.get("screen.strength")),
        };
        runtime.renderer.setPostProcess!(effectFor(active.effect, active.strength));
        host.showScene(document, "skyline");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const effect = host.controls.choice({
      label: text.effect, value: "0",
      options: EFFECTS.map((label, i) => ({ value: String(i), text: label })),
      onChange: value => { values.effect = Number(value); apply(); },
    });
    const strength = host.controls.slider({
      label: text.strength, min: 0, max: 100, step: 5, value: DEFAULTS.strength, unit: "%",
      onInput: value => { values.strength = value; apply(); },
    });
    host.controls.hint(text.hint);
    host.showScene(documentFor(values), "skyline");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        effect.set("0"); strength.set(DEFAULTS.strength); apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
