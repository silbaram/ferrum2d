import { createFerrumRuntime, type AssetReleaseEntry } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { assetLoadingControls as text, cargoNames } from "./messages";
import scene from "./scene.json";

// A cargo shelf in a harbour warehouse with eight bays, filled one file at a time: each cargo picture is its own
// request, and its bay shows it the moment it arrives. An hourglass marks the file on its way, a dotted ring the files
// waiting their turn, a red cross the one that failed. Cancel stops the request; Missing File breaks the fifth file.
// With Resume off, a cancel or failure releases what already arrived and the next load starts over; with it on, the
// arrived cargo stays and the next load fetches only the rest.
// Art: scripts/assets/build-example-asset-loading.mjs (2×).

const CARGO = cargoNames.length;
/** The file Missing File breaks: the fish crate. */
const BROKEN = 4;
const actions = ["load", "cancel", "missing", "retry"] as const;
const DEFAULTS = { spacing: 0.8, resume: false } as const;
type Phase = "idle" | "loading" | "complete" | "cancelled" | "failed";
type Bay = "empty" | "queued" | "loading" | "filled" | "failed";
/** Marker clips in scene.json: 0 hourglass, 1 red cross, 2 dotted ring. */
const MARK: Partial<Record<Bay, number>> = { loading: 0, failed: 1, queued: 2 };
const instances = scene.sceneComposition.fragments.main.instances;

function documentFor(bays: readonly Bay[]): SceneAuthoringDocumentSpec {
  const shown = instances.flatMap((instance, index): unknown[] => {
    if (index === 0) return [instance];
    const bay = bays[index - 1]!, visual = instance.props.components.visual;
    if (bay === "empty") return [];
    if (bay === "filled") {
      return [{ ...instance, props: { components: { ...instance.props.components,
        visual: { kind: "sprite", texture: instance.id, width: 96, height: 96, layer: 1 } } } }];
    }
    return [{ ...instance, props: { components: { ...instance.props.components,
      visual: { ...visual, animationSet: { ...visual.animationSet, initialClip: MARK[bay]! } } } } }];
  });
  return { ...scene, sceneComposition: { ...scene.sceneComposition, fragments: { main: { instances: shown } } } } as unknown as SceneAuthoringDocumentSpec;
}

function wait(seconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, seconds * 1000);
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
    let phase: Phase = "idle", failures = 0, retries = 0, lastReport = -Infinity, generation = 0, queued = 0;
    let spacing: number = DEFAULTS.spacing, resume: boolean = DEFAULTS.resume;
    let request: AbortController | undefined;
    /** The file being requested; released if its request stops part way. */
    let inFlight: AssetReleaseEntry | undefined;
    const bays: Bay[] = Array.from({ length: CARGO }, () => "empty");
    /** Textures loaded into the engine; they are released once their bays no longer show them. */
    const arrived = new Map<number, AssetReleaseEntry>();
    let pendingRelease: AssetReleaseEntry[] = [];
    const url = (name: string) => new URL(`examples/asset-loading/${name}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(bays), assets: { textures: { dock: url("dock"), marks: url("marks") } },
      onFrame({ frame, fps, rendererStats }) {
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.state, value: text[phase] },
            { label: text.files, value: `${bays.filter(bay => bay === "filled").length} / ${CARGO}` },
            { label: text.failures, value: failures }, { label: text.retries, value: retries },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, rendererBackend, dataScene } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const sceneControl = dataScene, renderer = rendererBackend;
    owner.own(() => { request?.abort(); cancelAnimationFrame(queued); });

    // Bay changes are applied once per animation frame: the scene first, then the textures it no longer shows.
    function paint(): void {
      lastReport = -Infinity;
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = documentFor(bays);
        sceneControl.reapply(next);
        host.showScene(next, `cargo-${Math.max(1, bays.findIndex(bay => bay === "loading") + 1)}`);
        if (pendingRelease.length) {
          engine.releaseAssets({ entries: pendingRelease, textures: pendingRelease, json: [], sounds: [], total: pendingRelease.length });
          pendingRelease = [];
        }
      });
    }
    function dropInFlight(): void {
      if (inFlight) pendingRelease.push(inFlight);
      inFlight = undefined;
    }
    function empty(index: number): void {
      bays[index] = "empty";
      const entry = arrived.get(index);
      if (entry) { pendingRelease.push(entry); arrived.delete(index); }
    }

    async function load(missing: boolean): Promise<void> {
      const controller = new AbortController(), startedAt = generation;
      request = controller;
      phase = "loading";
      // Without Resume every bay starts over; with it only the bays still missing their cargo are fetched.
      for (let index = 0; index < CARGO; index++) {
        if (!resume || bays[index] !== "filled") empty(index);
        if (bays[index] === "empty") bays[index] = "queued";
      }
      paint();
      let current = -1;
      try {
        for (let index = 0; index < CARGO; index++) {
          if (bays[index] !== "queued") continue;
          current = index;
          bays[index] = "loading";
          paint();
          await wait(spacing, controller.signal);
          const name = `cargo-${index + 1}`, path = url(missing && index === BROKEN ? "missing-cargo" : name);
          inFlight = { kind: "texture", name, url: path };
          await engine.loadAssets({ textures: { [name]: path } }, undefined, { signal: controller.signal });
          controller.signal.throwIfAborted();
          arrived.set(index, inFlight);
          inFlight = undefined;
          bays[index] = "filled";
          host.event({ kind: text.arrived, detail: cargoNames[index]!, tone: "enter" });
          paint();
        }
        request = undefined;
        phase = "complete";
        paint();
      } catch {
        if (signal.aborted || startedAt !== generation) return;
        request = undefined;
        phase = controller.signal.aborted ? "cancelled" : "failed";
        if (phase === "failed") failures++;
        dropInFlight();
        // The arrived cargo stays only with Resume on; the failed file keeps its red cross until the next load.
        let released = 0;
        for (let index = 0; index < CARGO; index++) {
          if (bays[index] === "filled") {
            if (!resume) { empty(index); released++; }
          } else bays[index] = index === current && phase === "failed" ? "failed" : "empty";
        }
        host.event({ kind: phase === "failed" ? text.failedEvent : text.cancelledEvent, detail: cargoNames[current] ?? "—", tone: "exit" });
        if (released > 0) host.event({ kind: text.released, detail: { ko: `화물 ${released}개`, en: `${released} cargo` }, tone: "info" });
        paint();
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
        if (request || phase === "complete") return;
        if (value === "retry") {
          if (phase !== "cancelled" && phase !== "failed") return;
          retries++;
        }
        void load(value === "missing");
      },
    });
    const spacingSlider = controls.slider({ label: text.spacing, min: 0.2, max: 2, step: 0.1, value: DEFAULTS.spacing, unit: " s",
      onInput(value) { spacing = value; },
    });
    const resumeToggle = controls.toggle({ label: text.resume, value: DEFAULTS.resume, onChange(value) { resume = value; } });
    host.showScene(documentFor(bays), "cargo-1");
    runtime.start();
    return { reset() {
      generation++;
      request?.abort();
      request = undefined;
      dropInFlight();
      for (let index = 0; index < CARGO; index++) empty(index);
      failures = retries = 0;
      phase = "idle";
      spacing = DEFAULTS.spacing; resume = DEFAULTS.resume;
      spacingSlider.set(spacing); resumeToggle.set(resume);
      paint();
    }, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}
