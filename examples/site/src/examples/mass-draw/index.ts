import { createFerrumRuntime, decodeRenderCommands } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { massDrawControls as text } from "./messages";
import scene from "./scene.json";

const TEXTURES = ["mint", "amber", "violet"];
const DEFAULTS = { count: scene.sceneComposition.fragments.main.instances.length, mixed: false };
const CAPACITY = 2048;

function documentFor(values: typeof DEFAULTS): SceneAuthoringDocumentSpec {
  if (values.count === DEFAULTS.count && !values.mixed) return scene as unknown as SceneAuthoringDocumentSpec;
  const instances = Array.from({ length: values.count }, (_, i) => {
    // An odd stride visits all 2048 cells and scatters the first few across the board.
    const cell = i * 1193 % CAPACITY;
    return {
      id: `token-${i}`,
      prefab: values.mixed ? TEXTURES[i % TEXTURES.length]! : "mint",
      x: cell % 64 * 10 + 5,
      y: Math.floor(cell / 64) * 12 + 6,
    };
  });
  return {
    ...scene,
    sceneComposition: { ...scene.sceneComposition, fragments: { main: { instances } } },
  } as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const owner = createOwner(host.signal);
  try {
    let values = { ...DEFAULTS }, queued = 0, last = -Infinity;
    const clearColor: [number, number, number, number] = [0.038, 0.076, 0.104, 1];
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, rendererPreference: host.renderer, signal: host.signal, releaseCanvasContext: true,
      autostart: false, dataScene: documentFor(values), webgl2: { clearColor }, webgpu: { clearColor },
      assets: { textures: Object.fromEntries(TEXTURES.map(name => [name, new URL(`examples/mass-draw/${name}.png`, document.baseURI).href])) },
      onFrame: ({ frame, fps, rendererStats }) => {
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const used = new Set(decodeRenderCommands(frame.renderCommandBuffer).map(command => command.textureId));
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [{ label: text.used, value: used.size }],
        });
      },
    });
    owner.own(() => runtime.destroy());
    host.signal.throwIfAborted();
    const { dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (host.signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        host.showScene(document);
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const count = host.controls.slider({ label: text.count, min: 64, max: CAPACITY, step: 64, value: DEFAULTS.count,
      onInput: value => { values.count = value; apply(); } });
    const mixed = host.controls.toggle({ label: text.mixed, value: DEFAULTS.mixed,
      onChange: value => { values.mixed = value; apply(); } });
    host.controls.hint(text.hint);
    host.showScene(documentFor(values));
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        count.set(DEFAULTS.count); mixed.set(DEFAULTS.mixed); apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
