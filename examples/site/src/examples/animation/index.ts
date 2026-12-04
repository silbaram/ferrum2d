import { createFerrumRuntime, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, onCanvasActivate, type ExampleHost, type ExampleSession } from "../../example";
import { animationControls as text } from "./messages";
import scene from "./scene.json";

const DEFAULTS = { clip: 0, fps: 6, loop: true };
const CLIPS = [text.idle, text.signal];
type Values = typeof DEFAULTS;

function documentFor(values: Values): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  const beacon = document.sceneComposition.fragments.main.instances.find(item => item.id === "beacon")!;
  const set = beacon.props.components.visual.animationSet!;
  set.initialClip = values.clip;
  for (const clip of set.clips) {
    clip.fps = values.fps;
    clip.loop = values.loop;
  }
  return document as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, markers = 0, last = -Infinity, queued = 0;
    let beacon: PhysicsEntityHandle | undefined;
    const url = (file: string) => new URL(`examples/animation/${file}.png`, document.baseURI).href;
    const strip = document.createElement("div");
    strip.className = "animation-strip";
    strip.setAttribute("aria-hidden", "true");
    strip.style.backgroundImage = `url("${url("beacon-sheet")}")`;
    host.overlay.append(strip);
    owner.own(() => strip.remove());
    const resetDisplay = () => {
      strip.hidden = false;
      host.display([{ label: text.strip, value: true, onChange: show => { strip.hidden = !show; } }]);
    };
    resetDisplay();
    const showFrame = (clip: number, frame: number) => {
      strip.style.backgroundPositionY = clip === 0 ? "top" : "bottom";
      strip.style.setProperty("--frame", String(frame));
    };
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      assets: { textures: { observatory: url("observatory"), beaconSheet: url("beacon-sheet") } },
      dataScene: documentFor(values),
      onFrame: ({ frame, rendererStats, fps }) => {
        if (!beacon) return;
        for (const event of frame.gameplayEvents) {
          if (event.actorId !== beacon.entityId || event.actorGeneration !== beacon.entityGeneration) continue;
          if (event.kind === "spriteAnimationFrame") showFrame(event.tokenId, event.payloadBits);
          if (event.kind === "spriteAnimationFrame" && event.payloadBits === 2) {
            markers++;
            host.event({ kind: text.marker, detail: CLIPS[event.tokenId]! });
          }
          if (event.kind === "spriteAnimationCompleted") host.event({ kind: text.finished, detail: CLIPS[event.tokenId]! });
        }
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const state = engine.dataSceneSpriteAnimationState(beacon);
        if (!state) return;
        showFrame(state.clip, state.frame);
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.clip, value: CLIPS[state.clip]! },
            { label: text.frame, value: (state.frame + 1) + " / 6" },
            { label: text.markers, value: markers },
            { label: text.loop, value: state.finished ? text.finished : text.playing },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    beacon = dataScene.result.entityHandles.beacon!;
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        beacon = dataScene.result.entityHandles.beacon!;
        showFrame(values.clip, 0);
        markers = 0;
        last = -Infinity;
        host.showScene(document, "beacon");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const clip = controls.choice({
      label: text.clip, value: "0",
      options: CLIPS.map((label, index) => ({ text: label, value: String(index) })),
      onChange: value => { values.clip = Number(value); apply(); },
    });
    const speed = controls.slider({
      label: text.fps, min: 1, max: 15, step: 1, value: DEFAULTS.fps,
      onInput: value => { values.fps = value; apply(); },
    });
    const loop = controls.toggle({ label: text.loop, value: DEFAULTS.loop, onChange: value => { values.loop = value; apply(); } });
    controls.hint(text.hint);
    onCanvasActivate(canvas, signal, () => {
      if (!beacon) return;
      if (!engine.updateDataSceneSpriteAnimations([{ entity: beacon, clip: values.clip, restart: true }])) {
        throw new Error("The selected animation could not restart.");
      }
      showFrame(values.clip, 0);
    });
    host.showScene(documentFor(values), "beacon");
    runtime.start();
    return {
      reset() {
        resetDisplay();
        values = { ...DEFAULTS };
        clip.set("0"); speed.set(DEFAULTS.fps); loop.set(DEFAULTS.loop);
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
