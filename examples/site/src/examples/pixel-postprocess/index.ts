import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText } from "../../locale";
import { pixelPostprocessControls as text } from "./messages";
import palette from "./palette.json";
import scene from "./scene.json";

// Pixel post-processing on a lighthouse coast. The scene is drawn at 320 × 192 (display.pixelPerfect), so the pixelArt
// pass quantizes, dithers, and adds scanlines on the art's own pixels. The time of day is a palette swap: the same
// textures with their colors replaced from palette.json (scripts/assets/build-example-pixel-postprocess.mjs). Palette
// cycling rotates four wave crest colors, and at night dims a few stars, each step.

const TIMES = ["day", "sunset", "night"] as const;
type Time = typeof TIMES[number];
type Texture = keyof typeof palette.textures;
const TEXTURES = Object.keys(palette.textures) as Texture[];
const DEFAULTS = { time: "day" as Time, autoTime: false, cycle: true, pixelPass: true, levels: 6, dither: 40, scanline: 15 };
type Values = typeof DEFAULTS;
const WORLD = { width: 640, height: 384 }, VIRTUAL_WIDTH = 320;
const STEP_SECONDS = 0.25, AUTO_SECONDS = 5, SUN_SECONDS = 1.4;
/** Where the sun (the moon at night) stands; at sunset it sinks behind the sea, which is drawn over it. */
const SUN: Record<Time, { x: number; y: number }> = { day: { x: 150, y: 66 }, sunset: { x: 232, y: 238 }, night: { x: 392, y: 58 } };
/** The beam turns on the lamp at sunset and night, and waits off screen in the daytime. */
const BEAM: Record<Time, { x: number; y: number }> = { day: { x: 524, y: -200 }, sunset: { x: 524, y: 130 }, night: { x: 524, y: 130 } };
/** Things that drift across and wrap around: world x, y, speed in world pixels per second, and bobbing. */
const DRIFTERS = [
  { id: "cloud-a", x: 120, y: 90, speed: 6, from: -60, to: 700, bob: 0 },
  { id: "cloud-b", x: 330, y: 50, speed: 9, from: -60, to: 700, bob: 0 },
  { id: "cloud-c", x: 540, y: 104, speed: 7, from: -60, to: 700, bob: 0 },
  // The boat comes out from behind the cliff and sails off to the left.
  { id: "boat", x: 300, y: 300, speed: -12, from: -40, to: 440, bob: 0 },
  { id: "gull-a", x: 80, y: 150, speed: 34, from: -20, to: 660, bob: 6 },
  { id: "gull-b", x: 260, y: 178, speed: 26, from: -20, to: 660, bob: 4 },
] as const;
type Swap = { from: string; to: string };

/** Every color of every texture with what it shows at this time and cycling step. */
function swapsFor(time: Time, step: number): Map<Texture, Swap[]> {
  const swaps = new Map<Texture, Swap[]>();
  for (const name of TEXTURES) {
    const entry = palette.textures[name];
    const to = time === "day" ? entry.colors : entry[time];
    swaps.set(name, entry.colors.map((from, i) => ({ from, to: to[i]! })));
  }
  const find = (name: Texture, from: string) => swaps.get(name)!.find(swap => swap.from === from)!;
  // Palette cycling: each crest color takes the next wave color every step, so the crests seem to roll.
  palette.waves.colors.forEach((from, i) => { find("sea", from).to = palette.waves[time][(i + step) % 4]!; });
  if (time === "night") palette.stars.colors.forEach((from, i) => { if ((i * 3 + step) % 5 === 0) find("sky", from).to = palette.stars.dim; });
  return swaps;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values: Values = { ...DEFAULTS }, last = -Infinity, time = 0, step = 0, swapped = 0, timeSince = 0;
    let sunFrom = SUN.day, sunSince = -Infinity, queued = 0;
    const url = (file: string) => new URL(`examples/pixel-postprocess/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      dataScene: scene as unknown as SceneAuthoringDocumentSpec,
      assets: {
        textures: Object.fromEntries([...TEXTURES, "beam"].map(name => [name, url(name)])),
        textureOptions: {
          // A palette swap matches exact RGB, so the recolored textures skip color-space conversion.
          ...Object.fromEntries(TEXTURES.map(name => [name, { colorSpace: "none" as const }])),
          // The beam is translucent. The default upload premultiplies its alpha and the sprite blend applies it again,
          // which would turn the light gray; straight alpha keeps its color.
          beam: { alphaMode: "straight" as const },
        },
      },
      onFrame: ({ frame, fps, rendererStats }) => {
        time = frame.timeSeconds;
        tick();
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.time, value: text[values.time] },
            { label: text.passes, value: rendererStats.postProcessPassCount },
            { label: text.levels, value: values.pixelPass ? values.levels : "—" },
            { label: text.swapped, value: swapped },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    const setPostProcess = runtime.renderer.setPostProcess?.bind(runtime.renderer);
    const setSpriteMaterial = runtime.renderer.setSpriteMaterial?.bind(runtime.renderer);
    if (!dataScene || rendererBackend === "custom" || !setPostProcess || !setSpriteMaterial) {
      throw new Error("Expected a Data Scene, pixel post-processing, and sprite materials.");
    }
    const renderer = rendererBackend;
    // pixelPerfect replaces display.fit: show the 640 × 384 world in the 320 × 192 pixels.
    dataScene.view.setZoom(VIRTUAL_WIDTH / WORLD.width);
    dataScene.view.setCamera({ x: WORLD.width / 2, y: WORLD.height / 2 });
    const textureIds = Object.fromEntries(TEXTURES.map(name => [name, engine.textureId(name)])) as Record<Texture, number>;

    // Moving things: one kinematic target each, sent together every frame.
    const movers = ["sun", "beam", ...DRIFTERS.map(drifter => drifter.id)];
    const handles = new Uint32Array(movers.flatMap(id => {
      const handle = dataScene.result.entityHandles[id]!;
      return [handle.entityId, handle.entityGeneration];
    }));
    const poses = new Float32Array(movers.length * 7);
    for (let i = 0; i < movers.length; i++) poses[i * 7 + 6] = 1;
    const place = (index: number, x: number, y: number) => { poses[index * 7] = x; poses[index * 7 + 1] = y; };
    const sunAt = () => {
      const k = Math.min(1, (time - sunSince) / SUN_SECONDS), ease = k * k * (3 - 2 * k), to = SUN[values.time];
      return { x: sunFrom.x + (to.x - sunFrom.x) * ease, y: sunFrom.y + (to.y - sunFrom.y) * ease };
    };
    const tick = () => {
      const sun = sunAt();
      place(0, sun.x, sun.y);
      place(1, BEAM[values.time].x, BEAM[values.time].y);
      DRIFTERS.forEach((drifter, i) => {
        const span = drifter.to - drifter.from;
        const x = drifter.from + (((drifter.x - drifter.from + drifter.speed * time) % span) + span) % span;
        place(i + 2, x, drifter.y + Math.sin(time * 3 + i) * drifter.bob);
      });
      engine.setUnifiedPhysicsKinematicTargets(handles, poses);
      const nextStep = Math.floor(time / STEP_SECONDS);
      if (values.cycle && nextStep !== step) { step = nextStep; applyPalette(); }
      if (values.autoTime && time - timeSince >= AUTO_SECONDS) nextTime();
    };

    // "팔레트 표": each texture's colors as chips, the original on top and what it shows now below.
    const panel = el("div", "palette-panel");
    const title = el("div", "palette-title", text.tableTitle);
    const timeText = document.createTextNode("");
    const timeName = el("b");
    timeName.append(timeText);
    title.append(" · ", timeName);
    panel.append(title);
    const rows = TEXTURES.map(name => {
      const row = el("div", "palette-row");
      const label = el("span", "palette-name", text.textures[name]);
      const chips = el("span", "palette-chips");
      const cells = palette.textures[name].colors.map(from => {
        const chip = el("i");
        chip.style.setProperty("--from", from);
        chips.append(chip);
        return chip;
      });
      const count = el("span", "palette-count");
      row.append(label, chips, count);
      panel.append(row);
      return { name, cells, count };
    });
    overlay.append(panel);
    owner.own(() => panel.remove());
    const showPanel = (swaps: Map<Texture, Swap[]>) => {
      setUiText(timeText, text[values.time]);
      for (const row of rows) {
        const list = swaps.get(row.name)!;
        list.forEach((swap, i) => row.cells[i]!.style.setProperty("--to", swap.to));
        row.count.textContent = `${list.filter(swap => swap.from !== swap.to).length}/${list.length}`;
      }
    };

    const applyPalette = () => {
      const swaps = swapsFor(values.time, values.cycle ? step : 0);
      const paletteSwap = [...swaps].map(([name, list]) => ({ textureId: textureIds[name], colors: list.filter(swap => swap.from !== swap.to) }))
        .filter(binding => binding.colors.length);
      swapped = paletteSwap.reduce((sum, binding) => sum + binding.colors.length, 0);
      setSpriteMaterial(paletteSwap.length ? { paletteSwap } : false);
      showPanel(swaps);
    };
    const applyEffect = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        setPostProcess(values.pixelPass
          ? { kind: "pixelArt", levels: values.levels, dither: values.dither / 100, scanlineIntensity: values.scanline / 100 }
          : false);
        last = -Infinity;
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const setTime = (next: Time) => {
      sunFrom = sunAt(); sunSince = time; timeSince = time;
      values = { ...values, time: next };
      timeChoice.set(next);
      applyPalette();
      last = -Infinity;
    };
    const nextTime = () => setTime(TIMES[(TIMES.indexOf(values.time) + 1) % TIMES.length]!);

    const set = (patch: Partial<Values>) => { values = { ...values, ...patch }; applyEffect(); applyPalette(); last = -Infinity; };
    const timeChoice = controls.choice({ label: text.time, value: DEFAULTS.time,
      options: TIMES.map(value => ({ value, text: text[value] })), onChange: value => setTime(value as Time) });
    const autoTime = controls.toggle({ label: text.autoTime, value: DEFAULTS.autoTime, onChange: value => { timeSince = time; set({ autoTime: value }); } });
    const cycle = controls.toggle({ label: text.cycle, value: DEFAULTS.cycle, onChange: value => set({ cycle: value }) });
    const pixelPass = controls.toggle({ label: text.pixelPass, value: DEFAULTS.pixelPass, onChange: value => set({ pixelPass: value }) });
    const levels = controls.slider({ label: text.levels, min: 2, max: 16, step: 1, value: DEFAULTS.levels, onInput: value => set({ levels: value }) });
    const dither = controls.slider({ label: text.dither, min: 0, max: 100, step: 1, unit: "%", value: DEFAULTS.dither, onInput: value => set({ dither: value }) });
    const scanline = controls.slider({ label: text.scanline, min: 0, max: 100, step: 1, unit: "%", value: DEFAULTS.scanline, onInput: value => set({ scanline: value }) });
    controls.hint(text.hint);
    const resetDisplay = () => {
      panel.hidden = false;
      host.display([{ label: text.table, value: true, onChange: show => { panel.hidden = !show; } }]);
    };
    resetDisplay();

    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "Enter Space");
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      nextTime();
    }, { signal });
    canvas.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) nextTime();
    }, { signal });

    applyPalette();
    applyEffect();
    tick();
    host.showScene(scene, "beam");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        timeChoice.set(DEFAULTS.time); autoTime.set(DEFAULTS.autoTime); cycle.set(DEFAULTS.cycle); pixelPass.set(DEFAULTS.pixelPass);
        levels.set(DEFAULTS.levels); dither.set(DEFAULTS.dither); scanline.set(DEFAULTS.scanline);
        sunFrom = SUN.day; sunSince = -Infinity; timeSince = time;
        resetDisplay();
        applyPalette();
        applyEffect();
        last = -Infinity;
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
