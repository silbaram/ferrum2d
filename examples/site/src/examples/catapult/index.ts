import {
  createFerrumRuntime, UNIFIED_PHYSICS_JOINT_LAYOUT as JOINT, UNIFIED_PHYSICS_STATE_LAYOUT as BODY,
  type PhysicsEntityHandle, type UnifiedPhysicsCollider, type UnifiedPhysicsJointHandle,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText, uiText, type LocalizedText } from "../../locale";
import { catapultControls as text } from "./messages";
import scene from "./scene.json";

// A siege training yard at dusk: pull the catapult's stone back and let go to throw it at a timber tower. The tower is
// stacked posts and planks that start asleep and wake when something hits them. A clay pot breaks on a hard enough hit
// (the contact impulse the engine reports), when it tips over, or when it falls to the ground, and the two lanterns hang
// on joints that snap past their break force. Break all three pots with four stones.
// Art: scripts/assets/build-example-catapult.mjs (2×).

const STONES = 4;
const POINTS = { pot: 100, lantern: 50, spare: 200 };
/** Where the stone waits between the prongs, the prong tips, and the farthest it can be pulled. */
const REST = { x: 100, y: 248 };
const PRONGS = [{ x: 86, y: 242 }, { x: 114, y: 242 }];
const MAX_PULL = 90;
const LOWEST = 332;
const GRAVITY = scene.physics.gravity[1]!;
const STEP = scene.physics.stepSeconds;
const KINDS = ["normal", "heavy"] as const;
type Kind = typeof KINDS[number];
const DENSITY: Record<Kind, number> = { normal: 0.008, heavy: 0.016 };
const DEFAULTS = { power: 9, kind: "normal" as Kind };
/** A pot breaks on a contact impulse of at least this much, past this tilt, or once it lies on the ground. */
const POT_BREAK = 600;
const POT_TIP = 1.1;
const GROUND_Y = 326;
/** A stone is spent once it has been slower than this for SETTLE_TICKS, after FLIGHT_TICKS, or out of the yard. After
 * the last stone, the tower has ENDING_TICKS more to fall before the round ends. */
const SETTLE_SPEED = 20, SETTLE_TICKS = 30, FLIGHT_TICKS = 4 * 60, ENDING_TICKS = 90;
const OUT = { left: -80, right: 700, bottom: 420 };
const SHARDS = 51, SPARKS = 52, DUST = 53;
const PARTICLES = {
  [SHARDS]: { texture: "props", uv: { u0: 11 / 32, v0: 11 / 16, u1: 14 / 32, v1: 14 / 16 }, burstCount: 14, lifetime: [0.4, 0.8], speed: [80, 220],
    startSize: [5, 7], endSize: [3, 4], startColor: [1, 1, 1, 1], endColor: [1, 1, 1, 0], accelerationY: 700, damping: 0.5 },
  [SPARKS]: { texture: "props", uv: { u0: 15 / 32, v0: 11 / 16, u1: 18 / 32, v1: 14 / 16 }, burstCount: 10, lifetime: [0.3, 0.6], speed: [40, 120],
    startSize: [4, 6], endSize: [1, 2], startColor: [1, 1, 0.8, 1], endColor: [1, 0.5, 0.2, 0], damping: 2 },
  [DUST]: { texture: "props", uv: { u0: 19 / 32, v0: 11 / 16, u1: 22 / 32, v1: 14 / 16 }, burstCount: 8, lifetime: [0.3, 0.6], speed: [30, 90],
    startSize: [6, 9], endSize: [10, 14], startColor: [1, 1, 1, 0.7], endColor: [1, 1, 1, 0], accelerationY: -40, damping: 2 },
} as const;
const instances = scene.sceneComposition.fragments.main.instances as { id: string }[];
const ids = (prefix: string) => instances.filter(item => item.id.startsWith(prefix)).map(item => item.id);
const POTS = ids("pot-"), LANTERNS = ids("lantern-"), STONE_IDS = ids("stone-");
const TOWER = [...ids("post-"), ...ids("plank-"), ...POTS, ...LANTERNS];
const STONE: UnifiedPhysicsCollider = { shape: { type: "sphere", radius: 10 }, friction: 0.6, restitution: 0.1, category: 1 };
const SETTINGS = { kind: "dynamic", linearDamping: 0, angularDamping: 0, canSleep: true, ccd: true, lockRotation: false } as const;
/** A ball keeps rolling on flat ground, so a stone's spin is damped: it stops soon after landing. Spin does not change
 * a flight's path, so the dotted path still holds. */
const STONE_SETTINGS = { ...SETTINGS, angularDamping: 4 } as const;

type Phase = "aim" | "flying" | "won" | "over";
type Point = { x: number; y: number };
const same = (value: string): LocalizedText => ({ ko: value, en: value });

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const url = (file: string) => new URL(`examples/catapult/${file}`, document.baseURI).href;
    let values = { ...DEFAULTS }, phase: Phase = "aim", paused = false, last = 0, ready = false;
    let handles: Record<string, PhysicsEntityHandle> = {}, names = new Map<string, string>();
    let jointNames = new Map<string, string>();
    /** The stone in the catapult or in flight, by its index, and how many have been thrown; how far it is pulled. */
    let shot = 0, thrown = 0, pull: Point = { x: 0, y: 0 }, dragging: number | undefined;
    let flight = { ticks: 0, still: 0 }, ending = 0;
    let score = 0, peak = 0, asleep = 0;
    let brokenPots = new Set<string>(), cutLanterns = new Set<string>();
    let showPath = true, showSleep = true, sleepPending = true;

    const sheet = document.createElement("canvas");
    Object.assign(sheet.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    sheet.className = "catapult-marks";
    sheet.setAttribute("aria-hidden", "true");
    overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the sling.");
    const pen = context;

    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: structuredClone(scene) as unknown as SceneAuthoringDocumentSpec, physicsDebugLines: { colliders: true },
      assets: { textures: Object.fromEntries(["yard", "tower", "props"].map(id => [id, url(`${id}.png`)])) },
      onFrame({ frame, rendererStats, fps }) {
        if (!ready) return;
        if (!paused) update(frame.physics.fixedSteps);
        draw();
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.score, value: score },
            { label: text.catapult, value: text.phases[phase] },
            { label: text.stones, value: same(`${stonesLeft()} / ${STONES}`) },
            { label: text.pots, value: same(`${brokenPots.size} / ${POTS.length}`) },
            { label: text.lanterns, value: same(`${cutLanterns.size} / ${LANTERNS.length}`) },
            { label: text.asleep, value: asleep },
            { label: text.peak, value: Math.round(peak) },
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
    const pair = (...list: string[]) => new Uint32Array(list.flatMap(id => [handles[id]!.entityId, handles[id]!.entityGeneration]));
    const colliderOf = (id: string) => engine.queryUnifiedPhysicsColliders(handles[id]!)[0]!;
    const stoneId = () => STONE_IDS[Math.min(shot, STONES - 1)]!;
    /** Stones not thrown yet, counting the one in the catapult. */
    const stonesLeft = () => STONES - thrown;
    let colliders = false;
    const showColliders = () => engine.setPhysicsDebugLinesEnabled(colliders ? { colliders: true } : false);
    for (const [id, preset] of Object.entries(PARTICLES)) engine.setParticlePreset(Number(id), preset);

    /** After each apply: handles, the tower asleep after the first tick, one tick per frame for the impacts, joint
     * events, and the first stone in the catapult. */
    function setup(): void {
      handles = dataScene!.result.entityHandles;
      names = new Map(Object.entries(handles).map(([id, handle]) => [`${handle.entityId}:${handle.entityGeneration}`, id]));
      const joints = dataScene!.result.physicsJoints as Record<string, UnifiedPhysicsJointHandle>;
      jointNames = new Map(Object.entries(joints).map(([name, joint]) => [`${joint.slot}:${joint.generation}`, name]));
      // The tower is put to sleep after the first tick: that tick finds every resting contact as a new one, and a new
      // contact wakes both of its bodies, so a sleep set before it would not last.
      sleepPending = true;
      // Contact impacts hold only the last tick, so one tick per frame reads every hit.
      engine.configureFixedTimestep({ enabled: true, stepSeconds: STEP, maxStepsPerUpdate: 1 });
      engine.configurePhysicsContactImpacts({ minApproachSpeed: 1 });
      engine.setUnifiedPhysicsJointEventsEnabled(true);
      engine.drainUnifiedPhysicsJointEvents();
      engine.clearParticles();
      showColliders();
      phase = "aim"; shot = 0; thrown = 0; score = 0; peak = 0; pull = { x: 0, y: 0 }; dragging = undefined; ending = 0;
      brokenPots = new Set(); cutLanterns = new Set();
      STONE_IDS.forEach((id, index) => {
        engine.updateUnifiedPhysicsCollider(handles[id]!, colliderOf(id), { ...STONE, density: DENSITY[values.kind] });
        park(id, index);
      });
      load();
    }
    function park(id: string, index: number): void {
      engine.setUnifiedPhysicsBodyOptions(handles[id]!, { ...STONE_SETTINGS, gravityScale: 1, enabled: false });
      engine.setUnifiedPhysicsPoses(pair(id), new Float32Array([-60 - index * 30, -60, 0, 0, 0, 0, 1]));
    }
    /** The next stone waits between the prongs, held still without gravity until it is thrown. */
    function load(): void {
      const id = stoneId();
      engine.setUnifiedPhysicsBodyOptions(handles[id]!, { ...STONE_SETTINGS, gravityScale: 0, enabled: true });
      hold();
      phase = "aim";
      showHud();
    }
    function hold(): void {
      engine.setUnifiedPhysicsPoses(pair(stoneId()), new Float32Array([REST.x + pull.x, REST.y + pull.y, 0, 0, 0, 0, 1]));
      engine.setUnifiedPhysicsVelocities(pair(stoneId()), new Float32Array(6));
    }
    const launchVelocity = (): Point => ({ x: -pull.x * values.power, y: -pull.y * values.power });
    function aim(to: Point): void {
      const dx = to.x - REST.x, dy = to.y - REST.y, length = Math.hypot(dx, dy), scale = length > MAX_PULL ? MAX_PULL / length : 1;
      // The stone stays above the ground however far down it is pulled.
      pull = { x: dx * scale, y: Math.min(dy * scale, LOWEST - REST.y) };
      hold();
    }
    function fire(): void {
      if (phase !== "aim" || paused) return;
      if (Math.hypot(pull.x, pull.y) < 10) { pull = { x: 0, y: 0 }; hold(); return; }
      const id = stoneId(), velocity = launchVelocity();
      engine.setUnifiedPhysicsBodyOptions(handles[id]!, { ...STONE_SETTINGS, gravityScale: 1, enabled: true });
      engine.setUnifiedPhysicsVelocities(pair(id), new Float32Array([velocity.x, velocity.y, 0, 0, 0, 0]));
      const speed = Math.round(Math.hypot(velocity.x, velocity.y)), angle = Math.round(Math.atan2(-velocity.y, velocity.x) * 180 / Math.PI);
      host.event({ kind: text.events.fire, detail: `${id} · ${angle}° · ${speed}`, tone: "info" });
      pull = { x: 0, y: 0 };
      flight = { ticks: 0, still: 0 };
      thrown += 1;
      phase = "flying";
      showHud();
    }

    /** Each frame: hold the loaded stone, read the last tick's hits and snapped joints, and follow the thrown stone. */
    function update(ticks: number): void {
      if (phase === "aim") hold();
      if (ticks > 0) {
        // The first tick's contacts are the tower settling, not hits, so they are not read.
        if (!sleepPending) impacts();
        else {
          sleepPending = false;
          engine.setUnifiedPhysicsSleeping(pair(...TOWER), true);
        }
        snaps();
      }
      const watched = [...TOWER, stoneId()];
      // The query's view is borrowed until the next query, and breaking a pot queries again, so copy it first.
      const state = engine.queryUnifiedPhysicsBodyStates(pair(...watched));
      const floats = state.floats.slice(0, watched.length * state.stride), words = state.words.slice(0, watched.length * state.stride);
      const stride = state.stride, falling: [string, LocalizedText][] = [];
      asleep = 0;
      watched.forEach((id, row) => {
        const at = row * stride;
        if (row < TOWER.length && (words[at + BODY.flags]! & BODY.sleepingFlag) !== 0 && !brokenPots.has(id)) asleep++;
        if (!POTS.includes(id) || brokenPots.has(id)) return;
        const y = floats[at + BODY.position + 1]!, z = floats[at + BODY.rotation + 2]!, w = floats[at + BODY.rotation + 3]!;
        if (y > GROUND_Y) falling.push([id, text.causes.ground]);
        else if (Math.abs(2 * Math.atan2(z, w)) > POT_TIP) falling.push([id, text.causes.tipped]);
      });
      for (const [id, cause] of falling) breakPot(id, cause);
      if (phase !== "flying" || ticks === 0) return;
      if (ending > 0) {
        ending -= ticks;
        if (ending <= 0) over();
        return;
      }
      const at = TOWER.length * stride;
      const x = floats[at + BODY.position]!, y = floats[at + BODY.position + 1]!;
      const speed = Math.hypot(floats[at + BODY.linearVelocity]!, floats[at + BODY.linearVelocity + 1]!);
      flight.ticks += ticks;
      flight.still = speed < SETTLE_SPEED ? flight.still + ticks : 0;
      if (x < OUT.left || x > OUT.right || y > OUT.bottom || flight.still >= SETTLE_TICKS || flight.ticks >= FLIGHT_TICKS) spent();
    }
    /** Hits from the last tick: a contact on a pot at POT_BREAK or more breaks it, and a hard one raises dust. */
    function impacts(): void {
      for (const row of engine.queryPhysicsContactImpacts()) {
        const a = names.get(`${row.aEntityId}:${row.aEntityGeneration}`), b = names.get(`${row.bEntityId}:${row.bEntityGeneration}`);
        if (!a || !b) continue;
        peak = Math.max(peak, row.normalImpulse);
        if (row.normalImpulse >= 1500) engine.spawnParticleBurst(DUST, row.pointX, row.pointY);
        for (const id of [a, b]) {
          if (POTS.includes(id) && row.normalImpulse >= POT_BREAK) breakPot(id, same(String(Math.round(row.normalImpulse))));
        }
      }
    }
    /** A snapped lantern joint arrives as an event with the force that broke it. */
    function snaps(): void {
      const events = engine.drainUnifiedPhysicsJointEvents(), snapped: { lantern: string; force: number }[] = [];
      for (let row = 0; row < events.count; row++) {
        const at = row * events.stride;
        if (events.words[at + JOINT.code]! > JOINT.forceAndTorqueBreak) continue;
        const name = jointNames.get(`${events.words[at + JOINT.joint]}:${events.words[at + JOINT.joint + 1]}`);
        const lantern = name?.replace(/-cord$/, "");
        if (lantern && !cutLanterns.has(lantern)) snapped.push({ lantern, force: events.floats[at + JOINT.force]! });
      }
      // The events' view is borrowed too, so it is read through before the lanterns are looked up.
      for (const { lantern, force } of snapped) {
        cutLanterns.add(lantern);
        // Once the round is over, a cord that still snaps is counted but scores nothing.
        const points = phase === "won" || phase === "over" ? 0 : POINTS.lantern;
        score += points;
        const { floats } = engine.queryUnifiedPhysicsBodyStates(pair(lantern));
        engine.spawnParticleBurst(SPARKS, floats[BODY.position]!, floats[BODY.position + 1]! - 9);
        const detail = `${lantern} · ${Math.round(force)}`;
        host.event({ kind: text.events.snap, detail: points ? `${detail} · +${points}` : detail, tone: "exit" });
        showHud();
      }
    }
    /** A broken pot bursts into shards and leaves the yard. Breaking the last one wins the round. */
    function breakPot(id: string, cause: LocalizedText): void {
      if (brokenPots.has(id) || phase === "won" || phase === "over") return;
      brokenPots.add(id);
      const { floats } = engine.queryUnifiedPhysicsBodyStates(pair(id));
      engine.spawnParticleBurst(SHARDS, floats[BODY.position]!, floats[BODY.position + 1]!);
      engine.setUnifiedPhysicsBodyOptions(handles[id]!, { ...SETTINGS, gravityScale: 1, enabled: false });
      engine.setUnifiedPhysicsPoses(pair(id), new Float32Array([-200 - POTS.indexOf(id) * 40, -200, 0, 0, 0, 0, 1]));
      score += POINTS.pot;
      const detail = (reason: string) => `${id} · ${reason} · +${POINTS.pot}`;
      host.event({ kind: text.events.pot, detail: { ko: detail(cause.ko), en: detail(cause.en) }, tone: "exit" });
      if (brokenPots.size === POTS.length) {
        const spare = stonesLeft();
        score += spare * POINTS.spare;
        phase = "won"; ending = 0;
        host.event({ kind: text.events.won, detail: `${score} · +${spare * POINTS.spare}`, tone: "enter" });
      }
      showHud();
    }
    function over(): void {
      phase = "over";
      host.event({ kind: text.events.over, detail: `${score}`, tone: "exit" });
      showHud();
    }
    /** The thrown stone is done: the next one loads, or the round ends when none are left. */
    function spent(): void {
      if (shot + 1 >= STONES) {
        ending = ENDING_TICKS;
        return;
      }
      shot += 1;
      load();
    }

    /** The sling's bands while a stone waits, the throw's path, and a Z over every sleeping body. */
    function draw(): void {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      if (sheet.width !== canvas.width) sheet.width = canvas.width;
      if (sheet.height !== canvas.height) sheet.height = canvas.height;
      pen.setTransform(sheet.width / width, 0, 0, sheet.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      const snapshot = view.snapshot();
      const screen = (point: Point) => view.worldToScreen(point, snapshot);
      const unit = (screen({ x: 100, y: 0 }).x - screen({ x: 0, y: 0 }).x) / 100;
      if (phase === "aim") {
        const stone = screen({ x: REST.x + pull.x, y: REST.y + pull.y });
        pen.strokeStyle = "#5a3a1c"; pen.lineWidth = 3 * unit; pen.lineCap = "round";
        for (const prong of PRONGS) {
          const tip = screen(prong);
          pen.beginPath(); pen.moveTo(tip.x, tip.y); pen.lineTo(stone.x, stone.y); pen.stroke();
        }
        if (showPath && Math.hypot(pull.x, pull.y) >= 10) {
          const velocity = launchVelocity();
          pen.fillStyle = "rgba(255, 244, 214, 0.85)";
          for (let t = 0.06; t < 2.4; t += 0.06) {
            const x = REST.x + pull.x + velocity.x * t, y = REST.y + pull.y + velocity.y * t + GRAVITY * t * t / 2;
            if (x > 640 || y > 344) break;
            const dot = screen({ x, y });
            pen.beginPath(); pen.arc(dot.x, dot.y, 1.8 * unit, 0, Math.PI * 2); pen.fill();
          }
        }
      }
      if (!showSleep) return;
      const { floats, words, stride } = engine.queryUnifiedPhysicsBodyStates(pair(...TOWER));
      pen.fillStyle = "rgba(190, 220, 255, 0.9)";
      pen.font = `bold ${Math.round(9 * unit)}px sans-serif`;
      TOWER.forEach((id, row) => {
        const at = row * stride;
        if ((words[at + BODY.flags]! & BODY.sleepingFlag) === 0 || brokenPots.has(id)) return;
        const mark = screen({ x: floats[at + BODY.position]! + 4, y: floats[at + BODY.position + 1]! - 4 });
        pen.fillText("z", mark.x, mark.y);
      });
    }

    // Score, stones left and the round's messages sit in the sky above the yard.
    const scoreValue = el("b", undefined, "0");
    const scoreBox = el("span", "game-score"); scoreBox.append(uiText(text.score), " ", scoreValue);
    const stonesBox = el("span", "game-lives");
    const stoneMarks = Array.from({ length: STONES }, () => el("i", "game-life"));
    stonesBox.append(...stoneMarks);
    const banner = el("div", "game-banner"); const bannerText = uiText(text.messages.aim); banner.append(bannerText);
    overlay.append(scoreBox, stonesBox, banner);
    function showHud(): void {
      scoreValue.textContent = String(score);
      stoneMarks.forEach((mark, index) => mark.toggleAttribute("data-lost", index >= stonesLeft()));
      const message = paused ? text.messages.paused : phase === "won" ? text.messages.won : phase === "over" ? text.messages.over
        : phase === "aim" && shot === 0 ? text.messages.aim : undefined;
      banner.hidden = !message;
      if (message) setUiText(bannerText, message);
    }
    const place = () => {
      if (canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
      const at = (box: HTMLElement, x: number, y: number) => {
        const point = view.worldToScreen({ x, y });
        box.style.left = `${point.x}px`; box.style.top = `${point.y}px`;
      };
      at(scoreBox, 24, 28); at(stonesBox, 616, 28); at(banner, 320, 84);
    };
    const resize = new ResizeObserver(place);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());

    // Input: press anywhere and drag back from the catapult, then let go to throw; the arrows aim from the keyboard
    // (← → turn, ↑ ↓ pull) and Space throws. After a round, a press or Space starts the next one.
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight ArrowUp ArrowDown Space");
    canvas.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      event.preventDefault();
      if (phase === "won" || phase === "over") { newGame(); return; }
      if (phase !== "aim" || paused || dragging !== undefined) return;
      canvas.setPointerCapture(event.pointerId);
      dragging = event.pointerId;
      aim(view.pointerToWorld(event));
    }, { signal });
    canvas.addEventListener("pointermove", event => {
      if (event.pointerId !== dragging || phase !== "aim" || paused) return;
      aim(view.pointerToWorld(event));
    }, { signal });
    const letGo = (event: PointerEvent) => {
      if (event.pointerId !== dragging) return;
      dragging = undefined;
      fire();
    };
    canvas.addEventListener("pointerup", letGo, { signal });
    canvas.addEventListener("pointercancel", event => {
      if (event.pointerId !== dragging) return;
      dragging = undefined; pull = { x: 0, y: 0 };
      if (phase === "aim") hold();
    }, { signal });
    canvas.addEventListener("keydown", event => {
      if (event.code === "Space") {
        event.preventDefault();
        if (event.repeat) return;
        if (phase === "won" || phase === "over") newGame(); else fire();
        return;
      }
      if (!event.key.startsWith("Arrow") || phase !== "aim" || paused) return;
      event.preventDefault();
      // Keyboard aim keeps a direction and a length, from a 45° throw at two thirds of the full pull: ↑ ↓ raise and
      // lower the throw by 2°, ← pulls back further and → lets the band in, 4 px at a time.
      let reach = Math.hypot(pull.x, pull.y) || MAX_PULL * 2 / 3;
      let angle = pull.x || pull.y ? Math.atan2(pull.y, pull.x) : Math.PI * 3 / 4;
      if (event.key === "ArrowUp") angle -= Math.PI / 90;
      if (event.key === "ArrowDown") angle += Math.PI / 90;
      if (event.key === "ArrowLeft") reach += 4;
      if (event.key === "ArrowRight") reach -= 4;
      angle = Math.max(Math.PI / 2 + 0.05, Math.min(Math.PI + 0.35, angle));
      reach = Math.max(12, Math.min(MAX_PULL, reach));
      aim({ x: REST.x + Math.cos(angle) * reach, y: REST.y + Math.sin(angle) * reach });
    }, { signal });

    // A new round applies the document again: the tower rebuilt and asleep, four stones, the score at zero.
    let queued = 0;
    function newGame(): void {
      dragging = undefined;
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = structuredClone(scene) as unknown as SceneAuthoringDocumentSpec;
        dataScene!.reapply(document);
        if (paused) dataScene!.pause();
        setup();
        place(); showHud();
        host.showScene(document, "plank-3");
      });
    }
    owner.own(() => cancelAnimationFrame(queued));

    const powerSlider = controls.slider({ label: text.power, min: 6, max: 12, step: 1, value: DEFAULTS.power,
      onInput: value => { values = { ...values, power: value }; } });
    const kindChoice = controls.choice({ label: text.kind, value: DEFAULTS.kind,
      options: KINDS.map(kind => ({ value: kind, text: text.kinds[kind] })),
      onChange: value => {
        values = { ...values, kind: value as Kind };
        // Stones not thrown yet take the new weight; the ones already in the yard keep theirs.
        for (const id of STONE_IDS.slice(thrown)) {
          engine.updateUnifiedPhysicsCollider(handles[id]!, colliderOf(id), { ...STONE, density: DENSITY[values.kind] });
        }
      } });
    controls.hint(text.hint);
    const resetDisplay = () => {
      showPath = true; showSleep = true; colliders = false;
      showColliders();
      host.display([
        { label: text.showPath, value: true, onChange: value => { showPath = value; } },
        { label: text.showSleep, value: true, onChange: value => { showSleep = value; } },
        { label: text.colliders, value: false, onChange: value => { colliders = value; showColliders(); } },
      ]);
    };
    resetDisplay();

    setup();
    place(); showHud();
    host.showScene(scene, "plank-3");
    ready = true;
    runtime.start();

    return {
      reset() {
        values = { ...DEFAULTS };
        powerSlider.set(DEFAULTS.power); kindChoice.set(DEFAULTS.kind);
        resetDisplay();
        newGame();
      },
      setPaused(next) {
        paused = next;
        dragging = undefined;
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
