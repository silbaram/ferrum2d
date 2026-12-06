import {
  BrowserPlatformHost, createFerrumRuntime,
  UNIFIED_PHYSICS_COLLISION_LAYOUT as HIT, UNIFIED_PHYSICS_STATE_LAYOUT as BODY,
  type PhysicsEntityHandle, type PhysicsImpactFeedbackProfile, type UnifiedPhysicsJointHandle, type UnifiedPhysicsJointOptions,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText, uiText, type LocalizedText } from "../../locale";
import { pinballControls as text } from "./messages";
import scene from "./scene.json";

// Pinball on a small night-harbor table, "Lighthouse Cove". The engine runs the table: the flippers are dynamic bodies
// on revolute joints whose motors swing them between the joint limits, the buoy bumpers and slingshots bounce the ball,
// the lane lamps and the drain are sensors, and impact profiles play the hit sounds. This code keeps the rules: the
// plunger, the bumpers' and slingshots' kick, score, lamps and bonus, three balls, and the game's end.
// Art and sounds: scripts/assets/build-example-pinball.mjs (1×).

const BALLS = 3;
const POINTS = { bumper: 100, sling: 10, lane: 50, bonus: 500 };
const DEFAULTS = { kick: 240, flipSpeed: 18, sound: true };
type Values = typeof DEFAULTS;
/** The plunger's tip at rest, how far it pulls back, and the launch speed from a tap to a full one-second pull. */
const PLUNGER = { x: 446, y: 367, pull: 12, seconds: 1, slow: 560, fast: 1000 };
/** From the tip's center up to the center of the ball resting on it: half the tip (5) and the ball's radius (6). */
const BALL_REST = 11;
/** The bottom of the plunger lane: a slow ball in here waits on the plunger again. */
const LANE = { left: 436, top: 330 };
/** Anything past these lines has left the table, and counts as drained. */
const OUT = { left: 168, right: 472, bottom: 412, top: -40 };
/** The ball's mass in the engine: an impulse of 100 changes its speed by 100, so a kick of N px/s is an impulse of N. */
const BALL_MASS = 1;
/** Bumpers at their centers, and each slingshot's band from its top corner to its bottom corner. */
const BUMPERS: Record<string, { x: number; y: number }> = {};
const SLINGS = { "sling-left": { from: [194, 212], to: [222, 274] }, "sling-right": { from: [422, 212], to: [394, 274] } } as const;
const LANES = ["lane-1", "lane-2", "lane-3"];
const KEYS: Record<string, "left" | "right"> = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
/** Impact profiles: the ball is category 1 in every pair, so each profile names the other body's category. Bumpers and
 * slingshots sound on every hit; flippers and rails only on a real knock, not while the ball rolls along them. */
const SOUNDS = [
  { name: "bell", category: 2, minImpulse: 0, cooldownSeconds: 0.08, particle: 41, volume: 0.6 },
  { name: "snap", category: 16, minImpulse: 0, cooldownSeconds: 0.08, particle: 42, volume: 0.7 },
  { name: "flip", category: 4, minImpulse: 80, cooldownSeconds: 0.12, volume: 0.5 },
  { name: "tick", category: 8, minImpulse: 150, cooldownSeconds: 0.15, volume: 0.25 },
] as const;
const PARTICLES = {
  41: { texture: "bits", uv: { u0: 0.5, v0: 0, u1: 1, v1: 1 }, burstCount: 8, lifetime: [0.2, 0.4], speed: [60, 140], startSize: [7, 9], endSize: [2, 3],
    startColor: [1, 1, 0.85, 1], endColor: [1, 0.6, 0.2, 0], damping: 2 },
  42: { texture: "bits", uv: { u0: 0, v0: 0, u1: 0.5, v1: 1 }, burstCount: 6, lifetime: [0.25, 0.45], speed: [50, 110], startSize: [6, 8], endSize: [2, 3],
    startColor: [0.85, 0.95, 1, 1], endColor: [0.6, 0.85, 1, 0], accelerationY: 300, damping: 1 },
} as const;
for (const item of (scene.sceneComposition.fragments.main.instances as { id: string; x: number; y: number }[])) {
  if (item.id.startsWith("bumper-")) BUMPERS[item.id] = { x: item.x, y: item.y };
}

type Phase = "ready" | "playing" | "over";
type Side = "left" | "right";
type JointSpec = UnifiedPhysicsJointOptions & { bodyA: string; bodyB: string; kind: { motor: { targetVelocity: number } } };
const joints = (scene.physics as unknown as { joints: Record<string, JointSpec> }).joints;
const spec = () => structuredClone(scene) as unknown as SceneAuthoringDocumentSpec;
const degrees = (radians: number) => `${Math.round(radians * 180 / Math.PI)}°`;
const same = (value: string): LocalizedText => ({ ko: value, en: value });

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const url = (file: string) => new URL(`examples/pinball/${file}`, document.baseURI).href;
    let values: Values = { ...DEFAULTS }, phase: Phase = "ready", paused = false, last = 0, ready = false;
    let score = 0, ball = 1, bumperHits = 0, speed = 0, angles = { left: 0, right: 0 };
    /** Seconds the plunger has been held (undefined when not held), and how far its tip is pulled now. */
    let charging: number | undefined, pulled = 0, lastFrame = 0;
    const lit = new Set<string>(), flashes = new Map<string, number>(), held = { left: new Set<string>(), right: new Set<string>() };
    const swinging = { left: false, right: false };
    let handles: Record<string, PhysicsEntityHandle> = {}, names = new Map<string, string>();
    let sounds: Record<string, number> | undefined, audio: "idle" | "loading" | "ready" | "failed" = "idle";

    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      // Collider outlines are asked for here so the Show menu can turn them on and off later.
      dataScene: spec(), physicsDebugLines: { colliders: true },
      assets: { textures: Object.fromEntries(["table", "props", "bits"].map(id => [id, url(`${id}.png`)])) },
      onFrame({ frame, rendererStats, fps }) {
        if (!ready) return;
        const now = performance.now(), seconds = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0;
        lastFrame = now;
        if (!paused) update(frame.physics.fixedSteps, seconds);
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.score, value: score },
            { label: text.ball, value: same(`${Math.min(ball, BALLS)} / ${BALLS}`) },
            { label: text.plunger, value: same(`${Math.round(charge() * 100)}%`) },
            { label: text.leftFlipper, value: same(degrees(angles.left)) },
            { label: text.rightFlipper, value: same(degrees(angles.right)) },
            { label: text.bumperHits, value: bumperHits },
            { label: text.speed, value: Math.round(speed) },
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
    const pair = (...ids: string[]) => new Uint32Array(ids.flatMap(id => [handles[id]!.entityId, handles[id]!.entityGeneration]));
    const charge = () => charging === undefined ? 0 : Math.min(1, charging / PLUNGER.seconds);
    let colliders = false;
    const showColliders = () => engine.setPhysicsDebugLinesEnabled(colliders ? { colliders: true } : false);

    /** After each apply: handles, contact events, one tick per frame, the flippers down, and the impact profiles. */
    function setup(): void {
      handles = dataScene!.result.entityHandles;
      names = new Map(Object.entries(handles).map(([id, handle]) => [`${handle.entityId}:${handle.entityGeneration}`, id]));
      engine.setUnifiedPhysicsCollisionEventsEnabled(true);
      // One tick per frame: the kicks land on the tick after each hit, so the same launch always plays out the same.
      engine.configureFixedTimestep({ enabled: true, stepSeconds: scene.physics.stepSeconds, maxStepsPerUpdate: 1 });
      for (const [id, preset] of Object.entries(PARTICLES)) engine.setParticlePreset(Number(id), preset);
      engine.clearParticles();
      lit.clear(); flashes.clear();
      showColliders();
      swinging.left = swinging.right = false;
      swing("left", false); swing("right", false);
      configureSounds();
    }
    function configureSounds(): void {
      engine.configurePhysicsImpactFeedback(SOUNDS.map((item): PhysicsImpactFeedbackProfile => ({
        categoryBits: item.category, minImpulse: item.minImpulse, cooldownSeconds: item.cooldownSeconds, volume: item.volume,
        ...("particle" in item ? { particlePresetId: item.particle } : {}),
        ...(values.sound && sounds ? { soundId: sounds[item.name] } : {}),
      })));
    }
    /** A flipper's motor turns it up (or back down) until the joint limit stops it. */
    function swing(side: Side, up: boolean): void {
      const name = `${side}-flipper`, joint = dataScene!.result.physicsJoints?.[name];
      if (!joint) return;
      const options = structuredClone(joints[name]!);
      options.kind.motor.targetVelocity = (up ? -1 : 1) * (side === "left" ? 1 : -1) * values.flipSpeed;
      engine.updateUnifiedPhysicsJoint(joint as UnifiedPhysicsJointHandle,
        { ...options, bodyA: handles[options.bodyA]!, bodyB: handles[options.bodyB]! } as unknown as UnifiedPhysicsJointOptions);
    }
    function flip(side: Side, source: string, down: boolean): void {
      if (down) held[side].add(source); else held[side].delete(source);
      const up = held[side].size > 0 && !paused && phase !== "over";
      if (up === swinging[side]) return;
      swinging[side] = up;
      swing(side, up);
    }
    const light = (id: string, clip: number) => engine.updateDataSceneSpriteAnimations([{ entity: handles[id]!, clip }]);

    /** Each frame: the plunger, the contacts of the last tick, the lamps' flashes, and the ball's state. */
    function update(ticks: number, seconds: number): void {
      if (charging !== undefined) charging += seconds;
      const target = charging === undefined ? 0 : charge() * PLUNGER.pull;
      // The tip pulls back with the charge and creeps back up after a launch, slower than the ball leaves.
      const tip = target > pulled ? target : Math.max(target, pulled - 2);
      if (tip !== pulled) {
        pulled = tip;
        engine.setUnifiedPhysicsPoses(pair("plunger"), new Float32Array([PLUNGER.x, PLUNGER.y + pulled, 0, 0, 0, 0, 1]));
      }
      if (ticks > 0) contacts();
      for (const [id, left] of flashes) {
        if (left > 1) flashes.set(id, left - 1);
        else { flashes.delete(id); if (handles[id]) light(id, id.startsWith("lane-") && lit.has(id) ? 1 : 0); }
      }
      const { floats, stride } = engine.queryUnifiedPhysicsBodyStates(pair("ball", "left-flipper", "right-flipper"));
      const x = floats[BODY.position]!, y = floats[BODY.position + 1]!;
      speed = Math.hypot(floats[BODY.linearVelocity]!, floats[BODY.linearVelocity + 1]!);
      // The turn about Z from its quaternion; the same either way the quaternion's sign falls.
      const turn = (row: number) => {
        const z = floats[row * stride + BODY.rotation + 2]!, w = floats[row * stride + BODY.rotation + 3]!;
        return Math.atan2(2 * w * z, w * w - z * z);
      };
      // Up is positive for both flippers.
      angles = { left: -turn(1), right: turn(2) };
      if (phase !== "playing") return;
      if (x < OUT.left || x > OUT.right || y > OUT.bottom || y < OUT.top) drain();
      // A ball that rolls back down the plunger lane waits on the plunger again.
      else if (x > LANE.left && y > LANE.top && speed < 20) {
        phase = "ready";
        showHud();
      }
    }
    /** Contact starts from the last tick: bumpers and slingshots kick and score, lamps light, the drain takes the ball. */
    function contacts(): void {
      const events = engine.drainUnifiedPhysicsCollisionEvents();
      for (let row = 0; row < events.count; row++) {
        const at = row * HIT.stride;
        if (events.words[at + HIT.phase] !== HIT.enter) continue;
        const first = names.get(`${events.words[at + HIT.first + HIT.entity]}:${events.words[at + HIT.first + HIT.entity + 1]}`);
        const second = names.get(`${events.words[at + HIT.second + HIT.entity]}:${events.words[at + HIT.second + HIT.entity + 1]}`);
        const other = first === "ball" ? second : second === "ball" ? first : undefined;
        if (!other || phase !== "playing") continue;
        if (other in BUMPERS) bumper(other);
        else if (other in SLINGS) sling(other as keyof typeof SLINGS);
        else if (LANES.includes(other)) lane(other);
        else if (other === "drain") drain();
      }
    }
    const ballAt = () => {
      const { floats } = engine.queryUnifiedPhysicsBodyStates(pair("ball"));
      return { x: floats[BODY.position]!, y: floats[BODY.position + 1]! };
    };
    /** Pushes the ball away along a direction by the kick speed, as an impulse on the ball. */
    function kick(dx: number, dy: number): void {
      const length = Math.hypot(dx, dy) || 1, push = values.kick * BALL_MASS;
      engine.applyUnifiedPhysicsImpulses(pair("ball"), new Float32Array([dx / length * push, dy / length * push, 0, 0, 0, 0]));
    }
    function bumper(id: string): void {
      const at = ballAt(), center = BUMPERS[id]!;
      kick(at.x - center.x, at.y - center.y);
      bumperHits += 1;
      score += POINTS.bumper;
      light(id, 1); flashes.set(id, 8);
      host.event({ kind: text.events.bumper, detail: `${id} · +${POINTS.bumper}`, tone: "info" });
      showHud();
    }
    function sling(id: keyof typeof SLINGS): void {
      const { from: [x0, y0], to: [x1, y1] } = SLINGS[id], at = ballAt();
      // Only the band kicks: the ball must be on the field's side of the line from corner to corner.
      const nx = y1 - y0, ny = -(x1 - x0), side = id === "sling-left" ? 1 : -1;
      if (((at.x - x0) * nx + (at.y - y0) * ny) * side <= 0) return;
      kick(nx * side, ny * side);
      score += POINTS.sling;
      light(id, 1); flashes.set(id, 6);
      host.event({ kind: text.events.sling, detail: `${id} · +${POINTS.sling}`, tone: "info" });
      showHud();
    }
    function lane(id: string): void {
      if (lit.has(id)) return;
      lit.add(id);
      score += POINTS.lane;
      light(id, 1);
      host.event({ kind: text.events.lane, detail: `${id} · +${POINTS.lane}`, tone: "info" });
      if (lit.size === LANES.length) {
        score += POINTS.bonus;
        host.event({ kind: text.events.bonus, detail: `${LANES.join(" ")} · +${POINTS.bonus}`, tone: "enter" });
        // The lamps stay lit for a moment, then go out together for the next round.
        lit.clear();
        for (const lamp of LANES) flashes.set(lamp, 30);
      }
      showHud();
    }
    /** The ball is lost: the next one waits on the plunger, or the game ends after the third. */
    function drain(): void {
      host.event({ kind: text.events.drain, detail: `ball ${ball} / ${BALLS}`, tone: "exit" });
      if (ball >= BALLS) {
        phase = "over";
        ball = BALLS + 1;
        // The flippers drop and stay down until a new game.
        flip("left", "*", false); flip("right", "*", false);
        host.event({ kind: text.events.over, detail: `${score}`, tone: "exit" });
      } else {
        ball += 1;
        phase = "ready";
      }
      engine.setUnifiedPhysicsPoses(pair("ball"), new Float32Array([PLUNGER.x, PLUNGER.y - BALL_REST, 0, 0, 0, 0, 1]));
      engine.setUnifiedPhysicsVelocities(pair("ball"), new Float32Array(6));
      showHud();
    }
    /** Space or a press starts pulling the plunger while the ball waits on it. */
    function pull(): void {
      if (paused || phase !== "ready" || charging !== undefined) return;
      wakeAudio();
      charging = 0;
    }
    function launch(): void {
      if (charging === undefined) return;
      const power = charge();
      charging = undefined;
      if (paused || phase !== "ready") return;
      const velocity = PLUNGER.slow + (PLUNGER.fast - PLUNGER.slow) * power;
      // The ball leaves from exactly on top of the tip, however it settled there, so a full pull always flies the same.
      engine.setUnifiedPhysicsPoses(pair("ball"), new Float32Array([PLUNGER.x, PLUNGER.y + pulled - BALL_REST, 0, 0, 0, 0, 1]));
      engine.setUnifiedPhysicsVelocities(pair("ball"), new Float32Array([0, -velocity, 0, 0, 0, 0]));
      phase = "playing";
      host.event({ kind: text.events.launch, detail: `ball ${ball} · ${Math.round(power * 100)}% · ${Math.round(velocity)}`, tone: "info" });
      showHud();
    }
    /** The first key or press is the gesture that lets the page play sound. */
    function wakeAudio(): void {
      if (!values.sound || audio !== "idle") return;
      const assets = runtime.assetHost;
      if (!(assets instanceof BrowserPlatformHost)) { audio = "failed"; return; }
      audio = "loading";
      const unlocked = assets.unlockAudio();
      void (async () => {
        try {
          if (!await unlocked) throw new Error("Audio stayed locked.");
          await assets.loadAssets({ sounds: Object.fromEntries(SOUNDS.map(item => [item.name, url(`${item.name}.wav`)])) }, undefined, { signal });
          signal.throwIfAborted();
          sounds = Object.fromEntries(SOUNDS.map(item => [item.name, assets.soundId(item.name)]));
          audio = "ready";
          configureSounds();
        } catch {
          if (!signal.aborted) audio = "failed";
        }
      })();
    }

    // Score, balls left and the start, pause and end messages sit on the night sky beside the table.
    const scoreValue = el("b", undefined, "0");
    const scoreBox = el("span", "game-score"); scoreBox.append(uiText(text.score), " ", scoreValue);
    const ballsBox = el("span", "game-lives");
    const ballMarks = Array.from({ length: BALLS }, () => el("i", "game-life"));
    ballsBox.append(...ballMarks);
    const banner = el("div", "game-banner"); const bannerText = uiText(text.messages.ready); banner.append(bannerText);
    overlay.append(scoreBox, ballsBox, banner);
    function showHud(): void {
      scoreValue.textContent = String(score);
      ballMarks.forEach((mark, index) => mark.toggleAttribute("data-lost", index < ball - 1));
      const message = paused ? text.messages.paused : phase === "playing" ? undefined : text.messages[phase];
      banner.hidden = !message;
      if (message) setUiText(bannerText, message);
    }
    const place = () => {
      if (canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
      const at = (box: HTMLElement, x: number, y: number) => {
        const point = view.worldToScreen({ x, y });
        box.style.left = `${point.x}px`; box.style.top = `${point.y}px`;
      };
      at(scoreBox, 24, 28); at(ballsBox, 616, 28); at(banner, 308, 250);
    };
    const resize = new ResizeObserver(place);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());

    // Input: ←/→ or A/D hold the flippers and Space pulls the plunger; on a touch screen, press the left or right half
    // of the table to flip, or anywhere to pull while the ball waits on the plunger.
    const typing = (node: EventTarget | null) => node instanceof Element && node !== canvas
      && node.closest("input, select, textarea, button, [role=separator], [role=tab], [role=menu], [role=menuitemcheckbox]") !== null;
    addEventListener("keydown", event => {
      if (event.metaKey || event.ctrlKey || event.altKey || typing(event.target)) return;
      if (event.code === "Space") {
        event.preventDefault();
        if (event.repeat) return;
        if (phase === "over") newGame(); else pull();
      } else if (event.code in KEYS) {
        event.preventDefault();
        wakeAudio();
        flip(KEYS[event.code]!, event.code, true);
      }
    }, { signal });
    addEventListener("keyup", event => {
      if (event.code === "Space") launch();
      else if (event.code in KEYS) flip(KEYS[event.code]!, event.code, false);
    }, { signal });
    const letGo = () => { charging = undefined; for (const side of ["left", "right"] as const) { held[side].clear(); flip(side, "*", false); } };
    addEventListener("blur", letGo, { signal });
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight A D Space");
    const pressing = new Map<number, Side | "plunger">();
    canvas.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(event.pointerId);
      event.preventDefault();
      if (phase === "over") { newGame(); return; }
      if (phase === "ready") { pressing.set(event.pointerId, "plunger"); pull(); return; }
      const side: Side = view.pointerToWorld({ x: event.clientX, y: event.clientY }).x < 308 ? "left" : "right";
      pressing.set(event.pointerId, side);
      flip(side, `pointer-${event.pointerId}`, true);
    }, { signal });
    const release = (event: PointerEvent) => {
      const what = pressing.get(event.pointerId);
      pressing.delete(event.pointerId);
      if (what === "plunger") launch();
      else if (what) flip(what, `pointer-${event.pointerId}`, false);
    };
    canvas.addEventListener("pointerup", release, { signal });
    canvas.addEventListener("pointercancel", release, { signal });

    // A new game applies the document again: the ball on the plunger, the lamps off, the score at zero.
    let queued = 0;
    function newGame(): void {
      letGo();
      pressing.clear();
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = spec();
        dataScene!.reapply(document);
        if (paused) dataScene!.pause();
        setup();
        phase = "ready"; score = 0; ball = 1; bumperHits = 0; pulled = 0;
        place(); showHud();
        host.showScene(document, "ball");
      });
    }
    owner.own(() => cancelAnimationFrame(queued));

    const kickSlider = controls.slider({ label: text.kick, min: 0, max: 480, step: 20, value: DEFAULTS.kick,
      onInput: value => { values = { ...values, kick: value }; } });
    const flipSlider = controls.slider({ label: text.flipSpeed, min: 8, max: 30, step: 1, value: DEFAULTS.flipSpeed,
      onInput: value => {
        values = { ...values, flipSpeed: value };
        for (const side of ["left", "right"] as const) swing(side, swinging[side]);
      } });
    const soundToggle = controls.toggle({ label: text.sound, value: DEFAULTS.sound,
      onChange: value => { values = { ...values, sound: value }; if (value) wakeAudio(); configureSounds(); } });
    controls.hint(text.hint);
    const resetDisplay = () => {
      colliders = false;
      showColliders();
      host.display([{ label: text.colliders, value: false, onChange: value => { colliders = value; showColliders(); } }]);
    };
    resetDisplay();

    setup();
    place(); showHud();
    host.showScene(spec(), "ball");
    ready = true;
    runtime.start();

    return {
      reset() {
        values = { ...DEFAULTS };
        kickSlider.set(DEFAULTS.kick); flipSlider.set(DEFAULTS.flipSpeed); soundToggle.set(DEFAULTS.sound);
        resetDisplay();
        newGame();
      },
      setPaused(next) {
        paused = next;
        letGo();
        if (next) dataScene.pause(); else dataScene.resume();
        showHud();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
