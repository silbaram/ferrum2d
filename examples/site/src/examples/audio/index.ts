import { AudioManager, createFerrumRuntime, createSpatialAudioScene, type SpatialAudioScene } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { translate } from "../../locale";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { audioControls as text } from "./messages";
import scene from "./scene.json";

// A forest clearing seen from above. A scout robot is the listener; a brook, a campfire and a bird are three looping
// sound sources at fixed places. Walk the robot (click or tap a spot, or use the arrow keys) and each sound's direction
// and loudness follow from where the robot stands. The rings show each source's reference distance (full volume) and
// where it falls to half volume under the chosen distance model. Art and sounds: scripts/assets/build-example-audio.mjs.

const items = scene.sceneComposition.fragments.main.instances;
const at = (id: string) => { const item = items.find(entry => entry.id === id)!; return { x: item.x, y: item.y }; };
const SOURCES = [
  { id: "stream", sound: 1, volume: 0.8, color: "#9fd4ff", ...at("ring-stream") },
  { id: "fire", sound: 2, volume: 0.9, color: "#ffb36b", ...at("ring-fire") },
  { id: "bird", sound: 3, volume: 0.7, color: "#ff8f8f", ...at("ring-bird") },
] as const;
const START = at("scout");
const MODELS = ["inverse", "linear"] as const;
const PANNING = ["equalpower", "HRTF"] as const;
const DEFAULTS = { model: 0, reference: 48, panning: 0 };
/** Linear fades reach silence here; the inverse model never quite does. */
const MAX_DISTANCE = 420;
const SPEED = 140;
const { width, height } = scene.display.fit;
// Sheet rows: 0 faces down, 1 faces up, 2 faces right (left is the same row flipped). Even clips stand, odd walk.
const pose = (row: number) => ({ down: { clip: row }, up: { clip: row + 2 }, left: { clip: row + 4, flipX: true }, right: { clip: row + 4 } });
const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};

type Values = typeof DEFAULTS;

/** Where a source falls to half volume (Web Audio's distance formulas with a rolloff of 1). */
const halfDistance = (values: Values) => MODELS[values.model] === "linear" ? (values.reference + MAX_DISTANCE) / 2 : values.reference * 2;

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  const audio = new AudioManager();
  owner.own(() => audio.destroy());
  try {
    let values = { ...DEFAULTS }, robot = { ...START };
    let request: AbortController | undefined, ambience: SpatialAudioScene | undefined, loaded = false, failed = false;
    let last = -Infinity, showRanges = true, target: { x: number; y: number } | undefined;
    const held = new Set<string>();
    const url = (file: string) => new URL(`examples/audio/${file}`, document.baseURI).href;
    const sheet = document.createElement("canvas");
    sheet.className = "audio-ranges";
    sheet.setAttribute("aria-hidden", "true");
    host.overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the ranges.");
    const pen = context;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      dataScene: scene as unknown as SceneAuthoringDocumentSpec,
      assets: { textures: Object.fromEntries(["clearing", "campfire", "bird", "ripple", "scout"].map(id => [id, url(`${id}.png`)])) },
      onFrame: ({ frame, rendererStats, fps }) => {
        steer();
        // After rendering: the scene reads the robot's and sources' native poses in one query.
        ambience?.update();
        draw();
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        let playbackState = text.off;
        if (request) playbackState = text.pending;
        else if (ambience) playbackState = audio.state().spatialVoiceCount ? text.on : text.fallback;
        else if (failed) playbackState = text.failed;
        const nearest = SOURCES.map(source => ({ source, distance: Math.hypot(source.x - robot.x, source.y - robot.y) }))
          .sort((a, b) => a.distance - b.distance)[0]!;
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.play, value: playbackState },
            { label: text.nearest, value: text.sources[nearest.source.id] },
            { label: text.distance, value: Math.round(nearest.distance) },
            { label: text.voices, value: ambience ? audio.state().spatialVoiceCount ?? 0 : 0 },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const { view } = dataScene;

    function setup(): void {
      engine.configureAutoRigidBodyStep({ gravityX: 0, gravityY: 0 });
      // The engine picks the robot's walk or idle clip from how it actually moves.
      if (!engine.configureDataSceneMovementAnimation({ idle: pose(0), walk: pose(1) })) throw new Error("The robot's walk animation was not accepted.");
      mark(false);
    }
    /** The rings over the sources and the bird's song show while the sound plays; the bird starts its song with it. */
    function mark(playing: boolean): void {
      const handles = dataScene!.result.entityHandles;
      engine.updateDataSceneSpriteAnimations([
        ...SOURCES.map(source => ({ entity: handles[`ring-${source.id}`]!, clip: playing ? 1 : 0 })),
        { entity: handles.bird!, clip: playing ? 1 : 0 },
      ]);
    }
    /** Gives the robot a velocity toward the target or along the held keys for the next step. */
    function steer(): void {
      const scout = dataScene!.result.entityHandles.scout;
      if (!scout) return;
      const now = engine.getPhysicsEntity(scout);
      if (now) robot = { x: now.x, y: now.y };
      let dx = 0, dy = 0;
      for (const code of held) { dx += KEYS[code]![0]; dy += KEYS[code]![1]; }
      if (dx || dy) target = undefined;
      else if (target) {
        dx = target.x - robot.x; dy = target.y - robot.y;
        if (Math.hypot(dx, dy) < 3) { dx = dy = 0; target = undefined; }
      }
      // Keep the robot inside the clearing.
      if ((robot.x <= 24 && dx < 0) || (robot.x >= width - 24 && dx > 0)) dx = 0;
      if ((robot.y <= 40 && dy < 0) || (robot.y >= height - 24 && dy > 0)) dy = 0;
      const length = Math.hypot(dx, dy), speed = length ? SPEED / length : 0;
      engine.setPhysicsBodyVelocity(scout, dx * speed, dy * speed);
    }
    function draw(): void {
      const cssWidth = canvas.clientWidth, cssHeight = canvas.clientHeight;
      if (cssWidth <= 0 || cssHeight <= 0) return;
      if (sheet.width !== canvas.width) sheet.width = canvas.width;
      if (sheet.height !== canvas.height) sheet.height = canvas.height;
      pen.setTransform(sheet.width / cssWidth, 0, 0, sheet.height / cssHeight, 0, 0);
      pen.clearRect(0, 0, cssWidth, cssHeight);
      if (!showRanges) return;
      const snapshot = view.snapshot();
      const screen = (x: number, y: number) => view.worldToScreen({ x, y }, snapshot);
      const unit = (screen(100, 0).x - screen(0, 0).x) / 100;
      pen.font = `${Math.max(10, 11 * unit)}px var(--ff-ui), sans-serif`;
      pen.textAlign = "center";
      pen.lineWidth = Math.max(1, unit);
      for (const source of SOURCES) {
        const center = screen(source.x, source.y);
        pen.strokeStyle = source.color;
        pen.setLineDash([]);
        pen.globalAlpha = 0.85;
        pen.beginPath(); pen.arc(center.x, center.y, values.reference * unit, 0, Math.PI * 2); pen.stroke();
        pen.setLineDash([6 * unit, 5 * unit]);
        pen.globalAlpha = 0.6;
        pen.beginPath(); pen.arc(center.x, center.y, halfDistance(values) * unit, 0, Math.PI * 2); pen.stroke();
        pen.globalAlpha = 1;
        pen.fillStyle = source.color;
        pen.fillText(translate(text.sources[source.id]), center.x, center.y - (values.reference + 6) * unit);
      }
      pen.setLineDash([]);
    }

    const stopAudio = () => {
      request?.abort();
      request = undefined;
      ambience?.destroy();
      ambience = undefined;
      failed = false;
      mark(false);
    };
    owner.own(stopAudio);
    /** The sounds' settings are fixed when their voices start, so a new setting starts them again. */
    const startAmbience = () => {
      ambience?.destroy();
      ambience = createSpatialAudioScene(engine, audio, {
        listener: { instanceId: "scout" },
        sources: SOURCES.map(source => ({
          id: source.id, sound: source.id, position: { x: source.x, y: source.y, elevation: 0 }, volume: source.volume,
          options: { refDistance: values.reference, maxDistance: MAX_DISTANCE, rolloffFactor: 1,
            distanceModel: MODELS[values.model], panningModel: PANNING[values.panning] },
        })),
      }, { handles: dataScene.result.entityHandles, soundId: name => SOURCES.find(source => source.id === name)?.sound ?? 0 });
      mark(true);
    };
    const playAudio = async (pending: AbortController) => {
      try {
        if (!await audio.unlock()) throw new Error("Audio could not be unlocked.");
        if (pending.signal.aborted) return;
        if (!loaded) {
          await Promise.all(SOURCES.map(source => audio.loadSound(source.sound, url(`${source.id}.wav`), { signal: pending.signal })));
          loaded = true;
        }
        if (pending.signal.aborted) return;
        startAmbience();
      } catch {
        if (!pending.signal.aborted) {
          failed = true;
          playback.set(false);
        }
      } finally {
        if (request === pending) request = undefined;
      }
    };
    const retune = () => { if (ambience) startAmbience(); last = -Infinity; };
    const playback = controls.toggle({
      label: text.play, value: false, onChange: enabled => {
        stopAudio();
        if (!enabled) return;
        request = new AbortController();
        void playAudio(request);
      },
    });
    const model = controls.choice({ label: text.model, value: "0",
      options: MODELS.map((_, i) => ({ value: String(i), text: text.models[i]! })),
      onChange: value => { values = { ...values, model: Number(value) }; retune(); } });
    const reference = controls.slider({ label: text.reference, min: 16, max: 112, step: 8, value: DEFAULTS.reference,
      onInput: value => { values = { ...values, reference: value }; retune(); } });
    const panning = controls.choice({ label: text.panning, value: "0",
      options: PANNING.map((_, i) => ({ value: String(i), text: text.pannings[i]! })),
      onChange: value => { values = { ...values, panning: Number(value) }; retune(); } });

    // Input: a click or tap walks the robot there; arrow keys or WASD walk it while the view has focus.
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown ArrowLeft ArrowRight");
    canvas.dataset.cursor = "crosshair";
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      const point = view.pointerToWorld({ x: event.clientX, y: event.clientY });
      target = { x: Math.max(24, Math.min(width - 24, point.x)), y: Math.max(40, Math.min(height - 24, point.y)) };
      event.preventDefault();
    }, { signal });
    canvas.addEventListener("keydown", event => {
      if (!(event.code in KEYS) || event.metaKey || event.ctrlKey || event.altKey) return;
      held.add(event.code);
      event.preventDefault();
    }, { signal });
    canvas.addEventListener("keyup", event => { held.delete(event.code); }, { signal });
    canvas.addEventListener("blur", () => held.clear(), { signal });
    controls.hint(text.hint);
    const resetDisplay = () => {
      showRanges = true;
      host.display([{ label: text.ranges, value: true, onChange: value => { showRanges = value; } }]);
    };
    resetDisplay();
    setup();
    host.showScene(scene as unknown as SceneAuthoringDocumentSpec, "scout");
    runtime.start();
    return {
      reset() {
        stopAudio(); values = { ...DEFAULTS }; target = undefined; held.clear();
        playback.set(false); model.set("0"); reference.set(DEFAULTS.reference); panning.set("0");
        dataScene.reapply(scene as unknown as SceneAuthoringDocumentSpec);
        robot = { ...START };
        setup(); resetDisplay();
        last = -Infinity;
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
