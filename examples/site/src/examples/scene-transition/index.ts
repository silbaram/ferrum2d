import { createFerrumRuntime, type AssetLoadProgress } from "@ferrum2d/ferrum-web/core";
import { ScreenFadeTransition } from "@ferrum2d/ferrum-web";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, siteUi, type ExampleHost, type ExampleSession } from "../../example";
import { translate } from "../../locale";
import { sceneTransitionControls as text } from "./messages";
import scene from "./scene.json";

type SceneId = "yard" | "garden";
type Phase = "ready" | "leaving" | "loading" | "entering" | "failed";

function documentFor(id: SceneId): SceneAuthoringDocumentSpec {
  return {
    ...scene,
    sceneComposition: {
      ...scene.sceneComposition,
      initialFragment: id,
      fragments: { [id]: scene.sceneComposition.fragments[id] },
    },
  } as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const owner = createOwner(host.signal);
  try {
    let current: SceneId = "yard", target: SceneId = "yard", phase: Phase = "ready";
    let request: AbortController | undefined, loadedGarden = false, progress: AssetLoadProgress | undefined;
    let previousTime: number | undefined, lastReport = -Infinity, queued = 0;
    const fade = ScreenFadeTransition.create({ durationSeconds: 0, fromOpacity: 0, toOpacity: 0 });
    const url = (name: SceneId) => new URL(`examples/scene-transition/${name}.png`, document.baseURI).href;
    const gardenTexture = { kind: "texture" as const, name: "garden", url: url("garden") };

    const runtime = await createFerrumRuntime({
      canvas: host.canvas, rendererPreference: host.renderer, signal: host.signal, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor("yard"), assets: { textures: { yard: url("yard") } },
      uiParent: host.overlay, ui: siteUi,
      hud: {
        panelId: "scene-load", region: "center",
        components: () => phase === "loading" || phase === "failed"
          ? [{ id: "load", type: "message", text: translate(text[phase]) }]
          : false,
      },
      postProcess: () => fade.postProcessPasses(),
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

    function reveal(): void {
      fade.reset({ durationSeconds: 0.34, fromOpacity: 1, toOpacity: 0 });
      previousTime = undefined;
      lastReport = -Infinity;
    }

    function applyScene(id: SceneId): void {
      const document = documentFor(id);
      sceneControl.transition(document);
      current = id;
      host.showScene(document, id);
    }

    function reportFailure(id: SceneId): void {
      request = undefined;
      phase = "failed";
      choice.set(current);
      host.event({ kind: text.failed, detail: text[id] });
      reveal();
    }

    async function switchScene(id: SceneId, pending: AbortController): Promise<void> {
      try {
        if (id === "garden" && !loadedGarden) {
          host.event({ kind: text.loadStart, detail: text.garden });
          progress = { loaded: 0, total: 1 };
          const assets = await engine.loadAssets(
            { textures: { garden: gardenTexture.url } },
            next => { if (!pending.signal.aborted) progress = next; },
            { signal: pending.signal },
          );
          if (pending.signal.aborted) return;
          progress = assets.progress;
          loadedGarden = true;
          host.event({ kind: text.loadEnd, detail: text.garden });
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
          host.event({ kind: text.switched, detail: text[id] });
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
      options: (["yard", "garden"] as const).map(id => ({ value: id, text: text[id] })),
      onChange: value => {
        // A reset or a load that is still waiting for its frame finishes first.
        if (queued || (phase !== "ready" && phase !== "failed")) { choice.set(target); return; }
        target = value as SceneId;
        if (target === current) return;
        phase = "leaving";
        fade.reset({ durationSeconds: 0.34, fromOpacity: 0, toOpacity: 1 });
        lastReport = -Infinity;
      },
    });
    host.controls.hint(text.hint);
    host.showScene(documentFor("yard"), "yard");
    runtime.start();
    return {
      reset() {
        cancel();
        phase = "ready";
        target = "yard";
        choice.set(target);
        queued = requestAnimationFrame(() => {
          queued = 0;
          if (host.signal.aborted) return;
          applyScene("yard");
          // Back to the first state: the garden image is fetched again on the next first visit.
          if (loadedGarden) {
            engine.releaseAssets({ entries: [gardenTexture], textures: [gardenTexture], sounds: [], json: [], total: 1 });
            loadedGarden = false;
          }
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
