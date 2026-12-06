import { createFerrumRuntime, decodeRenderCommands } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, siteUi, type ExampleHost, type ExampleSession } from "../../example";
import { translate } from "../../locale";
import { gameUiControls as text } from "./messages";
import scene from "./scene.json";

// A fantasy RPG UI kit over a dim tavern, all drawn by the engine as sprites. The character window, the health and
// mana bars' frames, and the Use button are 9-slice sprites: they keep their corners and borders at any size, while the
// bar fills are plain sprites stretched to the value. "Stretch" draws the same pictures without 9-slice to compare.
// Tap a bag slot to select it and press Use: potions refill health or mana. The party meters at the top left are the
// runtime's HTML HUD, which screen readers can read.
// Art: scripts/assets/build-example-game-ui.mjs (2×; a 9-slice border texel is 2 world units).

const CENTER = { x: 384, y: 200 };
const STYLES = ["wood", "stone", "parchment"] as const;
type Style = (typeof STYLES)[number];
type Button = "normal" | "hover" | "pressed";
const BUTTON_FRAME: Record<Button, number> = { normal: 0, hover: 1, pressed: 2 };
const ITEMS = ["sword", "shield", "redPotion", "bluePotion", "key", "gold", "scroll", "gem"] as const;
const COUNTS = [1, 1, 3, 2, 1, 25, 1, 1];
const variable = (name: string) => scene.variables.find(item => item.name === name)!.default;
const DEFAULTS = {
  width: 320, height: 272, style: "wood" as Style, sliced: true,
  health: variable("player.health"), mana: variable("player.mana"), selected: 2, counts: COUNTS,
};
type Values = typeof DEFAULTS;
type Instance = (typeof scene.sceneComposition.fragments.main.instances)[number];
type Visual = Instance["props"]["components"]["visual"] & { nineSlice?: unknown };
const OFFSTAGE = -200;
const uv = (index: number, columns: number, row = 0, rows = 1) =>
  ({ u0: index / columns, v0: row / rows, u1: (index + 1) / columns, v1: (row + 1) / rows });
const NINE_SLICE = Object.fromEntries(scene.sceneComposition.fragments.main.instances
  .flatMap(item => "nineSlice" in item.props.components.visual ? [[item.id, (item.props.components.visual as Visual).nineSlice]] : []));

/** Where every part of the window sits for a window size; matches scene.json at the default size. */
function layout(width: number, height: number) {
  const x0 = CENTER.x - width / 2, y0 = CENTER.y - height / 2, bar = width - 48;
  return {
    window: { x: CENTER.x, y: CENTER.y, width, height },
    bars: [0, 1].map(row => ({ x: x0 + 24 + bar / 2, y: y0 + 36 + 24 * row, width: bar, inner: x0 + 32, innerWidth: bar - 16 })),
    slots: ITEMS.map((_, i) => ({ x: x0 + 44 + (i % 4) * 48, y: y0 + 104 + Math.floor(i / 4) * 48 })),
    button: { x: x0 + width - 80, y: y0 + height - 44, width: 112, height: 40 },
  };
}

function documentFor(values: Values, button: Button): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  const parts = layout(values.width, values.height);
  const place = (id: string, x: number, y: number, size?: { width: number; height: number }) => {
    const item = document.sceneComposition.fragments.main.instances.find(entry => entry.id === id)!;
    item.x = x; item.y = y;
    const visual = item.props.components.visual as Visual;
    if (size) { visual.width = size.width; visual.height = size.height; }
    if (id in NINE_SLICE) {
      if (values.sliced) visual.nineSlice = NINE_SLICE[id]; else delete visual.nineSlice;
    }
    return visual;
  };
  place("window", parts.window.x, parts.window.y, parts.window).frame = uv(STYLES.indexOf(values.style), 3);
  [values.health, values.mana].forEach((value, row) => {
    const bar = parts.bars[row]!, name = row ? "mp" : "hp", fill = bar.innerWidth * value / 100;
    place(`${name}-frame`, bar.x, bar.y, { width: bar.width, height: 16 });
    // An empty bar has no fill to draw; a sprite needs a positive width.
    if (fill > 0) place(`${name}-fill`, bar.inner + fill / 2, bar.y, { width: fill, height: 8 });
    else place(`${name}-fill`, OFFSTAGE, OFFSTAGE, { width: 1, height: 8 });
  });
  parts.slots.forEach((slot, i) => {
    place(`slot-${i}`, slot.x, slot.y).frame = uv(i === values.selected ? 1 : 0, 2);
    if (values.counts[i]! > 0) place(`item-${i}`, slot.x, slot.y); else place(`item-${i}`, OFFSTAGE, OFFSTAGE);
  });
  place("button", parts.button.x, parts.button.y).frame = uv(BUTTON_FRAME[button], 3);
  place("button-icon", parts.button.x, parts.button.y + (button === "pressed" ? 2 : 0));
  for (const entry of document.variables) entry.default = entry.name === "player.health" ? values.health : values.mana;
  return document as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { signal, canvas, controls } = host;
  const owner = createOwner(signal);
  try {
    let values: Values = { ...DEFAULTS, counts: [...COUNTS] }, button: Button = "normal", last = -Infinity, queued = 0;
    let used: keyof typeof text.used = "none";
    const url = (file: string) => new URL(`examples/game-ui/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true,
      autostart: false, dataScene: documentFor(values, button),
      assets: { textures: Object.fromEntries(["tavern", "frames", "buttons", "slots", "icons", "bars"].map(id => [id, url(id)])) },
      uiParent: host.overlay, ui: siteUi,
      hud: {
        panelId: "party", region: "top-left",
        components: () => [
          { id: "health", type: "meter", label: translate(text.health), max: 100, value: values.health },
          { id: "mana", type: "meter", label: translate(text.mana), max: 100, value: values.mana },
        ],
      },
      onFrame: ({ fps, frame, rendererStats }) => {
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        // The window frame alone: one command when stretched, nine pieces with 9-slice; the smallest is a corner.
        const pieces = decodeRenderCommands(frame.renderCommandBuffer).filter(command => command.textureId === framesId);
        const corner = pieces.reduce((min, piece) => piece.width * piece.height < min.width * min.height ? piece : min, pieces[0] ?? { width: 0, height: 0 });
        const resources = runtime.renderer.resourceStats?.();
        const item = ITEMS[values.selected]!;
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.health, value: `${values.health}%` },
            { label: text.mana, value: `${values.mana}%` },
            { label: text.selected, value: `${translate(text.items[item])} × ${values.counts[values.selected]}` },
            { label: text.lastUse, value: text.used[used] },
            { label: text.pieces, value: pieces.length },
            { label: text.corner, value: pieces.length ? `${Math.round(corner.width)} × ${Math.round(corner.height)}` : "—" },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { dataScene, engine, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend, framesId = engine.textureId("frames");
    const { view } = dataScene;
    const show = () => host.showScene(documentFor(values, "normal"), "window");
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        dataScene.reapply(documentFor(values, button));
        last = -Infinity;
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const change = (next: Partial<Values>) => { values = { ...values, ...next }; apply(); show(); };
    const width = controls.slider({ label: text.width, min: 240, max: 400, step: 8, value: DEFAULTS.width, onInput: value => change({ width: value }) });
    const height = controls.slider({ label: text.height, min: 248, max: 320, step: 8, value: DEFAULTS.height, onInput: value => change({ height: value }) });
    const style = controls.choice({ label: text.style, value: DEFAULTS.style, options: STYLES.map(value => ({ value, text: text[value] })),
      onChange: value => change({ style: value as Style }) });
    const drawing = controls.choice({ label: text.drawing, value: "sliced",
      options: [{ value: "sliced", text: text.sliced }, { value: "stretched", text: text.stretched }],
      onChange: value => change({ sliced: value === "sliced" }) });
    const health = controls.slider({ label: text.health, min: 0, max: 100, step: 5, value: DEFAULTS.health, unit: "%", onInput: value => change({ health: value }) });
    const mana = controls.slider({ label: text.mana, min: 0, max: 100, step: 5, value: DEFAULTS.mana, unit: "%", onInput: value => change({ mana: value }) });
    controls.hint(text.hint);

    /** What the pointer is over: a bag slot, the Use button, or nothing. */
    const hit = (event: PointerEvent): number | "button" | undefined => {
      const point = view.pointerToWorld({ x: event.clientX, y: event.clientY });
      const parts = layout(values.width, values.height), b = parts.button;
      if (Math.abs(point.x - b.x) <= b.width / 2 && Math.abs(point.y - b.y) <= b.height / 2) return "button";
      const slot = parts.slots.findIndex(s => Math.abs(point.x - s.x) <= 20 && Math.abs(point.y - s.y) <= 20);
      return slot >= 0 ? slot : undefined;
    };
    const setButton = (next: Button) => { if (next !== button) { button = next; apply(); } };
    function use(): void {
      const item = ITEMS[values.selected]!, count = values.counts[values.selected]!;
      if (count <= 0 || (item !== "redPotion" && item !== "bluePotion")) { used = "cannot"; last = -Infinity; return; }
      const counts = values.counts.slice();
      counts[values.selected] = count - 1;
      used = item;
      if (item === "redPotion") { values = { ...values, counts, health: Math.min(100, values.health + 25) }; health.set(values.health); }
      else { values = { ...values, counts, mana: Math.min(100, values.mana + 25) }; mana.set(values.mana); }
      apply(); show();
    }
    canvas.addEventListener("pointermove", event => setButton(hit(event) === "button" ? (event.buttons ? "pressed" : "hover") : "normal"), { signal });
    canvas.addEventListener("pointerleave", () => setButton("normal"), { signal });
    canvas.addEventListener("pointerdown", event => {
      const target = hit(event);
      if (target === "button") { setButton("pressed"); return; }
      if (typeof target === "number" && target !== values.selected) { used = "none"; change({ selected: target }); }
    }, { signal });
    canvas.addEventListener("pointerup", event => {
      if (button !== "pressed") return;
      const over = hit(event) === "button";
      setButton(over ? "hover" : "normal");
      if (over) use();
    }, { signal });
    show();
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS, counts: [...COUNTS] }; button = "normal"; used = "none";
        width.set(DEFAULTS.width); height.set(DEFAULTS.height); style.set(DEFAULTS.style); drawing.set("sliced");
        health.set(DEFAULTS.health); mana.set(DEFAULTS.mana);
        apply(); show();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
