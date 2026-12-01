import { AudioManager, createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import { CutsceneSequencePlayer, resolveAccessibilityOptions, type SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, siteUi, type ExampleHost, type ExampleSession } from "../../example";
import { translate } from "../../locale";
import { cutsceneControls as text } from "./messages";
import scene from "./scene.json";

const sceneDocument = scene as unknown as SceneAuthoringDocumentSpec;
const INITIAL_X = 320, DESTINATION_X = 452, SOUND = 1;
const sequence = { id: "station-tour", commands: [
  { kind: "dialogue", text: "left", durationSeconds: .9 },
  { kind: "camera", target: { x: DESTINATION_X, y: 192 }, durationSeconds: 1.5, easing: "easeInOut" },
  { kind: "audio", sound: SOUND, volume: .45, durationSeconds: .4 },
  { kind: "dialogue", text: "right", durationSeconds: 1.2 },
] } as const;
type Phase = "idle" | "loading" | "playing" | "completed" | "skipped";

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const player = CutsceneSequencePlayer.create(sequence);
    const audio = new AudioManager();
    owner.own(() => audio.destroy());
    let download: AbortController | undefined;
    let phase: Phase = "idle", reduced = false, cues = 0, last = -Infinity;
    let subtitle = text.start;
    let cameraX = INITIAL_X;
    const url = (name: string) => new URL(`examples/cutscene/${name}`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: sceneDocument, assets: { textures: { station: url("station.png") } },
      uiParent: host.overlay, ui: siteUi,
      hud: {
        panelId: "subtitles", region: "bottom-left",
        components: () => [{ id: "subtitle", type: "message", text: translate(subtitle) }],
      },
      onFrame({ frame, rendererStats, fps }) {
        const renderer = runtime.rendererBackend;
        if (renderer === "custom") return;
        if (phase === "playing") {
          const result = player.update(frame.frameTimeMs / 1000);
          for (const event of result.events) {
            const command = event.command;
            if (command.kind === "dialogue") subtitle = command.text === "left" ? text.left : text.right;
            if (command.kind === "audio" && audio.hasSound(SOUND)) {
              const voice = audio.playSpatial(SOUND, { x: 0, y: 0, z: 0 }, command.volume);
              if (voice?.active) cues++;
            }
          }
          const snapshot = result.snapshot;
          if (snapshot.currentCommand?.kind === "camera") {
            const p = snapshot.commandProgress;
            const progress = reduced ? 1 : p * p * (3 - 2 * p);
            moveCamera(INITIAL_X + progress * (DESTINATION_X - INITIAL_X));
          } else if (snapshot.commandIndex > 1) {
            moveCamera(DESTINATION_X);
          }
          if (result.completed) { phase = "completed"; subtitle = text.end; }
        }
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const snapshot = player.snapshot();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.state, value: text[phase] },
            { label: text.time, value: `${snapshot.elapsedSeconds.toFixed(2)} s` },
            { label: text.step, value: `${Math.min(snapshot.commandIndex + 1, sequence.commands.length)} / ${sequence.commands.length}` },
            { label: text.camera, value: Math.round(view.snapshot().cameraX) },
            { label: text.cues, value: cues },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    if (!runtime.dataScene) throw new Error("Expected a Data Scene.");
    const { view } = runtime.dataScene;
    view.setCamera({ x: INITIAL_X, y: 192 });
    function moveCamera(x: number): void {
      if (x === cameraX) return;
      cameraX = x;
      view.setCamera({ x, y: 192 });
    }
    function cancelAudio(): void {
      download?.abort();
      download = undefined;
      audio.evictSound(SOUND);
    }
    owner.own(() => download?.abort());

    const begin = async () => {
      cancelAudio();
      player.reset();
      cues = 0; subtitle = text.start;
      moveCamera(INITIAL_X);
      phase = "loading";
      const request = new AbortController();
      download = request;
      try {
        const unlocked = await audio.unlock();
        signal.throwIfAborted();
        request.signal.throwIfAborted();
        if (unlocked) {
          await audio.loadSound(SOUND, url("signal.wav"), { signal: request.signal });
          signal.throwIfAborted();
          request.signal.throwIfAborted();
        }
      } catch {
        if (signal.aborted || request.signal.aborted) return;
      }
      download = undefined;
      phase = "playing";
      last = -Infinity;
    };
    const transport = controls.choice({
      label: text.playback, value: "",
      options: [{ value: "play", text: text.play }, { value: "skip", text: text.skip }],
      onChange(value) {
        if (value === "play") { void begin(); return; }
        cancelAudio();
        player.skip();
        phase = "skipped"; subtitle = text.end; last = -Infinity;
        moveCamera(DESTINATION_X);
      },
    });
    const motion = controls.toggle({ label: text.reduced, value: reduced, onChange(value) {
      reduced = resolveAccessibilityOptions({ reducedMotion: value }).reducedMotion;
    } });
    host.showScene(sceneDocument, "station");
    runtime.start();
    return {
      reset() {
        cancelAudio();
        player.reset();
        phase = "idle"; reduced = false; cues = 0; subtitle = text.start; last = -Infinity;
        moveCamera(INITIAL_X);
        transport.set(""); motion.set(false);
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
