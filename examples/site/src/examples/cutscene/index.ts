import { AudioManager, createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import {
  CutsceneSequencePlayer, resolveAccessibilityOptions, type CutsceneSequenceSpec, type SceneAuthoringDocumentSpec,
} from "@ferrum2d/ferrum-web/authoring";
import { createOwner, siteUi, type ExampleHost, type ExampleSession } from "../../example";
import { translate } from "../../locale";
import { cutsceneControls as text } from "./messages";
import scene from "./scene.json";

// A harbour at dawn, twice as wide as the view. The cutscene tours it: the lighthouse, a pan to the pier where the bell
// rings, a pan out to sea where a steamer answers with its horn, then the camera follows the steamer in to its berth.
// The sequence player keeps the timeline; each frame the example turns the current step and its progress into the
// camera position and the steamer's place. The lighthouse beam sweeps and two gulls circle on their own, and reduced
// motion cuts the camera and the steamer to each step's end and holds the beam and the gulls still.
// Art and sounds: scripts/assets/build-example-cutscene.mjs (2×).

const sceneDocument = scene as unknown as SceneAuthoringDocumentSpec;
const items = scene.sceneComposition.fragments.main.instances;
const at = (id: string) => items.find(item => item.id === id)!;
const CAMERA_Y = 192, INITIAL_X = 320, SHIP_START = at("ship").x, SHIP_BERTH = 720;
const SOUNDS = { bell: 1, horn: 2 } as const;
const sequence = { id: "harbour-dawn", commands: [
  { id: "lighthouse", kind: "dialogue", text: "lighthouse", durationSeconds: 1.2 },
  { id: "to-pier", kind: "camera", target: { x: 640, y: CAMERA_Y }, durationSeconds: 1.4, easing: "easeInOut" },
  { id: "bell", kind: "audio", sound: SOUNDS.bell, volume: .5, durationSeconds: .3 },
  { id: "pier", kind: "dialogue", text: "pier", durationSeconds: 1.2 },
  { id: "to-sea", kind: "camera", target: { x: 960, y: CAMERA_Y }, durationSeconds: 1.4, easing: "easeInOut" },
  { id: "horn", kind: "audio", sound: SOUNDS.horn, volume: .5, durationSeconds: .3 },
  { id: "ship", kind: "dialogue", text: "ship", durationSeconds: 1.2 },
  // The camera follows the steamer in: both move with this step's progress.
  { id: "sail", kind: "camera", target: { x: SHIP_BERTH, y: CAMERA_Y }, durationSeconds: 2.2, easing: "easeInOut" },
  { id: "docked", kind: "dialogue", text: "docked", durationSeconds: 1 },
] } as const satisfies CutsceneSequenceSpec;
const { commands } = sequence;
const SAIL = commands.findIndex(command => command.id === "sail");
const LINES = { lighthouse: text.lighthouse, pier: text.pier, ship: text.ship, docked: text.docked };
/** Two gulls circle over the harbour on their own paths. */
const GULLS = [
  { id: "gull-1", x: at("gull-1").x, y: at("gull-1").y, reach: 150, rate: .55, phase: 0 },
  { id: "gull-2", x: at("gull-2").x, y: at("gull-2").y, reach: 190, rate: .42, phase: 2.4 },
];
type Phase = "idle" | "loading" | "playing" | "completed" | "skipped";

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const player = CutsceneSequencePlayer.create(sequence);
    const audio = new AudioManager();
    owner.own(() => audio.destroy());
    let download: AbortController | undefined;
    let phase: Phase = "idle", reduced = false, cues = 0, last = -Infinity, clock = 0;
    let subtitle = text.start;
    let cameraX = INITIAL_X, shipX = SHIP_START;
    const facing = GULLS.map(() => 1);
    const url = (name: string) => new URL(`examples/cutscene/${name}`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: sceneDocument,
      assets: { textures: Object.fromEntries(["harbour", "ship", "gull", "beam"].map(id => [id, url(`${id}.png`)])) },
      uiParent: host.overlay, ui: siteUi,
      hud: {
        panelId: "subtitles", region: "bottom-left",
        components: () => [{ id: "subtitle", type: "message", text: translate(subtitle) }],
      },
      onFrame({ frame, rendererStats, fps }) {
        const renderer = runtime.rendererBackend;
        if (renderer === "custom") return;
        const seconds = frame.frameTimeMs / 1000;
        if (phase === "playing") {
          const result = player.update(seconds);
          for (const { command } of result.events) {
            if (command.kind === "dialogue") subtitle = LINES[command.text as keyof typeof LINES];
            if (command.kind === "audio" && typeof command.sound === "number" && audio.hasSound(command.sound)) {
              const voice = audio.playSpatial(command.sound, { x: 0, y: 0, z: 0 }, command.volume);
              if (voice?.active) cues++;
            }
          }
          if (result.completed) { phase = "completed"; subtitle = text.end; }
          pose();
        }
        animate(seconds);
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const snapshot = player.snapshot();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.state, value: text[phase] },
            { label: text.time, value: `${snapshot.elapsedSeconds.toFixed(2)} s` },
            { label: text.step, value: `${Math.min(snapshot.commandIndex + 1, commands.length)} / ${commands.length}` },
            { label: text.camera, value: Math.round(view.snapshot().cameraX) },
            { label: text.shipX, value: Math.round(shipX) },
            { label: text.cues, value: cues },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene.");
    const { view } = dataScene;
    const handle = (id: string) => dataScene.result.entityHandles[id]!;
    view.setCamera({ x: INITIAL_X, y: CAMERA_Y });

    /** Puts the camera and the steamer where the sequence's current step and its progress have them. */
    function pose(): void {
      const snapshot = player.snapshot();
      const index = snapshot.completed ? commands.length : snapshot.commandIndex;
      let x = INITIAL_X;
      for (let i = 0; i < index && i < commands.length; i++) {
        const command = commands[i]!;
        if (command.kind === "camera") x = command.target.x;
      }
      let sail = index > SAIL ? 1 : 0;
      const current = commands[index];
      if (current?.kind === "camera") {
        const p = reduced ? 1 : snapshot.commandProgress;
        const eased = current.easing === "easeInOut" ? p * p * (3 - 2 * p) : p;
        x += eased * (current.target.x - x);
        if (index === SAIL) sail = eased;
      }
      if (x !== cameraX) { cameraX = x; view.setCamera({ x, y: CAMERA_Y }); }
      const ship = SHIP_START + sail * (SHIP_BERTH - SHIP_START);
      if (ship !== shipX) {
        shipX = ship;
        engine.setPhysicsBodyPosition(handle("ship"), ship, at("ship").y);
      }
    }
    /** The beam sweeps and the gulls circle; reduced motion holds both (and `holdWings` their wing beat). */
    function animate(seconds: number): void {
      if (reduced) return;
      clock += seconds;
      engine.setPhysicsBodyRotation(handle("beam"), .28 * Math.sin(clock * 1.3));
      GULLS.forEach((gull, index) => {
        const angle = clock * gull.rate + gull.phase;
        engine.setPhysicsBodyPosition(handle(gull.id), gull.x + gull.reach * Math.sin(angle), gull.y + 16 * Math.sin(angle * 2));
        const heading = Math.cos(angle) >= 0 ? 1 : -1;
        if (heading === facing[index]) return;
        facing[index] = heading;
        engine.updateDataSceneSpriteAnimations([{ entity: handle(gull.id), flipX: heading < 0 }]);
      });
    }
    /** Reduced motion also stops the gulls' wing beat, which their sprite animation plays on its own. */
    function holdWings(): void {
      engine.updateDataSceneSpriteAnimations(GULLS.map(gull => ({ entity: handle(gull.id), paused: reduced })));
    }
    function cancelAudio(): void {
      download?.abort();
      download = undefined;
      for (const sound of Object.values(SOUNDS)) audio.evictSound(sound);
    }
    owner.own(() => download?.abort());

    const begin = async () => {
      cancelAudio();
      player.reset();
      cues = 0; subtitle = text.start;
      pose();
      phase = "loading";
      const request = new AbortController();
      download = request;
      try {
        const unlocked = await audio.unlock();
        signal.throwIfAborted();
        request.signal.throwIfAborted();
        if (unlocked) {
          await Promise.all(Object.entries(SOUNDS).map(([name, sound]) => audio.loadSound(sound, url(`${name}.wav`), { signal: request.signal })));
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
        pose();
      },
    });
    const motion = controls.toggle({ label: text.reduced, value: reduced, onChange(value) {
      reduced = resolveAccessibilityOptions({ reducedMotion: value }).reducedMotion;
      holdWings();
      if (phase === "playing") pose();
    } });
    host.showScene(sceneDocument, "ship");
    runtime.start();
    return {
      reset() {
        cancelAudio();
        player.reset();
        phase = "idle"; reduced = false; cues = 0; subtitle = text.start; last = -Infinity;
        holdWings();
        pose();
        transport.set(""); motion.set(false);
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
