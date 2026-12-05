import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText } from "../../locale";
import { textControls as text } from "./messages";
import scene from "./scene.json";

// Bitmap text: a station departure board. Every word on it is engine world text in one pixel font
// (scripts/assets/build-example-text.mjs): the board's cells, a clock, a scrolling line, a label anchored to the
// train, and a notice you write. The scene document holds only the sprites: the hall, the train, and two posts.

const FONT_ID = 1;
// Authored visual.layer n draws on engine layer 1000 + n: the hall 1000, the train 1001, the posts 1003. The text
// goes between, so the posts cover both ends of the scrolling line.
const TEXT_LAYER = 1002;
const BOARD_SCALE = 2;
type Color = [number, number, number, number];
const COLOR: Record<"amber" | "white" | "sky" | "green" | "dim" | "red" | "redDim" | "chalk", Color> = {
  amber: [1, 0.72, 0.28, 1], white: [0.93, 0.95, 0.96, 1], sky: [0.62, 0.86, 1, 1], green: [0.55, 0.92, 0.6, 1],
  dim: [0.45, 0.55, 0.62, 1], red: [1, 0.36, 0.3, 1], redDim: [0.45, 0.16, 0.14, 1], chalk: [0.92, 0.95, 0.88, 1],
};
interface Departure { time: string; train: string; to: string; platform: string; status: string }
const DEPARTURES: readonly Departure[] = [
  { time: "09:45", train: "KTX 101", to: "서울", platform: "3", status: "정시" },
  { time: "09:52", train: "ITX 1204", to: "강릉", platform: "1", status: "지연 5분" },
  { time: "10:03", train: "KTX 215", to: "부산", platform: "2", status: "정시" },
  { time: "10:10", train: "SRT 330", to: "대전", platform: "4", status: "정시" },
  { time: "10:24", train: "KTX 407", to: "부산", platform: "3", status: "지연 3분" },
  { time: "10:31", train: "ITX 1210", to: "서울", platform: "1", status: "정시" },
];
/** Board layout in world pixels: one text per cell so the columns line up. */
const COLUMNS = [
  { key: "time", label: "TIME", x: 40 }, { key: "train", label: "TRAIN", x: 130 }, { key: "to", label: "TO", x: 270 },
  { key: "platform", label: "PLAT", x: 384 }, { key: "status", label: "STATUS", x: 450 },
] as const;
const ROWS = 4;
const rowY = (row: number) => 64 + row * 26;
const TICKER = { y: 167, from: 612, to: 28, speed: 70 };
/** The notice board on the wall, and where each alignment anchors its text. */
const NOTICE = { left: 36, center: 144, right: 252, top: 214, bottom: 278, y: 222 };
const ALIGNMENTS = ["left", "center", "right"] as const;
type Alignment = typeof ALIGNMENTS[number];
const TRAIN = { y: 318, stop: 420, enter: 900, exit: -300, arrive: 3, board: 8, wait: 1.5, leave: 3, labelY: -54 };
const CLOCK_START = 9 * 3600 + 44 * 60 + 30;
const DEFAULTS = { notice: text.noticeDefault, scale: 2, width: 200, alignment: "center" as Alignment, scroll: true };
type Values = typeof DEFAULTS;
const ID = { title: 1, clock: 2, labels: 10, rows: 20, ticker: 50, notice: 51, label: 52 };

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
      assets: { textures: { hall: url("hall.png"), train: url("train.png"), posts: url("posts.png") } },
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
    const font = await engine.loadBitmapFont(FONT_ID, { image: url("station-font.png"), data: url("station-font.json") });
    signal.throwIfAborted();
    const advances = new Map(font.glyphs.map(glyph => [glyph.character, glyph.advance]));
    const fallbackAdvance = font.fallback ? advances.get(font.fallback) ?? 0 : 0;
    /** Characters the font lacks; each draws as the fallback glyph. */
    const missing = (value: string) => [...value].filter(ch => ch !== "\n" && !advances.has(ch)).length;
    const measure = (value: string, scale: number) => [...value].reduce((sum, ch) => sum + (advances.get(ch) ?? fallbackAdvance), 0) * scale;

    // Each text keeps an id; a call is skipped when nothing about it changed.
    const sent = new Map<number, string>();
    const put = (id: number, spec: Parameters<typeof engine.setWorldText>[1]) => {
      const key = JSON.stringify(spec);
      if (sent.get(id) === key) return;
      if (!engine.setWorldText(id, { renderLayer: TEXT_LAYER, ...spec })) throw new Error("The bitmap text could not be applied.");
      sent.set(id, key);
    };
    const cell = (x: number, y: number, value: string, color: Color, scale = BOARD_SCALE) => ({ fontId: FONT_ID, text: value, x, y, scale, color });

    const trainHandle = dataScene.result.entityHandles.train!;
    const handles = new Uint32Array([trainHandle.entityId, trainHandle.entityGeneration]);
    const departure = (row: number) => DEPARTURES[(head + row) % DEPARTURES.length]!;
    const statusColor = (row: number, value: string): Color => row === 0 && phase === "departing"
      ? (Math.floor((time - since) * 2.5) % 2 ? COLOR.redDim : COLOR.red)
      : value.startsWith("지연") ? COLOR.amber : COLOR.green;
    const drawBoard = () => {
      put(ID.title, cell(40, 18, "출발 DEPARTURES", COLOR.white));
      COLUMNS.forEach((column, i) => put(ID.labels + i, cell(column.x, 47, column.label, COLOR.dim, 1)));
      for (let row = 0; row < ROWS; row++) {
        const entry = departure(row);
        COLUMNS.forEach((column, i) => {
          const value = column.key === "status" && row === 0 && phase === "departing" ? "출발" : entry[column.key];
          const color = column.key === "time" ? COLOR.amber : column.key === "to" ? COLOR.sky : column.key === "status" ? statusColor(row, value) : COLOR.white;
          put(ID.rows + row * COLUMNS.length + i, cell(column.x, rowY(row), value, color));
        });
      }
      const first = departure(0);
      put(ID.label, { ...cell(0, TRAIN.labelY, `${first.train} ${first.to}행`, COLOR.white), alignment: "center", anchor: trainHandle });
    };
    const tickerText = () => Array.from({ length: ROWS }, (_, row) => {
      const entry = departure(row);
      return `${entry.train} ${entry.to}행 ${row === 0 && phase === "departing" ? "출발" : entry.status}`;
    }).join("  ·  ") + "  ·  ";
    const drawNotice = () => {
      put(ID.notice, { ...cell(NOTICE[values.alignment], NOTICE.y, values.notice, COLOR.chalk, values.scale),
        alignment: values.alignment, maxWidth: values.width });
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
      put(ID.clock, { ...cell(600, 18, `${two(Math.floor(seconds / 3600) % 24)}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`, COLOR.amber), alignment: "right" });
      drawBoard();
      // The scrolling line keeps its words while it moves, so most frames change only its x.
      const line = tickerText();
      if (values.scroll) {
        tickerX -= TICKER.speed * Math.min(dt, 0.1);
        if (tickerX < TICKER.to - measure(line, BOARD_SCALE)) tickerX = TICKER.from;
      }
      put(ID.ticker, cell(Math.round(tickerX), TICKER.y, line, COLOR.amber));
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

    const set = (patch: Partial<Values>) => { values = { ...values, ...patch }; drawNotice(); last = -Infinity; };
    const notice = controls.text({ label: text.notice, value: DEFAULTS.notice, maxLength: 40, onInput: value => set({ notice: value }) });
    const scale = controls.slider({ label: text.scale, min: 1, max: 3, step: 1, unit: "×", value: DEFAULTS.scale, onInput: value => set({ scale: value }) });
    const width = controls.slider({ label: text.width, min: 40, max: 220, step: 10, unit: "px", value: DEFAULTS.width, onInput: value => set({ width: value }) });
    const alignment = controls.choice({ label: text.alignment, value: DEFAULTS.alignment,
      options: ALIGNMENTS.map(value => ({ value, text: text[value] })), onChange: value => set({ alignment: value as Alignment }) });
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

    drawBoard();
    drawNotice();
    host.showScene(scene, "train");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        notice.set(DEFAULTS.notice); scale.set(DEFAULTS.scale); width.set(DEFAULTS.width);
        alignment.set(DEFAULTS.alignment); scroll.set(DEFAULTS.scroll);
        head = 0; phase = "arriving"; since = time; tickerX = TICKER.from;
        resetDisplay();
        drawNotice();
        last = -Infinity;
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
