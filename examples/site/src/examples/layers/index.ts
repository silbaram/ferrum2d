import { createFerrumRuntime, decodeRenderCommands } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, onCanvasActivate, type ExampleHost, type ExampleSession } from "../../example";
import { layersControls as text } from "./messages";
import scene from "./scene.json";

const DEFAULTS = { layer: 2, sortOrder: 3 };

function documentFor(values: typeof DEFAULTS): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  const amber = document.sceneComposition.fragments.main.instances.find(item => item.id === "amber")!;
  Object.assign(amber.props.components.visual, values);
  return document as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const owner = createOwner(host.signal);
  try {
    let values = { ...DEFAULTS }, queued = 0, last = -Infinity;
    const url = (file: string) => new URL(`examples/layers/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, signal: host.signal, rendererPreference: host.renderer, releaseCanvasContext: true,
      autostart: false, dataScene: documentFor(values),
      assets: { textures: { mat: url("mat"), teal: url("teal"), amber: url("amber") } },
      onFrame: ({ frame, rendererStats, fps }) => {
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const top = decodeRenderCommands(frame.renderCommandBuffer).at(-1);
        const front = top && cards.get(top.textureId);
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: front ? [{ label: text.front, value: front }] : [],
        });
      },
    });
    owner.own(() => runtime.destroy());
    host.signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const cards = new Map([[engine.textureId("teal"), text.teal], [engine.textureId("amber"), text.amber]]);

    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (host.signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        host.showScene(document, "amber");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const layer = host.controls.slider({ label: text.layer, min: 1, max: 4, step: 1, value: DEFAULTS.layer,
      onInput: value => { values.layer = value; apply(); } });
    const sort = host.controls.slider({ label: text.sort, min: 0, max: 6, step: 1, value: DEFAULTS.sortOrder,
      onInput: value => { values.sortOrder = value; apply(); } });
    onCanvasActivate(host.canvas, host.signal, () => {
      const amberInFront = values.layer > 2 || (values.layer === 2 && values.sortOrder >= 2);
      values = { layer: 2, sortOrder: amberInFront ? 1 : 3 };
      layer.set(values.layer); sort.set(values.sortOrder);
      apply();
    });
    host.controls.hint(text.hint);
    host.showScene(documentFor(values), "amber");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        layer.set(DEFAULTS.layer); sort.set(DEFAULTS.sortOrder);
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
