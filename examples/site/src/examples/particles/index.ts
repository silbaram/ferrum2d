import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import { ParticleVfxEmitter, type ParticleVfxPresetConfig } from "@ferrum2d/ferrum-web/labs";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { particlesControls as text } from "./messages";
import scene from "./scene.json";

// A festival plaza at night. Looping emitters keep a campfire (flames, embers, smoke), the house chimney's smoke, the
// fountain's spray and the weather going; a press on the night sky launches a firework that bursts at that height.
// Particles fly out in every direction at a random speed, so each effect gets its shape from acceleration, damping,
// size and color over its lifetime. The wind is one more acceleration added to every preset. The engine holds at most
// particleCapacity() particles; past that, new bursts are cut short. Art: scripts/assets/build-example-particles.mjs (2×).

type ParticlePresetConfig = ParticleVfxPresetConfig["particle"];
const DEFAULTS = { campfire: 6, wind: 20, weather: 0, fountain: true };
type Values = typeof DEFAULTS;
const CAMPFIRE = { x: 112, y: 306 }, CHIMNEY = { x: 540, y: 124 }, NOZZLE = { x: 320, y: 248 };
const GROUND = 360, SKY = { top: 30, bottom: 200 }, ROCKET_ACCELERATION = 700;
const WEATHERS = ["clear", "snow", "petals"] as const;
const PALETTE: readonly (readonly [number, number, number])[] = [[1, 0.85, 0.35], [1, 0.45, 0.7], [0.45, 0.9, 1], [0.6, 1, 0.5]];
const ID = { fire: 1, embers: 2, smoke: 3, chimney: 4, spray: 5, weather: 6, rocket: 7, trail: 8, stars: 9, ring: 10 } as const;

/** One 8 × 8 cell of particles.png. */
const cell = (index: number) => ({ u0: index / 8, v0: 0, u1: (index + 1) / 8, v1: 1 });
function presets(values: Values): Record<"fire" | "embers" | "smoke" | "chimney" | "spray" | "weather", ParticlePresetConfig> {
  const wind = values.wind;
  const smoke: ParticlePresetConfig = { texture: "particles", uv: cell(2), burstCount: 1, lifetime: [1.8, 2.6], speed: [4, 14],
    startSize: [14, 18], endSize: [40, 52], startColor: [0.55, 0.55, 0.62, 0.5], endColor: [0.4, 0.4, 0.48, 0], accelerationX: wind, accelerationY: -36 };
  return {
    fire: { texture: "particles", uv: cell(0), burstCount: values.campfire, lifetime: [0.35, 0.7], speed: [8, 36], startSize: [12, 18], endSize: [2, 4],
      startColor: [1, 0.78, 0.32, 1], endColor: [1, 0.2, 0.05, 0], accelerationX: wind * 0.3, accelerationY: -170 },
    embers: { texture: "particles", uv: cell(6), burstCount: Math.ceil(values.campfire / 4), lifetime: [0.9, 1.5], speed: [20, 60], startSize: [6, 6], endSize: [2, 2],
      startColor: [1, 0.85, 0.45, 1], endColor: [1, 0.3, 0.1, 0], accelerationX: wind * 0.5, accelerationY: -90, damping: 0.6 },
    smoke: { ...smoke, burstCount: values.campfire > 0 ? 1 : 0 },
    chimney: smoke,
    spray: { texture: "particles", uv: cell(3), burstCount: values.fountain ? 8 : 0, lifetime: [0.45, 0.7], speed: [40, 85], startSize: [7, 9], endSize: [5, 6],
      startColor: [0.75, 0.88, 1, 0.95], endColor: [0.6, 0.8, 1, 0], accelerationX: wind * 0.15, accelerationY: 200 },
    weather: values.weather === 1
      ? { texture: "particles", uv: cell(4), burstCount: 1, lifetime: [5, 7], speed: [4, 14], startSize: [7, 9], endSize: [6, 8],
        startColor: [1, 1, 1, 0.95], endColor: [1, 1, 1, 0.2], accelerationX: wind * 0.6, accelerationY: 18, damping: 0.5 }
      : { texture: "particles", uv: cell(5), burstCount: values.weather === 2 ? 1 : 0, lifetime: [5, 7], speed: [6, 16], startSize: [8, 10], endSize: [7, 9],
        startColor: [1, 0.78, 0.86, 0.95], endColor: [1, 0.7, 0.8, 0.2], accelerationX: wind * 0.8, accelerationY: 24, damping: 0.4 },
  };
}

function documentFor(values: Values): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  const set = (name: string, value: number) => { document.variables.find(variable => variable.name === name)!.default = value; };
  set("campfire", values.campfire); set("wind", values.wind); set("weather", values.weather); set("fountain", values.fountain ? 1 : 0);
  return document as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const owner = createOwner(host.signal);
  try {
    let values = { ...DEFAULTS }, lastReport = -Infinity, previousTime: number | undefined, launches = 0, extra = 0, seed = 1;
    /** Fireworks in flight: where each bursts and when. */
    let rockets: { x: number; y: number; at: number; trail: ParticleVfxEmitter; color: readonly [number, number, number] }[] = [];
    let time = 0;
    const url = (file: string) => new URL(`examples/particles/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, signal: host.signal, rendererPreference: host.renderer, releaseCanvasContext: true,
      autostart: false, dataScene: documentFor(values),
      assets: { textures: Object.fromEntries(["plaza", "logs", "lantern", "particles", "rocket"].map(id => [id, url(id)])) },
      onFrame: ({ fps, frame, rendererStats }) => {
        const elapsed = previousTime === undefined ? 0 : Math.max(0, Math.min(0.1, frame.timeSeconds - previousTime));
        previousTime = frame.timeSeconds;
        time += elapsed;
        tick(elapsed);
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.alive, value: `${engine.particleCount()} / ${engine.particleCapacity()}` },
            { label: text.issued, value: emitted() },
            { label: text.wind, value: values.wind },
            { label: text.fireworks, value: launches },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    host.signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const loop = (presetId: number, particle: ParticlePresetConfig, intervalSeconds: number) => ParticleVfxEmitter.create({
      target: engine, presetId, preset: { particle, emitter: { mode: "loop", intervalSeconds, maxBurstsPerUpdate: 2, autostart: true } },
    });
    let emitters: Record<keyof ReturnType<typeof presets>, ParticleVfxEmitter>;
    /** Every burst so far: the looping emitters' own counts plus the fireworks. */
    const emitted = () => Object.values(emitters).reduce((sum, emitter) => sum + emitter.snapshot().spawnedParticleCount, extra);
    /** A deterministic spread of x positions across the top for snow and petals. */
    const nextX = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return 16 + (seed / 2147483648) * 608; };
    function setup(): void {
      engine.clearParticles();
      const config = presets(values);
      emitters = {
        fire: loop(ID.fire, config.fire, 0.05), embers: loop(ID.embers, config.embers, 0.16), smoke: loop(ID.smoke, config.smoke, 0.2),
        chimney: loop(ID.chimney, config.chimney, 0.24), spray: loop(ID.spray, config.spray, 0.05), weather: loop(ID.weather, config.weather, 0.08),
      };
      engine.setParticlePreset(ID.rocket, { texture: "rocket", burstCount: 1, speed: [0, 0], startSize: [12, 12], endSize: [12, 12],
        startColor: [1, 1, 1, 1], endColor: [1, 1, 1, 1], accelerationY: -ROCKET_ACCELERATION });
      engine.setParticlePreset(ID.ring, { texture: "particles", uv: cell(7), burstCount: 1, lifetime: [0.45, 0.45], speed: [0, 0],
        startSize: [10, 10], endSize: [90, 90], startColor: [1, 1, 1, 0.8], endColor: [1, 1, 1, 0] });
      rockets = []; launches = 0; extra = 0; seed = 1; time = 0; previousTime = undefined; lastReport = -Infinity;
    }
    /** New settings replace the presets in place, so the emitters and the particles already flying carry on. */
    function retune(): void {
      const config = presets(values);
      for (const [name, particle] of Object.entries(config)) engine.setParticlePreset(ID[name as keyof typeof config], particle);
      lastReport = -Infinity;
      host.showScene(documentFor(values), "logs");
    }
    function tick(elapsed: number): void {
      emitters.fire.update(elapsed, CAMPFIRE.x, CAMPFIRE.y);
      emitters.embers.update(elapsed, CAMPFIRE.x, CAMPFIRE.y - 6);
      emitters.smoke.update(elapsed, CAMPFIRE.x, CAMPFIRE.y - 34);
      emitters.chimney.update(elapsed, CHIMNEY.x, CHIMNEY.y);
      emitters.spray.update(elapsed, NOZZLE.x, NOZZLE.y);
      emitters.weather.update(elapsed, nextX(), -8);
      for (const rocket of rockets) rocket.trail.update(elapsed, rocket.x, GROUND - ROCKET_ACCELERATION * Math.min(time - rocket.at, flight(rocket.y)) ** 2 / 2);
      const due = rockets.filter(rocket => time - rocket.at >= flight(rocket.y));
      for (const rocket of due) burst(rocket);
      if (due.length) rockets = rockets.filter(rocket => !due.includes(rocket));
    }
    /** Seconds a rocket takes from the ground to height y, starting at rest. */
    const flight = (y: number) => Math.sqrt(2 * (GROUND - y) / ROCKET_ACCELERATION);
    function launch(x: number, y: number): void {
      const target = Math.max(SKY.top, Math.min(SKY.bottom, y));
      const color = PALETTE[launches % PALETTE.length]!;
      engine.setParticlePreset(ID.rocket, { texture: "rocket", burstCount: 1, lifetime: [flight(target), flight(target)], speed: [0, 0],
        startSize: [12, 12], endSize: [12, 12], startColor: [1, 1, 1, 1], endColor: [1, 1, 1, 1], accelerationY: -ROCKET_ACCELERATION });
      extra += engine.spawnParticleBurst(ID.rocket, x, GROUND);
      const trail = ParticleVfxEmitter.create({ target: engine, presetId: ID.trail, preset: {
        particle: { texture: "particles", uv: cell(6), burstCount: 1, lifetime: [0.3, 0.5], speed: [4, 14], startSize: [6, 6], endSize: [2, 2],
          startColor: [1, 0.9, 0.6, 1], endColor: [1, 0.5, 0.2, 0], accelerationY: 40 },
        emitter: { mode: "trail", distance: 7, maxBurstsPerUpdate: 8, autostart: false } } });
      trail.start(x, GROUND);
      rockets.push({ x, y: target, at: time, trail, color });
      launches++;
      lastReport = -Infinity;
    }
    function burst(rocket: typeof rockets[number]): void {
      extra += rocket.trail.snapshot().spawnedParticleCount;
      rocket.trail.stop();
      const [r, g, b] = rocket.color;
      engine.setParticlePreset(ID.stars, { texture: "particles", uv: cell(1), burstCount: 36, lifetime: [0.8, 1.3], speed: [70, 150],
        startSize: [9, 11], endSize: [3, 4], startColor: [r, g, b, 1], endColor: [r, g * 0.7, b * 0.7, 0], accelerationY: 70, damping: 1.2 });
      extra += engine.spawnParticleBurst(ID.stars, rocket.x, rocket.y);
      extra += engine.spawnParticleBurst(ID.ring, rocket.x, rocket.y);
    }
    const campfire = host.controls.slider({ label: text.campfire, min: 0, max: 16, step: 2, value: DEFAULTS.campfire,
      onInput: value => { values = { ...values, campfire: value }; retune(); } });
    const wind = host.controls.slider({ label: text.wind, min: -120, max: 120, step: 20, value: DEFAULTS.wind,
      onInput: value => { values = { ...values, wind: value }; retune(); } });
    const weather = host.controls.choice({ label: text.weather, value: WEATHERS[DEFAULTS.weather]!,
      options: WEATHERS.map(value => ({ value, text: text.weathers[value] })),
      onChange: value => { values = { ...values, weather: WEATHERS.indexOf(value as typeof WEATHERS[number]) }; retune(); } });
    const fountain = host.controls.toggle({ label: text.fountain, value: DEFAULTS.fountain,
      onChange: value => { values = { ...values, fountain: value }; retune(); } });
    host.controls.hint(text.hint);
    // A press launches at the pointer; Enter or Space on the focused view launches at spots spread across the sky.
    host.canvas.tabIndex = 0;
    host.canvas.setAttribute("aria-keyshortcuts", "Enter Space");
    host.canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      host.canvas.focus({ preventScroll: true });
      const at = dataScene.view.pointerToWorld(event);
      launch(at.x, at.y);
    }, { signal: host.signal });
    host.canvas.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) launch(320 + ((launches * 137) % 360) - 180, 90);
    }, { signal: host.signal });
    setup();
    host.showScene(documentFor(values), "logs");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        campfire.set(DEFAULTS.campfire); wind.set(DEFAULTS.wind); weather.set(WEATHERS[DEFAULTS.weather]!); fountain.set(DEFAULTS.fountain);
        dataScene.reapply(documentFor(values));
        setup();
        host.showScene(documentFor(values), "logs");
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
