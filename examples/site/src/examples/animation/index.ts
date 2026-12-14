import { createFerrumRuntime, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText } from "../../locale";
import { animationControls as text } from "./messages";
import scene from "./scene.json";

// Sprite animation in a village square (scripts/assets/build-example-animation.mjs). The windmill, the lanterns, the
// cat, and the kid each have one eight-frame clip. Direction and speed change per entity at runtime with the same
// update call as pause, frame stepping, and the kid's turn, so the scene is never applied again and every entity
// keeps its handle. The chest plays a one-shot clip each way.

const SUBJECTS = ["blades", "lanterns", "cat", "kid"] as const;
type Subject = typeof SUBJECTS[number];
const DIRECTIONS = ["forward", "reverse", "pingpong"] as const;
const FRAMES = 8;
const INSTANCES: Record<Subject, readonly string[]> = { blades: ["blades"], lanterns: ["lantern-a", "lantern-b", "lantern-c"], cat: ["cat"], kid: ["kid"] };
/** The lanterns share a clip and start three frames apart. */
const LANTERN_OFFSETS = [0, 3, 6];
const SHEETS: Record<Subject, { file: string; aspect: number }> = {
  blades: { file: "blades", aspect: 1 }, lanterns: { file: "lantern", aspect: 24 / 28 }, cat: { file: "cat", aspect: 24 / 20 }, kid: { file: "kid", aspect: 16 / 24 },
};
/** Where to tap each thing, in world pixels; the kid's box follows the kid. */
const AREAS: Record<Subject | "chest", { x: number; y: number; w: number; h: number }> = {
  blades: { x: 112, y: 128, w: 128, h: 128 }, lanterns: { x: 304, y: 84, w: 176, h: 96 }, cat: { x: 486, y: 228, w: 56, h: 44 },
  kid: { x: 0, y: 296, w: 40, h: 56 }, chest: { x: 584, y: 330, w: 56, h: 48 },
};
/** Where each label sits: above the thing, in world pixels. */
const LABELS: Record<Subject | "chest", { x: number; y: number }> = {
  blades: { x: 112, y: 52 }, lanterns: { x: 304, y: 30 }, cat: { x: 486, y: 196 }, kid: { x: 0, y: 262 }, chest: { x: 584, y: 296 },
};
const KID = { from: 200, to: 520, speed: 26 };
const STEP_FRAMES = new Set([2, 6]);
type Direction = typeof DIRECTIONS[number];
type State = { direction: Direction; speed: number; paused: boolean };
type Clip = { fps?: number; frameDurationsMs?: number[]; direction?: Direction };
type Prefabs = Record<string, { props: { components: { visual: { animationSet: { initialClip: number; clips: Clip[] } } } } }>;
const prefabName = (subject: Subject) => subject === "lanterns" ? "lantern" : subject;
/** A subject's clip as the scene file authors it: speed 1 and its own direction. */
const baseClip = (subject: Subject) => (scene.sceneComposition.prefabs as unknown as Prefabs)[prefabName(subject)]!.props.components.visual.animationSet.clips[0]!;

const freshStates = () => Object.fromEntries(SUBJECTS.map(subject =>
  [subject, { direction: baseClip(subject).direction ?? "forward", speed: 1, paused: false }])) as Record<Subject, State>;
const sceneDocument = scene as unknown as SceneAuthoringDocumentSpec;

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let states = freshStates(), selected: Subject = "blades", steps = 0, last = -Infinity, time = 0, previous = 0;
    let kidX = 260, kidDirection = 1, chest: "closed" | "opening" | "open" | "closing" = "closed";
    let handles: Record<string, PhysicsEntityHandle> = {};
    const kidHandle = new Uint32Array(2);
    const url = (file: string) => new URL(`examples/animation/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      assets: { textures: Object.fromEntries(["square", "blades", "lantern", "cat", "kid", "chest"].map(name => [name, url(name)])) },
      dataScene: sceneDocument,
      onFrame: ({ frame, rendererStats, fps }) => {
        time = frame.timeSeconds;
        walk(Math.min(0.1, time - previous));
        previous = time;
        for (const event of frame.gameplayEvents) {
          const id = Object.keys(handles).find(key => handles[key]!.entityId === event.actorId && handles[key]!.entityGeneration === event.actorGeneration);
          if (id === "kid" && event.kind === "spriteAnimationFrame" && STEP_FRAMES.has(event.payloadBits)) steps++;
          if (id === "chest" && event.kind === "spriteAnimationCompleted") {
            chest = event.tokenId === 0 ? "open" : "closed";
            host.event({ kind: text.finished, detail: event.tokenId === 0 ? text.opened : text.closed });
          }
        }
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const state = engine.dataSceneSpriteAnimationState(handles[INSTANCES[selected][0]!]!);
        if (!state) return;
        showFrame(state.frame);
        if (!states[selected].paused) frameControl.set(state.frame + 1);
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.selected, value: text[selected] },
            { label: text.direction, value: text[states[selected].direction] },
            { label: text.frame, value: `${state.frame + 1} / ${FRAMES}` },
            { label: text.state, value: state.paused ? text.paused : text.playing },
            { label: text.steps, value: steps },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const { view } = dataScene;

    const update = (updates: Parameters<typeof engine.updateDataSceneSpriteAnimations>[0]) => {
      if (!engine.updateDataSceneSpriteAnimations(updates)) throw new Error("The sprite animation could not be updated.");
    };
    const entitiesOf = (subject: Subject) => INSTANCES[subject].map((id, i) => ({ id, entity: handles[id]!, offset: subject === "lanterns" ? LANTERN_OFFSETS[i]! : 0 }));
    const frameOf = (subject: Subject) => engine.dataSceneSpriteAnimationState(handles[INSTANCES[subject][0]!]!)?.frame ?? 0;
    handles = Object.fromEntries(Object.entries(dataScene.result.entityHandles).map(([id, handle]) => [id, handle!]));
    kidHandle.set([handles.kid!.entityId, handles.kid!.entityGeneration]);
    /** Every subject at its state: the lanterns start apart, the chest waits closed, the kid faces its way. */
    const settle = () => {
      update([
        ...SUBJECTS.flatMap(subject => entitiesOf(subject).map(({ entity, offset }) => ({
          entity, frame: offset, paused: states[subject].paused, speed: states[subject].speed, direction: states[subject].direction,
          ...(subject === "kid" ? { flipX: kidDirection < 0 } : {}),
        }))),
        { entity: handles.chest!, clip: 0, frame: 0, paused: true },
      ]);
      chest = "closed";
    };
    settle();

    // The kid walks while its clip plays and turns around at each edge.
    const kidPose = new Float32Array([kidX, AREAS.kid.y, 0, 0, 0, 0, 1]);
    function walk(dt: number) {
      if (!states.kid.paused) {
        kidX += kidDirection * KID.speed * states.kid.speed * dt;
        if (kidX > KID.to || kidX < KID.from) {
          kidX = Math.min(KID.to, Math.max(KID.from, kidX));
          kidDirection = -kidDirection;
          update([{ entity: handles.kid!, flipX: kidDirection < 0 }]);
        }
      }
      kidPose[0] = kidX;
      engine.setUnifiedPhysicsKinematicTargets(kidHandle, kidPose);
      placeLabel("kid");
    }

    // Labels over each thing, and the frame strip of the selected one.
    const labels = Object.fromEntries((["blades", "lanterns", "cat", "kid", "chest"] as const).map(key => {
      const label = el("span", "anim-label");
      const labelText = document.createTextNode("");
      label.append(labelText);
      label.dataset.subject = key;
      overlay.append(label);
      owner.own(() => label.remove());
      return [key, { label, labelText }];
    })) as Record<Subject | "chest", { label: HTMLSpanElement; labelText: Text }>;
    function placeLabel(key: Subject | "chest") {
      const at = LABELS[key], point = view.worldToScreen({ x: key === "kid" ? kidX : at.x, y: at.y });
      labels[key].label.style.transform = `translate(${Math.round(point.x)}px, ${Math.round(point.y)}px) translate(-50%, -100%)`;
    }
    const timing = (subject: Subject) => {
      const clip = baseClip(subject), speed = states[subject].speed;
      if (clip.fps === undefined) return speed === 1 ? text.durations : { ko: `${text.durations.ko} ×${speed}`, en: `${text.durations.en} ×${speed}` };
      const fps = Math.round(clip.fps * speed * 100) / 100;
      return { ko: `${fps}fps`, en: `${fps} fps` };
    };
    const showLabels = () => {
      for (const subject of SUBJECTS) {
        setUiText(labels[subject].labelText, text.caption(text[subject], text[states[subject].direction], timing(subject), subject === "lanterns" ? text.starts : undefined));
        labels[subject].label.dataset.selected = String(subject === selected);
      }
      setUiText(labels.chest.labelText, text.caption(text.chest, text.once, { ko: "Enter", en: "Enter" }));
      for (const key of Object.keys(labels) as (Subject | "chest")[]) placeLabel(key);
    };
    const strip = el("div", "anim-strip");
    strip.setAttribute("aria-hidden", "true");
    const cells = Array.from({ length: FRAMES }, (_, i) => {
      const cell = el("span", "anim-cell");
      cell.style.backgroundPositionX = `${i / (FRAMES - 1) * 100}%`;
      const note = el("b");
      cell.append(note);
      strip.append(cell);
      return { cell, note };
    });
    overlay.append(strip);
    owner.own(() => strip.remove());
    const showStrip = () => {
      const sheet = SHEETS[selected], clip = baseClip(selected);
      strip.style.setProperty("--aspect", String(sheet.aspect));
      cells.forEach(({ cell, note }, i) => {
        cell.style.backgroundImage = `url("${url(sheet.file)}")`;
        note.textContent = clip.frameDurationsMs ? String(Math.max(1, Math.round(clip.frameDurationsMs[i]! / states[selected].speed))) : String(i + 1);
      });
    };
    const showFrame = (frame: number) => cells.forEach(({ cell }, i) => { cell.dataset.current = String(i === frame); });
    const resize = new ResizeObserver(showLabels);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());
    const resetDisplay = () => {
      strip.hidden = false;
      for (const { label } of Object.values(labels)) label.hidden = false;
      host.display([
        { label: text.strip, value: true, onChange: show => { strip.hidden = !show; } },
        { label: text.labels, value: true, onChange: show => { for (const { label } of Object.values(labels)) label.hidden = !show; } },
      ]);
    };
    resetDisplay();

    // Controls act on the selected thing.
    const select = (subject: Subject) => {
      selected = subject;
      selectControl.set(subject);
      direction.set(states[subject].direction);
      speed.set(states[subject].speed);
      pause.set(states[subject].paused);
      frameControl.set(frameOf(subject) + 1);
      showStrip(); showFrame(frameOf(subject)); showLabels();
      last = -Infinity;
    };
    const setDirection = (value: Direction) => {
      states[selected] = { ...states[selected], direction: value };
      // Direction changes for these entities only and keeps the frame on screen; other users of the clip keep theirs.
      update(entitiesOf(selected).map(({ entity }) => ({ entity, direction: value })));
      showLabels(); last = -Infinity;
    };
    const setPaused = (paused: boolean) => {
      states[selected] = { ...states[selected], paused };
      pause.set(paused);
      update(entitiesOf(selected).map(({ entity }) => ({ entity, paused })));
      last = -Infinity;
    };
    const goToFrame = (frame: number) => {
      states[selected] = { ...states[selected], paused: true };
      pause.set(true);
      update(entitiesOf(selected).map(({ entity, offset }) => ({ entity, frame: (frame + offset) % FRAMES, paused: true })));
      frameControl.set(frame + 1); showFrame(frame);
      last = -Infinity;
    };
    const setSpeed = (value: number) => {
      states[selected] = { ...states[selected], speed: value };
      // A playback rate per entity: the clip's own fps or frame times stay as authored, and frame and pause carry on.
      update(entitiesOf(selected).map(({ entity }) => ({ entity, speed: value })));
      showStrip(); showLabels();
      last = -Infinity;
    };
    const toggleChest = () => {
      if (chest === "closed") { chest = "opening"; update([{ entity: handles.chest!, clip: 0, restart: true, paused: false }]); }
      else if (chest === "open") { chest = "closing"; update([{ entity: handles.chest!, clip: 1, restart: true, paused: false }]); }
    };

    const selectControl = controls.choice({ label: text.select, value: selected,
      options: SUBJECTS.map(value => ({ value, text: text[value] })), onChange: value => select(value as Subject) });
    const direction = controls.choice({ label: text.direction, value: states[selected].direction,
      options: DIRECTIONS.map(value => ({ value, text: text[value] })), onChange: value => setDirection(value as Direction) });
    const speed = controls.slider({ label: text.speed, min: 0.25, max: 3, step: 0.25, unit: "×", value: 1, onInput: setSpeed });
    const pause = controls.toggle({ label: text.pause, value: false, onChange: setPaused });
    const frameControl = controls.slider({ label: text.frame, min: 1, max: FRAMES, step: 1, value: 1, onInput: value => goToFrame(value - 1) });
    controls.hint(text.hint);

    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "Enter Space ArrowLeft ArrowRight");
    const inside = (area: { x: number; y: number; w: number; h: number }, x: number, y: number) => Math.abs(x - area.x) <= area.w / 2 && Math.abs(y - area.y) <= area.h / 2;
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      const { x, y } = view.pointerToWorld({ x: event.clientX, y: event.clientY });
      if (inside(AREAS.chest, x, y)) { toggleChest(); return; }
      const hit = SUBJECTS.find(subject => inside(subject === "kid" ? { ...AREAS.kid, x: kidX } : AREAS[subject], x, y));
      if (hit) select(hit);
    }, { signal });
    canvas.addEventListener("keydown", event => {
      if (event.key === "Enter") { event.preventDefault(); if (!event.repeat) toggleChest(); }
      else if (event.key === " ") { event.preventDefault(); if (!event.repeat) setPaused(!states[selected].paused); }
      else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        goToFrame((frameOf(selected) + (event.key === "ArrowRight" ? 1 : -1) + FRAMES) % FRAMES);
      }
    }, { signal });

    select("blades");
    host.showScene(sceneDocument, "blades");
    runtime.start();
    return {
      reset() {
        states = freshStates(); steps = 0; kidX = 260; kidDirection = 1;
        settle();
        resetDisplay();
        select("blades");
        host.showScene(sceneDocument, "blades");
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
