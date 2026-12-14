import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { navigationControls as text } from "./messages";
import scene from "./scene.json";

// A garden maze seen from above. The ground is a tile map, and the navigation grid gives each kind of ground a cost:
// the dirt path 1, grass 2, mud the slider's value, water and hedges 0 (closed). The engine finds the cheapest way to
// the pressed cell and walks the scout along it. Planting a hedge or spreading mud changes a cell's cost while it
// walks, and the route is found again from where it stands. Art: scripts/assets/build-example-navigation.mjs (2×).

type Point = { x: number; y: number };
type Tool = "target" | "hedge" | "mud";
const GRID = scene.navigation;
const TILES = scene.physics.collisionTilemap.tiles;
const TILE = { grass: 1, path: 2, mud: 3, water: 4, hedge: 5 } as const;
const MUD_COST = 6;
const POOL = 12;
const items = scene.sceneComposition.fragments.main.instances;
const START = items.find(item => item.id === "scout")!;
const center = (cell: number): Point => ({
  x: GRID.originX + (cell % GRID.columns + 0.5) * GRID.cellWidth,
  y: GRID.originY + (Math.floor(cell / GRID.columns) + 0.5) * GRID.cellHeight,
});
const cellAt = (p: Point): number | undefined => {
  const column = Math.floor((p.x - GRID.originX) / GRID.cellWidth), row = Math.floor((p.y - GRID.originY) / GRID.cellHeight);
  return column < 0 || column >= GRID.columns || row < 0 || row >= GRID.rows ? undefined : row * GRID.columns + column;
};
// Sheet rows: 0 faces down, 1 faces up, 2 faces right (left is the same row flipped). Even clips stand, odd walk.
const pose = (row: number) => ({ down: { clip: row }, up: { clip: row + 2 }, left: { clip: row + 4, flipX: true }, right: { clip: row + 4 } });

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { signal, canvas, controls } = host;
  const owner = createOwner(signal);
  try {
    let tool: Tool = "target", mudCost = MUD_COST, last = -Infinity, resetFrame = 0, replans = 0;
    let goal: number | undefined, points: readonly Point[] = [], distance = 0, cost = 0;
    /** Hedges and mud planted by the tools: the cell each pool sprite stands on. */
    let planted = new Map<number, { kind: "hedge" | "mud"; slot: number }>();
    const show = { dots: true, costs: false };
    const costs = GRID.costs.slice();
    const marks = document.createElement("canvas");
    marks.className = "navigation-marks";
    marks.setAttribute("aria-hidden", "true");
    host.overlay.append(marks);
    owner.own(() => marks.remove());
    const context = marks.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the path.");
    const pen = context;
    const url = (name: string) => new URL(`examples/navigation/${name}.png`, document.baseURI).href;
    const dot = new Image();
    dot.src = url("dot");
    /** A cell's cost with nothing planted on it. */
    const groundCost = (cell: number) => TILES[cell] === TILE.mud ? mudCost : GRID.costs[cell]!;
    const costOf = (cell: number) => {
      const plant = planted.get(cell);
      return plant ? (plant.kind === "hedge" ? 0 : mudCost) : groundCost(cell);
    };
    /** The scene as it stands: the costs, and where the planted sprites and the flag are. */
    const documentFor = (): SceneAuthoringDocumentSpec => {
      const document = structuredClone(scene);
      document.navigation.costs = costs.slice();
      const at = new Map<string, Point>();
      for (const [cell, { kind, slot }] of planted) at.set(`${kind}-${slot}`, center(cell));
      if (goal !== undefined) at.set("flag", flagAt(goal));
      for (const item of document.sceneComposition.fragments.main.instances) {
        const point = at.get(item.id);
        if (point) Object.assign(item, point);
      }
      return document as unknown as SceneAuthoringDocumentSpec;
    };
    const flagAt = (cell: number): Point => { const c = center(cell); return { x: c.x + 8, y: c.y - 10 }; };
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: scene as unknown as SceneAuthoringDocumentSpec,
      assets: { textures: { tiles: url("tiles"), flag: url("flag"), scout: url("scout") } },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame({ frame, rendererStats, fps }) {
        paint();
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const renderer = runtime.rendererBackend;
        if (renderer === "custom") return;
        // No route is the example's own query result; "blocked" is the engine's status for a move stopped by an obstacle.
        const status = goal !== undefined && !points.length ? "noPath" : runtime.engine.dataSceneMoveStatus() ?? "idle";
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.points, value: points.length },
            { label: text.distance, value: distance.toFixed(1) },
            { label: text.cost, value: cost },
            { label: text.replans, value: replans },
            { label: text.state, value: text[status] },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene.");
    const { view } = dataScene;
    const handle = (id: string) => dataScene.result.entityHandles[id]!;
    const scoutCell = () => { const at = engine.getPhysicsEntity(handle("scout")); return at ? cellAt(at) : undefined; };

    function paint(): void {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      if (marks.width !== canvas.width) marks.width = canvas.width;
      if (marks.height !== canvas.height) marks.height = canvas.height;
      pen.setTransform(marks.width / width, 0, 0, marks.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      const snapshot = view.snapshot();
      const screen = (p: Point) => view.worldToScreen(p, snapshot);
      const unit = (screen({ x: 100, y: 0 }).x - screen({ x: 0, y: 0 }).x) / 100;
      if (show.costs) {
        pen.font = `${Math.max(9, 10 * unit)}px var(--ff-ui), sans-serif`;
        pen.textAlign = "center"; pen.textBaseline = "middle";
        costs.forEach((value, cell) => {
          const p = screen(center(cell));
          pen.fillStyle = value === 0 ? "rgba(255, 120, 110, 0.9)" : "rgba(255, 255, 255, 0.85)";
          pen.fillText(value === 0 ? "×" : String(value), p.x, p.y);
        });
      }
      if (!points.length) return;
      pen.strokeStyle = "rgba(255, 229, 152, 0.7)";
      pen.lineWidth = Math.max(1.5, 2 * unit);
      pen.beginPath();
      points.forEach((point, i) => { const p = screen(point); if (i) pen.lineTo(p.x, p.y); else pen.moveTo(p.x, p.y); });
      pen.stroke();
      if (show.dots && dot.complete && dot.naturalWidth) {
        pen.imageSmoothingEnabled = false;
        const size = 12 * unit;
        for (const point of points) { const p = screen(point); pen.drawImage(dot, p.x - size / 2, p.y - size / 2, size, size); }
      }
    }
    /** Adds up the cost of every cell the route enters after the first. */
    function routeCost(route: readonly Point[]): number {
      let total = 0, previous = route.length ? cellAt(route[0]!) : undefined;
      for (let i = 1; i < route.length; i++) {
        const a = route[i - 1]!, b = route[i]!, steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2));
        for (let k = 1; k <= steps; k++) {
          const cell = cellAt({ x: a.x + (b.x - a.x) * k / steps, y: a.y + (b.y - a.y) * k / steps });
          if (cell !== undefined && cell !== previous) { total += costs[cell]!; previous = cell; }
        }
      }
      return total;
    }
    function route(): void {
      const actor = engine.getPhysicsEntity(handle("scout"));
      if (goal === undefined || !actor) return;
      const target = center(goal);
      const path = engine.queryTilemapNavigationPath({ fromX: actor.x, fromY: actor.y, toX: target.x, toY: target.y });
      points = path?.points.map(({ x, y }) => ({ x, y })) ?? [];
      distance = path?.distance ?? 0;
      cost = routeCost(points);
      if (!path || !engine.moveDataSceneActorTo({ ...target, speed: 150, arrivalRadius: 1, cancelOnInput: false })) {
        engine.cancelDataSceneMove();
      }
    }
    function setCost(cell: number, value: number): boolean {
      if (costs[cell] === value) return true;
      if (!engine.setDataSceneNavigationCost(cell % GRID.columns, Math.floor(cell / GRID.columns), value)) return false;
      costs[cell] = value;
      return true;
    }
    function changed(): void {
      if (goal !== undefined) { replans++; route(); }
      last = -Infinity;
      host.showScene(documentFor(), "scout");
    }
    /** Plants a hedge or mud on a cell, or takes it away again. The sprites come from a pool of twelve each, set aside off
     * the map. They have no body or collider: the navigation cost does the blocking, and the sprite is only moved and
     * shown or hidden, by instance id, without reapplying the scene. */
    function plant(cell: number, kind: "hedge" | "mud"): void {
      const ground = TILES[cell]!;
      if (ground === TILE.water || ground === TILE.hedge || cell === scoutCell() || cell === goal) return;
      const existing = planted.get(cell);
      if (existing) {
        dataScene!.updateSprites([{ instance: `${existing.kind}-${existing.slot}`, visible: false }]);
        planted.delete(cell);
      }
      if (existing?.kind !== kind && !(kind === "mud" && ground === TILE.mud)) {
        const used = new Set([...planted.values()].filter(entry => entry.kind === kind).map(entry => entry.slot));
        const slot = Array.from({ length: POOL }, (_, i) => i + 1).find(i => !used.has(i));
        if (slot !== undefined) {
          dataScene!.updateSprites([{ instance: `${kind}-${slot}`, ...center(cell), visible: true }]);
          planted.set(cell, { kind, slot });
        }
      }
      if (setCost(cell, costOf(cell))) changed();
    }
    canvas.tabIndex = 0;
    canvas.dataset.cursor = "crosshair";
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      const cell = cellAt(view.pointerToWorld(event));
      if (cell === undefined) return;
      if (tool === "target") {
        if (costs[cell] === 0) return;
        goal = cell;
        dataScene.updateSprites([{ instance: "flag", ...flagAt(cell) }]);
        route();
        last = -Infinity;
        host.showScene(documentFor(), "scout");
      } else plant(cell, tool);
    }, { signal });
    const tools = controls.choice({
      label: text.mode, value: tool,
      options: [{ value: "target", text: text.target }, { value: "hedge", text: text.hedge }, { value: "mud", text: text.mud }],
      onChange(value) { tool = value as Tool; },
    });
    const mud = controls.slider({ label: text.mudCost, min: 1, max: 12, step: 1, value: MUD_COST,
      onInput(value) {
        mudCost = value;
        costs.forEach((_, cell) => { if (TILES[cell] === TILE.mud || planted.get(cell)?.kind === "mud") setCost(cell, costOf(cell)); });
        changed();
      } });
    controls.hint(text.hint);
    const resetDisplay = () => {
      show.dots = true; show.costs = false;
      host.display([
        { label: text.dots, value: true, onChange: value => { show.dots = value; } },
        { label: text.costs, value: false, onChange: value => { show.costs = value; } },
      ]);
    };
    resetDisplay();
    const setup = () => {
      if (!engine.configureDataSceneMovementAnimation({ idle: pose(0), walk: pose(1) })) throw new Error("The scout's walk animation was not accepted.");
    };
    setup();
    host.showScene(scene as unknown as SceneAuthoringDocumentSpec, "scout");
    owner.own(() => cancelAnimationFrame(resetFrame));
    runtime.start();
    return {
      reset() {
        if (resetFrame) return;
        resetFrame = requestAnimationFrame(() => {
          resetFrame = 0;
          if (signal.aborted) return;
          costs.splice(0, costs.length, ...GRID.costs);
          goal = undefined; points = []; distance = cost = replans = 0;
          planted = new Map(); mudCost = MUD_COST;
          tools.set(tool = "target"); mud.set(MUD_COST); resetDisplay();
          dataScene.reapply(scene as unknown as SceneAuthoringDocumentSpec);
          setup();
          host.showScene(scene as unknown as SceneAuthoringDocumentSpec, "scout");
          last = -Infinity;
        });
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
