import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { textControls as text } from "./messages";
import scene from "./scene.json";

const WORDS = ["SIGNAL", "WAYPOINT", "LIFT"];
const ALIGNMENT = ["left", "center", "right"] as const;
const ALIGNMENT_LABELS = [text.left, text.center, text.right];
const DEFAULTS = { word: 0, scale: 5, alignment: 1 };
const FONT_ID = 1;
// Authored visual.layer 0 resolves to native layer 1000. World text takes the native layer directly.
const TEXT_RENDER_LAYER = 1001;

function documentFor(values: typeof DEFAULTS): SceneAuthoringDocumentSpec {
  return {
    ...scene,
    variables: [
      { name: "sign.word", scope: "scene", type: "integer", default: values.word },
      { name: "sign.scale", scope: "scene", type: "integer", default: values.scale },
      { name: "sign.alignment", scope: "scene", type: "integer", default: values.alignment },
    ],
  } as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, queued = 0, last = -Infinity;
    const url = (file: string) => new URL(`examples/text/${file}`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      assets: { textures: { board: url("board.png") } },
      dataScene: documentFor(values),
      onFrame: ({ frame, fps, rendererStats }) => {
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.glyphs, value: engine.worldTextGlyphCount() },
            { label: text.alignment, value: ALIGNMENT_LABELS[values.alignment]! },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    await engine.loadBitmapFont(FONT_ID, { image: url("station-font.png"), data: url("station-font.json") });
    signal.throwIfAborted();

    const drawText = () => {
      const { variables } = dataScene;
      if (!engine.setWorldText(1, {
        fontId: FONT_ID,
        text: WORDS[Number(variables.get("sign.word"))]!,
        x: 320, y: 154, scale: Number(variables.get("sign.scale")),
        alignment: ALIGNMENT[Number(variables.get("sign.alignment"))]!,
        color: [0.86, 1, 0.82, 1], renderLayer: TEXT_RENDER_LAYER,
      })) throw new Error("The bitmap text could not be applied.");
    };
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        drawText();
        host.showScene(document, "board");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const word = controls.choice({ label: text.word, value: "0",
      options: WORDS.map((name, i) => ({ value: String(i), text: { ko: name, en: name } })),
      onChange: value => { values.word = Number(value); apply(); },
    });
    const scale = controls.slider({ label: text.scale, min: 2, max: 6, step: 1, value: DEFAULTS.scale, unit: "×",
      onInput: value => { values.scale = value; apply(); },
    });
    const alignment = controls.choice({ label: text.alignment, value: "1",
      options: ALIGNMENT_LABELS.map((label, i) => ({ value: String(i), text: label })),
      onChange: value => { values.alignment = Number(value); apply(); },
    });
    controls.hint(text.hint);
    drawText();
    host.showScene(documentFor(values), "board");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        word.set("0"); scale.set(DEFAULTS.scale); alignment.set("1");
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
