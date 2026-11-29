import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { lightingControls as text } from "./messages";
import scene from "./scene.json";

const COLORS = [
  { label: text.warm, rgb: [1, 0.63, 0.27] },
  { label: text.cool, rgb: [0.28, 0.72, 1] },
];
const DEFAULTS = { enabled: true, x: 230, color: 0 };

function documentFor(values: typeof DEFAULTS): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  const light = document.lighting.pointLights[0]!;
  document.lighting.enabled = values.enabled;
  light.x = values.x;
  light.color = COLORS[values.color]!.rgb;
  return document as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, applied = documentFor(values), appliedColor = DEFAULTS.color;
    let queued = 0, lastReport = -Infinity;
    const url = (file: string) => new URL(`examples/lighting/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      dataScene: applied,
      assets: {
        textures: { room: url("room"), ceramic: url("ceramic"), normal: url("ceramic-normal") },
        textureOptions: { normal: { colorSpace: "none" } },
      },
      lighting: frame => canvas.clientWidth > 0 && canvas.clientHeight > 0
        ? view.lighting(applied.lighting!, view.snapshot(frame))
        : false,
      onFrame: ({ frame, fps, rendererStats }) => {
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.position, value: applied.lighting!.pointLights![0]!.x },
            { label: text.color, value: applied.lighting!.enabled ? COLORS[appliedColor]!.label : text.original },
            { label: text.normals, value: rendererStats.normalDrawCalls ?? 0 },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const { view } = dataScene;
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        applied = document; appliedColor = values.color;
        host.showScene(document, "ceramic");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const enabled = controls.toggle({
      label: text.enabled, value: DEFAULTS.enabled,
      onChange: value => { values.enabled = value; apply(); },
    });
    const position = controls.slider({
      label: text.position, min: 140, max: 500, step: 10, value: DEFAULTS.x,
      onInput: value => { values.x = value; apply(); },
    });
    const color = controls.choice({
      label: text.color, value: "0",
      options: COLORS.map((item, i) => ({ value: String(i), text: item.label })),
      onChange: value => { values.color = Number(value); apply(); },
    });
    controls.hint(text.hint);
    host.showScene(applied, "ceramic");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        enabled.set(DEFAULTS.enabled); position.set(DEFAULTS.x); color.set("0"); apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
