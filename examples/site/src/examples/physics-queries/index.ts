import {
  createFerrumRuntime, createUnifiedPhysicsQueryBatch, UNIFIED_PHYSICS_QUERY_LAYOUT as QUERY,
  type PhysicsEntityHandle, type UnifiedPhysicsQuery, type UnifiedPhysicsQueryBatch,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { translate } from "../../locale";
import { physicsQueriesControls as text } from "./messages";
import scene from "./scene.json";

// Physics queries in a museum vault at night: a security drone follows the pointer, and every frame it asks the engine
// which colliders a ray, a circle, a rectangle, a sweeping circle or a nearest-point search finds from where it is.
// Exhibits are collision category 2, columns, crates and walls 1, and the alarm pad under the idol is a sensor of
// category 4. The query's filter picks categories, sensors and how many hits; the drone's own body is excluded.
// Art: scripts/assets/build-example-physics-queries.mjs (shown at 2×).

const KINDS = ["ray", "circle", "box", "sweep", "nearest"] as const;
type Kind = typeof KINDS[number];
const TARGETS = { all: 0xffffffff, exhibits: 2, obstacles: 1 } as const;
type Target = keyof typeof TARGETS;
const ORIGIN = { x: 110, y: 192 };
/** How far the ray looks and the sweep travels. */
const RANGE = 280;
const DEFAULTS = { kind: "ray" as Kind, radius: 72, angle: 0, target: "all" as Target, sensors: false, firstOnly: false };
type Values = typeof DEFAULTS;
const INSTANCES = scene.sceneComposition.fragments.main.instances;
/** The readable name of what each collider is, by instance id prefix. */
const NAME_OF = (id: string) => id.replace(/-.*$/, "") as keyof typeof text.names;

function documentFor(values: Values): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  document.variables[0]!.default = KINDS.indexOf(values.kind);
  document.variables[1]!.default = values.radius;
  document.variables[2]!.default = values.angle;
  return document as unknown as SceneAuthoringDocumentSpec;
}

/** One query from the drone (its position is set every frame), with the filter the controls choose. */
function queryFor(values: Values, drone: PhysicsEntityHandle): UnifiedPhysicsQuery {
  const radians = values.angle * Math.PI / 180;
  const direction: [number, number, number] = [Math.cos(radians), Math.sin(radians), 0];
  const filter = { mask: TARGETS[values.target], includeSensors: values.sensors, excludeBody: drone };
  const limit = values.firstOnly ? 1 : 32;
  const common = { filter, limit };
  switch (values.kind) {
    case "ray": return { ...common, type: "ray", origin: [0, 0, 0], direction, maxDistance: RANGE };
    case "circle": return { ...common, type: "overlap", shape: { type: "sphere", radius: values.radius } };
    case "box": {
      // The rectangle turns with the direction: a quaternion about the screen's Z axis.
      const rotation: [number, number, number, number] = [0, 0, Math.sin(radians / 2), Math.cos(radians / 2)];
      return { ...common, type: "overlap", shape: { type: "box", halfExtents: [values.radius, values.radius / 2, 12] }, pose: { rotation } };
    }
    case "sweep": return { ...common, type: "sweep", shape: { type: "sphere", radius: values.radius }, translation: direction.map(v => v * RANGE) as [number, number, number] };
    case "nearest": return { ...common, type: "nearest", point: [0, 0, 0], maxDistance: values.radius };
  }
}

type Point = { x: number; y: number };
type Hit = { id: string; point: Point; distance?: number; normal?: Point; sensor: boolean };

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay: mount, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, origin = { ...ORIGIN }, shown = true, queued = 0, last = -Infinity, dirty = true, repaint = true;
    let batch: UnifiedPhysicsQueryBatch, active = { ...DEFAULTS };
    let ids = new Map<number, string>(), hits: Hit[] = [], drone: PhysicsEntityHandle, dronePair = new Uint32Array(2), lens = -1;
    const overlay = document.createElement("canvas");
    Object.assign(overlay.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    overlay.setAttribute("aria-hidden", "true");
    const drawing = overlay.getContext("2d");
    if (!drawing) throw new Error("Canvas 2D is required for the query overlay.");
    const pen = drawing;
    mount.append(overlay);
    owner.own(() => overlay.remove());

    const url = (file: string) => new URL(`examples/physics-queries/${file}.png`, document.baseURI).href;
    const spark = new Image();
    spark.src = url("hit");
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(values),
      assets: { textures: Object.fromEntries(["vault", "exhibits", "column", "crate", "alarm", "drone"].map(name => [name, url(name)])) },
      onFrame: ({ frame, fps, rendererStats }) => {
        if (dirty) {
          hits = sample();
          dirty = false;
          repaint = true;
          // The drone's lens lights up while its query finds something.
          const lit = hits.length ? 1 : 0;
          if (lit !== lens) { engine.updateDataSceneSpriteAnimations([{ entity: drone, clip: lit }]); lens = lit; }
        }
        // The sparks blink, so the overlay is redrawn a few times a second even when nothing moves.
        const blink = Math.floor(frame.timeSeconds * 4) % 2;
        if (repaint || (hits.length && blink !== lastBlink)) { paint(blink); repaint = false; lastBlink = blink; }
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        const first = hits[0];
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.hits, value: hits.length },
            { label: text.firstObject, value: first ? text.names[NAME_OF(first.id)] : "—" },
            { label: text.first, value: first?.distance?.toFixed(1) ?? "—" },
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
    let lastBlink = -1;

    function sample(): Hit[] {
      batch.values.set([origin.x, origin.y, 0], QUERY.inputPosition);
      const result = engine.queryUnifiedPhysics(batch);
      const found: Hit[] = [];
      for (let i = 0; i < result.hitCount; i++) {
        const row = i * result.stride;
        const id = ids.get(result.words[row + QUERY.entity]!) ?? "";
        const sensor = (result.words[row + QUERY.flags]! & QUERY.sensorFlag) !== 0;
        const point = { x: result.floats[row + QUERY.point]!, y: result.floats[row + QUERY.point + 1]! };
        const value = result.floats[row + QUERY.value]!;
        if (active.kind === "ray" || active.kind === "sweep") {
          found.push({
            id, sensor, point, normal: { x: result.floats[row + QUERY.normal]!, y: result.floats[row + QUERY.normal + 1]! },
            // A sweep's value is the fraction of its travel at first contact.
            distance: active.kind === "sweep" ? value * RANGE : value,
          });
        } else if (active.kind === "nearest") {
          found.push({ id, sensor, point, distance: value });
        } else {
          const item = INSTANCES.find(entry => entry.id === id);
          found.push({ id, sensor, point: item ? { x: item.x, y: item.y } : point });
        }
      }
      return found;
    }

    function paint(blink: number): void {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      if (overlay.width !== canvas.width) overlay.width = canvas.width;
      if (overlay.height !== canvas.height) overlay.height = canvas.height;
      pen.setTransform(overlay.width / width, 0, 0, overlay.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      if (!shown) return;
      const snapshot = view.snapshot();
      const screen = (point: Point) => view.worldToScreen(point, snapshot);
      const scale = screen({ x: origin.x + 100, y: origin.y }).x - screen(origin).x;
      const start = screen(origin);
      const radians = active.angle * Math.PI / 180, dx = Math.cos(radians), dy = Math.sin(radians);
      const end = screen({ x: origin.x + dx * RANGE, y: origin.y + dy * RANGE });
      const radius = active.radius * scale / 100;
      pen.lineWidth = 2;
      pen.strokeStyle = "#89dcf2";
      pen.fillStyle = "#89dcf218";
      if (active.kind === "circle" || active.kind === "sweep" || active.kind === "nearest") {
        pen.beginPath();
        pen.arc(start.x, start.y, radius, 0, Math.PI * 2);
        pen.fill();
        if (active.kind === "nearest") pen.setLineDash([4, 4]);
        pen.stroke();
        pen.setLineDash([]);
      } else if (active.kind === "box") {
        pen.save();
        pen.translate(start.x, start.y);
        pen.rotate(radians);
        pen.beginPath();
        pen.rect(-radius, -radius / 2, radius * 2, radius);
        pen.fill(); pen.stroke();
        pen.restore();
      }
      if (active.kind === "ray" || active.kind === "sweep") {
        pen.beginPath();
        pen.moveTo(start.x, start.y);
        pen.lineTo(end.x, end.y);
        pen.stroke();
      }
      // A sweep returns how far it travels before the first contact: the dashed circle sits there.
      const firstDistance = hits[0]?.distance;
      if (active.kind === "sweep" && firstDistance !== undefined && firstDistance > 0) {
        const impact = screen({ x: origin.x + dx * firstDistance, y: origin.y + dy * firstDistance });
        pen.save();
        pen.setLineDash([5, 3]);
        pen.strokeStyle = "#ffe09a";
        pen.beginPath();
        pen.arc(impact.x, impact.y, radius, 0, Math.PI * 2);
        pen.stroke();
        pen.restore();
      }
      // The site's UI font carries the Korean glyphs; a bare system-ui may not.
      pen.font = `11px ${getComputedStyle(canvas).getPropertyValue("--ff-ui") || "sans-serif"}`;
      pen.textAlign = "center";
      const placed: Point[] = [];
      for (const [index, hit] of hits.entries()) {
        const point = screen(hit.point);
        pen.strokeStyle = hit.sensor ? "#ff8a8a" : "#ffe09a";
        if (active.kind === "nearest") {
          // Nearest returns the closest point on each collider within reach, closest first.
          pen.beginPath(); pen.moveTo(start.x, start.y); pen.lineTo(point.x, point.y); pen.stroke();
        }
        if (hit.normal) {
          const tip = screen({ x: hit.point.x + hit.normal.x * 18, y: hit.point.y + hit.normal.y * 18 });
          pen.beginPath(); pen.moveTo(point.x, point.y); pen.lineTo(tip.x, tip.y); pen.stroke();
        }
        if (spark.complete && spark.naturalWidth) {
          const size = 16 * scale / 100;
          pen.imageSmoothingEnabled = false;
          pen.drawImage(spark, blink * 8, 0, 8, 8, point.x - size / 2, point.y - size / 2, size, size);
        }
        // The name and order of each hit, under its mark; labels at the same place stack downward.
        let top = point.y + 9;
        while (placed.some(other => Math.abs(other.x - point.x) < 40 && Math.abs(other.y - top) < 15)) top += 16;
        placed.push({ x: point.x, y: top });
        pen.fillStyle = "#0d1118cc";
        const label = `${index + 1} ${translate(text.names[NAME_OF(hit.id)])}`;
        const labelWidth = pen.measureText(label).width + 8;
        pen.fillRect(point.x - labelWidth / 2, top, labelWidth, 15);
        pen.fillStyle = hit.sensor ? "#ffb0b0" : "#ffe09a";
        pen.fillText(label, point.x, top + 11);
      }
    }

    const configure = () => {
      active = { ...values };
      const handles = dataScene.result.entityHandles;
      drone = handles.drone!;
      dronePair = new Uint32Array([drone.entityId, drone.entityGeneration]);
      batch = createUnifiedPhysicsQueryBatch([queryFor(active, drone)]);
      ids = new Map(INSTANCES.filter(item => handles[item.id]).map(item => [handles[item.id]!.entityId, item.id]));
      lens = -1;
      moveDrone();
      dirty = true;
    };
    /** The drone's body is position-kinematic: the engine moves it to the target on the next tick. */
    const moveDrone = () => engine.setUnifiedPhysicsKinematicTargets(dronePair, new Float32Array([origin.x, origin.y, 0, 0, 0, 0, 1]));
    configure();
    const resize = new ResizeObserver(() => { repaint = true; });
    resize.observe(canvas);
    owner.own(() => resize.disconnect());
    // Shape, size and direction live in the scene's variables, so they apply the scene again; the filter only
    // rebuilds the query.
    const apply = (reapply: boolean) => {
      if (!reapply) { configure(); return; }
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        configure();
        host.showScene(document, "drone");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const set = (change: Partial<Values>, reapply: boolean) => { values = { ...values, ...change }; apply(reapply); };
    const kind = controls.choice({
      label: text.kind, value: DEFAULTS.kind,
      options: KINDS.map(value => ({ value, text: text.kinds[value] })),
      onChange: value => set({ kind: value as Kind }, true),
    });
    const size = controls.slider({ label: text.size, min: 24, max: 104, step: 4, value: DEFAULTS.radius,
      onInput: value => set({ radius: value }, true) });
    const angle = controls.slider({ label: text.angle, min: 0, max: 345, step: 15, value: DEFAULTS.angle, unit: "°",
      onInput: value => set({ angle: value }, true) });
    const target = controls.choice({
      label: text.target, value: DEFAULTS.target,
      options: (Object.keys(TARGETS) as Target[]).map(value => ({ value, text: text.targets[value] })),
      onChange: value => set({ target: value as Target }, false),
    });
    const sensors = controls.toggle({ label: text.sensors, value: DEFAULTS.sensors, onChange: value => set({ sensors: value }, false) });
    const firstOnly = controls.toggle({ label: text.firstOnly, value: DEFAULTS.firstOnly, onChange: value => set({ firstOnly: value }, false) });
    controls.hint(text.hint);
    host.display([{ label: text.drawing, value: true, onChange: value => { shown = value; repaint = true; } }]);
    const move = (event: PointerEvent) => {
      origin = view.pointerToWorld({ x: event.clientX, y: event.clientY });
      moveDrone();
      dirty = true;
    };
    canvas.addEventListener("pointermove", move, { signal });
    canvas.addEventListener("pointerdown", move, { signal });
    host.showScene(documentFor(values), "drone");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS }; origin = { ...ORIGIN };
        kind.set(DEFAULTS.kind); size.set(DEFAULTS.radius); angle.set(DEFAULTS.angle); target.set(DEFAULTS.target);
        sensors.set(DEFAULTS.sensors); firstOnly.set(DEFAULTS.firstOnly);
        apply(true);
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
