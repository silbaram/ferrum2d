import { createFerrumRuntime, resolveInputActionProfile, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { cameraControls as text } from "./messages";
import scene from "./scene.json";

// Camera: the map is twice the screen in each direction. The camera follows the robot (or stays fixed), lags
// by the follow time, zooms on top of display.fit, and keeps to the map's bounds. robot.png and tiles.png are
// copied from the Engine Playground robot and the tile map example (scripts/assets/build-example-camera.mjs).

const WORLD = { width: 1280, height: 768 };
const VIEW = { width: 640, height: 384 };
const BOUNDS = { minX: 0, minY: 0, maxX: WORLD.width, maxY: WORLD.height };
const FIRST = { mode: "follow", smooth: 0.15, zoom: 100, bounds: true, minimap: true };
const SPEED = 180;
/** Minimap: three pixels per 32-unit cell, so the 1280 × 768 map is 120 × 72. */
const MINI = 3 / 32;
const MINI_COLORS = ["", "#3f8f4a", "#a8784c", "#2f6fb0", "#737a87"];

const KEY_BINDINGS = { w: ["KeyW", "ArrowUp"], a: ["KeyA", "ArrowLeft"], s: ["KeyS", "ArrowDown"], d: ["KeyD", "ArrowRight"] };
const ACTIONS = resolveInputActionProfile({
  actions: { moveUp: [{ control: "w" }], moveLeft: [{ control: "a" }], moveDown: [{ control: "s" }], moveRight: [{ control: "d" }] },
  axes: { moveX: { negative: "moveLeft", positive: "moveRight" }, moveY: { negative: "moveUp", positive: "moveDown" } },
});

interface SceneDocument {
  display: { fit: { x: number; y: number; width: number; height: number } };
  physics: { collisionTilemap: { columns: number; rows: number; tiles: number[] } };
}
const documentFor = () => structuredClone(scene) as unknown as SceneDocument;
const spec = (document: SceneDocument) => document as unknown as SceneAuthoringDocumentSpec;
const pose = (clip: number) => ({ up: { clip }, down: { clip }, left: { clip, flipX: true }, right: { clip } });
const POSES = { idle: pose(0), walk: pose(1) };

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const clearColor: [number, number, number, number] = [0.027, 0.039, 0.059, 1];
    const url = (file: string) => new URL(`examples/camera/${file}`, document.baseURI).href;
    let values = { ...FIRST }, last = 0, ready = false, robot: PhysicsEntityHandle | undefined;
    /** The held pointer in client coordinates; the robot walks toward it while it is down. */
    let steer: { x: number; y: number; id: number } | undefined;

    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true,
      webgl2: { clearColor }, webgpu: { clearColor },
      assets: { textures: { robot: url("robot.png"), tiles: url("tiles.png") } },
      dataScene: spec(documentFor()), autostart: false,
      inputOptions: { keyBindings: KEY_BINDINGS, actionProfile: ACTIONS },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame: ({ frame, rendererStats, fps }) => {
        if (!ready || canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
        move();
        const shown = view.snapshot(frame);
        placeMinimap(shown);
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.center, value: `${Math.round(shown.cameraX)}, ${Math.round(shown.cameraY)}` },
            { label: text.visible, value: `${Math.round(shown.worldWidth)} × ${Math.round(shown.worldHeight)}` },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, input, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const { view } = dataScene;

    // display.fit keeps 640 × 384 world units on screen and refits on every resize and scene apply. The zoom
    // multiplies that scale, so it is applied again after each of those.
    const applyZoom = () => {
      if (canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
      const fit = Math.min(canvas.clientWidth / VIEW.width, canvas.clientHeight / VIEW.height);
      view.setZoom(fit * values.zoom / 100);
    };
    // Follow is a handle, so it is set again after each scene apply. A fixed camera looks at the map's center.
    const applyCamera = () => view.setCamera({
      ...(values.mode === "follow" && robot ? { follow: robot } : { x: WORLD.width / 2, y: WORLD.height / 2 }),
      smoothTimeSeconds: values.smooth,
      ...(values.bounds ? { bounds: BOUNDS } : {}),
    });
    const setup = () => {
      robot = dataScene.result.entityHandles.robot;
      if (!engine.configureDataSceneMovementAnimation({ idle: POSES.idle, walk: POSES.walk })) throw new Error("The robot's walk animation was not accepted.");
      applyZoom(); applyCamera();
    };
    setup();
    // The runtime refits on these first (its observers were made earlier), then the zoom goes back on.
    const resize = new ResizeObserver(applyZoom);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());
    window.addEventListener("resize", applyZoom, { signal });

    // Minimap: the map's cells, the camera's visible range and the robot. The frame leaves room around the map
    // so an unbounded camera can be seen looking past its edge.
    const minimap = document.createElement("div"); minimap.className = "cam-mini";
    const cells = document.createElement("canvas"); cells.className = "cam-mini-map";
    const map = scene.physics.collisionTilemap;
    cells.width = map.columns * 3; cells.height = map.rows * 3;
    const paint = cells.getContext("2d");
    map.tiles.forEach((tile, index) => {
      if (!paint || !tile) return;
      paint.fillStyle = MINI_COLORS[tile]!;
      paint.fillRect((index % map.columns) * 3, Math.floor(index / map.columns) * 3, 3, 3);
    });
    const range = document.createElement("span"); range.className = "cam-mini-view";
    const dot = document.createElement("span"); dot.className = "cam-mini-robot";
    minimap.append(cells, range, dot);
    overlay.append(minimap);
    const placeMinimap = (shown: ReturnType<typeof view.snapshot>) => {
      if (!values.minimap) return;
      range.style.left = `${shown.worldMinX * MINI}px`; range.style.top = `${shown.worldMinY * MINI}px`;
      range.style.width = `${shown.worldWidth * MINI}px`; range.style.height = `${shown.worldHeight * MINI}px`;
      const at = robot && engine.getPhysicsEntity(robot);
      if (at) { dot.style.left = `${at.x * MINI}px`; dot.style.top = `${at.y * MINI}px`; }
    };
    const showMinimap = (shown: boolean) => { values = { ...values, minimap: shown }; minimap.hidden = !shown; };
    host.display([{ label: text.minimap, value: FIRST.minimap, onChange: showMinimap }]);

    // Keys move by axis; a held pointer steers toward its world point, read again each frame as the camera moves.
    function move(): void {
      const snapshot = input.actionSnapshot();
      if (!robot) return;
      let x = snapshot.axes.moveX ?? 0, y = snapshot.axes.moveY ?? 0;
      const at = engine.getPhysicsEntity(robot);
      if (steer && at) {
        const target = view.pointerToWorld(steer);
        x = target.x - at.x; y = target.y - at.y;
        if (Math.hypot(x, y) < 6) x = y = 0;
      }
      const length = Math.hypot(x, y), speed = length ? SPEED / length : 0;
      engine.setPhysicsBodyVelocity(robot, x * speed, y * speed);
    }
    // The input manager ignores keys while a button has focus, so pressing the live view also takes focus back.
    canvas.tabIndex = 0;
    canvas.addEventListener("pointerdown", event => {
      canvas.focus({ preventScroll: true });
      if (event.button !== 0 || steer) return;
      steer = { x: event.clientX, y: event.clientY, id: event.pointerId };
      canvas.setPointerCapture(event.pointerId);
    }, { signal });
    canvas.addEventListener("pointermove", event => {
      if (steer?.id === event.pointerId) steer = { ...steer, x: event.clientX, y: event.clientY };
    }, { signal });
    const release = (event: PointerEvent) => { if (steer?.id === event.pointerId) steer = undefined; };
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) canvas.addEventListener(type, release, { signal });

    const mode = controls.choice({ label: text.mode, value: FIRST.mode,
      options: [{ value: "follow", text: text.follow }, { value: "fixed", text: text.fixed }],
      onChange: value => { values = { ...values, mode: value }; applyCamera(); } });
    const smooth = controls.slider({ label: text.smooth, min: 0, max: 1, step: 0.05, value: FIRST.smooth, unit: "s",
      onInput: value => { values = { ...values, smooth: value }; applyCamera(); } });
    const zoom = controls.slider({ label: text.zoom, min: 50, max: 200, step: 10, value: FIRST.zoom, unit: "%",
      onInput: value => { values = { ...values, zoom: value }; applyZoom(); } });
    const bounds = controls.toggle({ label: text.bounds, value: FIRST.bounds,
      onChange: value => { values = { ...values, bounds: value }; applyCamera(); } });
    controls.hint(text.playHint);

    // Reset puts the robot back by applying the scene again, at most once a frame.
    let queued = 0;
    const restart = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor();
        dataScene.reapply(spec(document));
        setup();
        host.showScene(document, "robot");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));

    host.showScene(documentFor(), "robot");
    ready = true;
    runtime.start();

    return {
      reset() {
        values = { ...FIRST, minimap: values.minimap }; steer = undefined; input.clear();
        mode.set(FIRST.mode); smooth.set(FIRST.smooth); zoom.set(FIRST.zoom); bounds.set(FIRST.bounds);
        restart();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
