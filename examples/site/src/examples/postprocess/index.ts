import { createFerrumRuntime, UNIFIED_PHYSICS_STATE_LAYOUT as BODY } from "@ferrum2d/ferrum-web/core";
import type { PostProcessPassInput, PostProcessStackInput, SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { ParticleVfxEmitter } from "@ferrum2d/ferrum-web/labs";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { postprocessControls as text } from "./messages";
import scene from "./scene.json";

// A neon arcade street on a rainy night: blinking signs, cars with bright lamps and rain. The effect is picked per
// frame by the runtime's postProcess provider, so the glitch keeps changing while the street moves, and stopping the
// street freezes the picture so the effects can be compared on the same image.
// Art: scripts/assets/build-example-postprocess.mjs (2×).

const EFFECTS = [text.original, text.bloom, text.crt, text.vignette, text.glitch, text.pixelArt, text.stack];
const DEFAULTS = { effect: 0, strength: 60, motion: true };
const { width, height } = scene.display.fit;
const CARS = scene.sceneComposition.fragments.main.instances.filter(item => item.id.startsWith("car-"));
const SIGNS = scene.sceneComposition.fragments.main.instances.filter(item => item.id.startsWith("sign-"));
/** A car that drives off the right edge comes back in from the left. */
const CAR_HALF = CARS[0]!.props.components.visual.width / 2;
const RAIN_ID = 1;

type Values = typeof DEFAULTS;

function documentFor(values: Values): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  document.variables[0]!.default = values.effect;
  document.variables[1]!.default = values.strength;
  document.variables[2]!.default = values.motion;
  return document as unknown as SceneAuthoringDocumentSpec;
}

function passFor(effect: number, amount: number, seed: number): PostProcessPassInput | readonly PostProcessPassInput[] {
  const bloom = { kind: "bloom", threshold: 0.55, intensity: amount * 2.6, radius: 6 } as const;
  const crt = { kind: "crt", curvature: amount * 0.1, scanlineIntensity: amount * 0.55, chromaticAberration: amount * 0.004 } as const;
  const vignette = { kind: "vignette", intensity: amount, radius: 0.44, softness: 0.32 } as const;
  switch (effect) {
    case 1: return bloom;
    case 2: return crt;
    case 3: return vignette;
    case 4: return { kind: "glitch", intensity: amount * 0.08, chromaticAberration: amount * 0.012, seed };
    case 5: return { kind: "pixelArt", levels: Math.round(32 - 28 * amount), dither: amount * 0.8 };
    default: return [bloom, crt, vignette];
  }
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const owner = createOwner(host.signal);
  try {
    let values = { ...DEFAULTS }, lastReport = -Infinity, previousTime: number | undefined, seed = 1, glitchSeed = 0;
    const url = (file: string) => new URL(`examples/postprocess/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, rendererPreference: host.renderer, signal: host.signal, releaseCanvasContext: true,
      autostart: false, dataScene: documentFor(values),
      assets: { textures: Object.fromEntries(["street", "neon", "car", "drop"].map(id => [id, url(id)])) },
      postProcess: (): PostProcessStackInput => values.effect === 0 || values.strength === 0
        ? false : passFor(values.effect, values.strength / 100, glitchSeed),
      onFrame: ({ frame, fps, rendererStats }) => {
        const elapsed = previousTime === undefined ? 0 : Math.min(0.1, frame.timeSeconds - previousTime);
        previousTime = frame.timeSeconds;
        if (values.motion) tick(elapsed);
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.effect, value: EFFECTS[values.effect]! },
            { label: text.strength, value: `${values.strength}%` },
            { label: text.passes, value: rendererStats.postProcessPassCount },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    host.signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const handles = dataScene.result.entityHandles;
    const carPairs = new Uint32Array(CARS.flatMap(car => [handles[car.id]!.entityId, handles[car.id]!.entityGeneration]));
    const rain = ParticleVfxEmitter.create({ target: engine, presetId: RAIN_ID, preset: {
      particle: { texture: "drop", burstCount: 2, lifetime: [0.22, 0.34], speed: [0, 6], startSize: [12, 14], endSize: [12, 14],
        startColor: [0.75, 0.85, 1, 0.55], endColor: [0.6, 0.72, 1, 0], accelerationY: 1400 },
      emitter: { mode: "loop", intervalSeconds: 0.012, maxBurstsPerUpdate: 4, autostart: true },
    } });
    /** A deterministic spread of rain over the whole street. */
    const next = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    function tick(elapsed: number): void {
      rain.update(elapsed, next() * width, next() * (height - 40) - 10);
      // The glitch picks new bands about eight times a second.
      glitchSeed = Math.floor(performance.now() / 120);
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(carPairs);
      CARS.forEach((car, index) => {
        if (floats[index * stride + BODY.position]! < width + CAR_HALF) return;
        const pair = carPairs.subarray(index * 2, index * 2 + 2);
        engine.setUnifiedPhysicsPoses(pair, new Float32Array([-CAR_HALF, car.y, 0, 0, 0, 0, 1]));
      });
    }
    /** Stopping the street pauses the cars and the rain and holds every sign on; the effects keep running. */
    function setMotion(on: boolean): void {
      if (on) dataScene!.resume(); else dataScene!.pause();
      if (on) rain.start(); else rain.stop();
      engine.updateDataSceneSpriteAnimations(SIGNS.map(sign => ({ entity: handles[sign.id]!, clip: on ? 0 : 1 })));
    }
    const remember = () => {
      dataScene.variables.set("screen.effect", values.effect);
      dataScene.variables.set("screen.strength", values.strength);
      dataScene.variables.set("street.motion", values.motion);
      lastReport = -Infinity;
      host.showScene(documentFor(values), "sign-heart");
    };
    const effect = host.controls.choice({
      label: text.effect, value: "0",
      options: EFFECTS.map((label, i) => ({ value: String(i), text: label })),
      onChange: value => { values = { ...values, effect: Number(value) }; remember(); },
    });
    const strength = host.controls.slider({
      label: text.strength, min: 0, max: 100, step: 5, value: DEFAULTS.strength, unit: "%",
      onInput: value => { values = { ...values, strength: value }; remember(); },
    });
    const motion = host.controls.toggle({ label: text.motion, value: DEFAULTS.motion,
      onChange: value => { values = { ...values, motion: value }; setMotion(value); remember(); } });
    host.controls.hint(text.hint);
    host.showScene(documentFor(values), "sign-heart");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        effect.set("0"); strength.set(DEFAULTS.strength); motion.set(DEFAULTS.motion);
        setMotion(true); remember();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
