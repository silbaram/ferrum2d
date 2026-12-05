import { createFerrumRuntime, type BitmapFontAtlasSpec } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText } from "../../locale";
import { textControls as text } from "./messages";
import scene from "./scene.json";

// Bitmap text: a station departure board. Every word on it is engine world text in one pixel font
// (scripts/assets/build-example-text.mjs): the board's cells, a clock, a scrolling line, a label anchored to the
// train, and a notice you write. The scene document holds only the sprites: the hall, the train, and two posts.
// Size, color, alignment, and the shadow go to every text; tracking and line height live in the font itself.

const FONT_ID = 1;
// Authored visual.layer n draws on engine layer 1000 + n: the hall 1000, the train 1001, the posts 1004. The
// shadows and the text go between, so the posts cover both ends of the scrolling line.
const SHADOW_LAYER = 1002;
const TEXT_LAYER = 1003;
/** A shadow is the same text again, one font pixel down and right, under the text. */
const SHADOW = 1000;
const SHADOW_COLOR: Color = [0.01, 0.03, 0.05, 0.8];
type Color = [number, number, number, number];
const COLOR: Record<"amber" | "white" | "sky" | "green" | "dim" | "red" | "chalk", Color> = {
  amber: [1, 0.72, 0.28, 1], white: [0.93, 0.95, 0.96, 1], sky: [0.62, 0.86, 1, 1], green: [0.55, 0.92, 0.6, 1],
  dim: [0.45, 0.55, 0.62, 1], red: [1, 0.36, 0.3, 1], chalk: [0.92, 0.95, 0.88, 1],
};
const TINTS = ["own", "amber", "green", "white"] as const;
type Tint = typeof TINTS[number];
const dimmed = ([r, g, b, a]: Color): Color => [r * 0.45, g * 0.45, b * 0.45, a];
interface Departure { time: string; train: string; to: string; platform: string; status: string }
const DEPARTURES: readonly Departure[] = [
  { time: "09:45", train: "KTX 101", to: "서울", platform: "3", status: "정시" },
  { time: "09:52", train: "ITX 1204", to: "강릉", platform: "1", status: "지연 5분" },
  { time: "10:03", train: "KTX 215", to: "부산", platform: "2", status: "정시" },
  { time: "10:10", train: "SRT 330", to: "대전", platform: "4", status: "정시" },
  { time: "10:24", train: "KTX 407", to: "부산", platform: "3", status: "지연 3분" },
  { time: "10:31", train: "ITX 1210", to: "서울", platform: "1", status: "정시" },
];
/** One text per cell so the columns line up. The board measures them, so it lays itself out again at every size. */
const COLUMNS = [
  { key: "time", label: "TIME" }, { key: "train", label: "TRAIN" }, { key: "to", label: "TO" },
  { key: "platform", label: "PLAT" }, { key: "status", label: "STATUS" },
] as const;
type Column = typeof COLUMNS[number];
/** When the columns do not fit, the board leaves these out first. */
const DROP_ORDER: readonly Column["key"][] = ["platform", "train"];
/** The board face in world pixels. Glyphs stand 11 font pixels tall; a line is the font's lineHeight. */
const FACE = { left: 32, right: 608, top: 20, bottom: 194 };
const GLYPH_HEIGHT = 11;
const TITLE = "출발 DEPARTURES";
const BASE_LINE_HEIGHT = 13;
const TICKER = { from: 612, to: 28, speed: 70 };
/** The notice board on the wall, and where each alignment anchors its text. */
const NOTICE = { left: 36, center: 144, right: 252, top: 214, bottom: 278, y: 222 };
const ALIGNMENTS = ["left", "center", "right"] as const;
type Alignment = typeof ALIGNMENTS[number];
const TRAIN = { y: 318, stop: 420, enter: 900, exit: -300, arrive: 3, board: 8, wait: 1.5, leave: 3, labelY: -54, half: 120 };
const CLOCK_START = 9 * 3600 + 44 * 60 + 30;
const DEFAULTS = {
  notice: text.noticeDefault, scale: 2, tint: "own" as Tint, alignment: "left" as Alignment, tracking: 0,
  lineHeight: BASE_LINE_HEIGHT, width: 200, shadow: false, scroll: true,
};
type Values = typeof DEFAULTS;
const ID = { title: 1, clock: 2, labels: 10, rows: 20, ticker: 60, notice: 61, label: 62 };
/** Where alignment puts x in a box: its left edge, its middle, or its right edge. */
const anchorIn = (left: number, width: number, alignment: Alignment) => left + (alignment === "left" ? 0 : alignment === "center" ? width / 2 : width);

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t ** 2;
const two = (n: number) => String(n).padStart(2, "0");

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values: Values = { ...DEFAULTS }, last = -Infinity, time = 0, previous = 0;
    let head = 0, phase: "arriving" | "boarding" | "departing" = "arriving", since = 0, tickerX: number = TICKER.from;
    const url = (file: string) => new URL(`examples/text/${file}`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      assets: { textures: { hall: url("hall.png"), train: url("train.png"), posts: url("posts.png"), font: url("station-font.png") } },
      dataScene: scene as unknown as SceneAuthoringDocumentSpec,
      onFrame: ({ frame, fps, rendererStats }) => {
        time = frame.timeSeconds;
        tick(time - previous);
        previous = time;
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.texts, value: engine.worldTextCount() },
            { label: text.glyphs, value: engine.worldTextGlyphCount() },
            { label: text.fallbacks, value: missing(values.notice) },
            { label: text.board, value: text.boardSize(board.rows, board.columns.length) },
            { label: text.train, value: text[phase] },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const { view } = dataScene;
    // The font is the image (a runtime texture) and its glyph table. Registering it again under the same id lays out
    // every text in it again, so tracking adds to each glyph's advance and line height replaces the table's.
    const fontTable = await (await fetch(url("station-font.json"), { signal })).json() as BitmapFontAtlasSpec;
    signal.throwIfAborted();
    let registered = "";
    const registerFont = () => {
      const key = `${values.tracking}/${values.lineHeight}`;
      if (registered === key) return;
      const glyphs = Object.fromEntries(Object.entries(fontTable.glyphs).map(([ch, glyph]) => [ch, { ...glyph, advance: glyph.advance + values.tracking }]));
      if (!engine.registerBitmapFont(FONT_ID, engine.textureId("font"), { ...fontTable, lineHeight: values.lineHeight, glyphs })) {
        throw new Error("The bitmap font could not be registered.");
      }
      registered = key;
    };
    registerFont();
    const advances = new Map(Object.entries(fontTable.glyphs).map(([ch, glyph]) => [ch, glyph.advance]));
    const fallbackAdvance = fontTable.fallback ? advances.get(fontTable.fallback) ?? 0 : 0;
    /** Characters the font lacks; each draws as the fallback glyph. */
    const missing = (value: string) => [...value].filter(ch => ch !== "\n" && !advances.has(ch)).length;
    const measure = (value: string, scale: number) => [...value].reduce((sum, ch) => sum + (advances.get(ch) ?? fallbackAdvance) + values.tracking, 0) * scale;

    // Each text keeps an id; a call is skipped when nothing about it changed. With the shadow on, each text has a
    // second one at id + SHADOW.
    const sent = new Map<number, string>();
    const send = (id: number, spec: Parameters<typeof engine.setWorldText>[1]) => {
      const key = JSON.stringify(spec);
      if (sent.get(id) === key) return;
      if (!engine.setWorldText(id, spec)) throw new Error("The bitmap text could not be applied.");
      sent.set(id, key);
    };
    const drop = (id: number) => {
      for (const each of [id, id + SHADOW]) if (sent.delete(each)) engine.removeWorldText(each);
    };
    type Spec = Parameters<typeof engine.setWorldText>[1] & { scale: number; color: Color };
    /** spec.color is the text's own color; a tint replaces it, and dim draws it darker. */
    const put = (id: number, spec: Spec, dim = false) => {
      const own = values.tint === "own" ? spec.color : spec.color === COLOR.dim ? dimmed(COLOR[values.tint]) : COLOR[values.tint];
      send(id, { ...spec, color: dim ? dimmed(own) : own, renderLayer: TEXT_LAYER });
      if (values.shadow) send(id + SHADOW, { ...spec, x: spec.x + spec.scale, y: spec.y + spec.scale, color: SHADOW_COLOR, renderLayer: SHADOW_LAYER });
      else if (sent.delete(id + SHADOW)) engine.removeWorldText(id + SHADOW);
    };
    const cell = (x: number, y: number, value: string, color: Color, scale = values.scale): Spec => ({ fontId: FONT_ID, text: value, x, y, scale, color });

    // The board measures its cells with the glyph table: each column is as wide as its widest entry, the columns
    // spread over the face, and as many rows as fit go under the labels. Columns that do not fit are left out.
    const layout = () => {
      const s = values.scale, labelsY = FACE.top + GLYPH_HEIGHT * s + 2 * s, rowsTop = labelsY + GLYPH_HEIGHT + 4;
      const tickerY = FACE.bottom - BASE_LINE_HEIGHT * s, pitch = values.lineHeight * s;
      const rows = Math.max(1, Math.min(DEPARTURES.length, Math.floor((tickerY - 3 - GLYPH_HEIGHT * s - rowsTop) / pitch) + 1));
      const widthOf = (column: Column) => Math.max(measure(column.label, 1),
        ...DEPARTURES.map(entry => measure(entry[column.key], s)), column.key === "status" ? measure("출발", s) : 0);
      let columns = COLUMNS.map(column => ({ ...column, width: widthOf(column), x: 0 }));
      const room = FACE.right - FACE.left, minGap = 8;
      for (const key of DROP_ORDER) {
        if (columns.reduce((sum, column) => sum + column.width, 0) + minGap * (columns.length - 1) <= room) break;
        columns = columns.filter(column => column.key !== key);
      }
      const gap = (room - columns.reduce((sum, column) => sum + column.width, 0)) / (columns.length - 1);
      let x = FACE.left;
      for (const column of columns) { column.x = x; x += column.width + gap; }
      // The header keeps the clock; the English half of the title goes when the two would meet.
      const title = measure(TITLE, s) + minGap * s + measure("00:00:00", s) <= room ? TITLE : TITLE.split(" ")[0]!;
      return { rows, columns, labelsY, rowsTop, pitch, tickerY, title };
    };
    let board = layout();

    const trainHandle = dataScene.result.entityHandles.train!;
    const handles = new Uint32Array([trainHandle.entityId, trainHandle.entityGeneration]);
    const departure = (row: number) => DEPARTURES[(head + row) % DEPARTURES.length]!;
    const blinking = () => Math.floor((time - since) * 2.5) % 2 === 1;
    const statusColor = (row: number, value: string): Color => row === 0 && phase === "departing"
      ? COLOR.red : value.startsWith("지연") ? COLOR.amber : COLOR.green;
    /** Ids drawn by the last board pass, so cells the board no longer has are removed. */
    let boardIds = new Set<number>();
    const drawBoard = () => {
      const ids = new Set<number>();
      const place = (id: number, spec: Spec, dim = false) => { ids.add(id); put(id, spec, dim); };
      place(ID.title, cell(FACE.left, FACE.top, board.title, COLOR.white));
      board.columns.forEach(column => {
        const i = COLUMNS.findIndex(each => each.key === column.key);
        place(ID.labels + i, { ...cell(anchorIn(column.x, column.width, values.alignment), board.labelsY, column.label, COLOR.dim, 1), alignment: values.alignment });
        for (let row = 0; row < board.rows; row++) {
          const entry = departure(row);
          const departing = column.key === "status" && row === 0 && phase === "departing";
          const value = departing ? "출발" : entry[column.key];
          const color = column.key === "time" ? COLOR.amber : column.key === "to" ? COLOR.sky : column.key === "status" ? statusColor(row, value) : COLOR.white;
          // The departing status blinks: every other beat it draws dimmed.
          place(ID.rows + row * COLUMNS.length + i, { ...cell(anchorIn(column.x, column.width, values.alignment), board.rowsTop + row * board.pitch, value, color),
            alignment: values.alignment }, departing && blinking());
        }
      });
      for (const id of boardIds) if (!ids.has(id)) drop(id);
      boardIds = ids;
      const first = departure(0);
      put(ID.label, { ...cell(anchorIn(-TRAIN.half, TRAIN.half * 2, values.alignment), TRAIN.labelY, `${first.train} ${first.to}행`, COLOR.white),
        alignment: values.alignment, anchor: trainHandle });
    };
    const tickerText = () => Array.from({ length: board.rows }, (_, row) => {
      const entry = departure(row);
      return `${entry.train} ${entry.to}행 ${row === 0 && phase === "departing" ? "출발" : entry.status}`;
    }).join("  ·  ") + "  ·  ";
    const drawNotice = () => {
      put(ID.notice, { ...cell(NOTICE[values.alignment], NOTICE.y, values.notice, COLOR.chalk), alignment: values.alignment, maxWidth: values.width });
      placeGuide();
    };

    // The train: in from the right, a stop at the platform, then out to the left; the next one follows.
    const pose = new Float32Array([TRAIN.enter, TRAIN.y, 0, 0, 0, 0, 1]);
    const tick = (dt: number) => {
      const elapsed = time - since;
      let x = TRAIN.stop;
      if (phase === "arriving") {
        x = TRAIN.enter + (TRAIN.stop - TRAIN.enter) * easeOut(Math.min(1, elapsed / TRAIN.arrive));
        if (elapsed >= TRAIN.arrive) { phase = "boarding"; since = time; }
      } else if (phase === "boarding") {
        if (elapsed >= TRAIN.board) depart();
      } else if (elapsed > TRAIN.wait) {
        const p = Math.min(1, (elapsed - TRAIN.wait) / TRAIN.leave);
        x = TRAIN.stop + (TRAIN.exit - TRAIN.stop) * easeIn(p);
        if (p >= 1) { head = (head + 1) % DEPARTURES.length; phase = "arriving"; since = time; x = TRAIN.enter; }
      }
      pose[0] = x;
      engine.setUnifiedPhysicsKinematicTargets(handles, pose);
      const seconds = CLOCK_START + Math.floor(time);
      put(ID.clock, { ...cell(FACE.right, FACE.top, `${two(Math.floor(seconds / 3600) % 24)}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`, COLOR.amber), alignment: "right" });
      drawBoard();
      // The scrolling line keeps its words while it moves, so most frames change only its x.
      const line = tickerText();
      if (values.scroll) {
        tickerX -= TICKER.speed * Math.min(dt, 0.1);
        if (tickerX < TICKER.to - measure(line, values.scale)) tickerX = TICKER.from;
      }
      put(ID.ticker, cell(Math.round(tickerX), board.tickerY, line, COLOR.amber));
    };
    const depart = () => {
      if (phase !== "boarding") return;
      phase = "departing"; since = time;
    };

    // "정렬 기준": the notice's anchor x and its line width over the notice board.
    const guide = el("div", "text-guide");
    const anchor = el("span", "text-guide-anchor");
    const caption = el("span", "text-guide-caption");
    const captionText = document.createTextNode("");
    caption.append(captionText);
    guide.append(anchor, caption);
    overlay.append(guide);
    owner.own(() => guide.remove());
    function placeGuide() {
      if (canvas.clientWidth <= 0) return;
      const x = NOTICE[values.alignment], w = values.width;
      const from = values.alignment === "left" ? x : values.alignment === "center" ? x - w / 2 : x - w;
      const a = view.worldToScreen({ x: from, y: NOTICE.top }), b = view.worldToScreen({ x: from + w, y: NOTICE.bottom });
      const at = view.worldToScreen({ x, y: NOTICE.top });
      Object.assign(guide.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${b.x - a.x}px`, height: `${b.y - a.y}px` });
      anchor.style.left = `${at.x - a.x}px`;
      guide.dataset.alignment = values.alignment;
      setUiText(captionText, text.guideCaption(text[values.alignment], w));
    }
    const resize = new ResizeObserver(placeGuide);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());
    const resetDisplay = () => {
      guide.hidden = false;
      host.display([{ label: text.guide, value: true, onChange: show => { guide.hidden = !show; } }]);
    };
    resetDisplay();

    /** Every change goes to the font, the board, and the notice at once. */
    const apply = () => {
      registerFont();
      board = layout();
      drawBoard();
      drawNotice();
      last = -Infinity;
    };
    const set = (patch: Partial<Values>) => { values = { ...values, ...patch }; apply(); };
    const notice = controls.text({ label: text.notice, value: DEFAULTS.notice, maxLength: 40, onInput: value => set({ notice: value }) });
    const scale = controls.slider({ label: text.scale, min: 1, max: 3, step: 1, unit: "×", value: DEFAULTS.scale, onInput: value => set({ scale: value }) });
    const tint = controls.choice({ label: text.tint, value: DEFAULTS.tint,
      options: TINTS.map(value => ({ value, text: text[value] })), onChange: value => set({ tint: value as Tint }) });
    const alignment = controls.choice({ label: text.alignment, value: DEFAULTS.alignment,
      options: ALIGNMENTS.map(value => ({ value, text: text[value] })), onChange: value => set({ alignment: value as Alignment }) });
    const tracking = controls.slider({ label: text.tracking, min: 0, max: 3, step: 1, unit: "px", value: DEFAULTS.tracking, onInput: value => set({ tracking: value }) });
    const lineHeight = controls.slider({ label: text.lineHeight, min: GLYPH_HEIGHT, max: 20, step: 1, unit: "px", value: DEFAULTS.lineHeight,
      onInput: value => set({ lineHeight: value }) });
    const width = controls.slider({ label: text.width, min: 40, max: 220, step: 10, unit: "px", value: DEFAULTS.width, onInput: value => set({ width: value }) });
    const shadow = controls.toggle({ label: text.shadow, value: DEFAULTS.shadow, onChange: value => set({ shadow: value }) });
    const scroll = controls.toggle({ label: text.scroll, value: DEFAULTS.scroll, onChange: value => set({ scroll: value }) });
    controls.hint(text.hint);

    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "Enter Space");
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      depart();
    }, { signal });
    canvas.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) depart();
    }, { signal });

    apply();
    host.showScene(scene, "train");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        notice.set(DEFAULTS.notice); scale.set(DEFAULTS.scale); tint.set(DEFAULTS.tint); alignment.set(DEFAULTS.alignment);
        tracking.set(DEFAULTS.tracking); lineHeight.set(DEFAULTS.lineHeight); width.set(DEFAULTS.width);
        shadow.set(DEFAULTS.shadow); scroll.set(DEFAULTS.scroll);
        head = 0; phase = "arriving"; since = time; tickerX = TICKER.from;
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
