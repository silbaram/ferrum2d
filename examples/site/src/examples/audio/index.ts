import { AudioManager, createFerrumRuntime, type SpatialAudioVoice } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { audioControls as text } from "./messages";
import scene from "./scene.json";

const LISTENER = { x: 320, y: 270 };
const DEFAULTS = { x: 210, depth: 140 };
const SOUND = 1;

function documentFor(source: { x: number; y: number }): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  Object.assign(document.sceneComposition.fragments.main.instances.find(item => item.id === "source")!, source);
  return document as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  const audio = new AudioManager();
  owner.own(() => audio.destroy());
  try {
    let values = { ...DEFAULTS }, position = { x: DEFAULTS.x, y: LISTENER.y - DEFAULTS.depth };
    let request: AbortController | undefined, voice: SpatialAudioVoice | undefined, loaded = false, failed = false;
    let queued = 0, last = -Infinity;
    const url = (file: string) => new URL(`examples/audio/${file}`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(position), assets: { textures: { room: url("room.png"), listener: url("listener.png"), beacon: url("beacon.png") } },
      onFrame: ({ frame, rendererStats, fps }) => {
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.(), dx = position.x - LISTENER.x;
        let playbackState = text.off;
        if (request) playbackState = text.pending;
        else if (voice?.active) playbackState = voice.spatialized ? text.on : text.fallback;
        else if (failed) playbackState = text.failed;
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.play, value: playbackState },
            { label: text.direction, value: dx < 0 ? text.left : dx > 0 ? text.right : text.center },
            { label: text.distance, value: Math.round(Math.hypot(dx, position.y - LISTENER.y)) },
            { label: text.voices, value: voice?.active ? audio.state().spatialVoiceCount ?? 0 : 0 },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;

    const stopAudio = () => {
      request?.abort();
      request = undefined;
      voice?.stop();
      voice = undefined;
      failed = false;
    };
    owner.own(stopAudio);
    const playAudio = async (pending: AbortController) => {
      try {
        if (!await audio.unlock()) throw new Error("Audio could not be unlocked.");
        if (pending.signal.aborted) return;
        if (!loaded) {
          await audio.loadSound(SOUND, url("beacon.wav"), { signal: pending.signal });
          loaded = true;
        }
        if (pending.signal.aborted) return;
        // Canvas X maps to audio X; canvas Y maps to Z, with the listener facing -Z.
        audio.setListenerPose(LISTENER.x, 0, LISTENER.y);
        voice = audio.playSpatial(SOUND, {
          x: position.x, y: 0, z: position.y, refDistance: 48, maxDistance: 480,
          distanceModel: "inverse", panningModel: "equalpower", loop: true,
        }, 0.35);
        if (!voice?.active) throw new Error("Audio playback could not start.");
      } catch {
        if (!pending.signal.aborted) {
          failed = true;
          playback.set(false);
        }
      } finally {
        if (request === pending) request = undefined;
      }
    };
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = { x: values.x, y: LISTENER.y - values.depth };
        const document = documentFor(next);
        dataScene.reapply(document);
        position = next;
        voice?.setPose(position.x, 0, position.y);
        host.showScene(document, "source");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const playback = controls.toggle({
      label: text.play, value: false, onChange: enabled => {
        stopAudio();
        if (!enabled) return;
        request = new AbortController();
        void playAudio(request);
      },
    });
    const x = controls.slider({ label: text.x, min: 110, max: 530, step: 10, value: DEFAULTS.x,
      onInput: value => { values.x = value; apply(); } });
    const depth = controls.slider({ label: text.depth, min: 50, max: 190, step: 10, value: DEFAULTS.depth,
      onInput: value => { values.depth = value; apply(); } });
    controls.hint(text.hint);
    host.showScene(documentFor(position), "source");
    runtime.start();
    return {
      reset() {
        stopAudio(); values = { ...DEFAULTS };
        playback.set(false); x.set(DEFAULTS.x); depth.set(DEFAULTS.depth); apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
