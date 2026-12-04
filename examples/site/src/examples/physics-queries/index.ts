import {
  createFerrumRuntime, createUnifiedPhysicsQueryBatch, UNIFIED_PHYSICS_QUERY_LAYOUT as QUERY,
  type UnifiedPhysicsQuery, type UnifiedPhysicsQueryBatch,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { physicsQueriesControls as text } from "./messages";
import scene from "./scene.json";

const KINDS = [text.ray, text.circle, text.box, text.sweep];
const ORIGIN = { x: 180, y: 192 };
const RANGE = 280;
const DEFAULTS = { kind: 0, radius: 72 };
const TARGETS = scene.sceneComposition.fragments.main.instances.filter(item => item.id !== "floor");

function documentFor(values: typeof DEFAULTS): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  document.variables[0]!.default = values.kind;
  document.variables[1]!.default = values.radius;
  return document as unknown as SceneAuthoringDocumentSpec;
}

function queryFor(kind: number, radius: number): UnifiedPhysicsQuery {
  if (kind === 0) return { type: "ray", origin: [0, 0, 0], direction: [1, 0, 0], maxDistance: RANGE };
  if (kind === 1) return { type: "overlap", shape: { type: "sphere", radius } };
  if (kind === 2) return { type: "overlap", shape: { type: "box", halfExtents: [radius, radius / 2, 12] } };
  return { type: "sweep", shape: { type: "sphere", radius }, translation: [RANGE, 0, 0] };
}

type Point = { x: number; y: number };
type Mark = { point: Point; distance?: number; normal?: Point };

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay: mount, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, origin = { ...ORIGIN }, shown = true, queued = 0, last = -Infinity, dirty = true;
    let batch: UnifiedPhysicsQueryBatch;
    let activeKind = DEFAULTS.kind, activeRadius = DEFAULTS.radius, repaint = true;
    let targets = new Map<number, Point>(), hits: Mark[] = [];
    const overlay = document.createElement("canvas");
    Object.assign(overlay.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    overlay.setAttribute("aria-hidden", "true");
    const drawing = overlay.getContext("2d");
    if (!drawing) throw new Error("Canvas 2D is required for the query overlay.");
    const pen = drawing;
    mount.append(overlay);
    owner.own(() => overlay.remove());

    const url = (file: string) => new URL(`examples/physics-queries/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(values),
      assets: { textures: { floor: url("floor"), block: url("block"), disk: url("disk"), pillar: url("pillar") } },
      onFrame: ({ frame, fps, rendererStats }) => {
        if (dirty) {
          hits = sample();
          dirty = false;
          repaint = true;
        }
        if (repaint) {
          paint();
          repaint = false;
        }
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.hits, value: hits.length },
            { label: text.first, value: hits[0]?.distance?.toFixed(1) ?? "—" },
            { label: text.origin, value: `${Math.round(origin.x)}, ${Math.round(origin.y)}` },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const { view } = dataScene;
    const renderer = rendererBackend;

    function sample(): Mark[] {
      batch.values.set([origin.x, origin.y, 0], QUERY.inputPosition);
      const result = engine.queryUnifiedPhysics(batch);
      const marks: Mark[] = [];
      for (let i = 0; i < result.hitCount; i++) {
        const row = i * result.stride;
        if (activeKind === 0 || activeKind === 3) {
          const value = result.floats[row + QUERY.value]!;
          marks.push({
            point: { x: result.floats[row + QUERY.point]!, y: result.floats[row + QUERY.point + 1]! },
            normal: { x: result.floats[row + QUERY.normal]!, y: result.floats[row + QUERY.normal + 1]! },
            distance: activeKind === 3 ? value * RANGE : value,
          });
        } else {
          const target = targets.get(result.words[row + QUERY.entity]!);
          if (target) marks.push({ point: target });
        }
      }
      return marks;
    }

    function paint(): void {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      if (overlay.width !== canvas.width) overlay.width = canvas.width;
      if (overlay.height !== canvas.height) overlay.height = canvas.height;
      pen.setTransform(overlay.width / width, 0, 0, overlay.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      if (!shown) return;
      const snapshot = view.snapshot();
      const screen = (point: Point) => view.worldToScreen(point, snapshot);
      const start = screen(origin);
      const end = screen({ x: origin.x + RANGE, y: origin.y });
      const radius = screen({ x: origin.x + activeRadius, y: origin.y }).x - start.x;
      pen.lineWidth = 2;
      pen.strokeStyle = "#89dcf2";
      pen.fillStyle = "#89dcf218";
      if (activeKind !== 0) {
        pen.beginPath();
        if (activeKind === 2) pen.rect(start.x - radius, start.y - radius / 2, radius * 2, radius);
        else pen.arc(start.x, start.y, radius, 0, Math.PI * 2);
        pen.fill(); pen.stroke();
      }
      if (activeKind === 0 || activeKind === 3) {
        pen.beginPath();
        pen.moveTo(start.x, start.y);
        pen.lineTo(end.x, end.y);
        pen.stroke();
      }
      // A sweep returns travel to impact as well as the contact point on the collider.
      const firstDistance = hits[0]?.distance;
      if (activeKind === 3 && firstDistance !== undefined && firstDistance > 0) {
        const impact = screen({ x: origin.x + firstDistance, y: origin.y });
        pen.save();
        pen.setLineDash([5, 3]);
        pen.strokeStyle = "#ffe09a";
        pen.beginPath();
        pen.arc(impact.x, impact.y, radius, 0, Math.PI * 2);
        pen.stroke();
        pen.restore();
      }
      pen.fillStyle = "#ffe09a";
      for (const hit of hits) {
        const point = screen(hit.point);
        pen.beginPath();
        if (hit.normal) {
          const tip = screen({ x: hit.point.x + hit.normal.x * 18, y: hit.point.y + hit.normal.y * 18 });
          pen.strokeStyle = "#ffe09a";
          pen.moveTo(point.x, point.y); pen.lineTo(tip.x, tip.y); pen.stroke();
          pen.beginPath();
        }
        pen.arc(point.x, point.y, 4, 0, Math.PI * 2);
        pen.fill();
      }
    }

    const configure = () => {
      activeKind = Number(dataScene.variables.get("query.kind"));
      activeRadius = Number(dataScene.variables.get("query.radius"));
      batch = createUnifiedPhysicsQueryBatch([queryFor(activeKind, activeRadius)]);
      targets = new Map(TARGETS.map(item => [dataScene.result.entityHandles[item.id]!.entityId, item]));
      dirty = true;
    };
    configure();
    const resize = new ResizeObserver(() => { repaint = true; });
    resize.observe(canvas);
    owner.own(() => resize.disconnect());
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        configure();
        host.showScene(document, "block");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const kind = controls.choice({
      label: text.kind, value: "0",
      options: KINDS.map((label, index) => ({ value: String(index), text: label })),
      onChange: value => { values.kind = Number(value); apply(); },
    });
    const size = controls.slider({ label: text.size, min: 24, max: 104, step: 4, value: DEFAULTS.radius,
      onInput: value => { values.radius = value; apply(); } });
    controls.hint(text.hint);
    host.display([{ label: text.drawing, value: true, onChange: value => { shown = value; repaint = true; } }]);
    const move = (event: PointerEvent) => { origin = view.pointerToWorld({ x: event.clientX, y: event.clientY }); dirty = true; };
    canvas.addEventListener("pointermove", move, { signal });
    canvas.addEventListener("pointerdown", move, { signal });
    host.showScene(documentFor(values), "block");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS }; origin = { ...ORIGIN };
        kind.set("0"); size.set(DEFAULTS.radius); apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
