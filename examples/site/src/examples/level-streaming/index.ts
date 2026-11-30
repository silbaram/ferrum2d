import { createFerrumRuntime, type AssetReleaseEntry } from "@ferrum2d/ferrum-web/core";
import { LevelChunkStreamer, type SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { levelStreamingControls as text } from "./messages";
import scene from "./scene.json";

const zones = ["west", "center", "east"] as const;
type Zone = typeof zones[number];
type Location = Zone | "overview";
type Phase = "ready" | "loading" | "failed";
const width = scene.display.fit.width, height = scene.display.fit.height;
const url = (name: string) => new URL(`examples/level-streaming/${name}.png`, document.baseURI).href;

function documentFor(id: Location): SceneAuthoringDocumentSpec {
  const key = id === "overview" ? "main" : id;
  return { ...scene, sceneComposition: { ...scene.sceneComposition,
    initialFragment: key, fragments: { [key]: scene.sceneComposition.fragments[key] },
  } } as unknown as SceneAuthoringDocumentSpec;
}

function beforeDraw(signal: AbortSignal, apply: () => void): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const frame = requestAnimationFrame(() => {
      signal.removeEventListener("abort", cancel);
      try { apply(); resolve(); } catch (error) { reject(error); }
    });
    function cancel() {
      cancelAnimationFrame(frame);
      reject(signal.reason);
    }
    signal.addEventListener("abort", cancel, { once: true });
  });
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const streamer = LevelChunkStreamer.create({ id: "three-stations", tileWidth: 32, tileHeight: 32,
      chunkColumns: width / 32, chunkRows: height / 32,
      chunks: zones.map((id, chunkX) => ({ id, chunkX, chunkY: 0, assets: { textures: { ground: url("ground"), [id]: url(id) } } })),
    }, { preloadMarginChunks: 0, retainMarginChunks: 0 });
    let current: Location = "overview", target: Location = current, phase: Phase = "ready";
    let lastReport = -Infinity, releasedBytes = 0, disposed = false;
    let pending: AbortController | undefined;
    const resident = new Map<string, AssetReleaseEntry>();

    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(current), assets: { textures: { overview: url("overview") } },
      onFrame({ frame, fps, rendererStats }) {
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.zone, value: text[current] }, { label: text.chunks, value: streamer.snapshot().loadedChunkIds.length },
            { label: text.bytes, value: resources?.textureBytes ?? "—" }, { label: text.released, value: releasedBytes },
            { label: text.phase, value: text[phase] },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const sceneControl = dataScene, renderer = rendererBackend;
    owner.own(() => { disposed = true; pending?.abort(); });

    function release(entries: AssetReleaseEntry[]): number {
      if (!entries.length) return 0;
      const before = runtime.renderer.resourceStats?.()?.textureBytes ?? 0;
      engine.releaseAssets({ entries, textures: entries, json: [], sounds: [], total: entries.length });
      return Math.max(0, before - (runtime.renderer.resourceStats?.()?.textureBytes ?? before));
    }

    async function switchZone(): Promise<void> {
      const id = target, x = id === "overview" ? -width : zones.indexOf(id) * width;
      const controller = new AbortController();
      pending = controller;
      const plan = streamer.plan({ x, y: 0, width, height });
      const textures: Record<string, string> = Object.assign({}, ...plan.retainChunks.map(chunk => chunk.assets.textures));
      const staged: AssetReleaseEntry[] = Object.entries(textures)
        .filter(([name]) => !resident.has(name)).map(([name, path]) => ({ kind: "texture", name, url: path }));
      try {
        if (staged.length) {
          await engine.loadAssets({ textures: Object.fromEntries(staged.map(entry => [entry.name, entry.url])) },
            undefined, { signal: controller.signal, concurrency: 2 });
          controller.signal.throwIfAborted();
        }
        await beforeDraw(controller.signal, () => {
          const next = documentFor(id);
          sceneControl.reapply(next);
          sceneControl.view.setCamera({ x: id === "overview" ? width / 2 : x + width / 2, y: height / 2, smoothTimeSeconds: 0 });
          // Keep the shared key while any retained chunk still references it.
          const unused = [...resident.values()].filter(entry => !Object.hasOwn(textures, entry.name));
          const freed = release(unused);
          for (const entry of unused) resident.delete(entry.name);
          for (const entry of staged) resident.set(entry.name, entry);
          streamer.markUnloaded(plan.unloadChunkIds);
          streamer.markLoaded(plan.loadChunkIds);
          // The map is only reached by reset, which returns to the first state: nothing released yet.
          releasedBytes = id === "overview" ? 0 : freed;
          current = id;
          phase = "ready";
          host.showScene(next, id);
          lastReport = -Infinity;
        });
        controller.signal.throwIfAborted();
      } catch {
        if (disposed) return;
        release(staged);
        if (!controller.signal.aborted) {
          phase = "failed";
          choice.set(current === "overview" ? "" : current);
          lastReport = -Infinity;
        }
      } finally {
        pending = undefined;
        if (!disposed && controller.signal.aborted) void switchZone();
      }
    }

    function select(id: Location): void {
      target = id;
      phase = "loading";
      lastReport = -Infinity;
      if (pending) pending.abort();
      else void switchZone();
    }
    const choice = controls.choice({ label: text.zone, value: "", options: zones.map(value => ({ value, text: text[value] })),
      // A second click on the zone that is still loading would abort and fetch it again.
      onChange(value) { if (value !== (pending ? target : current)) select(value as Zone); },
    });
    host.showScene(documentFor(current), "overview");
    runtime.start();
    return { reset() { choice.set(""); select("overview"); }, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}
