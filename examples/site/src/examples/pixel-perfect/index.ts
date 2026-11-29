import { createFerrumRuntime, decodeRenderCommands } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { pixelPerfectControls as text } from "./messages";
import scene from "./scene.json";

const DEFAULTS = { width: 320, snap: true, offset: 0.5 };
const FIT = { width: 640, height: 384 };
const widths = [0, 160, 320];
const height = (width: number) => width * 3 / 5;

function documentFor(values: typeof DEFAULTS): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  const pointer = document.sceneComposition.fragments.main.instances.find(item => item.id === "pointer")!;
  pointer.x = 320 + values.offset;
  const display = values.width === 0
    ? { fit: FIT, pixelPerfect: false }
    : { fit: false, pixelPerfect: { ...document.display.pixelPerfect, width: values.width, height: height(values.width), snap: values.snap } };
  return { ...document, display } as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const owner = createOwner(host.signal);
  try {
    let values = { ...DEFAULTS }, last = -Infinity, queued = 0;
    const url = (file: string) => new URL(`examples/pixel-perfect/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, rendererPreference: host.renderer, signal: host.signal, releaseCanvasContext: true,
      autostart: false, dataScene: documentFor(values), assets: { textures: { grid: url("grid"), pointer: url("pointer"), reference: url("reference") } },
      onFrame: ({ fps, frame, rendererStats }) => {
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const p = runtime.renderer.pixelPerfectPresentation?.();
        const pointer = decodeRenderCommands(frame.renderCommandBuffer).find(command => command.textureId === pointerId);
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: pointer ? [
            { label: text.resolution, value: p ? `${p.sourceWidth} × ${p.sourceHeight}` : text.fit },
            { label: text.scale, value: p ? `${Number(p.scale.toFixed(2))}×` : "—" },
            { label: text.world, value: (320 + values.offset).toFixed(2) },
            { label: text.command, value: pointer.x.toFixed(2) },
            { label: text.snap, value: p?.settings.snap ? text.on : text.off },
          ] : [],
        });
      },
    });
    owner.own(() => runtime.destroy());
    host.signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const pointerId = engine.textureId("pointer");
    const frameVirtualView = () => {
      if (values.width === 0) return;
      // Pixel-perfect and display.fit are mutually exclusive. Keep the world framing fixed across virtual sizes.
      dataScene.view.setZoom(values.width / FIT.width);
      dataScene.view.setCamera({ x: FIT.width / 2, y: FIT.height / 2 });
    };
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (host.signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        frameVirtualView();
        host.showScene(document, "pointer");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const resolution = host.controls.choice({
      label: text.resolution, value: String(DEFAULTS.width),
      options: widths.map(width => ({ value: String(width), text: width === 0 ? text.fit : { ko: `${width} × ${height(width)}`, en: `${width} × ${height(width)}` } })),
      onChange: width => { values.width = Number(width); apply(); },
    });
    const snap = host.controls.toggle({ label: text.snap, value: DEFAULTS.snap, onChange: value => { values.snap = value; apply(); } });
    const shift = host.controls.slider({ label: text.shift, min: 0, max: 16, step: 0.25, value: DEFAULTS.offset,
      onInput: value => { values.offset = value; apply(); } });
    host.controls.hint(text.hint);
    frameVirtualView();
    host.showScene(documentFor(values), "pointer");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        resolution.set(String(DEFAULTS.width)); snap.set(DEFAULTS.snap); shift.set(DEFAULTS.offset);
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
