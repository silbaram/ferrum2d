import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec, SceneCompositionFragmentInstanceSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText } from "../../locale";
import { spriteControls as text } from "./messages";
import scene from "./scene.json";

// Sprite drawing: stickers cut from one sheet, each with its own position, rotation, scale, pivot, tint and
// opacity, and a memo drawn as a 9-slice that stretches to any size. The memo's pins and shadow are primitive
// shapes, drawn without a picture; the runtime provides their white shape textures. sheet.png (4 × 2 cells of
// 32 px), note.png and desk.png come from scripts/assets/build-example-sprite.mjs.

const WORLD = { width: 640, height: 384 };
/** A sticker's size in the world at scale 1: one 32 px cell drawn at 2×. */
const SIZE = 64;
const SHEET = { columns: 4, rows: 2, cellPixels: 32, left: 40, top: 228 };
const STICKERS = ["crateA", "crateB", "crateC", "jar", "plant", "rocket", "drone", "star", "robot"] as const;
type StickerId = typeof STICKERS[number];
const ORIGINS = { center: { x: 0.5, y: 0.5 }, bottom: { x: 0.5, y: 1 }, corner: { x: 0, y: 0 } } as const;
type Origin = keyof typeof ORIGINS;
interface Sticker { cell: number; x: number; y: number; rotation: number; scale: number; origin: Origin; color: string; opacity: number }
const SPIN_DEGREES_PER_SECOND = 90;
/** The memo's top-left corner stays put; width and height stretch it right and down. */
const MEMO = { x: 340, y: 30 };
interface Memo { width: number; height: number; nineSlice: boolean }

const COLORS = [
  { value: "#ffffff", text: text.original },
  { value: "#ff8a80", text: text.red },
  { value: "#ffd180", text: text.orange },
  { value: "#b9f6ca", text: text.green },
  { value: "#80d8ff", text: text.blue },
];

interface Frame { u0: number; v0: number; u1: number; v1: number }
/** The part of the scene document this example edits. */
interface Instance {
  id: string;
  prefab: string;
  x: number;
  y: number;
  rotationRadians?: number;
  scale?: number;
  props: { components: { visual: { kind: "sprite"; texture: string; width: number; height: number; frame?: Frame; originX?: number; originY?: number; tint?: string; layer: number }; collider: string; layer: string } };
}
interface SceneDocument { sceneComposition: { fragments: { main: { instances: Instance[] } } } }
/** The memo and its shapes, which this example sizes. */
interface Part { id: string; x: number; y: number; props: { components: { visual: { width?: number; height?: number; nineSlice?: unknown } } } }

const frameOf = (cell: number): Frame => {
  const column = cell % SHEET.columns, row = Math.floor(cell / SHEET.columns);
  return { u0: column / SHEET.columns, v0: row / SHEET.rows, u1: (column + 1) / SHEET.columns, v1: (row + 1) / SHEET.rows };
};
const frameText = (frame: Frame) => `u ${frame.u0}–${frame.u1} · v ${frame.v0}–${frame.v1}`;
const wrap = (degrees: number) => ((degrees + 180) % 360 + 360) % 360 - 180;

/** The stickers as the scene file starts them. */
const FIRST = Object.fromEntries((scene.sceneComposition.fragments.main.instances as unknown as Instance[])
  .filter(instance => (STICKERS as readonly string[]).includes(instance.id))
  .map(instance => {
    const visual = instance.props.components.visual, frame = visual.frame!;
    const tint = visual.tint ?? "#ffffffff";
    const sticker: Sticker = {
      cell: Math.round(frame.v0 * SHEET.rows) * SHEET.columns + Math.round(frame.u0 * SHEET.columns),
      x: instance.x, y: instance.y, scale: instance.scale ?? 1,
      rotation: Math.round((instance.rotationRadians ?? 0) * 180 / Math.PI),
      origin: (Object.keys(ORIGINS) as Origin[]).find(key => ORIGINS[key].x === visual.originX && ORIGINS[key].y === visual.originY) ?? "center",
      color: tint.slice(0, 7), opacity: Math.round(parseInt(tint.slice(7, 9) || "ff", 16) / 255 * 100),
    };
    return [instance.id, sticker];
  })) as Record<StickerId, Sticker>;

/** The memo as the scene file starts it, and its 9-slice. */
const memoVisual = (scene.sceneComposition.fragments.main.instances as unknown as Part[]).find(part => part.id === "memo")!.props.components.visual;
const FIRST_MEMO: Memo = { width: memoVisual.width!, height: memoVisual.height!, nineSlice: true };
const NINE_SLICE = memoVisual.nineSlice;
const partAt = (id: string) => (scene.sceneComposition.fragments.main.instances as unknown as Part[]).find(part => part.id === id)!;
const PINS = { right: partAt("pin-right").y, shine: partAt("pin-right-shine").y };

/** The scene with these stickers and this memo: drawing properties are scene data, the engine draws them. */
function documentFor(stickers: Record<StickerId, Sticker>, selected: StickerId, ghost: boolean, memo: Memo): SceneDocument {
  const document = structuredClone(scene) as unknown as SceneDocument;
  const instances = document.sceneComposition.fragments.main.instances;
  // Without its 9-slice the memo's picture stretches whole, corners and band included.
  const parts = Object.fromEntries((instances as unknown as Part[]).map(part => [part.id, part]));
  const memoPart = parts.memo!.props.components.visual;
  memoPart.width = memo.width; memoPart.height = memo.height;
  if (memo.nineSlice) memoPart.nineSlice = NINE_SLICE; else delete memoPart.nineSlice;
  Object.assign(parts["memo-shadow"]!, { x: MEMO.x + memo.width / 2 + 4, y: MEMO.y + memo.height / 2 + 4 });
  Object.assign(parts["memo-shadow"]!.props.components.visual, { width: memo.width, height: memo.height });
  Object.assign(parts["pin-right"]!, { x: MEMO.x + memo.width - 16 });
  Object.assign(parts["pin-right-shine"]!, { x: MEMO.x + memo.width - 18 });
  for (const instance of instances) {
    const sticker = stickers[instance.id as StickerId];
    if (sticker) write(instance, sticker, sticker.color + alphaHex(sticker.opacity));
  }
  if (ghost) instances.splice(instances.findIndex(instance => instance.id === STICKERS[0]), 0, ghostOf(stickers, selected));
  return document;
}
const spec = (document: SceneDocument) => document as unknown as SceneAuthoringDocumentSpec;
const alphaHex = (opacity: number) => Math.round(opacity / 100 * 255).toString(16).padStart(2, "0");
const radians = (degrees: number) => Number((degrees * Math.PI / 180).toFixed(4));
function write(instance: Instance, sticker: Sticker, tint: string): void {
  instance.x = sticker.x;
  instance.y = sticker.y;
  instance.rotationRadians = radians(sticker.rotation);
  instance.scale = sticker.scale;
  const visual = instance.props.components.visual;
  visual.frame = frameOf(sticker.cell);
  visual.originX = ORIGINS[sticker.origin].x;
  visual.originY = ORIGINS[sticker.origin].y;
  visual.tint = tint;
}
/** A faded copy of the selected sticker where it started, under every sticker. */
function ghostOf(stickers: Record<StickerId, Sticker>, selected: StickerId): Instance {
  const start = structuredClone((scene.sceneComposition.fragments.main.instances as unknown as Instance[]).find(instance => instance.id === selected)!);
  start.id = "start";
  start.props.components.visual.layer = 3;
  write(start, { ...FIRST[selected], cell: stickers[selected].cell }, "#ffffff40");
  return start;
}
/** The live edit for one sticker: the same values documentFor writes, without applying the scene again. */
function stickerUpdate(id: StickerId, sticker: Sticker) {
  const origin = ORIGINS[sticker.origin];
  return {
    instance: id, x: sticker.x, y: sticker.y, rotationRadians: radians(sticker.rotation),
    width: SIZE * sticker.scale, height: SIZE * sticker.scale, originX: origin.x, originY: origin.y,
    tint: sticker.color, opacity: parseInt(alphaHex(sticker.opacity), 16) / 255,
  };
}
/** The memo, its shadow and its right pins follow the memo's size; its top-left corner stays put. */
function memoUpdates(memo: Memo) {
  return [
    { instance: "memo", width: memo.width, height: memo.height },
    { instance: "memo-shadow", x: MEMO.x + memo.width / 2 + 4, y: MEMO.y + memo.height / 2 + 4, width: memo.width, height: memo.height },
    { instance: "pin-right", x: MEMO.x + memo.width - 16, y: PINS.right },
    { instance: "pin-right-shine", x: MEMO.x + memo.width - 18, y: PINS.shine },
  ];
}

/** The sheet's pixels, so a tap picks a sticker only where its picture is drawn. */
async function loadPixels(src: string): Promise<ImageData> {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const url = (file: string) => new URL(`examples/sprite/${file}.png`, document.baseURI).href;
    let stickers = structuredClone(FIRST), memo = { ...FIRST_MEMO }, selected: StickerId = "robot", ghost = true, spin = false, last = 0;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true,
      // Primitive shapes need no picture: the runtime loads their shape textures when the scene uses them.
      assets: { textures: { desk: url("desk"), sheet: url("sheet"), note: url("note") } },
      dataScene: spec(documentFor(stickers, selected, ghost, memo)), autostart: false,
      onFrame: ({ frame, rendererStats, fps }) => {
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        const sticker = stickers[selected];
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.selected, value: text.pictures[sticker.cell]! },
            { label: text.cell, value: `${sticker.cell + 1} / ${SHEET.columns * SHEET.rows}` },
          ] });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const { view } = dataScene;
    const pixels = await loadPixels(url("sheet"));
    signal.throwIfAborted();

    // Marks over the picture: the selected sticker's box and pivot, and the cell of the sheet it uses.
    const marks = el("div", "sprite-marks");
    const box = el("div", "sprite-box");
    const name = el("span", "sprite-name");
    const nameText = document.createTextNode("");
    name.append(nameText);
    const pivot = el("span", "pivot");
    const cellMark = el("div", "sheet-cell");
    const caption = el("span", "sheet-caption");
    const captionText = document.createTextNode("");
    caption.append(captionText);
    marks.append(cellMark, caption, box, name, pivot);
    overlay.append(marks);
    owner.own(() => marks.remove());
    const place = () => {
      if (canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
      const origin = view.worldToScreen({ x: 0, y: 0 }), unit = view.worldToScreen({ x: 1, y: 0 }).x - origin.x;
      const sticker = stickers[selected], anchor = ORIGINS[sticker.origin], side = SIZE * sticker.scale * unit;
      const at = view.worldToScreen({ x: sticker.x, y: sticker.y });
      box.style.width = box.style.height = `${side}px`;
      box.style.transform = `translate(${at.x}px, ${at.y}px) rotate(${sticker.rotation}deg) translate(${-anchor.x * side}px, ${-anchor.y * side}px)`;
      pivot.style.transform = `translate(${at.x}px, ${at.y}px)`;
      // The name sits above the box's highest corner.
      const angle = sticker.rotation * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
      const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => {
        const dx = (u! - anchor.x) * side, dy = (v! - anchor.y) * side;
        return { x: at.x + dx * cos - dy * sin, y: at.y + dx * sin + dy * cos };
      });
      const top = corners.reduce((best, corner) => corner.y < best.y ? corner : best);
      name.style.transform = `translate(${top.x}px, ${top.y}px) translate(-50%, calc(-100% - 6px))`;
      setUiText(nameText, text.pictures[sticker.cell]!);
      const column = sticker.cell % SHEET.columns, row = Math.floor(sticker.cell / SHEET.columns);
      const cellAt = view.worldToScreen({ x: SHEET.left + column * SIZE, y: SHEET.top + row * SIZE });
      cellMark.style.width = cellMark.style.height = `${SIZE * unit}px`;
      cellMark.style.transform = `translate(${cellAt.x}px, ${cellAt.y}px)`;
      const sheetAt = view.worldToScreen({ x: SHEET.left, y: SHEET.top });
      caption.style.transform = `translate(${sheetAt.x}px, ${sheetAt.y}px) translateY(calc(-100% - 8px))`;
      setUiText(captionText, text.cellCaption(sticker.cell + 1, frameText(frameOf(sticker.cell))));
    };
    const resize = new ResizeObserver(place);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());

    // Setting changes reach the running scene at most once a frame. Position, rotation, scale, pivot, tint and
    // opacity are live sprite edits, and the start ghost is added or removed as an instance; every entity keeps
    // its handle. A new sheet cell or turning the 9-slice on or off changes what the sprite draws, which the scene
    // document holds, so those apply the edited document again.
    let queued = 0, shownAt = 0, rebuild = false, ghostChanged = false, memoChanged = false;
    const changed = new Set<StickerId>();
    const flush = () => {
      queued = 0;
      if (signal.aborted) return;
      const document = documentFor(stickers, selected, ghost, memo);
      if (!rebuild && ghostChanged) {
        if (dataScene.result.entityHandles.start) dataScene.removeInstances(["start"]);
        if (ghost) dataScene.addInstances([ghostOf(stickers, selected) as unknown as SceneCompositionFragmentInstanceSpec]);
      }
      const updates = [...[...changed].map(id => stickerUpdate(id, stickers[id])), ...(memoChanged ? memoUpdates(memo) : [])];
      // A refused edit (it never should be here) falls back to applying the document.
      if (rebuild || updates.length > 0 && !dataScene.updateSprites(updates)) dataScene.reapply(spec(document));
      rebuild = ghostChanged = memoChanged = false;
      changed.clear();
      place();
      // While spinning, the scene file tab follows a few times a second instead of every frame.
      const now = performance.now();
      if (!spin || now - shownAt > 250) { host.showScene(document, selected); shownAt = now; }
    };
    const apply = (change: { sticker?: StickerId; rebuild?: boolean; ghost?: boolean; memo?: boolean } = {}) => {
      if (change.sticker) changed.add(change.sticker);
      rebuild ||= change.rebuild === true;
      ghostChanged ||= change.ghost === true;
      memoChanged ||= change.memo === true;
      if (!queued) queued = requestAnimationFrame(flush);
    };
    owner.own(() => cancelAnimationFrame(queued));
    const set = (patch: Partial<Sticker>) => {
      Object.assign(stickers[selected], patch);
      apply(patch.cell === undefined ? { sticker: selected } : { rebuild: true });
    };

    const showDisplay = () => {
      ghost = true; marks.hidden = false;
      host.display([
        { label: text.ghost, value: true, onChange: value => { ghost = value; apply({ ghost: true }); } },
        { label: text.marks, value: true, onChange: value => { marks.hidden = !value; } },
      ]);
    };
    showDisplay();
    const cell = controls.slider({ label: text.cell, min: 1, max: SHEET.columns * SHEET.rows, step: 1, value: FIRST[selected].cell + 1, onInput: value => set({ cell: value - 1 }) });
    const rotation = controls.slider({ label: text.rotation, min: -180, max: 180, step: 1, unit: "°", value: FIRST[selected].rotation, onInput: value => set({ rotation: value }) });
    const scale = controls.slider({ label: text.scale, min: 0.25, max: 2.5, step: 0.05, unit: "×", value: FIRST[selected].scale, onInput: value => set({ scale: value }) });
    const origin = controls.choice({ label: text.pivot, value: FIRST[selected].origin, onChange: value => set({ origin: value as Origin }),
      options: [{ value: "center", text: text.center }, { value: "bottom", text: text.bottom }, { value: "corner", text: text.corner }] });
    const color = controls.choice({ label: text.tint, value: FIRST[selected].color, onChange: value => set({ color: value }),
      options: COLORS.map(item => ({ ...item, color: item.value })) });
    const opacity = controls.slider({ label: text.opacity, min: 0, max: 100, step: 1, unit: "%", value: FIRST[selected].opacity, onInput: value => set({ opacity: value }) });
    const spinSwitch = controls.toggle({ label: text.spin, value: false, onChange: value => { spin = value; spinTime = 0; apply(); } });
    const setMemo = (patch: Partial<Memo>) => {
      memo = { ...memo, ...patch };
      apply(patch.nineSlice === undefined ? { memo: true } : { rebuild: true });
    };
    const memoWidth = controls.slider({ label: text.memoWidth, min: 64, max: 240, step: 8, unit: "px", value: FIRST_MEMO.width, onInput: value => setMemo({ width: value }) });
    const memoHeight = controls.slider({ label: text.memoHeight, min: 40, max: 112, step: 8, unit: "px", value: FIRST_MEMO.height, onInput: value => setMemo({ height: value }) });
    const nineSlice = controls.toggle({ label: text.nineSlice, value: FIRST_MEMO.nineSlice, onChange: value => setMemo({ nineSlice: value }) });
    controls.hint(text.hint);

    /** Shows the selected sticker's values in the rows. */
    const select = (id: StickerId) => {
      selected = id;
      const sticker = stickers[id];
      cell.set(sticker.cell + 1); rotation.set(Math.round(sticker.rotation)); scale.set(sticker.scale);
      origin.set(sticker.origin); color.set(sticker.color); opacity.set(sticker.opacity);
      apply({ ghost: true });
    };

    // Spin turns the selected sticker a quarter turn a second around its pivot.
    let spinTime = 0, spinFrame = 0;
    const turn = (time: number) => {
      spinFrame = requestAnimationFrame(turn);
      if (!spin) return;
      const seconds = spinTime ? Math.min(0.1, (time - spinTime) / 1000) : 0;
      spinTime = time;
      const next = wrap(stickers[selected].rotation + SPIN_DEGREES_PER_SECOND * seconds);
      rotation.set(Math.round(next));
      set({ rotation: next });
    };
    spinFrame = requestAnimationFrame(turn);
    owner.own(() => cancelAnimationFrame(spinFrame));

    /** The topmost sticker with a drawn pixel under this world point: later stickers are drawn on top. */
    const pick = (point: { x: number; y: number }) => [...STICKERS].reverse().find(id => {
      const sticker = stickers[id], anchor = ORIGINS[sticker.origin], angle = -sticker.rotation * Math.PI / 180;
      const dx = point.x - sticker.x, dy = point.y - sticker.y;
      const u = (dx * Math.cos(angle) - dy * Math.sin(angle)) / (SIZE * sticker.scale) + anchor.x;
      const v = (dx * Math.sin(angle) + dy * Math.cos(angle)) / (SIZE * sticker.scale) + anchor.y;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
      const x = (sticker.cell % SHEET.columns + u) * SHEET.cellPixels, y = (Math.floor(sticker.cell / SHEET.columns) + v) * SHEET.cellPixels;
      return pixels.data[(Math.floor(y) * pixels.width + Math.floor(x)) * 4 + 3]! > 40;
    });
    const sheetCell = (point: { x: number; y: number }) => {
      const column = Math.floor((point.x - SHEET.left) / SIZE), row = Math.floor((point.y - SHEET.top) / SIZE);
      return column >= 0 && column < SHEET.columns && row >= 0 && row < SHEET.rows ? row * SHEET.columns + column : undefined;
    };
    const clamp = (value: number, max: number) => Math.round(Math.min(max, Math.max(0, value)));
    const moveTo = (x: number, y: number) => set({ x: clamp(x, WORLD.width), y: clamp(y, WORLD.height) });

    // Tap a sticker to select and drag it; tap a cell of the sheet to give the selected sticker that cell.
    const world = (event: PointerEvent) => view.pointerToWorld({ x: event.clientX, y: event.clientY });
    let drag: { id: number; dx: number; dy: number } | undefined;
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "Enter Space ArrowLeft ArrowRight ArrowUp ArrowDown");
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      const point = world(event), hit = pick(point);
      if (hit) {
        if (hit !== selected) select(hit);
        drag = { id: event.pointerId, dx: stickers[hit].x - point.x, dy: stickers[hit].y - point.y };
        canvas.setPointerCapture(event.pointerId);
        canvas.dataset.cursor = "grabbing";
        event.preventDefault();
        return;
      }
      const index = sheetCell(point);
      if (index !== undefined) { cell.set(index + 1); set({ cell: index }); }
    }, { signal });
    canvas.addEventListener("pointermove", event => {
      const point = world(event);
      if (!drag) { canvas.dataset.cursor = pick(point) ? "grab" : sheetCell(point) !== undefined ? "pointer" : ""; return; }
      if (event.pointerId === drag.id) moveTo(point.x + drag.dx, point.y + drag.dy);
    }, { signal });
    const end = (event: PointerEvent) => { if (drag?.id === event.pointerId) { drag = undefined; canvas.dataset.cursor = "grab"; } };
    canvas.addEventListener("pointerup", end, { signal });
    canvas.addEventListener("pointercancel", end, { signal });
    const steps: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    canvas.addEventListener("keydown", event => {
      const step = steps[event.key];
      if (step) {
        event.preventDefault();
        const distance = event.shiftKey ? 32 : 8;
        moveTo(stickers[selected].x + step[0] * distance, stickers[selected].y + step[1] * distance);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (!event.repeat) select(STICKERS[(STICKERS.indexOf(selected) + 1) % STICKERS.length]!);
      }
    }, { signal });

    place();
    host.showScene(documentFor(stickers, selected, ghost, memo), selected);
    runtime.start();

    return {
      reset() {
        stickers = structuredClone(FIRST);
        memo = { ...FIRST_MEMO };
        memoWidth.set(memo.width); memoHeight.set(memo.height); nineSlice.set(memo.nineSlice);
        spin = false; spinSwitch.set(false);
        showDisplay();
        select("robot");
        apply({ rebuild: true });
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
