import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { navigationControls as text } from "./messages";
import scene from "./scene.json";

type Point = { x: number; y: number };
const grid = scene.navigation;
const center = (column: number, row: number): Point => ({
  x: grid.originX + (column + 0.5) * grid.cellWidth,
  y: grid.originY + (row + 0.5) * grid.cellHeight,
});
const documentFor = (costs: number[]) =>
  ({ ...scene, navigation: { ...grid, costs: costs.slice() } }) as unknown as SceneAuthoringDocumentSpec;

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { signal, canvas, controls } = host;
  const owner = createOwner(signal);
  try {
    const costs = grid.costs.slice();
    let mode = "target", last = -Infinity, resetFrame = 0, replans = 0;
    let goal: Point | undefined;
    let points: readonly Point[] = [], distance = 0;
    const marks = document.createElement("canvas");
    marks.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    const pen = marks.getContext("2d");
    if (!pen) throw new Error("Could not create the path overlay.");
    host.overlay.append(marks);
    owner.own(() => marks.remove());
    const url = (name: string) => new URL(`examples/navigation/${name}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(costs), assets: { textures: { floor: url("floor"), scout: url("scout") } },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame({ frame, rendererStats, fps }) {
        paint();
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const renderer = runtime.rendererBackend;
        if (renderer === "custom") return;
        // No route is the example's own query result; "blocked" is the engine's status for a move stopped by an obstacle.
        const status = goal && !points.length ? "noPath" : runtime.engine.dataSceneMoveStatus() ?? "idle";
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.points, value: points.length },
            { label: text.distance, value: distance.toFixed(1) },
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

    function paint(): void {
      if (!pen || !canvas.clientWidth || !canvas.clientHeight) return;
      if (marks.width !== canvas.width) marks.width = canvas.width;
      if (marks.height !== canvas.height) marks.height = canvas.height;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      pen.setTransform(marks.width / width, 0, 0, marks.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      const snapshot = view.snapshot();
      const screen = (p: Point) => view.worldToScreen(p, snapshot);
      const first = screen(center(0, 0)), second = screen(center(1, 1));
      const size = { x: second.x - first.x, y: second.y - first.y };
      pen.fillStyle = "#97a9b5";
      costs.forEach((cost, i) => {
        if (cost !== 0) return;
        const p = screen(center(i % grid.columns, Math.floor(i / grid.columns)));
        pen.fillRect(p.x - size.x * .42, p.y - size.y * .42, size.x * .84, size.y * .84);
      });
      pen.strokeStyle = "#ffe598";
      pen.lineWidth = 2;
      pen.beginPath();
      for (const [i, waypoint] of points.entries()) {
        const p = screen(waypoint);
        if (i === 0) pen.moveTo(p.x, p.y);
        else pen.lineTo(p.x, p.y);
      }
      pen.stroke();
      if (goal) {
        const p = screen(goal);
        pen.beginPath();
        pen.arc(p.x, p.y, Math.min(9, size.x / 3), 0, Math.PI * 2);
        pen.stroke();
      }
    }

    const route = () => {
      const scout = dataScene.result.entityHandles.scout!;
      const actor = engine.getPhysicsEntity(scout);
      if (!goal || !actor) return;
      const path = engine.queryTilemapNavigationPath({ fromX: actor.x, fromY: actor.y, toX: goal.x, toY: goal.y });
      points = path?.points ?? [];
      distance = path?.distance ?? 0;
      if (!path || !engine.moveDataSceneActorTo({ ...goal, speed: 160, arrivalRadius: 1, cancelOnInput: false })) {
        engine.cancelDataSceneMove();
      }
    };
    canvas.addEventListener("pointerdown", event => {
      const p = view.pointerToWorld(event);
      const column = Math.floor((p.x - grid.originX) / grid.cellWidth);
      const row = Math.floor((p.y - grid.originY) / grid.cellHeight);
      if (column < 0 || column >= grid.columns || row < 0 || row >= grid.rows) return;
      const i = row * grid.columns + column;
      if (mode === "target") {
        if (costs[i] === 0) return;
        goal = center(column, row);
        route();
      } else {
        const at = engine.getPhysicsEntity(dataScene.result.entityHandles.scout!);
        if (at && Math.floor((at.x - grid.originX) / grid.cellWidth) === column
          && Math.floor((at.y - grid.originY) / grid.cellHeight) === row) return;
        const next = costs[i] ? 0 : 1;
        if (!engine.setDataSceneNavigationCost(column, row, next)) return;
        costs[i] = next;
        host.showScene(documentFor(costs), "scout");
        if (goal) { replans++; route(); }
      }
      last = -Infinity;
    }, { signal });
    const tool = controls.choice({
      label: text.mode, value: mode, options: [{ value: "target", text: text.target }, { value: "wall", text: text.wall }],
      onChange(value) { mode = value; },
    });
    controls.hint(text.hint);
    host.showScene(documentFor(costs), "scout");
    owner.own(() => cancelAnimationFrame(resetFrame));
    runtime.start();
    return {
      reset() {
        if (resetFrame) return;
        resetFrame = requestAnimationFrame(() => {
          resetFrame = 0;
          if (signal.aborted) return;
          costs.splice(0, costs.length, ...grid.costs);
          goal = undefined;
          points = [];
          distance = replans = 0;
          tool.set(mode = "target");
          const document = documentFor(costs);
          dataScene.reapply(document);
          host.showScene(document, "scout");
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
