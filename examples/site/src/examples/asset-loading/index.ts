import { createFerrumRuntime, type AssetReleaseEntry } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { assetLoadingControls as text } from "./messages";
import scene from "./scene.json";

const cargo = ["cargo-a", "cargo-b"] as const;
const actions = ["load", "cancel", "missing", "retry"] as const;
type Phase = "idle" | "loading" | "complete" | "cancelled" | "failed";

function documentFor(filled: boolean): SceneAuthoringDocumentSpec {
  const instances = scene.sceneComposition.fragments.main.instances.map(instance => ({
    ...instance,
    props: { components: { ...instance.props.components, visual: { ...instance.props.components.visual,
      texture: filled ? instance.id : instance.props.components.visual.texture,
    } } },
  }));
  return { ...scene, sceneComposition: { ...scene.sceneComposition, fragments: { main: { instances } } } } as unknown as SceneAuthoringDocumentSpec;
}

function waitForNextFile(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, 1600);
    function cancel() {
      window.clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener("abort", cancel, { once: true });
  });
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let phase: Phase = "idle", loaded = 0, failures = 0, retries = 0, lastReport = -Infinity;
    let request: AbortController | undefined, shown: AssetReleaseEntry[] = [], queued = 0, resetting = false, resetVersion = 0;
    const url = (name: string) => new URL(`examples/asset-loading/${name}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(false), assets: { textures: { dock: url("dock"), slot: url("slot") } },
      onFrame({ frame, fps, rendererStats }) {
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [{ label: text.state, value: text[phase] }, { label: text.files, value: `${loaded} / ${cargo.length}` },
            { label: text.failures, value: failures }, { label: text.retries, value: retries }],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, rendererBackend, dataScene } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const sceneControl = dataScene, renderer = rendererBackend;
    owner.own(() => { request?.abort(); cancelAnimationFrame(queued); });

    function release(entries: AssetReleaseEntry[]): void {
      engine.releaseAssets({ entries, textures: entries, json: [], sounds: [], total: entries.length });
    }
    function apply(filled: boolean): void {
      const next = documentFor(filled);
      sceneControl.reapply(next);
      host.showScene(next, "cargo-a");
    }
    function paint(filled: boolean, after: () => void): void {
      cancelAnimationFrame(queued);
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        apply(filled);
        after();
        lastReport = -Infinity;
      });
    }

    async function load(missing: boolean): Promise<void> {
      const controller = new AbortController(), startedAt = resetVersion;
      request = controller;
      phase = "loading";
      loaded = 0;
      lastReport = -Infinity;
      const entries: AssetReleaseEntry[] = [];
      try {
        for (const [index, name] of cargo.entries()) {
          if (index > 0) {
            await waitForNextFile(controller.signal);
            controller.signal.throwIfAborted();
          }
          const path = url(missing && index === 1 ? "missing-cargo" : name);
          entries.push({ kind: "texture", name, url: path });
          await engine.loadAssets({ textures: { [name]: path } }, progress => {
            if (!controller.signal.aborted) loaded = index + progress.loaded;
          }, { signal: controller.signal });
          controller.signal.throwIfAborted();
        }
        if (signal.aborted) return;
        shown = entries;
        request = undefined;
        paint(true, () => { phase = "complete"; });
      } catch {
        if (signal.aborted) return;
        release(entries);
        request = undefined;
        if (startedAt !== resetVersion) return;
        phase = controller.signal.aborted ? "cancelled" : "failed";
        if (phase === "failed") failures++;
        lastReport = -Infinity;
      }
    }

    const action = controls.choice({
      label: text.action, value: "", options: actions.map(value => ({ value, text: text[value] })),
      onChange(value) {
        action.set("");
        if (value === "cancel") {
          request?.abort();
          return;
        }
        if (request || queued || resetting || phase === "complete") return;
        if (value === "retry") {
          if (phase !== "cancelled" && phase !== "failed") return;
          retries++;
        }
        void load(value === "missing");
      },
    });
    host.showScene(documentFor(false), "cargo-a");
    runtime.start();
    return { reset() {
      resetting = true;
      resetVersion++;
      request?.abort();
      paint(false, () => {
        release(shown);
        shown = [];
        loaded = retries = failures = 0;
        phase = "idle";
        resetting = false;
      });
    }, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}
