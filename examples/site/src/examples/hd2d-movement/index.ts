import {
  createFerrumRuntime, VirtualControls, type PhysicsEntityHandle, type SpatialMoveOptions, type SpatialRenderBufferView,
} from "@ferrum2d/ferrum-web/core";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, uiAttribute } from "../../locale";
import { bindSpatialExample, type SpatialSceneDocument } from "../../spatialExample";
import { hd2dMovementControls as text } from "./messages";
import scene from "./scene.json";

// A small terraced courtyard: a ramp up to a second floor, or a lift or a moving platform to ride. Keys, the joystick,
// or a tap on the ground walk the explorer (a tap picks the surface under the pointer and asks the engine for a route).
// Pines, lamps, crates, and a signpost stand on the terrain as billboards; the Display menu hides them.
// Art: scripts/assets/build-example-hd2d-movement.mjs (1×).

const courses = ["ramp", "lift", "platform"] as const;
type Course = typeof courses[number];
const rampScene = scene as unknown as SpatialSceneDocument;
const destinations: Record<string, SpatialMoveOptions> = {
  upper: { x: 0, y: 68, floorId: 1, speed: 80, arrivalRadius: 0 },
  lower: { x: 0, y: -64, floorId: 0, speed: 80, arrivalRadius: 0 },
};
const clearColor: [number, number, number, number] = [.055, .09, .12, 1];
const keys = {
  w: ["KeyW", "ArrowUp"], a: ["KeyA", "ArrowLeft"], s: ["KeyS", "ArrowDown"], d: ["KeyD", "ArrowRight"],
};

/** Scenery billboards by course: where each stands and at what elevation (the ramp course is the scene file's). */
const SCENERY = ["lamp-west", "lamp-east", "crates", "sign", "pine-1", "pine-2", "pine-3"];
function sceneryFor(lift: boolean): Record<string, { x: number; y: number; elevation: number }> {
  const east = lift ? { dx: 0, elevation: 36 } : { dx: 76, elevation: 0 };
  return {
    "lamp-west": { x: -34, y: -28, elevation: 0 }, "lamp-east": { x: 34 + east.dx, y: -28, elevation: east.elevation },
    crates: { x: 80 + east.dx, y: 26, elevation: east.elevation }, sign: { x: -94, y: -26, elevation: 0 },
    "pine-1": { x: -96, y: 28, elevation: 0 }, "pine-2": { x: -60, y: 30, elevation: 0 },
    "pine-3": { x: 50 + east.dx, y: 30, elevation: east.elevation },
  };
}

/** The course's document, with or without the scenery. */
function documentFor(course: Course, scenery: boolean): SpatialSceneDocument {
  const document = courseDocument(course);
  if (scenery) return document;
  const instances = document.sceneComposition.fragments!.main!.instances!.filter(instance => !SCENERY.includes(instance.id!));
  const billboards = Object.fromEntries(Object.entries(document.spatial.billboards ?? {}).filter(([id]) => !SCENERY.includes(id)));
  return { ...document, sceneComposition: { ...document.sceneComposition, fragments: { main: { instances } } },
    spatial: { ...document.spatial, billboards } };
}

function courseDocument(course: Course): SpatialSceneDocument {
  if (course === "ramp") return rampScene;
  const lift = course === "lift";
  const scenery = sceneryFor(lift);
  // The actor starts aboard the deck; each beacon stands on the side surface it marks.
  const places: Record<string, { x: number; y: number }> = {
    actor: { x: 0, y: 0 }, "low-beacon": { x: -64, y: 18 }, "high-beacon": { x: lift ? 62 : 134, y: 18 },
    ...Object.fromEntries(Object.entries(scenery).map(([id, { x, y }]) => [id, { x, y }])),
  };
  const instances = rampScene.sceneComposition.fragments!.main!.instances!.map(instance => ({ ...instance, ...(instance.id ? places[instance.id] : {}) }));
  return {
    ...rampScene,
    sceneComposition: { ...rampScene.sceneComposition, fragments: { main: { instances } } },
    spatial: {
      ...rampScene.spatial, connections: [],
      camera: {
        ...rampScene.spatial.camera,
        position: { ...rampScene.spatial.camera.position, x: lift ? 112 : 142 },
        target: { x: lift ? 0 : 27, y: 0, elevation: 12 },
      },
      terrain: [
        { id: "west", x: -104, y: -36, width: 78, depth: 72, elevation: 0, baseElevation: -12, color: [.24, .44, .45, 1] },
        { id: "deck", x: -26, y: -36, width: 52, depth: 72, elevation: 0, baseElevation: -9, color: [.74, .50, .29, 1] },
        // Same floor as the deck: a floor change needs an authored connection, and this course shows riding.
        { id: "east", x: lift ? 26 : 102, y: -36, width: 64, depth: 72, elevation: lift ? 36 : 0,
          baseElevation: lift ? 23 : -12, color: [.38, .49, .58, 1] },
      ],
      billboards: { ...rampScene.spatial.billboards, "high-beacon": { elevation: lift ? 36 : 0 },
        ...Object.fromEntries(Object.entries(scenery).map(([id, { elevation }]) => [id, elevation ? { elevation } : {}])) },
      movingPlatforms: [{ surfaceId: "deck", durationSeconds: 2, ...(lift ? { offsetElevation: 36 } : { offsetX: 76 }) }],
    },
  };
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const touch = new VirtualControls(overlay, { className: "move-virtual", buttons: [] });
    owner.own(() => touch.destroy());
    const touchRoot = overlay.querySelector<HTMLElement>(".move-virtual")!;
    touchRoot.hidden = !matchMedia("(pointer: coarse)").matches;
    uiAttribute(touchRoot.querySelector("[data-ferrum-virtual-joystick]")!, "aria-label", text.move);

    let actor: PhysicsEntityHandle, lastReport = -Infinity, course: Course = "ramp";
    let queued = 0, goal: SpatialMoveOptions | undefined, rejected = false, scenery = true;
    /** The last drawn frame's spatial camera, for picking the surface under a tap. */
    let shownFrame: SpatialRenderBufferView | undefined;
    /** Where a tap sent the explorer, and on which surface. */
    let target: { x: number; y: number; surface: string } | undefined;
    const url = (id: string) => new URL(`examples/hd2d-movement/${id}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      // Keep the authored floor connection and touching lift landing. A native capsule
      // needs a finer route grid here and clearance beside the lift to reach the upper stop.
      dataScene: rampScene, engine: { physicsBackend: "legacy" },
      inputOptions: { keyBindings: keys, virtualControls: touch },
      // The engine moves the actor toward +y on S, and +y points away from this camera.
      // Swap W and S, for the keyboard and the joystick alike, so up on screen walks up the ramp.
      inputTransform: input => ({ ...input, w: input.s, s: input.w }),
      webgl2: { clearColor }, webgpu: { clearColor },
      assets: { textures: Object.fromEntries(["explorer", "beacon-low", "beacon-high", "pine", "lamp", "crates", "sign"].map(id => [id, url(id)])) },
      onFrame({ frame, fps, rendererStats }) {
        const spatial = frame.renderCommandBuffer.spatial;
        shownFrame = spatial && { ...spatial, camera: spatial.camera.slice() };
        const at = engine.getPhysicsEntity(actor);
        if (target && at && Math.hypot(at.x - target.x, at.y - target.y) < 3) ring.hidden = true;
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const body = engine.getPhysicsEntity(actor);
        const span = body?.heightSpan;
        const metrics = engine.dataSceneMovingPlatformStats();
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, extra: [
            { label: text.floor, value: span?.floorId ?? "—" },
            { label: text.elevation, value: span?.elevation.toFixed(1) ?? "—" },
            { label: text.carried, value: metrics.carriedBodies },
            { label: text.position, value: body ? `${body.x.toFixed(1)}, ${body.y.toFixed(1)}` : "—" },
            { label: text.terrain, value: rendererStats.spatial?.visibleTerrainChunkCount ?? "—" },
            { label: text.billboards, value: rendererStats.spatial?.billboardCount ?? "—" },
            { label: text.target, value: target ? text.surfaces[target.surface as keyof typeof text.surfaces] ?? target.surface : "—" },
            ...(rejected ? [{ label: text.destination, value: text.noRoute }] : []),
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, input, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    actor = dataScene.result.entityHandles.actor!;
    function move(destination: SpatialMoveOptions): void {
      rejected = !engine.moveDataSceneSpatialActorTo(destination);
      lastReport = -Infinity;
    }
    function install(): void {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        actor = view.reapply(documentFor(course, scenery)).entityHandles.actor!;
        input.clear();
        touch.releaseAll();
        rejected = false;
        target = undefined;
        ring.hidden = true;
        const destination = goal;
        goal = undefined;
        if (destination) move(destination);
        lastReport = -Infinity;
      });
    }
    owner.own(() => cancelAnimationFrame(queued));
    const selectCourse = controls.choice({
      label: text.course, value: course, options: courses.map(value => ({ value, text: text[value] })),
      onChange(value) { course = value as Course; goal = undefined; install(); },
    });
    const travel = controls.choice({ label: text.destination, value: "", options: [
      { value: "upper", text: text.upper }, { value: "lower", text: text.lower },
    ], onChange(value) {
      travel.set("");
      const destination = destinations[value]!;
      if (course === "ramp" && !queued) move(destination);
      else { course = "ramp"; selectCourse.set(course); goal = destination; install(); }
    } });
    const view = bindSpatialExample(host, runtime, rampScene, "actor");
    controls.hint(text.guide);
    // A tap picks the surface under the pointer in the last drawn frame and walks there; a ring marks the spot.
    const ring = el("div", "walk-target");
    ring.hidden = true;
    overlay.append(ring);
    owner.own(() => ring.remove());
    canvas.tabIndex = 0;
    canvas.dataset.cursor = "pointer";
    canvas.addEventListener("pointerdown", event => {
      canvas.focus({ preventScroll: true });
      if (event.button !== 0 || !shownFrame || queued) return;
      const box = canvas.getBoundingClientRect();
      const hit = engine.pickDataSceneSpatialSurface(
        ((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2, shownFrame);
      if (!hit?.walkable) return;
      target = { x: hit.x, y: hit.y, surface: hit.surfaceId };
      move({ x: hit.x, y: hit.y, floorId: hit.floorId, speed: 80, arrivalRadius: 0 });
      const frame = overlay.getBoundingClientRect();
      ring.style.left = `${event.clientX - frame.left}px`;
      ring.style.top = `${event.clientY - frame.top}px`;
      ring.hidden = rejected;
    }, { signal });
    const display = () => host.display([{ label: text.scenery, value: true, onChange: shown => { scenery = shown; install(); } }]);
    display();
    runtime.start();
    return { reset() {
      course = "ramp";
      scenery = true;
      display();
      view.resetOrbit();
      goal = undefined;
      selectCourse.set(course);
      travel.set("");
      install();
    }, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}
