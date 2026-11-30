import { createFerrumRuntime, VirtualControls, type PhysicsEntityHandle, type SpatialMoveOptions } from "@ferrum2d/ferrum-web/core";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { uiAttribute } from "../../locale";
import { bindSpatialExample, type SpatialSceneDocument } from "../../spatialExample";
import { hd2dMovementControls as text } from "./messages";
import scene from "./scene.json";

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

function documentFor(course: Course): SpatialSceneDocument {
  if (course === "ramp") return rampScene;
  const lift = course === "lift";
  // The actor starts aboard the deck; each beacon stands on the side surface it marks.
  const places: Record<string, { x: number; y: number }> = {
    actor: { x: 0, y: 0 }, "low-beacon": { x: -64, y: 18 }, "high-beacon": { x: lift ? 62 : 134, y: 18 },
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
      billboards: { ...rampScene.spatial.billboards, "high-beacon": { elevation: lift ? 36 : 0 } },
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
    let queued = 0, cameraReset = false, goal: SpatialMoveOptions | undefined, rejected = false;
    const url = (id: string) => new URL(`examples/hd2d-movement/${id}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      // A spatial.actor document already selects this path; pinning it keeps heightSpan readable
      // because unified spatial bodies do not report floor and foot elevation yet.
      dataScene: rampScene, engine: { physicsBackend: "legacy" },
      inputOptions: { keyBindings: keys, virtualControls: touch },
      // The engine moves the actor toward +y on S, and +y points away from this camera.
      // Swap W and S, for the keyboard and the joystick alike, so up on screen walks up the ramp.
      inputTransform: input => ({ ...input, w: input.s, s: input.w }),
      webgl2: { clearColor }, webgpu: { clearColor },
      assets: { textures: { explorer: url("explorer"), "beacon-low": url("beacon-low"), "beacon-high": url("beacon-high") } },
      onFrame({ frame, fps, rendererStats }) {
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
        actor = view.reapply(documentFor(course), cameraReset).entityHandles.actor!;
        input.clear();
        touch.releaseAll();
        cameraReset = rejected = false;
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
    canvas.tabIndex = 0;
    canvas.addEventListener("pointerdown", () => canvas.focus({ preventScroll: true }), { signal });
    runtime.start();
    return { reset() {
      course = "ramp";
      cameraReset = true;
      goal = undefined;
      selectCourse.set(course);
      travel.set("");
      install();
    }, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}
