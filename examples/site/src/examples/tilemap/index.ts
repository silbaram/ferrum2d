import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import {
  applyTileRules,
  bakeAnimatedTileLayer,
  type AnimatedTileSpec,
  type SceneAuthoringDocumentSpec,
  type TileRuleSpec,
} from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText } from "../../locale";
import { tilemapControls as text } from "./messages";
import scene from "./scene.json";

// Tile map: a 20 × 12 grid of 32 px cells in the scene document (physics.collisionTilemap). You paint brush
// numbers; tile rules turn each brush cell into the tile that fits its neighbors (path and water edges, wall tops),
// and an animated tile layer swaps the water frames. The engine draws the cells as one tile layer under the sprites;
// changed cells reach it through engine.setDataSceneCollisionTiles, without applying the scene again.
// Art and tile numbers come from scripts/assets/build-example-tilemap.mjs.

const BRUSH = { grass: 1, path: 2, water: 3, wall: 4, flowers: 5, erase: 0 } as const;
type BrushName = keyof typeof BRUSH;
const BRUSHES: { name: BrushName; color: string }[] = [
  { name: "grass", color: "#688765" },
  { name: "path", color: "#bd9a72" },
  { name: "water", color: "#427e87" },
  { name: "wall", color: "#8a909a" },
  { name: "flowers", color: "radial-gradient(circle at 35% 40%, #f0d26a 0 2px, transparent 2.5px), radial-gradient(circle at 65% 62%, #e8a0b4 0 2px, transparent 2.5px), #688765" },
  // An empty cell: the checkerboard reads as "nothing here".
  { name: "erase", color: "repeating-conic-gradient(#8a93a3 0 25%, #2a313d 0 50%) 50% / 8px 8px" },
];
/** Tile numbers in tiles.png: a path or water tile is its base plus a mask of the sides that continue. */
const TILE = { wallFace: 10, wallTop: 11, path: 20, water: [40, 60, 80] } as const;
const SIDES = { n: 1, e: 2, s: 4, w: 8 } as const;
const SIDE_NAMES = ["n", "e", "s", "w"] as const;
const WATER_FPS = 3;
const FIRST = { brush: "path" as BrushName, auto: true, waves: true };

/** For path and water: 16 rules, one per combination of sides. A side continues into the same brush, an empty
 * cell, or past the map's edge (emptyOutOfBounds reads that as 0), and takes an edge next to anything else. */
const others = (brush: number) => Object.values(BRUSH).filter(value => value !== brush && value !== 0);
const sixteen = (brush: number, base: number): TileRuleSpec[] => Array.from({ length: 16 }, (_, mask) => ({
  match: brush,
  output: base + mask,
  neighbors: Object.fromEntries(Object.entries(SIDES).map(([side, bit]) => [side, mask & bit ? [brush, 0] : others(brush)])),
}));
const RULES: TileRuleSpec[] = [
  ...sixteen(BRUSH.path, TILE.path),
  ...sixteen(BRUSH.water, TILE.water[0]),
  // A wall with more wall below it shows its top; the lowest wall cell shows its face.
  { match: BRUSH.wall, neighbors: { s: BRUSH.wall }, output: TILE.wallTop },
  { match: BRUSH.wall, output: TILE.wallFace },
];
/** Each water tile cycles through its three frames; with the rules off, the plain water brush does too. */
const WAVES: Record<number, AnimatedTileSpec> = Object.fromEntries([
  [BRUSH.water, { frames: [BRUSH.water, TILE.water[1] + 15, TILE.water[2] + 15], fps: WATER_FPS }],
  ...Array.from({ length: 16 }, (_, mask) => [TILE.water[0] + mask, { frames: TILE.water.map(base => base + mask), fps: WATER_FPS }]),
]);

/** The part of the scene document this example edits. */
interface Grid {
  columns: number;
  rows: number;
  tileWidth: number;
  tileHeight: number;
  originX: number;
  originY: number;
  tiles: number[];
  definitions: { id: number; blocksMovement?: boolean }[];
}
interface SceneDocument {
  display: { fit: { width: number; height: number } };
  physics: { collisionTilemap: Grid };
}
const GRID = (scene as unknown as SceneDocument).physics.collisionTilemap;
const BLOCKING = new Set(GRID.definitions.filter(definition => definition.blocksMovement !== false).map(definition => definition.id));
const spec = (document: SceneDocument) => document as unknown as SceneAuthoringDocumentSpec;

/** The cell under a world point, or undefined outside the map. */
function cellAt(point: { x: number; y: number }): { column: number; row: number } | undefined {
  const column = Math.floor((point.x - GRID.originX) / GRID.tileWidth), row = Math.floor((point.y - GRID.originY) / GRID.tileHeight);
  return column >= 0 && column < GRID.columns && row >= 0 && row < GRID.rows ? { column, row } : undefined;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const clearColor: [number, number, number, number] = [0.027, 0.039, 0.059, 1];
    const url = (file: string) => new URL(`examples/tilemap/${file}`, document.baseURI).href;
    let source = [...GRID.tiles], brush: number = BRUSH[FIRST.brush], auto = FIRST.auto, waves = FIRST.waves;
    let wave = 0, last = 0, shown: number[] = [];
    /** What the engine draws: the brush map through the tile rules, then the water frame of the moment. */
    const drawn = (): number[] => {
      const grid = { columns: GRID.columns, rows: GRID.rows };
      const tiles = auto ? applyTileRules({ ...grid, data: source }, RULES) : [...source];
      return waves ? bakeAnimatedTileLayer({ ...grid, data: tiles }, WAVES, { timeSeconds: wave / WATER_FPS }) : tiles;
    };
    /** The scene file with these tiles, as the scene file tab shows it. */
    const documentWith = (tiles: number[]): SceneDocument => {
      const document = structuredClone(scene) as unknown as SceneDocument;
      document.physics.collisionTilemap.tiles = tiles;
      return document;
    };
    shown = drawn();
    const counts = () => ({
      painted: source.filter(tile => tile !== BRUSH.erase).length,
      blocking: shown.filter(tile => BLOCKING.has(tile)).length,
      kinds: new Set(shown.filter(tile => tile !== 0)).size,
    });
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true,
      webgl2: { clearColor }, webgpu: { clearColor },
      assets: { textures: { tiles: url("tiles.png"), objects: url("objects.png") } },
      dataScene: spec(documentWith(shown)), autostart: false,
      onFrame: ({ frame, rendererStats, fps }) => {
        // The water moves at WATER_FPS: a new frame sends the water cells that changed.
        const next = Math.floor(frame.timeSeconds * WATER_FPS) % 3;
        if (waves && next !== wave) { wave = next; apply(false); }
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.(), { painted, blocking, kinds } = counts();
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.painted, value: `${painted} / ${source.length}` },
            { label: text.blocking, value: blocking },
            { label: text.kinds, value: kinds },
            { label: text.wave, value: waves ? `${wave + 1} / 3` : text.still },
          ] });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const { view } = dataScene;

    // Over the picture, in screen pixels: grid lines, the blocking cells, the cell under the pointer and its story.
    const grid = el("span", "tile-grid");
    const blocked = el("canvas", "tile-blocked") as HTMLCanvasElement;
    blocked.width = GRID.columns * GRID.tileWidth; blocked.height = GRID.rows * GRID.tileHeight;
    const cursor = el("span", "tile-cursor");
    const caption = el("span", "tile-caption");
    const captionText = document.createTextNode("");
    caption.append(captionText);
    overlay.append(grid, blocked, cursor, caption);
    owner.own(() => { grid.remove(); blocked.remove(); cursor.remove(); caption.remove(); });
    const show = { grid: true, blocked: false, info: true };
    let hover: { column: number; row: number } | undefined;
    const box = (column: number, row: number, columns = 1, rows = 1) => {
      const from = view.worldToScreen({ x: GRID.originX + column * GRID.tileWidth, y: GRID.originY + row * GRID.tileHeight });
      const to = view.worldToScreen({ x: GRID.originX + (column + columns) * GRID.tileWidth, y: GRID.originY + (row + rows) * GRID.tileHeight });
      return { left: from.x, top: from.y, width: to.x - from.x, height: to.y - from.y };
    };
    const drawBlocked = () => {
      const pen = blocked.getContext("2d")!;
      pen.clearRect(0, 0, blocked.width, blocked.height);
      for (const [index, tile] of shown.entries()) {
        if (!BLOCKING.has(tile)) continue;
        const x = (index % GRID.columns) * GRID.tileWidth, y = Math.floor(index / GRID.columns) * GRID.tileHeight;
        pen.fillStyle = "rgba(255, 92, 92, .28)";
        pen.fillRect(x, y, GRID.tileWidth, GRID.tileHeight);
        pen.strokeStyle = "rgba(255, 140, 140, .75)";
        pen.lineWidth = 2;
        pen.beginPath();
        for (let d = 8; d < GRID.tileWidth * 2; d += 12) { pen.moveTo(x + Math.min(d, 32), y + Math.max(0, d - 32)); pen.lineTo(x + Math.max(0, d - 32), y + Math.min(d, 32)); }
        pen.stroke();
      }
    };
    /** The caption: which brush the cell holds, which tile the rules drew, and why. */
    const story = (column: number, row: number) => {
      const index = row * GRID.columns + column, brushNumber = source[index]!, tile = shown[index]!;
      const name = BRUSHES.find(entry => BRUSH[entry.name] === brushNumber)!.name;
      // Path 20..35 and water 40..95 carry a mask of the sides that continue; walls show a top or a face.
      const mask = tile >= TILE.path && tile < TILE.path + 16 ? tile - TILE.path : tile >= TILE.water[0] ? (tile - TILE.water[0]) % 20 : undefined;
      const note = mask !== undefined ? text.joins(SIDE_NAMES.filter(side => mask & SIDES[side]).map(side => text.sides[side]))
        : tile === TILE.wallTop ? text.wallTop : tile === TILE.wallFace ? text.wallFace : undefined;
      return text.cellStory({ column: column + 1, row: row + 1, brush: text[name], brushNumber, tile, note, blocks: BLOCKING.has(tile) });
    };
    const place = () => {
      if (canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
      const map = box(0, 0, GRID.columns, GRID.rows);
      grid.hidden = !show.grid;
      blocked.hidden = !show.blocked;
      for (const layer of [grid, blocked]) Object.assign(layer.style, { left: `${map.left}px`, top: `${map.top}px`, width: `${map.width}px`, height: `${map.height}px` });
      grid.style.backgroundSize = `${map.width / GRID.columns}px ${map.height / GRID.rows}px`;
      cursor.hidden = !hover;
      caption.hidden = !hover || !show.info;
      if (hover) {
        const cell = box(hover.column, hover.row);
        Object.assign(cursor.style, { left: `${cell.left}px`, top: `${cell.top}px`, width: `${cell.width}px`, height: `${cell.height}px` });
        setUiText(captionText, story(hover.column, hover.row));
        // Below the cell, or above it in the lower half of the map.
        const below = hover.row < GRID.rows / 2;
        Object.assign(caption.style, { left: `${Math.min(Math.max(cell.left + cell.width / 2, map.left + 4), map.left + map.width - 4)}px`,
          top: below ? `${cell.top + cell.height + 4}px` : "", bottom: below ? "" : `${overlay.clientHeight - cell.top + 4}px` });
        caption.dataset.side = cell.left + cell.width / 2 < map.left + map.width / 2 ? "left" : "right";
      }
    };
    const resize = new ResizeObserver(place);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());

    // Painting edits the brush map, then the map is drawn and the rectangle around the cells that changed goes
    // to the engine, at most once a frame. Collision and drawing change together, and every entity keeps its handle.
    let queued = 0, showQueued = false;
    const send = (next: number[]) => {
      let left = GRID.columns, top = GRID.rows, right = -1, bottom = -1;
      next.forEach((tile, index) => {
        if (tile === shown[index]) return;
        const column = index % GRID.columns, row = Math.floor(index / GRID.columns);
        left = Math.min(left, column); right = Math.max(right, column);
        top = Math.min(top, row); bottom = Math.max(bottom, row);
      });
      if (right < 0) return;
      const tiles: number[] = [];
      for (let row = top; row <= bottom; row++) tiles.push(...next.slice(row * GRID.columns + left, row * GRID.columns + right + 1));
      // Every number the rules or waves draw is declared in definitions, so a refusal (it never should be here)
      // falls back to applying the whole map.
      if (!runtime.engine.setDataSceneCollisionTiles(left, top, right - left + 1, bottom - top + 1, tiles)) dataScene.reapply(spec(documentWith(next)));
    };
    const apply = (showIt = true) => {
      showQueued ||= showIt;
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = drawn();
        send(next);
        shown = next;
        if (showQueued) host.showScene(documentWith(shown));
        showQueued = false;
        drawBlocked();
        place();
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const paint = (column: number, row: number) => {
      const index = row * GRID.columns + column;
      if (source[index] === brush) return;
      source = source.slice(); source[index] = brush;
      apply();
    };

    const brushControl = controls.choice({ label: text.brush, value: FIRST.brush,
      options: BRUSHES.map(entry => ({ value: entry.name, text: text[entry.name], color: entry.color })),
      onChange: value => { brush = BRUSH[value as BrushName]; } });
    const autoControl = controls.toggle({ label: text.auto, value: FIRST.auto, onChange: value => { auto = value; apply(); } });
    const wavesControl = controls.toggle({ label: text.waves, value: FIRST.waves, onChange: value => { waves = value; wave = 0; apply(); } });
    controls.hint(text.paintHint);
    const resetDisplay = () => {
      Object.assign(show, { grid: true, blocked: false, info: true });
      host.display([
        { label: text.grid, value: show.grid, onChange: value => { show.grid = value; place(); } },
        { label: text.blockedCells, value: show.blocked, onChange: value => { show.blocked = value; place(); } },
        { label: text.info, value: show.info, onChange: value => { show.info = value; place(); } },
      ]);
    };
    resetDisplay();

    // Click paints one cell; dragging paints every cell the pointer crosses, even on a fast move.
    const world = (event: PointerEvent) => view.pointerToWorld({ x: event.clientX, y: event.clientY });
    let stroke: { id: number; column: number; row: number } | undefined;
    const line = (from: { column: number; row: number }, to: { column: number; row: number }) => {
      const steps = Math.max(Math.abs(to.column - from.column), Math.abs(to.row - from.row));
      for (let step = 1; step <= steps; step++) {
        paint(Math.round(from.column + (to.column - from.column) * step / steps), Math.round(from.row + (to.row - from.row) * step / steps));
      }
    };
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown ArrowLeft ArrowRight Enter Space");
    canvas.addEventListener("pointerdown", event => {
      const cell = cellAt(world(event));
      if (!cell || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      stroke = { id: event.pointerId, ...cell };
      canvas.setPointerCapture(event.pointerId);
      hover = cell;
      paint(cell.column, cell.row);
      place();
      event.preventDefault();
    }, { signal });
    canvas.addEventListener("pointermove", event => {
      const cell = cellAt(world(event));
      hover = cell; canvas.dataset.cursor = cell ? "crosshair" : ""; place();
      if (!stroke || event.pointerId !== stroke.id || !cell) return;
      line(stroke, cell);
      stroke = { id: stroke.id, ...cell };
    }, { signal });
    const end = (event: PointerEvent) => { if (stroke?.id === event.pointerId) stroke = undefined; };
    canvas.addEventListener("pointerup", end, { signal });
    canvas.addEventListener("pointercancel", end, { signal });
    canvas.addEventListener("pointerleave", () => { if (!stroke) { hover = undefined; place(); } }, { signal });
    // Keys: arrows move the cell cursor, Enter or Space paints it.
    canvas.addEventListener("keydown", event => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (step) {
        event.preventDefault();
        const from = hover ?? { column: 0, row: 0 };
        hover = { column: Math.min(GRID.columns - 1, Math.max(0, from.column + step[0]!)), row: Math.min(GRID.rows - 1, Math.max(0, from.row + step[1]!)) };
        place();
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        hover ??= { column: 0, row: 0 };
        paint(hover.column, hover.row);
        place();
      }
    }, { signal });

    drawBlocked();
    place();
    host.showScene(documentWith(shown));
    runtime.start();

    return {
      reset() {
        source = [...GRID.tiles]; brush = BRUSH[FIRST.brush]; auto = FIRST.auto; waves = FIRST.waves; stroke = undefined; hover = undefined;
        brushControl.set(FIRST.brush); autoControl.set(FIRST.auto); wavesControl.set(FIRST.waves);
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
