import { createFerrumRuntime, decodeRenderCommands, UNIFIED_PHYSICS_STATE_LAYOUT as STATE } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText } from "../../locale";
import { massDrawControls as text } from "./messages";
import scene from "./scene.json";

// Drawing many sprites: a school of fish in a reef tank. The fish swim on kinematic physics bodies; the example
// only sets their velocities and moves fish that leave the tank to the other side. Art comes from
// scripts/assets/build-example-mass-draw.mjs: one atlas (school.png) and the same fish as four strips.

const WORLD = { width: 640, height: 384 };
const KINDS = ["mint", "amber", "violet", "coral"] as const;
type Kind = typeof KINDS[number];
type Mode = "atlas" | "grouped" | "mixed";
const DEFAULTS = { count: 256, mode: "atlas" as Mode, zoom: 1, swim: true };
type Values = typeof DEFAULTS;
const CAPACITY = 2048;
/** Fish swim between these x values; both ends are off screen, so a wrapped fish is never seen jumping. */
const SWIM = { left: -48, right: WORLD.width + 48, top: 28, bottom: 318 };
const SPEED: Record<Kind, number> = { mint: 46, amber: 30, violet: 22, coral: 38 };
/** Mint and violet swim right, amber and coral left. */
const RIGHTWARD: Record<Kind, boolean> = { mint: true, amber: false, violet: true, coral: false };
const COLORS: Record<Kind | "reef", string> = { reef: "#2f6f8c", mint: "#5fd1b8", amber: "#f29a3a", violet: "#a77be0", coral: "#ef6f7f" };

/** A small hash so every fish has the same place and speed on every apply. */
const unit = (i: number, salt: number) => {
  let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(salt + 7, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
interface Fish { index: number; kind: Kind; x: number; y: number; speed: number; phase: number }
const fishAt = (index: number): Fish => {
  const kind = KINDS[index % KINDS.length]!;
  return {
    index, kind,
    x: Math.round(SWIM.left + unit(index, 1) * (SWIM.right - SWIM.left)),
    y: Math.round(SWIM.top + unit(index, 2) * (SWIM.bottom - SWIM.top)),
    speed: (RIGHTWARD[kind] ? 1 : -1) * SPEED[kind] * (0.85 + unit(index, 3) * 0.3),
    phase: unit(index, 4) * Math.PI * 2,
  };
};

interface Frame { u0: number; v0: number; u1: number; v1: number }
interface FishPrefab { props: { components: { visual: { texture: string; animationSet: { clips: { frames: Frame[] }[] } } } } }

/** The scene for these values: the same fish every time, drawn from one atlas or from four textures. */
function documentFor(values: Values) {
  const document = structuredClone(scene);
  if (values.mode !== "atlas") {
    // Four strips instead of the atlas: the same frames, each kind's own texture filling v 0–1.
    for (const kind of KINDS) {
      const visual = (document.sceneComposition.prefabs[kind] as unknown as FishPrefab).props.components.visual;
      visual.texture = kind;
      for (const clip of visual.animationSet.clips) for (const frame of clip.frames) { frame.v0 = 0; frame.v1 = 1; }
    }
  }
  const school = Array.from({ length: values.count }, (_, i) => fishAt(i));
  // Grouped: the same fish listed kind by kind, so commands with one texture follow each other.
  if (values.mode === "grouped") school.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.index - b.index);
  const fragment = document.sceneComposition.fragments.main as { instances: { id: string; prefab: string; x: number; y: number }[] };
  fragment.instances.push(...school.map(fish => ({ id: `fish-${fish.index}`, prefab: fish.kind, x: fish.x, y: fish.y })));
  return document;
}
const spec = (document: ReturnType<typeof documentFor>) => document as unknown as SceneAuthoringDocumentSpec;

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, queued = 0, last = -Infinity, center = { x: WORLD.width / 2, y: WORLD.height / 2 };
    let school: Fish[] = [], handles = new Uint32Array(0), velocities = new Float32Array(0), steered = -Infinity;
    const url = (file: string) => new URL(`examples/mass-draw/${file}.png`, document.baseURI).href;

    // The command strip: one stripe per draw command, colored by its texture.
    const strip = el("div", "mass-strip");
    const stripHead = el("div", "mass-strip-head");
    const stripTitle = el("span", "mass-strip-title", text.strip);
    const stripCaption = document.createTextNode("");
    const captionBox = el("span", "mass-strip-caption");
    captionBox.append(stripCaption);
    stripHead.append(stripTitle, captionBox);
    const stripCanvas = el("canvas", "mass-strip-bar");
    strip.append(stripHead, stripCanvas);
    // The tank map: every fish as a dot, faint when it is off screen, and the part of the tank on screen.
    const map = el("canvas", "mass-map");
    map.width = 160; map.height = 96;
    overlay.append(strip, map);
    owner.own(() => { strip.remove(); map.remove(); });
    const resetDisplay = () => {
      strip.hidden = false; map.hidden = false;
      host.display([
        { label: text.strip, value: true, onChange: show => { strip.hidden = !show; } },
        { label: text.map, value: true, onChange: show => { map.hidden = !show; } },
      ]);
    };
    resetDisplay();

    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      dataScene: spec(documentFor(values)),
      assets: { textures: Object.fromEntries(["reef", "school", ...KINDS].map(name => [name, url(name)])) },
      onFrame: ({ frame, fps, rendererStats }) => {
        const now = performance.now();
        if (now - steered >= 100) { steered = now; steer(frame.timeSeconds); }
        if (now - last < 200) return;
        last = now;
        const commands = decodeRenderCommands(frame.renderCommandBuffer);
        drawStrip(commands.map(command => command.textureId), rendererStats.drawCalls);
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.visible, value: frame.spriteCount },
            { label: text.used, value: new Set(commands.map(command => command.textureId)).size },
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
    const textureColors = new Map<number, string>(Object.entries(COLORS).map(([name, color]) => [engine.textureId(name === "reef" ? "reef" : name), color]));
    textureColors.set(engine.textureId("school"), "#f1f5f8");

    const drawStrip = (textures: number[], calls: number) => {
      setUiText(stripCaption, text.stripCaption(textures.length, calls));
      const width = Math.max(1, Math.round(stripCanvas.clientWidth * devicePixelRatio));
      if (stripCanvas.width !== width) { stripCanvas.width = width; stripCanvas.height = Math.round(8 * devicePixelRatio); }
      const pen = stripCanvas.getContext("2d");
      if (!pen) return;
      pen.clearRect(0, 0, stripCanvas.width, stripCanvas.height);
      const step = stripCanvas.width / Math.max(1, textures.length);
      // Each run of one texture is one draw call; a thin dark gap marks where the next call starts.
      let start = 0;
      for (let i = 1; i <= textures.length; i++) {
        if (i < textures.length && textures[i] === textures[start]) continue;
        pen.fillStyle = textureColors.get(textures[start]!) ?? "#8a96a0";
        pen.fillRect(start * step, 0, Math.max(1, (i - start) * step), stripCanvas.height);
        if (i < textures.length && step >= 2) { pen.fillStyle = "#0b1116"; pen.fillRect(i * step - 0.5, 0, 1, stripCanvas.height); }
        start = i;
      }
    };

    // Zoom multiplies the scale display.fit gives, so it goes back on after every resize and apply.
    const applyView = () => {
      if (canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
      const fit = Math.min(canvas.clientWidth / WORLD.width, canvas.clientHeight / WORLD.height);
      view.setZoom(fit * values.zoom);
      view.setCamera({ x: center.x, y: center.y, bounds: { minX: 0, minY: 0, maxX: WORLD.width, maxY: WORLD.height } });
    };
    const resize = new ResizeObserver(applyView);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());

    /** After an apply: the fish's handles, their tail clips out of step, and their swimming velocities. */
    const setup = () => {
      school = Array.from({ length: values.count }, (_, i) => fishAt(i));
      const entities = school.map(fish => dataScene.result.entityHandles[`fish-${fish.index}`]!);
      handles = new Uint32Array(entities.flatMap(entity => [entity.entityId, entity.entityGeneration]));
      velocities = new Float32Array(school.length * 6);
      engine.updateDataSceneSpriteAnimations(school.map((fish, i) => ({ entity: entities[i]!, clip: RIGHTWARD[fish.kind] ? 1 : 0, frame: fish.index % 2 })));
      applyView();
      steered = -Infinity;
    };

    /** Velocities with a slow up-and-down sway, and fish past either end moved to the other side. */
    const steer = (time: number) => {
      if (!school.length) return;
      const state = engine.queryUnifiedPhysicsBodyStates(handles);
      const wrapped: number[] = [], poses: number[] = [];
      const visible = view.snapshot();
      const pen = map.hidden ? null : map.getContext("2d");
      if (pen) {
        pen.fillStyle = "rgba(9, 24, 34, .82)";
        pen.fillRect(0, 0, map.width, map.height);
      }
      const scale = map.width / WORLD.width;
      for (const [i, fish] of school.entries()) {
        const x = state.floats[i * STATE.stride + STATE.position]!, y = state.floats[i * STATE.stride + STATE.position + 1]!;
        if (fish.speed > 0 ? x > SWIM.right : x < SWIM.left) {
          wrapped.push(handles[i * 2]!, handles[i * 2 + 1]!);
          poses.push(fish.speed > 0 ? SWIM.left : SWIM.right, y, 0, 0, 0, 0, 1);
        }
        velocities[i * 6] = values.swim ? fish.speed : 0;
        velocities[i * 6 + 1] = values.swim ? Math.sin(time * 1.3 + fish.phase) * 6 : 0;
        if (pen) {
          const inside = x >= visible.worldMinX && x <= visible.worldMaxX && y >= visible.worldMinY && y <= visible.worldMaxY;
          pen.globalAlpha = inside ? 1 : 0.28;
          pen.fillStyle = COLORS[fish.kind];
          pen.fillRect(Math.round(x * scale) - 1, Math.round(y * scale) - 1, 2, 2);
        }
      }
      if (pen) {
        pen.globalAlpha = 1;
        pen.strokeStyle = "#ffd45e";
        pen.lineWidth = 1;
        pen.strokeRect(visible.worldMinX * scale + 0.5, visible.worldMinY * scale + 0.5, visible.worldWidth * scale - 1, visible.worldHeight * scale - 1);
      }
      if (wrapped.length) engine.setUnifiedPhysicsPoses(new Uint32Array(wrapped), new Float32Array(poses));
      engine.setUnifiedPhysicsVelocities(handles, velocities);
    };

    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(spec(document));
        setup();
        host.showScene(document);
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    setup();

    const count = controls.slider({ label: text.count, min: 64, max: CAPACITY, step: 64, value: DEFAULTS.count,
      onInput: value => { values.count = value; apply(); } });
    const mode = controls.choice({ label: text.textures, value: DEFAULTS.mode, onChange: value => { values.mode = value as Mode; apply(); },
      options: [{ value: "atlas", text: text.atlas }, { value: "grouped", text: text.grouped }, { value: "mixed", text: text.mixed }] });
    const zoom = controls.slider({ label: text.zoom, min: 1, max: 4, step: 0.25, unit: "×", value: DEFAULTS.zoom,
      onInput: value => { values.zoom = value; applyView(); } });
    const swim = controls.toggle({ label: text.swim, value: DEFAULTS.swim, onChange: value => { values.swim = value; steered = -Infinity; } });
    controls.hint(text.hint);

    // A tap centers the view there; the camera bounds keep the view inside the tank.
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      const point = view.pointerToWorld({ x: event.clientX, y: event.clientY });
      if (!point) return;
      center = { x: Math.round(point.x), y: Math.round(point.y) };
      applyView();
    }, { signal });
    // The map takes taps and drags too: a point on it is the same point in the tank.
    const centerOnMap = (event: PointerEvent) => {
      const box = map.getBoundingClientRect();
      const x = (event.clientX - box.left - map.clientLeft) / map.clientWidth, y = (event.clientY - box.top - map.clientTop) / map.clientHeight;
      center = { x: Math.round(Math.min(1, Math.max(0, x)) * WORLD.width), y: Math.round(Math.min(1, Math.max(0, y)) * WORLD.height) };
      applyView();
    };
    map.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      event.preventDefault();
      map.setPointerCapture(event.pointerId);
      centerOnMap(event);
    }, { signal });
    map.addEventListener("pointermove", event => { if (map.hasPointerCapture(event.pointerId)) centerOnMap(event); }, { signal });

    host.showScene(documentFor(values));
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        center = { x: WORLD.width / 2, y: WORLD.height / 2 };
        count.set(DEFAULTS.count); mode.set(DEFAULTS.mode); zoom.set(DEFAULTS.zoom); swim.set(DEFAULTS.swim);
        resetDisplay();
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
