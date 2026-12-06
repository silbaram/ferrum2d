import { createFerrumRuntime, type AssetLoadProgress } from "@ferrum2d/ferrum-web/core";
import { ScreenFadeTransition, type SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, siteUi, type ExampleHost, type ExampleSession } from "../../example";
import { translate } from "../../locale";
import { sceneTransitionControls as text } from "./messages";
import scene from "./scene.json";

// Four places in one village: the yard (loaded with the page), the garden, the crystal cave, and the rooftops. Moving
// fades the old place out, loads the new place's picture the first time it is visited, switches the scene, and fades
// the new place in. The fade can go to black, flash white, or posterize as it darkens, and "Slow Connection" holds
// each first load a little so the loading message shows. The robot waits at the same spot in every place.
// Art: scripts/assets/build-example-scene-transition.mjs (2×).

const PLACES = ["yard", "garden", "cave", "rooftop"] as const;
type Place = (typeof PLACES)[number];
type Phase = "ready" | "leaving" | "loading" | "entering" | "failed";
const STYLES = ["black", "white", "posterize"] as const;
type Style = (typeof STYLES)[number];
const FADE_COLOR: Record<Style, [number, number, number, number]> = { black: [0, 0, 0, 1], white: [1, 0.97, 0.9, 1], posterize: [0.05, 0.04, 0.08, 1] };
const DEFAULTS = { style: "black" as Style, seconds: 0.4, slow: false };
/** How long "Slow Connection" holds a first load before it starts. */
const SLOW_MS = 1200;

function documentFor(id: Place): SceneAuthoringDocumentSpec {
  return {
    ...scene,
    sceneComposition: { ...scene.sceneComposition, initialFragment: id, fragments: { [id]: scene.sceneComposition.fragments[id] } },
  } as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const owner = createOwner(host.signal);
  try {
    let current: Place = "yard", target: Place = "yard", phase: Phase = "ready";
    let request: AbortController | undefined, progress: AssetLoadProgress | undefined;
    let previousTime: number | undefined, lastReport = -Infinity, queued = 0;
    let values = { ...DEFAULTS };
    const loaded = new Set<Place>(["yard"]);
    const fade = ScreenFadeTransition.create({ durationSeconds: 0, fromOpacity: 0, toOpacity: 0 });
    const url = (name: string) => new URL(`examples/scene-transition/${name}.png`, document.baseURI).href;
    const texture = (id: Place) => ({ kind: "texture" as const, name: id, url: url(id) });
    /** The fade's passes; posterizing lowers the colour levels as the screen darkens. */
    const passes = () => {
      const fading = fade.postProcessPasses();
      if (values.style !== "posterize" || !fading.length) return fading;
      const opacity = fade.snapshot().opacity;
      return [{ kind: "pixelArt" as const, levels: Math.max(2, Math.round(32 - 30 * Math.min(1, opacity * 1.6))), dither: .7 }, ...fading];
    };

    const runtime = await createFerrumRuntime({
      canvas: host.canvas, rendererPreference: host.renderer, signal: host.signal, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor("yard"), assets: { textures: { yard: url("yard"), robot: url("robot") } },
      uiParent: host.overlay, ui: siteUi,
      hud: {
        panelId: "scene-load", region: "center",
        components: () => phase === "loading" || phase === "failed"
          ? [{ id: "load", type: "message", text: `${translate(text[phase])} · ${translate(text[target])}` }]
          : false,
      },
      postProcess: passes,
      onFrame: ({ frame, fps, rendererStats }) => {
        const elapsed = previousTime === undefined ? 0 : Math.min(0.1, Math.max(0, frame.timeSeconds - previousTime));
        previousTime = frame.timeSeconds;
        if (phase === "leaving" && !fade.update(elapsed).active) {
          phase = "loading";
          request = new AbortController();
          void switchScene(target, request);
        } else if (phase === "entering" && !fade.update(elapsed).active) {
          phase = "ready";
        } else if (phase === "failed") {
          fade.update(elapsed);
        }
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.scene, value: text[current] },
            { label: text.progress, value: text[phase] },
            { label: text.passes, value: rendererStats.postProcessPassCount },
            { label: text.files, value: progress ? `${progress.loaded} / ${progress.total}` : "—" },
            { label: text.visited, value: `${loaded.size} / ${PLACES.length}` },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    host.signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend, sceneControl = dataScene;
    const cancel = () => {
      request?.abort(); request = undefined;
      if (queued) cancelAnimationFrame(queued);
      queued = 0;
    };
    owner.own(cancel);
    const darken = (from: number, to: number) => fade.reset({ durationSeconds: values.seconds, fromOpacity: from, toOpacity: to, color: FADE_COLOR[values.style] });

    function reveal(): void {
      darken(1, 0);
      previousTime = undefined;
      lastReport = -Infinity;
    }
    function applyScene(id: Place): void {
      const document = documentFor(id);
      sceneControl.transition(document);
      current = id;
      host.showScene(document, id);
    }
    function reportFailure(id: Place): void {
      request = undefined;
      phase = "failed";
      choice.set(current);
      host.event({ kind: text.failed, detail: translate(text[id]) });
      reveal();
    }
    /** Waits out the slow connection, or stops early when the move is cancelled. */
    const hold = (signal: AbortSignal) => new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, SLOW_MS);
      signal.addEventListener("abort", () => { clearTimeout(timer); reject(signal.reason); }, { once: true });
    });

    async function switchScene(id: Place, pending: AbortController): Promise<void> {
      try {
        if (!loaded.has(id)) {
          host.event({ kind: text.loadStart, detail: translate(text[id]) });
          progress = { loaded: 0, total: 1 };
          if (values.slow) await hold(pending.signal);
          const assets = await engine.loadAssets(
            { textures: { [id]: url(id) } },
            next => { if (!pending.signal.aborted) progress = next; },
            { signal: pending.signal },
          );
          if (pending.signal.aborted) return;
          progress = assets.progress;
          loaded.add(id);
          host.event({ kind: text.loadEnd, detail: translate(text[id]) });
        }
        if (pending.signal.aborted) return;
        queued = requestAnimationFrame(() => {
          queued = 0;
          if (host.signal.aborted || pending.signal.aborted) return;
          request = undefined;
          try {
            applyScene(id);
          } catch {
            reportFailure(id);
            return;
          }
          host.event({ kind: text.switched, detail: translate(text[id]) });
          phase = "entering";
          reveal();
        });
      } catch {
        if (pending.signal.aborted) return;
        reportFailure(id);
      }
    }

    const choice = host.controls.choice({
      label: text.target, value: "yard",
      options: PLACES.map(id => ({ value: id, text: text[id] })),
      onChange: value => {
        // A reset or a load that is still waiting for its frame finishes first.
        if (queued || (phase !== "ready" && phase !== "failed")) { choice.set(target); return; }
        target = value as Place;
        if (target === current) return;
        phase = "leaving";
        darken(0, 1);
        lastReport = -Infinity;
      },
    });
    const style = host.controls.choice({ label: text.style, value: DEFAULTS.style, options: STYLES.map(id => ({ value: id, text: text[id] })),
      onChange: value => { values = { ...values, style: value as Style }; } });
    const seconds = host.controls.slider({ label: text.seconds, min: 0.1, max: 1.2, step: 0.05, value: DEFAULTS.seconds, unit: " s",
      onInput: value => { values = { ...values, seconds: value }; } });
    const slow = host.controls.toggle({ label: text.slow, value: DEFAULTS.slow, onChange: value => { values = { ...values, slow: value }; } });
    host.controls.hint(text.hint);
    host.showScene(documentFor("yard"), "yard");
    runtime.start();
    return {
      reset() {
        cancel();
        phase = "ready";
        target = "yard";
        values = { ...DEFAULTS };
        choice.set(target); style.set(values.style); seconds.set(values.seconds); slow.set(values.slow);
        queued = requestAnimationFrame(() => {
          queued = 0;
          if (host.signal.aborted) return;
          applyScene("yard");
          // Back to the first state: every place but the yard is fetched again on its next first visit.
          const release = PLACES.filter(id => id !== "yard" && loaded.has(id)).map(texture);
          if (release.length) engine.releaseAssets({ entries: release, textures: release, sounds: [], json: [], total: release.length });
          for (const id of PLACES) if (id !== "yard") loaded.delete(id);
          progress = undefined;
          fade.reset({ durationSeconds: 0, fromOpacity: 0, toOpacity: 0 });
          previousTime = undefined;
          lastReport = -Infinity;
        });
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
