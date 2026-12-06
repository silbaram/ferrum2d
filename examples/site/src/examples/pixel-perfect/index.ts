import {
  createFerrumRuntime, pixelPerfectPointToViewport, UNIFIED_PHYSICS_STATE_LAYOUT as STATE, type PixelPerfectOptions,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { pixelPerfectControls as text } from "./messages";
import scene from "./scene.json";

// Pixel-perfect rendering: a mountain railway at dusk drawn at 1×, shown through a small virtual screen that is
// scaled up by whole numbers. A train, clouds and a water wheel move at fractional speeds, and the camera can pan
// slowly, so turning snapping off shows sprites landing between virtual pixels. Art comes from
// scripts/assets/build-example-pixel-perfect.mjs; one texture pixel is two world units.

const WORLD = { width: 960, height: 384 };
/** The world height every virtual screen shows; the width follows the screen's shape. */
const VIEW_HEIGHT = 384;
const SIZES = [
  { id: "fit", width: 0, height: 0 }, { id: "160", width: 160, height: 96 },
  { id: "320", width: 320, height: 192 }, { id: "256", width: 256, height: 192 },
] as const;
type Size = typeof SIZES[number]["id"];
const BACKGROUNDS = { night: [0.025, 0.045, 0.071], black: [0, 0, 0], plum: [0.16, 0.07, 0.17] } as const;
type Background = keyof typeof BACKGROUNDS;
const DEFAULTS = { size: "320" as Size, snap: true, speed: 13, pan: false, background: "night" as Background };
type Values = typeof DEFAULTS;
const CLOUD_SPEEDS = [3.5, 2.25, 5];
const WHEEL_SPIN = -0.9;
const TRAIN_WRAP = { left: -110, right: WORLD.width + 110 };
const CLOUD_WRAP = { left: -60, right: WORLD.width + 60 };
/** The chimney lip in the train sprite: 78, 2 of a 96 × 24 frame whose foot-center is the origin, at 2×. */
const CHIMNEY = { x: (78 - 48) * 2, y: -(24 - 2) * 2 };
const SMOKE = 1;
const PAN = { speed: 9, top: VIEW_HEIGHT / 2 };
/** Where the camera starts: the bridge and the mill's wheel both in view. */
const START_CAMERA_X = 560;

interface Instance { id: string; x: number; y: number }
interface SceneDocument {
  display: { fit: false | { x: number; y: number; width: number; height: number }; pixelPerfect: false | PixelPerfectOptions };
  sceneComposition: { fragments: { main: { instances: Instance[] } } };
}
const sizeOf = (id: Size) => SIZES.find(size => size.id === id)!;
const pixelOptions = (values: Values): PixelPerfectOptions | false => {
  const size = sizeOf(values.size);
  return size.width ? { width: size.width, height: size.height, snap: values.snap, background: [...BACKGROUNDS[values.background]] } : false;
};
/** The scene for these values, with the moving things where they are now. */
function documentFor(values: Values, places: Record<string, { x: number; y: number }>, cameraX: number): SceneDocument {
  const document = structuredClone(scene) as unknown as SceneDocument;
  for (const instance of document.sceneComposition.fragments.main.instances) Object.assign(instance, places[instance.id] ?? {});
  const pixelPerfect = pixelOptions(values);
  document.display = pixelPerfect
    ? { fit: false, pixelPerfect }
    : { fit: { x: cameraX, y: VIEW_HEIGHT / 2, width: VIEW_HEIGHT * 5 / 3, height: VIEW_HEIGHT }, pixelPerfect: false };
  return document;
}
const spec = (document: SceneDocument) => document as unknown as SceneAuthoringDocumentSpec;
const round2 = (value: number) => (Math.round(value * 100) / 100).toFixed(2);

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, last = -Infinity, queued = 0, previous = -1, smokeIn = 0, reapplied = 0;
    let cameraX = START_CAMERA_X, panDirection = 1, places: Record<string, { x: number; y: number }> = {};
    let handles = new Uint32Array(0), names: string[] = [];
    let pointer: { x: number; y: number } | undefined, cursor: string | { ko: string; en: string } = "—";
    const url = (file: string) => new URL(`examples/pixel-perfect/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      dataScene: spec(documentFor(values, places, cameraX)),
      assets: { textures: Object.fromEntries(["valley", "train", "wheel", "clouds", "smoke", "pin"].map(name => [name, url(name)])) },
      onFrame: ({ fps, frame, rendererStats }) => {
        const dt = previous < 0 ? 0 : Math.min(0.1, Math.max(0, frame.timeSeconds - previous));
        previous = frame.timeSeconds;
        step(dt);
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const presentation = runtime.renderer.pixelPerfectPresentation?.();
        readCursor(presentation);
        const train = places.train;
        const shown = view.snapshot(frame);
        // The train's x on the virtual screen: snapping rounds it to a whole virtual pixel.
        const screenX = train && presentation ? (train.x - shown.worldMinX) / shown.worldWidth * presentation.sourceWidth : undefined;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.resolution, value: presentation ? `${presentation.sourceWidth} × ${presentation.sourceHeight}` : text.fit },
            { label: text.scale, value: presentation ? `${Number(presentation.scale.toFixed(2))}×${presentation.integerScale ? "" : "*"}` : "—" },
            { label: text.letterbox, value: presentation ? `${presentation.x}, ${presentation.y}` : "—" },
            { label: text.trainPixel, value: screenX === undefined ? "—" : presentation!.settings.snap ? `${round2(screenX)} → ${Math.floor(screenX + 0.5)}` : round2(screenX) },
            { label: text.cursor, value: cursor },
            { label: text.snap, value: presentation?.settings.snap ? text.on : text.off },
            { label: text.reapplied, value: reapplied },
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

    /** After an apply: the moving bodies' handles, their velocities, and the smoke preset. */
    const setup = () => {
      const entities = dataScene.result.entityHandles;
      names = ["train", "cloud-0", "cloud-1", "cloud-2", "wheel", "pin"];
      handles = new Uint32Array(names.flatMap(name => [entities[name]!.entityId, entities[name]!.entityGeneration]));
      setVelocities();
      engine.clearParticles();
      engine.setParticlePreset(SMOKE, {
        // The third cell of smoke.png is a full puff; it grows and fades as it rises.
        texture: "smoke", uv: { u0: 0.5, v0: 0, u1: 0.75, v1: 1 }, burstCount: 1, lifetime: [1.6, 2.2], speed: [3, 8],
        startSize: [10, 12], endSize: [30, 36], startColor: [1, 1, 1, 0.95], endColor: [0.92, 0.88, 0.94, 0], accelerationX: -6, accelerationY: -18, damping: 0.5,
      });
    };
    // Six floats a body: linear x, y, z then angular x, y, z. The wheel turns about z.
    const setVelocities = () => {
      const rows = new Float32Array(names.length * 6);
      rows[0] = values.speed;
      CLOUD_SPEEDS.forEach((speed, index) => { rows[(index + 1) * 6] = speed; });
      rows[4 * 6 + 5] = WHEEL_SPIN;
      engine.setUnifiedPhysicsVelocities(handles, rows);
    };
    /** Virtual screens keep the world height and follow the camera; display.fit does that itself. */
    const frameView = () => {
      const size = sizeOf(values.size);
      if (size.width) view.setZoom(size.height / VIEW_HEIGHT);
      const half = (size.width ? size.width / size.height : 5 / 3) * VIEW_HEIGHT / 2;
      cameraX = Math.min(WORLD.width - half, Math.max(half, cameraX));
      view.setCamera({ x: cameraX, y: PAN.top });
    };
    setup(); frameView();

    /** Each frame: wrap what left the valley, puff smoke, and pan the camera. */
    function step(dt: number): void {
      if (!handles.length) return;
      const states = engine.queryUnifiedPhysicsBodyStates(handles);
      const wrapped: number[] = [], poses: number[] = [];
      names.forEach((name, index) => {
        const x = states.floats[index * STATE.stride + STATE.position]!, y = states.floats[index * STATE.stride + STATE.position + 1]!;
        places[name] = { x, y };
        const wrap = name === "train" ? TRAIN_WRAP : name.startsWith("cloud") ? CLOUD_WRAP : undefined;
        if (wrap && x > wrap.right) {
          wrapped.push(handles[index * 2]!, handles[index * 2 + 1]!);
          poses.push(wrap.left, y, 0, 0, 0, 0, 1);
        }
      });
      if (wrapped.length) engine.setUnifiedPhysicsPoses(new Uint32Array(wrapped), new Float32Array(poses));
      smokeIn -= dt;
      const train = places.train;
      if (train && values.speed > 0 && smokeIn <= 0) {
        smokeIn = 0.24;
        engine.spawnParticleBurst(SMOKE, train.x + CHIMNEY.x, train.y + CHIMNEY.y);
      }
      if (values.pan) {
        const size = sizeOf(values.size);
        const half = (size.width ? size.width / size.height : 5 / 3) * VIEW_HEIGHT / 2;
        cameraX += panDirection * PAN.speed * dt;
        if (cameraX > WORLD.width - half) { cameraX = WORLD.width - half; panDirection = -1; }
        if (cameraX < half) { cameraX = half; panDirection = 1; }
        view.setCamera({ x: cameraX, y: PAN.top });
      }
    }

    // The cursor: which virtual pixel it is over, or outside when it is on the letterbox. A click puts the pin on
    // the middle of that pixel.
    function readCursor(presentation: ReturnType<NonNullable<typeof runtime.renderer.pixelPerfectPresentation>>): void {
      if (!pointer) { cursor = "—"; return; }
      if (!presentation) { cursor = text.fit; return; }
      const point = pixelPerfectPointToViewport(presentation, pointer.x, pointer.y, canvas.clientWidth, canvas.clientHeight);
      cursor = point.inside ? `${Math.floor(point.x)}, ${Math.floor(point.y)}` : text.outside;
    }
    const canvasPoint = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    canvas.addEventListener("pointermove", event => { pointer = canvasPoint(event); }, { signal });
    canvas.addEventListener("pointerleave", () => { pointer = undefined; }, { signal });
    canvas.addEventListener("pointerdown", event => {
      pointer = canvasPoint(event);
      const presentation = runtime.renderer.pixelPerfectPresentation?.();
      let at: { x: number; y: number };
      if (presentation) {
        const point = pixelPerfectPointToViewport(presentation, pointer.x, pointer.y, canvas.clientWidth, canvas.clientHeight);
        readCursor(presentation);
        if (!point.inside) return;
        const shown = view.snapshot();
        at = {
          x: shown.worldMinX + (Math.floor(point.x) + 0.5) / presentation.sourceWidth * shown.worldWidth,
          y: shown.worldMinY + (Math.floor(point.y) + 1) / presentation.sourceHeight * shown.worldHeight,
        };
      } else {
        at = view.pointerToWorld({ x: event.clientX, y: event.clientY });
      }
      const pin = names.indexOf("pin");
      if (pin >= 0) engine.setUnifiedPhysicsPoses(handles.slice(pin * 2, pin * 2 + 2), new Float32Array([at.x, at.y, 0, 0, 0, 0, 1]));
    }, { signal });

    // A switch between a virtual screen and display.fit applies the scene again; everything else changes the
    // live view through view.setPixelPerfect, so nothing restarts.
    let fresh = false;
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        // A reset starts from the scene file's places; a switch keeps everything where it is now.
        const document = documentFor(values, fresh ? {} : places, cameraX);
        fresh = false;
        dataScene.reapply(spec(document));
        setup(); frameView();
        host.showScene(document, "train");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const live = () => {
      view.setPixelPerfect(pixelOptions(values));
      frameView();
      host.showScene(documentFor(values, places, cameraX), "train");
    };
    const update = (patch: Partial<Values>) => {
      const wasFit = values.size === "fit";
      values = { ...values, ...patch };
      if (wasFit !== (values.size === "fit")) { reapplied++; apply(); } else live();
    };
    const resolution = controls.choice({
      label: text.resolution, value: DEFAULTS.size,
      options: SIZES.map(size => ({ value: size.id, text: size.width ? text.sizeLabel(size.width, size.height) : text.fit })),
      onChange: size => update({ size: size as Size }),
    });
    const snap = controls.toggle({ label: text.snap, value: DEFAULTS.snap, onChange: value => update({ snap: value }) });
    const speed = controls.slider({ label: text.speed, min: 0, max: 40, step: 0.5, unit: "/s", value: DEFAULTS.speed,
      onInput: value => { values = { ...values, speed: value }; setVelocities(); } });
    const pan = controls.toggle({ label: text.pan, value: DEFAULTS.pan, onChange: value => { values = { ...values, pan: value }; } });
    const background = controls.choice({
      label: text.background, value: DEFAULTS.background,
      options: (Object.keys(BACKGROUNDS) as Background[]).map(id => ({
        value: id, text: text.backgrounds[id], color: `rgb(${BACKGROUNDS[id].map(c => Math.round(c * 255)).join(", ")})`,
      })),
      onChange: id => update({ background: id as Background }),
    });
    controls.hint(text.hint);
    host.showScene(documentFor(values, places, cameraX), "train");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS }; fresh = true; reapplied = 0; cameraX = START_CAMERA_X; panDirection = 1;
        resolution.set(DEFAULTS.size); snap.set(DEFAULTS.snap); speed.set(DEFAULTS.speed); pan.set(DEFAULTS.pan); background.set(DEFAULTS.background);
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
