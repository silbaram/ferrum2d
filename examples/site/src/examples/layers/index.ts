import { createFerrumRuntime, decodeRenderCommands } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, onCanvasActivate, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText } from "../../locale";
import { layersControls as text } from "./messages";
import scene from "./scene.json";

const DEFAULTS = { layer: 2, sortOrder: 3 };
/** Scene instance ids, which are also the texture names. */
const SPRITES = ["mat", "teal", "amber"] as const;
type Sprite = (typeof SPRITES)[number];
/** Where each tag sits, in world units: the map's top-right corner, above the teal card and under the amber card.
 * None of these spots is covered by a card, so a tag never hides part of the picture it describes. */
const TAG_ANCHORS: Record<Sprite, { x: number; y: number }> = {
  mat: { x: 632, y: 8 },
  teal: { x: 130, y: 50 },
  amber: { x: 506, y: 330 },
};

function documentFor(values: typeof DEFAULTS): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  const amber = document.sceneComposition.fragments.main.instances.find(item => item.id === "amber")!;
  Object.assign(amber.props.components.visual, values);
  return document as unknown as SceneAuthoringDocumentSpec;
}

/** Layer and sort order of every sprite, as the scene document gives them. */
function drawValues(values: typeof DEFAULTS): Record<Sprite, typeof DEFAULTS> {
  const instances = scene.sceneComposition.fragments.main.instances;
  const read = (id: Sprite) => {
    const visual = instances.find(item => item.id === id)!.props.components.visual;
    return { layer: visual.layer, sortOrder: visual.sortOrder ?? 0 };
  };
  return { mat: read("mat"), teal: read("teal"), amber: values };
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const owner = createOwner(host.signal);
  try {
    let values = { ...DEFAULTS }, applied = { ...DEFAULTS }, queued = 0, last = -Infinity, shown = "";
    const url = (file: string) => new URL(`examples/layers/${file}.png`, document.baseURI).href;

    // A tag per sprite over the picture: the engine's draw order and the sprite's layer and sort order.
    const tagLayer = el("div", "layer-tags");
    const tags = new Map(SPRITES.map(sprite => {
      const root = el("span", "layer-tag");
      root.dataset.sprite = sprite;
      const order = el("b", "layer-tag-order", "–");
      const numbers = document.createTextNode("");
      root.append(order, el("span", "layer-tag-name", text.tagNames[sprite]), " · ", numbers);
      tagLayer.append(root);
      return [sprite, { root, order, numbers }] as const;
    }));
    host.overlay.append(tagLayer);
    owner.own(() => tagLayer.remove());
    const resetDisplay = () => {
      tagLayer.hidden = false;
      host.display([{ label: text.tags, value: true, onChange: show => { tagLayer.hidden = !show; } }]);
    };
    resetDisplay();

    const runtime = await createFerrumRuntime({
      canvas: host.canvas, signal: host.signal, rendererPreference: host.renderer, releaseCanvasContext: true,
      autostart: false, dataScene: documentFor(values),
      assets: { textures: { mat: url("mat"), teal: url("teal"), amber: url("amber") } },
      onFrame: ({ frame, rendererStats, fps }) => {
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        // The engine sorts by layer, then sort order, and submits draw commands in that order.
        const order = decodeRenderCommands(frame.renderCommandBuffer)
          .map(command => sprites.get(command.textureId))
          .filter((sprite): sprite is Sprite => sprite !== undefined);
        const top = order.filter(sprite => sprite !== "mat").at(-1);
        showTags(order, top);
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: top ? [{ label: text.front, value: top === "teal" ? text.teal : text.amber }] : [],
        });
      },
    });
    owner.own(() => runtime.destroy());
    host.signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const sprites = new Map(SPRITES.map(sprite => [engine.textureId(sprite), sprite]));

    function showTags(order: readonly Sprite[], top: Sprite | undefined): void {
      const key = `${order.join()}|${applied.layer},${applied.sortOrder}`;
      if (key === shown) return;
      shown = key;
      const draw = drawValues(applied);
      for (const [sprite, tag] of tags) {
        const index = order.indexOf(sprite);
        tag.order.textContent = index < 0 ? "–" : String(index + 1);
        setUiText(tag.numbers, text.tagValues(draw[sprite].layer, draw[sprite].sortOrder));
        tag.root.toggleAttribute("data-top", sprite === top);
      }
    }

    const { view } = dataScene;
    const place = () => {
      if (host.canvas.clientWidth <= 0 || host.canvas.clientHeight <= 0) return;
      for (const [sprite, tag] of tags) {
        const at = view.worldToScreen(TAG_ANCHORS[sprite]);
        tag.root.style.left = `${at.x}px`; tag.root.style.top = `${at.y}px`;
      }
    };
    const resize = new ResizeObserver(place);
    resize.observe(host.canvas);
    owner.own(() => resize.disconnect());
    place();

    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (host.signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        applied = { ...values };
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
        resetDisplay();
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
