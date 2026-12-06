import { CameraRigController, createFerrumRuntime, resolveInputActionProfile, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el } from "../../locale";
import { cameraControls as text } from "./messages";
import scene from "./scene.json";
import blocks from "./town-blocks.json";

// Camera: a harbour town three screens wide and three tall. The camera follows the robot with the engine's own
// follow, or through the SDK's CameraRigController with a dead zone, or tours the town's landmarks. Zoom sits on
// top of display.fit, bounds keep the view on the map, and Space shakes the view. town.png and town-blocks.json
// come from scripts/assets/build-example-camera.mjs and the robot from scripts/assets/site-walker.mjs.

const WORLD = { width: 1920, height: 1152 };
const VIEW = { width: 640, height: 384 };
const BOUNDS = { minX: 0, minY: 0, maxX: WORLD.width, maxY: WORLD.height };
type Mode = "follow" | "deadZone" | "tour";
type Place = "square" | "gate" | "cabin" | "market" | "bridge" | "harbor";
const FIRST = { mode: "follow" as Mode, place: "square" as Place, smooth: 0.25, deadZone: 40, zoom: 100, bounds: true };
const SPEED = 200;
const SHAKE = { seconds: 0.45, amplitude: 14 };
/** The landmarks the tour visits, in world units (the art's texture pixels × 2). */
const PLACES: Record<Place, { x: number; y: number }> = {
  square: { x: 960, y: 576 }, gate: { x: 960, y: 128 }, cabin: { x: 288, y: 256 },
  market: { x: 352, y: 896 }, bridge: { x: 1440, y: 448 }, harbor: { x: 1632, y: 960 },
};
/** Minimap: one pixel per 16 world units, so the 1920 × 1152 town is 120 × 72. */
const MINI = 1 / 16;

const KEY_BINDINGS = { w: ["KeyW", "ArrowUp"], a: ["KeyA", "ArrowLeft"], s: ["KeyS", "ArrowDown"], d: ["KeyD", "ArrowRight"], space: ["Space"] };
const ACTIONS = resolveInputActionProfile({
  actions: { moveUp: [{ control: "w" }], moveLeft: [{ control: "a" }], moveDown: [{ control: "s" }], moveRight: [{ control: "d" }], shake: [{ control: "space" }] },
  axes: { moveX: { negative: "moveLeft", positive: "moveRight" }, moveY: { negative: "moveUp", positive: "moveDown" } },
});

interface SceneDocument { physics: { collisionTilemap: { tiles: number[] } } }
/** The scene file leaves the tile grid empty; the cells come from town-blocks.json, which the art script writes. */
function documentFor(): SceneDocument {
  const document = structuredClone(scene) as unknown as SceneDocument;
  document.physics.collisionTilemap.tiles = blocks.blocked.flatMap(row => [...row].map(cell => cell === "#" ? 1 : 0));
  return document;
}
const spec = (document: SceneDocument) => document as unknown as SceneAuthoringDocumentSpec;
// Sheet rows: 0 faces down, 1 faces up, 2 faces right (left is the same row flipped). Even clips stand, odd walk.
const pose = (row: number) => ({ down: { clip: row }, up: { clip: row + 2 }, left: { clip: row + 4, flipX: true }, right: { clip: row + 4 } });
const POSES = { idle: pose(0), walk: pose(1) };

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const clearColor: [number, number, number, number] = [0.027, 0.039, 0.059, 1];
    const url = (file: string) => new URL(`examples/camera/${file}.png`, document.baseURI).href;
    let values = { ...FIRST }, last = 0, ready = false, previous = -1, robot: PhysicsEntityHandle | undefined;
    /** The held pointer in client coordinates; the robot walks toward it while it is down. */
    let steer: { x: number; y: number; id: number } | undefined;
    /** The dead zone and tour modes move the camera through this rig; follow leaves it to the engine. */
    let rig: CameraRigController | undefined, shakeLeft = 0, shakes = 0;

    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true,
      webgl2: { clearColor }, webgpu: { clearColor },
      assets: { textures: { robot: url("robot"), town: url("town") } },
      dataScene: spec(documentFor()), autostart: false,
      inputOptions: { keyBindings: KEY_BINDINGS, actionProfile: ACTIONS },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame: ({ frame, rendererStats, fps }) => {
        if (!ready || canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
        const dt = previous < 0 ? 0 : Math.min(0.1, Math.max(0, frame.timeSeconds - previous));
        previous = frame.timeSeconds;
        move();
        moveCamera(dt);
        const shown = view.snapshot(frame);
        placeMarks(shown);
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const at = robot && engine.getPhysicsEntity(robot);
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.center, value: `${Math.round(shown.cameraX)}, ${Math.round(shown.cameraY)}` },
            { label: text.visible, value: `${Math.round(shown.worldWidth)} × ${Math.round(shown.worldHeight)}` },
            { label: text.robot, value: at ? `${Math.round(at.x)}, ${Math.round(at.y)}` : "—" },
            { label: text.modeStatus, value: values.mode === "tour" ? text.places[values.place] : text.modes[values.mode] },
            { label: text.shakes, value: shakes },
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
    /** The camera's world position now, wherever it came from. */
    const cameraNow = () => ({ x: engine.cameraX(), y: engine.cameraY() });
    // Follow is the engine's: a handle, so it is set again after each scene apply. The other modes, and follow
    // while a shake plays, step a rig that starts where the camera is now.
    const applyCamera = () => {
      if (values.mode === "follow" && shakeLeft === 0) {
        rig = undefined;
        if (robot) view.setCamera({ follow: robot, smoothTimeSeconds: values.smooth, ...(values.bounds ? { bounds: BOUNDS } : {}) });
        return;
      }
      const deadZone = values.mode === "deadZone"
        ? { width: VIEW.width * values.deadZone / 100, height: VIEW.height * values.deadZone / 100 } : { width: 0, height: 0 };
      rig = new CameraRigController({ ...cameraNow(), deadZone, smoothTimeSeconds: values.smooth, ...(values.bounds ? { bounds: BOUNDS } : {}) });
    };
    function moveCamera(dt: number): void {
      if (shakeLeft > 0) {
        shakeLeft = Math.max(0, shakeLeft - dt);
        if (shakeLeft === 0) applyCamera();
      }
      if (!rig) return;
      const at = robot && engine.getPhysicsEntity(robot);
      const target = values.mode === "tour" ? PLACES[values.place] : at ? { x: at.x, y: at.y } : cameraNow();
      const shown = view.snapshot();
      const step = rig.step(target, dt, { viewport: { width: shown.worldWidth, height: shown.worldHeight } });
      // The shake is an offset the example adds; the engine has no camera shake for scenes.
      const strength = shakeLeft > 0 ? SHAKE.amplitude * shakeLeft / SHAKE.seconds : 0;
      const t = performance.now() / 1000;
      view.setCamera({ x: step.x + strength * Math.sin(t * 71), y: step.y + strength * Math.cos(t * 53) });
    }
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

    // Minimap: the town picture, the camera's visible range, the robot and the landmarks. The frame leaves room
    // around the map so an unbounded camera can be seen looking past its edge. Tapping it tours the nearest landmark.
    const minimap = el("div", "cam-mini");
    const picture = el("img", "cam-mini-map"); picture.src = url("town"); picture.alt = ""; picture.draggable = false;
    const range = el("span", "cam-mini-view");
    const dot = el("span", "cam-mini-robot");
    const pins = (Object.keys(PLACES) as Place[]).map(place => {
      const pin = el("span", "cam-mini-pin"); pin.dataset.place = place;
      pin.style.left = `${PLACES[place].x * MINI}px`; pin.style.top = `${PLACES[place].y * MINI}px`;
      return pin;
    });
    minimap.append(picture, ...pins, range, dot);
    // The dead zone box, centered on the camera, and a name tag over each landmark.
    const deadBox = el("div", "cam-dead");
    const tags = (Object.keys(PLACES) as Place[]).map(place => {
      const tag = el("span", "cam-tag", text.places[place]); tag.dataset.place = place;
      return tag;
    });
    overlay.append(deadBox, ...tags, minimap);
    owner.own(() => { minimap.remove(); deadBox.remove(); for (const tag of tags) tag.remove(); });
    let showDead = true, showTags = true;
    const resetDisplay = () => {
      minimap.hidden = false; showDead = true; showTags = true;
      host.display([
        { label: text.minimap, value: true, onChange: shown => { minimap.hidden = !shown; } },
        { label: text.deadBox, value: true, onChange: shown => { showDead = shown; } },
        { label: text.tags, value: true, onChange: shown => { showTags = shown; } },
      ]);
    };
    resetDisplay();
    minimap.addEventListener("pointerdown", event => {
      event.preventDefault();
      const box = picture.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width * WORLD.width, y = (event.clientY - box.top) / box.height * WORLD.height;
      const nearest = (Object.keys(PLACES) as Place[]).reduce((best, place) =>
        Math.hypot(PLACES[place].x - x, PLACES[place].y - y) < Math.hypot(PLACES[best].x - x, PLACES[best].y - y) ? place : best);
      visit(nearest);
    }, { signal });

    function placeMarks(shown: ReturnType<typeof view.snapshot>): void {
      if (!minimap.hidden) {
        range.style.left = `${shown.worldMinX * MINI}px`; range.style.top = `${shown.worldMinY * MINI}px`;
        range.style.width = `${shown.worldWidth * MINI}px`; range.style.height = `${shown.worldHeight * MINI}px`;
        const at = robot && engine.getPhysicsEntity(robot);
        if (at) { dot.style.left = `${at.x * MINI}px`; dot.style.top = `${at.y * MINI}px`; }
        for (const pin of pins) pin.dataset.current = String(values.mode === "tour" && pin.dataset.place === values.place);
      }
      deadBox.hidden = !(showDead && values.mode === "deadZone" && rig);
      if (!deadBox.hidden) {
        const half = { x: VIEW.width * values.deadZone / 200, y: VIEW.height * values.deadZone / 200 };
        const a = view.worldToScreen({ x: shown.cameraX - half.x, y: shown.cameraY - half.y }, shown);
        const b = view.worldToScreen({ x: shown.cameraX + half.x, y: shown.cameraY + half.y }, shown);
        Object.assign(deadBox.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${b.x - a.x}px`, height: `${b.y - a.y}px` });
      }
      for (const tag of tags) {
        const place = PLACES[tag.dataset.place as Place];
        const inside = place.x >= shown.worldMinX && place.x <= shown.worldMaxX && place.y >= shown.worldMinY && place.y <= shown.worldMaxY;
        tag.hidden = !showTags || !inside;
        if (tag.hidden) continue;
        const point = view.worldToScreen(place, shown);
        tag.style.left = `${point.x}px`; tag.style.top = `${point.y}px`;
      }
    }

    // Keys move by axis; a held pointer steers toward its world point, read again each frame as the camera moves.
    function move(): void {
      const snapshot = input.actionSnapshot();
      if (snapshot.justPressedActions.includes("shake")) shake();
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
    function shake(): void {
      shakes++;
      const wasShaking = shakeLeft > 0;
      shakeLeft = SHAKE.seconds;
      if (!wasShaking) applyCamera();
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
    // The wheel zooms in 10% steps, like the zoom row.
    canvas.addEventListener("wheel", event => {
      event.preventDefault();
      const next = Math.min(200, Math.max(50, values.zoom + (event.deltaY < 0 ? 10 : -10)));
      if (next === values.zoom) return;
      values = { ...values, zoom: next }; zoom.set(next); applyZoom();
    }, { signal, passive: false });

    const set = (patch: Partial<typeof values>) => { values = { ...values, ...patch }; applyCamera(); };
    const mode = controls.choice({ label: text.mode, value: FIRST.mode,
      options: (["follow", "deadZone", "tour"] as const).map(value => ({ value, text: text.modes[value] })),
      onChange: value => set({ mode: value as Mode }) });
    const place = controls.choice({ label: text.place, value: FIRST.place,
      options: (Object.keys(PLACES) as Place[]).map(value => ({ value, text: text.places[value] })),
      onChange: value => visit(value as Place) });
    function visit(next: Place): void {
      place.set(next); mode.set("tour");
      set({ mode: "tour", place: next });
    }
    const smooth = controls.slider({ label: text.smooth, min: 0, max: 1, step: 0.05, value: FIRST.smooth, unit: "s",
      onInput: value => set({ smooth: value }) });
    const deadZone = controls.slider({ label: text.deadZone, min: 0, max: 80, step: 10, value: FIRST.deadZone, unit: "%",
      onInput: value => set({ deadZone: value }) });
    const zoom = controls.slider({ label: text.zoom, min: 50, max: 200, step: 10, value: FIRST.zoom, unit: "%",
      onInput: value => { values = { ...values, zoom: value }; applyZoom(); } });
    const bounds = controls.toggle({ label: text.bounds, value: FIRST.bounds, onChange: value => set({ bounds: value }) });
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
        values = { ...FIRST }; steer = undefined; shakeLeft = 0; shakes = 0; input.clear();
        mode.set(FIRST.mode); place.set(FIRST.place); smooth.set(FIRST.smooth); deadZone.set(FIRST.deadZone);
        zoom.set(FIRST.zoom); bounds.set(FIRST.bounds);
        resetDisplay(); restart();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
