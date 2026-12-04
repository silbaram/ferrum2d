import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import { ParticleVfxEmitter, particleVfxPreset } from "@ferrum2d/ferrum-web/labs";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, onCanvasActivate, type ExampleHost, type ExampleSession } from "../../example";
import { particlesControls as text } from "./messages";
import scene from "./scene.json";

const EFFECTS = [text.sparks, text.dust];
const DEFAULTS = { kind: 0, count: 12, emitting: false };
const X = 320, Y = 219;

function documentFor(values: typeof DEFAULTS): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  document.variables[0]!.default = values.kind;
  document.variables[1]!.default = values.count;
  return document as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const owner = createOwner(host.signal);
  try {
    let values = { ...DEFAULTS }, queued = 0, lastReport = -Infinity, previousTime: number | undefined;
    let emitter: ParticleVfxEmitter;
    let activeKind = DEFAULTS.kind;
    const url = (file: string) => new URL(`examples/particles/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, signal: host.signal, rendererPreference: host.renderer, releaseCanvasContext: true,
      autostart: false, dataScene: documentFor(values),
      assets: { textures: { bench: url("bench"), spark: url("spark"), dust: url("dust") } },
      onFrame: ({ fps, frame, rendererStats }) => {
        const elapsed = previousTime === undefined ? 0 : Math.max(0, Math.min(0.1, frame.timeSeconds - previousTime));
        previousTime = frame.timeSeconds;
        emitter.update(elapsed, X, Y);
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const status = emitter.snapshot();
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.effect, value: EFFECTS[activeKind]! },
            { label: text.alive, value: engine.particleCount() },
            { label: text.issued, value: status.spawnedParticleCount },
            { label: text.emit, value: status.active ? text.active : text.stopped },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    host.signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const runEmitter = (enabled: boolean) => {
      if (!enabled) { emitter.stop(); return; }
      emitter.trigger(X, Y);
      emitter.start(X, Y);
    };
    const setup = () => {
      activeKind = Number(dataScene.variables.get("emitter.effect"));
      const dust = activeKind === 1;
      const profile = dust ? particleVfxPreset("dust-loop", "dust") : particleVfxPreset("hit-spark", "spark");
      emitter = ParticleVfxEmitter.create({
        target: engine, presetId: 1,
        preset: {
          particle: {
            ...profile.particle, burstCount: Number(dataScene.variables.get("emitter.burstCount")),
            ...(dust
              ? { lifetime: [0.75, 1.1], speed: [26, 64], accelerationY: -95, startSize: [10, 14], endSize: [32, 44] }
              : { lifetime: [0.48, 0.72], speed: [90, 175], accelerationY: -215, damping: 1.1, startSize: [9, 14] }),
          },
          emitter: { mode: "loop", intervalSeconds: dust ? 0.26 : 0.34, maxBurstsPerUpdate: 1, autostart: false },
        },
      });
      previousTime = undefined;
      lastReport = -Infinity;
      runEmitter(values.emitting);
    };
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (host.signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        engine.clearParticles();
        setup();
        host.showScene(document, "bench");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const effect = host.controls.choice({
      label: text.effect, value: "0",
      options: EFFECTS.map((label, index) => ({ value: String(index), text: label })),
      onChange: value => { values.kind = Number(value); apply(); },
    });
    const count = host.controls.slider({ label: text.count, min: 4, max: 40, step: 4, value: DEFAULTS.count,
      onInput: value => { values.count = value; apply(); } });
    const emit = host.controls.toggle({ label: text.emit, value: DEFAULTS.emitting,
      onChange: value => { values.emitting = value; runEmitter(value); } });
    host.controls.hint(text.hint);
    onCanvasActivate(host.canvas, host.signal, () => { emitter.trigger(X, Y); });
    setup();
    host.showScene(documentFor(values), "bench");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        effect.set("0"); count.set(DEFAULTS.count); emit.set(DEFAULTS.emitting); apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
