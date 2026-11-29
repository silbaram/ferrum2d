import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { tilemapControls as text } from "./messages";
import scene from "./scene.json";

// Tile map: one 20 × 12 grid of 32 px cells in the scene document (physics.collisionTilemap). Each cell holds a
// tile number; each number's definition picks its part of tiles.png (scripts/assets/build-example-tilemap.mjs)
// and whether it blocks movement. The engine draws the cells as a background tile layer, not as entities.

const WORLD = { width: 640, height: 384 };
const EMPTY = 0;
const BRUSHES = [
  { value: "1", text: text.grass, color: "#3f8f4a" },
  { value: "2", text: text.path, color: "#a8784c" },
  { value: "3", text: text.water, color: "#2f6fb0" },
  { value: "4", text: text.wall, color: "#7c8492" },
  // An empty cell: the checkerboard reads as "nothing here".
  { value: String(EMPTY), text: text.erase, color: "repeating-conic-gradient(#8a93a3 0 25%, #2a313d 0 50%) 50% / 8px 8px" },
];
const FIRST = { brush: "2", grid: true };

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
  display: { fit: typeof WORLD };
  physics: { collisionTilemap: Grid };
}
const GRID = (scene as unknown as SceneDocument).physics.collisionTilemap;
const BLOCKING = new Set(GRID.definitions.filter(definition => definition.blocksMovement !== false).map(definition => definition.id));

/** The scene with this map: the cells are scene data, the engine draws them. */
function documentFor(tiles: readonly number[]): SceneDocument {
  const document = structuredClone(scene) as unknown as SceneDocument;
  document.physics.collisionTilemap.tiles = [...tiles];
  return document;
}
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
    let tiles = [...GRID.tiles], brush = Number(FIRST.brush), last = 0;
    const counts = () => ({
      painted: tiles.filter(tile => tile !== EMPTY).length,
      blocking: tiles.filter(tile => BLOCKING.has(tile)).length,
    });
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true,
      webgl2: { clearColor }, webgpu: { clearColor },
      assets: { textures: { tiles: url("tiles.png") } },
      dataScene: spec(documentFor(tiles)), autostart: false,
      onFrame: ({ frame, rendererStats, fps }) => {
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.(), { painted, blocking } = counts();
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [{ label: text.painted, value: `${painted} / ${tiles.length}` }, { label: text.blocking, value: blocking }] });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const { view } = dataScene;

    // Grid lines and the cell under the pointer, drawn over the picture in screen pixels.
    const grid = document.createElement("span"); grid.className = "tile-grid";
    const cursor = document.createElement("span"); cursor.className = "tile-cursor"; cursor.hidden = true;
    overlay.append(grid, cursor);
    let showGrid = FIRST.grid, hover: { column: number; row: number } | undefined;
    const box = (column: number, row: number, columns = 1, rows = 1) => {
      const from = view.worldToScreen({ x: GRID.originX + column * GRID.tileWidth, y: GRID.originY + row * GRID.tileHeight });
      const to = view.worldToScreen({ x: GRID.originX + (column + columns) * GRID.tileWidth, y: GRID.originY + (row + rows) * GRID.tileHeight });
      return { left: from.x, top: from.y, width: to.x - from.x, height: to.y - from.y };
    };
    const place = () => {
      if (canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
      const map = box(0, 0, GRID.columns, GRID.rows);
      grid.hidden = !showGrid;
      Object.assign(grid.style, { left: `${map.left}px`, top: `${map.top}px`, width: `${map.width}px`, height: `${map.height}px`,
        backgroundSize: `${map.width / GRID.columns}px ${map.height / GRID.rows}px` });
      cursor.hidden = !hover;
      if (hover) {
        const cell = box(hover.column, hover.row);
        Object.assign(cursor.style, { left: `${cell.left}px`, top: `${cell.top}px`, width: `${cell.width}px`, height: `${cell.height}px` });
      }
    };
    const resize = new ResizeObserver(place);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());
    place();

    // Painting edits the scene document's tiles and applies it again, at most once a frame.
    let queued = 0;
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor(tiles);
        dataScene.reapply(spec(document));
        host.showScene(document);
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const paint = (column: number, row: number) => {
      const index = row * GRID.columns + column;
      if (tiles[index] === brush) return;
      tiles = tiles.slice(); tiles[index] = brush;
      apply();
    };

    const brushControl = controls.choice({ label: text.brush, value: FIRST.brush, options: BRUSHES,
      onChange: value => { brush = Number(value); } });
    controls.hint(text.paintHint);
    host.display([{ label: text.grid, value: FIRST.grid, onChange: value => { showGrid = value; place(); } }]);

    // Click paints one cell; dragging paints every cell the pointer crosses, even on a fast move.
    const world = (event: PointerEvent) => view.pointerToWorld({ x: event.clientX, y: event.clientY });
    let stroke: { id: number; column: number; row: number } | undefined;
    const line = (from: { column: number; row: number }, to: { column: number; row: number }) => {
      const steps = Math.max(Math.abs(to.column - from.column), Math.abs(to.row - from.row));
      for (let step = 1; step <= steps; step++) {
        paint(Math.round(from.column + (to.column - from.column) * step / steps), Math.round(from.row + (to.row - from.row) * step / steps));
      }
    };
    canvas.addEventListener("pointerdown", event => {
      const cell = cellAt(world(event));
      if (!cell || event.button !== 0) return;
      stroke = { id: event.pointerId, ...cell };
      canvas.setPointerCapture(event.pointerId);
      paint(cell.column, cell.row);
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
    canvas.addEventListener("pointerleave", () => { hover = undefined; place(); }, { signal });

    host.showScene(documentFor(tiles));
    runtime.start();

    return {
      reset() {
        tiles = [...GRID.tiles]; brush = Number(FIRST.brush); stroke = undefined;
        brushControl.set(FIRST.brush);
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
