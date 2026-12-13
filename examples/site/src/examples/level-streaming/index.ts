import { createFerrumRuntime, resolveInputActionProfile, type AssetReleaseEntry, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import {
  LevelChunkStreamer, type LevelStreamingAssetLifetimePolicy, type SceneAuthoringDocumentSpec, type SceneCompositionFragmentInstanceSpec,
} from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, uiAttribute } from "../../locale";
import { chunkNames, levelStreamingControls as text } from "./messages";
import scene from "./scene.json";

// Level streaming: a world of 3 × 3 chunks, one screen each, and a traveller who starts in the village in the middle.
// Every frame the camera's view goes to a LevelChunkStreamer, whose plan says which chunks to load and which to
// release; each chunk is its own picture, loaded with engine.loadAssets and released with engine.releaseAssets. When
// the loaded set changes, the chunks' ground sprites are added to or removed from the running scene with
// dataScene.addInstances / removeInstances, so the traveller, its handle and the camera are never touched.
// The policy choice sets the streamer's margins: only what is seen, keep what was just left, or load one chunk ahead.
// Slow Connection holds each chunk's request, so with no margin the new ground appears late, after the view reaches
// it; the status bar counts those late chunks. The map in the corner shows each chunk's state; tapping a chunk takes
// the traveller there. Art: scripts/assets/build-example-level-streaming.mjs (2×).

const VIEW = { width: 640, height: 384 }, WORLD = { width: 1920, height: 1152 };
const BOUNDS = { minX: 0, minY: 0, maxX: WORLD.width, maxY: WORLD.height };
const START = { x: 960, y: 576 }, HOME = "chunk-1-1";
const SPEED = 240, SLOW_SECONDS = 1;
const CHUNKS = [0, 1, 2].flatMap(row => [0, 1, 2].map(column => ({ id: `chunk-${column}-${row}`, column, row })));
const POLICIES = {
  visible: { preloadMarginChunks: 0, retainMarginChunks: 0 },
  retain: { preloadMarginChunks: 0, retainMarginChunks: 1 },
  preload: { preloadMarginChunks: 1, retainMarginChunks: 1 },
} satisfies Record<string, LevelStreamingAssetLifetimePolicy>;
type Policy = keyof typeof POLICIES;
const DEFAULTS = { policy: "visible" as Policy, slow: false };

const KEY_BINDINGS = { w: ["KeyW", "ArrowUp"], a: ["KeyA", "ArrowLeft"], s: ["KeyS", "ArrowDown"], d: ["KeyD", "ArrowRight"] };
const ACTIONS = resolveInputActionProfile({
  actions: { moveUp: [{ control: "w" }], moveLeft: [{ control: "a" }], moveDown: [{ control: "s" }], moveRight: [{ control: "d" }] },
  axes: { moveX: { negative: "moveLeft", positive: "moveRight" }, moveY: { negative: "moveUp", positive: "moveDown" } },
});
// Sheet rows: 0 faces down, 1 faces up, 2 faces right (left is the same row flipped). Even clips stand, odd walk.
const pose = (row: number) => ({ down: { clip: row }, up: { clip: row + 2 }, left: { clip: row + 4, flipX: true }, right: { clip: row + 4 } });
const POSES = { idle: pose(0), walk: pose(1) };
const url = (name: string) => new URL(`examples/level-streaming/${name}.png`, document.baseURI).href;
const instances = scene.sceneComposition.fragments.world.instances;
/** The ground pictures: sprites with no body or collider, so they can join and leave the running scene. */
const chunkInstances = instances.filter(instance => instance.id !== "robot");

/** The world with only the loaded chunks' ground and the traveller where they stand now: the scene file the view shows. */
function documentFor(loaded: ReadonlySet<string>, traveller: { x: number; y: number }): SceneAuthoringDocumentSpec {
  const shown = instances.filter(instance => instance.id === "robot" || loaded.has(instance.id))
    .map(instance => instance.id === "robot" ? { ...instance, x: Math.round(traveller.x), y: Math.round(traveller.y) } : instance);
  return { ...scene, sceneComposition: { ...scene.sceneComposition, fragments: { world: { instances: shown } } } } as unknown as SceneAuthoringDocumentSpec;
}

function wait(seconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const timer = window.setTimeout(() => { signal.removeEventListener("abort", cancel); resolve(); }, seconds * 1000);
    function cancel() { window.clearTimeout(timer); reject(signal.reason); }
    signal.addEventListener("abort", cancel, { once: true });
  });
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const manifest = { id: "world", tileWidth: 32, tileHeight: 32, chunkColumns: VIEW.width / 32, chunkRows: VIEW.height / 32,
      chunks: CHUNKS.map(({ id, column, row }) => ({ id, chunkX: column, chunkY: row, assets: { textures: { [id]: url(id) } } })) };
    let policy: Policy = DEFAULTS.policy, slow = DEFAULTS.slow;
    let streamer = LevelChunkStreamer.create(manifest, POLICIES[policy]);
    /** Chunks whose picture is in the engine, and chunks on their way. */
    const ready = new Set<string>([HOME]), inflight = new Map<string, AbortController>();
    /** Chunks in view before their picture arrived; each counts once until it arrives. */
    const late = new Set<string>();
    let lateCount = 0, releasedBytes = 0, lastReport = -Infinity, queued = 0, quiet = false, quietRelease = false;
    let pendingRelease: AssetReleaseEntry[] = [];
    let robot: PhysicsEntityHandle | undefined, steer: { x: number; y: number; id: number } | undefined;
    let active: readonly string[] = [HOME];
    streamer.markLoaded([HOME]);

    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      webgl2: { clearColor: [0.03, 0.04, 0.06, 1] }, webgpu: { clearColor: [0.03, 0.04, 0.06, 1] },
      dataScene: documentFor(ready, START), assets: { textures: { robot: url("robot"), [HOME]: url(HOME) } },
      inputOptions: { keyBindings: KEY_BINDINGS, actionProfile: ACTIONS },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame({ frame, fps, rendererStats }) {
        move();
        stream();
        placeMap();
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.region, value: chunkNames[chunkAt(position())] ?? "—" },
            { label: text.loaded, value: `${ready.size} / ${CHUNKS.length}` },
            { label: text.fetching, value: inflight.size },
            { label: text.late, value: lateCount },
            { label: text.released, value: releasedBytes },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, input, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const sceneControl = dataScene, renderer = rendererBackend, { view } = dataScene;
    owner.own(() => { cancelAnimationFrame(queued); for (const controller of inflight.values()) controller.abort(); });

    const position = () => (robot && engine.getPhysicsEntity(robot)) || START;
    const chunkAt = ({ x, y }: { x: number; y: number }) =>
      `chunk-${Math.min(2, Math.max(0, Math.floor(x / VIEW.width)))}-${Math.min(2, Math.max(0, Math.floor(y / VIEW.height)))}`;
    // The camera follows the traveller's handle, which adding and removing chunks leaves as it is.
    robot = sceneControl.result.entityHandles.robot;
    if (!engine.configureDataSceneMovementAnimation(POSES)) throw new Error("The traveller's walk animation was not accepted.");
    view.setCamera({ ...START, smoothTimeSeconds: 0 });
    if (robot) view.setCamera({ follow: robot, smoothTimeSeconds: 0.2, bounds: BOUNDS });

    function move(): void {
      if (!robot) return;
      const snapshot = input.actionSnapshot();
      let x = snapshot.axes.moveX ?? 0, y = snapshot.axes.moveY ?? 0;
      const at = engine.getPhysicsEntity(robot);
      if (steer && at) {
        const target = view.pointerToWorld(steer);
        x = target.x - at.x; y = target.y - at.y;
        if (Math.hypot(x, y) < 6) x = y = 0;
      }
      // The world ends at its edges: no step outward there.
      if (at && ((at.x <= 24 && x < 0) || (at.x >= WORLD.width - 24 && x > 0))) x = 0;
      if (at && ((at.y <= 30 && y < 0) || (at.y >= WORLD.height - 30 && y > 0))) y = 0;
      const length = Math.hypot(x, y), speed = length ? SPEED / length : 0;
      engine.setPhysicsBodyVelocity(robot, x * speed, y * speed);
    }

    function stream(): void {
      // The view's rectangle, one unit in from each side so a chunk that only touches its edge is not counted in view.
      const shown = view.snapshot();
      const plan = streamer.plan({ x: shown.cameraX - shown.worldWidth / 2 + 1, y: shown.cameraY - shown.worldHeight / 2 + 1,
        width: shown.worldWidth - 2, height: shown.worldHeight - 2 });
      active = plan.activeChunkIds;
      const wanted = new Set([...plan.activeChunkIds, ...plan.preloadChunkIds, ...plan.retainChunkIds]);
      for (const id of plan.loadChunkIds) if (!inflight.has(id)) void fetchChunk(id);
      for (const [id, controller] of inflight) if (!wanted.has(id)) controller.abort();
      if (plan.unloadChunkIds.length) {
        streamer.markUnloaded(plan.unloadChunkIds);
        for (const id of plan.unloadChunkIds) {
          if (!ready.delete(id)) continue;
          pendingRelease.push({ kind: "texture", name: id, url: url(id) });
          host.event({ kind: text.releasedEvent, detail: chunkNames[id]!, tone: "exit" });
        }
        paint();
      }
      // A chunk in view without its picture shows the empty dark; that is a late chunk.
      for (const id of active) {
        if (ready.has(id) || late.has(id)) continue;
        late.add(id);
        if (quiet) continue;
        lateCount++;
        host.event({ kind: text.lateEvent, detail: chunkNames[id]!, tone: "info" });
      }
      if (quiet && active.every(id => ready.has(id))) quiet = false;
    }

    async function fetchChunk(id: string): Promise<void> {
      const controller = new AbortController();
      inflight.set(id, controller);
      try {
        if (slow) await wait(SLOW_SECONDS, controller.signal);
        await engine.loadAssets({ textures: { [id]: url(id) } }, undefined, { signal: controller.signal });
        controller.signal.throwIfAborted();
        ready.add(id);
        late.delete(id);
        streamer.markLoaded([id]);
        host.event({ kind: text.arrived, detail: chunkNames[id]!, tone: "enter" });
        paint();
      } catch {
        if (signal.aborted) return;
        // A request stopped part way: release whatever of it reached the engine.
        pendingRelease.push({ kind: "texture", name: id, url: url(id) });
        late.delete(id);
        paint();
      } finally {
        if (inflight.get(id) === controller) inflight.delete(id);
      }
    }

    // Changes to the loaded set are applied once per animation frame: the chunk sprites first, then the textures they
    // no longer use, so a released picture is never drawn. A chunk is added only after its picture has arrived.
    function paint(): void {
      lastReport = -Infinity;
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const placed = sceneControl.result.entityHandles;
        const leaving = CHUNKS.filter(({ id }) => placed[id] && !ready.has(id)).map(({ id }) => id);
        const arriving = chunkInstances.filter(({ id }) => ready.has(id) && !placed[id]);
        if (leaving.length) sceneControl.removeInstances(leaving);
        if (arriving.length) sceneControl.addInstances(arriving as unknown as SceneCompositionFragmentInstanceSpec[], { fragment: "world" });
        host.showScene(documentFor(ready, position()), chunkAt(position()));
        const release = pendingRelease.filter(entry => !ready.has(entry.name));
        pendingRelease = [];
        if (!release.length) return;
        const before = runtime.renderer.resourceStats?.()?.textureBytes ?? 0;
        engine.releaseAssets({ entries: release, textures: release, json: [], sounds: [], total: release.length });
        const freed = before - (runtime.renderer.resourceStats?.()?.textureBytes ?? before);
        if (freed > 0 && !quietRelease) releasedBytes = freed;
        quietRelease = false;
      });
    }

    function travel(to: { x: number; y: number }): void {
      if (!robot) return;
      engine.setPhysicsBodyPosition(robot, to.x, to.y);
      engine.setPhysicsBodyVelocity(robot, 0, 0);
      view.setCamera({ x: Math.min(WORLD.width - VIEW.width / 2, Math.max(VIEW.width / 2, to.x)),
        y: Math.min(WORLD.height - VIEW.height / 2, Math.max(VIEW.height / 2, to.y)), smoothTimeSeconds: 0 });
      view.setCamera({ follow: robot, smoothTimeSeconds: 0.2, bounds: BOUNDS });
    }

    // The map: one cell per chunk (empty, on its way, or loaded), the camera's view, and the traveller.
    const map = el("div", "stream-map");
    map.setAttribute("role", "group");
    uiAttribute(map, "aria-label", text.map);
    const cells = CHUNKS.map(({ id, column, row }) => {
      const cell = el("button", "stream-map-cell");
      cell.type = "button";
      cell.dataset.chunk = id;
      uiAttribute(cell, "aria-label", chunkNames[id]!);
      cell.style.left = `${column * 36}px`;
      cell.style.top = `${row * 22}px`;
      cell.addEventListener("click", () => {
        travel({ x: (column + 0.5) * VIEW.width, y: (row + 0.5) * VIEW.height });
        canvas.focus({ preventScroll: true });
      });
      map.append(cell);
      return cell;
    });
    const viewBox = el("div", "stream-map-view"), dot = el("div", "stream-map-dot");
    map.append(viewBox, dot);
    overlay.append(map);
    owner.own(() => map.remove());
    function placeMap(): void {
      const shown = view.snapshot(), scale = 36 / VIEW.width;
      for (const cell of cells) {
        const id = cell.dataset.chunk!;
        cell.dataset.state = ready.has(id) ? "loaded" : inflight.has(id) ? "loading" : "empty";
      }
      viewBox.style.cssText = `left:${(shown.cameraX - shown.worldWidth / 2) * scale}px;top:${(shown.cameraY - shown.worldHeight / 2) * scale}px;`
        + `width:${shown.worldWidth * scale}px;height:${shown.worldHeight * scale}px`;
      const at = position();
      dot.style.cssText = `left:${at.x * scale}px;top:${at.y * scale}px`;
    }
    const showMap = () => {
      map.hidden = false;
      host.display([{ label: text.map, value: true, onChange: shown => { map.hidden = !shown; } }]);
    };
    showMap();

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
    const letGo = (event: PointerEvent) => { if (steer?.id === event.pointerId) steer = undefined; };
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) canvas.addEventListener(type, letGo, { signal });

    const policyChoice = controls.choice({ label: text.policy, value: DEFAULTS.policy,
      options: (Object.keys(POLICIES) as Policy[]).map(value => ({ value, text: text[value] })),
      onChange(value) {
        policy = value as Policy;
        streamer = LevelChunkStreamer.create(manifest, POLICIES[policy]);
        streamer.markLoaded([...ready]);
      },
    });
    const slowToggle = controls.toggle({ label: text.slow, value: DEFAULTS.slow, onChange(value) { slow = value; } });
    controls.hint(text.hint);
    host.showScene(documentFor(ready, START), HOME);
    runtime.start();
    return {
      reset() {
        policy = DEFAULTS.policy; slow = DEFAULTS.slow;
        policyChoice.set(policy); slowToggle.set(slow);
        // Back to the first state: only the village stays (or comes back, without counting as late).
        for (const controller of inflight.values()) controller.abort();
        for (const id of [...ready]) {
          if (id === HOME) continue;
          ready.delete(id);
          pendingRelease.push({ kind: "texture", name: id, url: url(id) });
        }
        streamer = LevelChunkStreamer.create(manifest, POLICIES[policy]);
        streamer.markLoaded([...ready]);
        travel(START);
        lateCount = 0; releasedBytes = 0; late.clear(); quiet = true; quietRelease = true;
        paint();
        showMap();
        lastReport = -Infinity;
      },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
