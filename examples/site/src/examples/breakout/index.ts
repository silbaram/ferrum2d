import {
  createFerrumRuntime, type CollisionEventView, type PhysicsEntityHandle,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText, uiText, type LocalizedText } from "../../locale";
import { breakoutControls as text } from "./messages";
import scene from "./scene.json";

// Breakout: the first game demo. The engine moves and bounces the ball, stops the paddle at the walls and
// reports contacts; this code keeps the rules: bricks that take several hits, steel that never breaks, capsules
// that fall from some bricks (a wide paddle, two more balls, a slow ball), score, lives, the paddle's bounce
// angle, winning and losing. A Data Scene cannot add bodies while it runs, so the wide paddle, the extra balls and
// the capsules wait outside the field and are moved in when needed.
// Art: scripts/assets/build-example-breakout.mjs (1×).

const WORLD = { width: 640, height: 384 };
const FIRST = { speed: 300, paddle: "normal", rows: 5 };
type Values = typeof FIRST;
const PADDLE = { y: 344, speed: 560, widths: { narrow: 56, normal: 80, wide: 112 } as Record<string, number>, big: 144 };
/** The field's inner edges, between the side walls. */
const FIELD = { left: 32, right: 608 };
const BALL_RADIUS = 6;
const LIVES = 3;
const BRICK_BURST = 1;
/** Points for a brick by row, top row first, and the hits it takes. */
const POINTS = [50, 40, 30, 20, 10];
const HITS = [3, 2, 1, 1, 1];
/** Brick clips: 0 whole, 1 cracked, 2 badly broken (one hit left). */
const crackClip = (left: number) => left === 1 ? 2 : 1;
/** The steepest paddle bounce from straight up, and the flattest the ball may fly. */
const MAX_BOUNCE = 60 * Math.PI / 180, MIN_RISE = 0.35;

type Phase = "ready" | "playing" | "won" | "lost";
type Capsule = "wide" | "multi" | "slow";
/** Bricks that drop a capsule when they break. Each kind has one capsule, so a brick drops none while its kind falls. */
const DROPS: Record<string, Capsule> = {
  brick_4_5: "wide", brick_3_2: "multi", brick_2_5: "slow", brick_1_8: "multi", brick_3_7: "wide", brick_0_3: "slow",
};
const CAPSULE = { speed: 110, halfWidth: 10, halfHeight: 6 };
/** How long a wide paddle and a slow ball last, in seconds, and how slow the ball goes. */
const LASTS = { wide: 10, slow: 8 }, SLOW = 0.6;
const BALLS = ["ball", "ball_2", "ball_3"];
/** Where the spare bodies wait, outside the field. */
const PARKED: Record<string, { x: number; y: number }> = {
  ball: { x: -360, y: -400 }, ball_2: { x: -400, y: -400 }, ball_3: { x: -440, y: -400 },
  paddle: { x: -560, y: 344 }, paddle_big: { x: -400, y: 344 },
  capsule_wide: { x: -400, y: -480 }, capsule_multi: { x: -440, y: -480 }, capsule_slow: { x: -480, y: -480 },
};

/** The part of the scene document this example edits. */
interface Instance {
  id: string;
  x: number;
  y: number;
  props: { components: { visual: { width: number }; collider: { halfWidth?: number } } };
}
interface SceneDocument { sceneComposition: { fragments: { main: { instances: Instance[] } } } }

/** A new game with these settings: the paddle's width and how many rows of bricks. */
function documentFor(values: Values): SceneDocument {
  const document = structuredClone(scene) as unknown as SceneDocument;
  const fragment = document.sceneComposition.fragments.main;
  fragment.instances = fragment.instances.filter(instance => !/^(brick|steel)_/.test(instance.id) || row(instance.id) < values.rows);
  const paddle = fragment.instances.find(instance => instance.id === "paddle")!;
  const width = PADDLE.widths[values.paddle]!;
  paddle.props.components.visual.width = width;
  paddle.props.components.collider.halfWidth = width / 2;
  return document;
}
const spec = (document: SceneDocument) => document as unknown as SceneAuthoringDocumentSpec;
const row = (id: string) => Number(id.split("_")[1]);

const KEYS: Record<string, number> = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    const clearColor: [number, number, number, number] = [0.027, 0.039, 0.059, 1];
    const url = (file: string) => new URL(`examples/breakout/${file}`, document.baseURI).href;
    let values: Values = { ...FIRST }, phase: Phase = "ready", paused = false;
    let score = 0, lives = LIVES, last = 0, ready = false;
    let bricks = new Set<string>();
    /** Hits each brick still takes, the balls in play, the capsules falling and the seconds left on each effect. */
    const hits = new Map<string, number>(), inPlay = new Set<string>(["ball"]), falling = new Set<Capsule>();
    const effects = { wide: 0, slow: 0 };
    let paddleName = "paddle", extraOnLaunch = false, lastStep = 0;
    const paddleWidth = () => paddleName === "paddle_big" ? PADDLE.big : PADDLE.widths[values.paddle]!;
    const ballSpeed = () => values.speed * (effects.slow > 0 ? SLOW : 1);
    const effectList = (): LocalizedText => {
      const active = (["wide", "slow"] as const).filter(key => effects[key] > 0);
      return active.length ? {
        ko: active.map(key => `${text.effectNames[key].ko} ${Math.ceil(effects[key])}초`).join(" + "),
        en: active.map(key => `${text.effectNames[key].en} ${Math.ceil(effects[key])}s`).join(" + "),
      } : text.none;
    };
    let handles: Record<string, PhysicsEntityHandle> = {};
    let names = new Map<string, string>();
    const nameOf = (id: number, generation: number) => names.get(`${id}:${generation}`);

    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true,
      webgl2: { clearColor }, webgpu: { clearColor },
      assets: { textures: Object.fromEntries(["field", "wall", "bricks", "steel", "powerups", "paddle", "ball", "miss", "spark"].map(name => [name, url(`${name}.png`)])) },
      dataScene: spec(documentFor(values)), autostart: false,
      engine: { includeCollisionEvents: true, fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      physicsDebugLines: { colliders: true },
      onFrame: ({ frame, rendererStats, fps }) => {
        if (!ready) return;
        for (const event of frame.collisionEvents) collide(event);
        if (!paused) update();
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const resources = runtime.renderer.resourceStats?.();
        const list = effectList();
        effectsBox.hidden = list === text.none;
        setUiText(effectsText, list);
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.score, value: score }, { label: text.lives, value: lives }, { label: text.bricks, value: bricks.size },
            { label: text.balls, value: inPlay.size }, { label: text.effects, value: list },
            { label: text.particles, value: engine.particleCount() },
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

    const debug = { colliders: false, contacts: false };
    const showDebug = () => engine.setPhysicsDebugLinesEnabled(debug.colliders || debug.contacts ? { ...debug } : false);
    const physicsSetup = () => {
      handles = dataScene.result.entityHandles;
      names = new Map(Object.entries(handles).map(([name, handle]) => [`${handle.entityId}:${handle.entityGeneration}`, name]));
      bricks = new Set(Object.keys(handles).filter(name => name.startsWith("brick_")));
      hits.clear();
      for (const name of bricks) hits.set(name, HITS[row(name)] ?? 1);
      inPlay.clear(); inPlay.add("ball"); falling.clear();
      effects.wide = effects.slow = 0;
      paddleName = "paddle"; extraOnLaunch = false; lastStep = 0;
      engine.configureAutoRigidBodyStep({ gravityX: 0, gravityY: 0, continuous: true });
      engine.clearParticles();
      engine.setParticlePreset(BRICK_BURST, {
        texture: "spark", burstCount: 12, lifetime: [0.22, 0.38], speed: [55, 135],
        startSize: [4, 8], endSize: [1, 2], startColor: [1, 0.86, 0.55, 1], endColor: [0.95, 0.38, 0.11, 0],
        accelerationY: 110, damping: 1.2,
      });
      showDebug();
    };
    physicsSetup();

    // Score, lives and the start, pause and end messages are drawn over the picture by this page.
    const scoreValue = el("b", undefined, "0");
    const scoreBox = el("span", "game-score"); scoreBox.append(uiText(text.score), " ", scoreValue);
    const livesBox = el("span", "game-lives");
    const lifeMarks = Array.from({ length: LIVES }, () => el("i", "game-life"));
    livesBox.append(...lifeMarks);
    const banner = el("div", "game-banner"); const bannerText = uiText(text.messages.ready); banner.append(bannerText);
    const effectsBox = el("span", "game-score"); const effectsText = uiText(text.none); effectsBox.append(effectsText);
    effectsBox.hidden = true;
    overlay.append(scoreBox, effectsBox, livesBox, banner);
    const showHud = () => {
      scoreValue.textContent = String(score);
      lifeMarks.forEach((mark, index) => mark.toggleAttribute("data-lost", index >= lives));
      const message: LocalizedText | undefined = paused ? text.messages.paused : phase === "playing" ? undefined : text.messages[phase];
      banner.hidden = !message;
      if (message) setUiText(bannerText, message);
    };
    const place = () => {
      if (canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
      const at = (box: HTMLElement, x: number, y: number) => {
        const point = view.worldToScreen({ x, y });
        box.style.left = `${point.x}px`; box.style.top = `${point.y}px`;
      };
      at(scoreBox, 40, 40); at(effectsBox, 150, 40); at(livesBox, 600, 40); at(banner, WORLD.width / 2, 250);
    };
    const resize = new ResizeObserver(place);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());
    place(); showHud();

    const position = (name: string) => handles[name] ? engine.getPhysicsEntity(handles[name]) : undefined;
    const aim = (ball: string, angle: number) => {
      if (handles[ball]) engine.setPhysicsBodyVelocity(handles[ball], ballSpeed() * Math.sin(angle), -ballSpeed() * Math.cos(angle));
    };
    const degrees = (angle: number) => `${Math.round(angle * 180 / Math.PI)}°`;
    /** Moves a spare body to its place outside the field. */
    const park = (name: string) => {
      const handle = handles[name], spot = PARKED[name];
      if (!handle || !spot) return;
      engine.setPhysicsBodyPosition(handle, spot.x, spot.y);
      engine.setPhysicsBodyVelocity(handle, 0, 0);
    };

    /** The rules: what a contact means for this game. */
    function collide(event: CollisionEventView): void {
      const a = nameOf(event.aId, event.aGeneration), b = nameOf(event.bId, event.bGeneration);
      const ball = a && BALLS.includes(a) ? a : b && BALLS.includes(b) ? b : undefined;
      const other = ball === a ? b : a;
      if (!ball || !other || phase !== "playing") return;
      if (event.kind === "enter" && bricks.has(other)) hitBrick(ball, other);
      else if (event.kind === "enter" && other.startsWith("steel_")) {
        host.event({ kind: text.events.steel, detail: `${ball} ↔ ${other}`, tone: "info" });
      } else if (event.kind === "enter" && other === paddleName) {
        // Where the ball meets the paddle sets the angle: the center sends it up, the ends send it wide.
        const at = position(ball), paddle = position(paddleName);
        if (!at || !paddle) return;
        const reach = paddleWidth() / 2 + BALL_RADIUS;
        const angle = Math.max(-1, Math.min(1, (at.x - paddle.x) / reach)) * MAX_BOUNCE;
        aim(ball, angle);
        host.event({ kind: text.events.paddle, detail: `${ball} ↔ ${paddleName} · ${degrees(angle)}`, tone: "info" });
      } else if (event.kind === "trigger-enter" && other === "miss") lose(ball);
      showHud();
    }
    /** A brick with hits left cracks and shows the next clip; the last hit breaks it and may drop a capsule. */
    function hitBrick(ball: string, name: string): void {
      const left = (hits.get(name) ?? 1) - 1, of = HITS[row(name)] ?? 1;
      if (left > 0) {
        hits.set(name, left);
        engine.updateDataSceneSpriteAnimations([{ entity: handles[name]!, clip: crackClip(left) }]);
        host.event({ kind: text.events.crack, detail: `${ball} ↔ ${name} · ${of - left}/${of}`, tone: "info" });
        return;
      }
      const brick = position(name);
      bricks.delete(name); hits.delete(name);
      engine.despawnPhysicsEntity(handles[name]!);
      if (brick) {
        engine.spawnParticleBurst(BRICK_BURST, brick.x, brick.y);
        const kind = DROPS[name];
        if (kind && !falling.has(kind)) {
          falling.add(kind);
          engine.setPhysicsBodyPosition(handles[`capsule_${kind}`]!, brick.x, brick.y);
        }
      }
      const points = POINTS[row(name)] ?? 10;
      score += points;
      host.event({ kind: text.events.brick, detail: `${ball} ↔ ${name} · +${points}`, tone: "enter" });
      if (!bricks.size) end("won");
    }
    /** A ball reached the miss line: a life goes only when it was the last ball in play. */
    function lose(ball: string): void {
      inPlay.delete(ball);
      park(ball);
      if (inPlay.size) {
        host.event({ kind: text.events.spare, detail: `${ball} ↔ miss · ${inPlay.size}`, tone: "exit" });
        return;
      }
      lives -= 1;
      host.event({ kind: text.events.miss, detail: `${ball} ↔ miss · ${lives}/${LIVES}`, tone: "exit" });
      inPlay.add("ball");
      clearEffects();
      if (lives <= 0) end("lost"); else phase = "ready";
    }
    function end(result: "won" | "lost"): void {
      phase = result;
      for (const name of BALLS) if (name !== "ball") park(name);
      inPlay.clear(); inPlay.add("ball");
      for (const kind of falling) park(`capsule_${kind}`);
      falling.clear();
      clearEffects();
      if (handles.ball) engine.setPhysicsBodyVelocity(handles.ball, 0, 0);
      host.event({ kind: text.events[result], detail: text.finalScore(score), tone: "info" });
    }

    /** Puts the other paddle where this one is, inside the walls, and parks this one. */
    function swapPaddle(next: string): void {
      const from = position(paddleName);
      const half = (next === "paddle_big" ? PADDLE.big : PADDLE.widths[values.paddle]!) / 2;
      const x = Math.max(FIELD.left + half, Math.min(FIELD.right - half, from?.x ?? WORLD.width / 2));
      park(paddleName);
      paddleName = next;
      engine.setPhysicsBodyPosition(handles[next]!, x, PADDLE.y);
    }
    function clearEffects(): void {
      effects.wide = effects.slow = 0;
      extraOnLaunch = false;
      if (paddleName !== "paddle") swapPaddle("paddle");
    }
    /** A capsule reached the paddle. Before launch, the extra balls wait for the launch. */
    function collect(kind: Capsule): void {
      if (kind === "wide") {
        effects.wide = LASTS.wide;
        if (paddleName === "paddle") swapPaddle("paddle_big");
      } else if (kind === "slow") effects.slow = LASTS.slow;
      else if (phase === "playing") split();
      else extraOnLaunch = true;
      host.event({ kind: text.events.capsule, detail: text.effectNames[kind], tone: "enter" });
    }
    /** The balls not in play leave from the first ball in play, 25° to either side of its heading. */
    function split(heading?: number): void {
      const from = [...inPlay][0], at = from ? position(from) : undefined;
      if (!at) return;
      const course = heading ?? (Math.hypot(at.velocityX, at.velocityY) > 1 ? Math.atan2(at.velocityX, -at.velocityY) : 0);
      const spares = BALLS.filter(name => !inPlay.has(name));
      for (const [index, name] of spares.entries()) {
        const side = index % 2 ? 1 : -1;
        const x = Math.max(FIELD.left + BALL_RADIUS, Math.min(FIELD.right - BALL_RADIUS, at.x + side * 14));
        engine.setPhysicsBodyPosition(handles[name]!, x, at.y);
        inPlay.add(name);
        aim(name, course + side * 25 * Math.PI / 180);
      }
    }

    // Input: the mouse's x over the canvas, or the arrow keys and A/D; a click or Space launches.
    const held = new Set<string>();
    let target: number | undefined, facing = 1;
    const typing = (node: EventTarget | null, space: boolean) => node instanceof Element && node !== canvas
      && node.closest(space ? "input, select, textarea, button, [role=separator], [role=tab], [role=menu]" : "input, select, textarea, [role=separator], [role=tab], [role=menu]") !== null;
    addEventListener("keydown", event => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === "Space") {
        if (typing(event.target, true)) return;
        event.preventDefault();
        if (!event.repeat) act();
      } else if (event.code in KEYS && !typing(event.target, false)) {
        event.preventDefault();
        held.add(event.code); target = undefined;
      }
    }, { signal });
    addEventListener("keyup", event => { held.delete(event.code); }, { signal });
    addEventListener("blur", () => held.clear(), { signal });
    const worldX = (event: PointerEvent) => view.pointerToWorld({ x: event.clientX, y: event.clientY }).x;
    canvas.tabIndex = 0;
    canvas.addEventListener("pointermove", event => { target = worldX(event); }, { signal });
    canvas.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      target = worldX(event);
      canvas.focus({ preventScroll: true });
      act();
    }, { signal });

    /** Launch from the paddle, or start a new game after the last one ended. */
    function act(): void {
      if (paused) return;
      if (phase === "ready") {
        phase = "playing";
        const angle = 18 * Math.PI / 180 * facing;
        aim("ball", angle);
        host.event({ kind: text.events.launch, detail: `ball · ${degrees(angle)}`, tone: "info" });
        if (extraOnLaunch) { extraOnLaunch = false; split(angle); }
        showHud();
      } else if (phase !== "playing") newGame();
    }

    /** Each frame: count down the effects, move the capsules, move the paddle, hold the ball on it before launch,
     *  and keep each ball's speed. */
    function update(): void {
      const now = performance.now(), seconds = lastStep ? Math.min(0.1, (now - lastStep) / 1000) : 0;
      lastStep = now;
      if (phase === "ready" || phase === "playing") {
        if (effects.slow > 0) effects.slow = Math.max(0, effects.slow - seconds);
        if (effects.wide > 0) {
          effects.wide = Math.max(0, effects.wide - seconds);
          if (!effects.wide) swapPaddle("paddle");
        }
        // Capsules fall straight down; the paddle catches one its box touches.
        const holder = position(paddleName);
        for (const kind of [...falling]) {
          const name = `capsule_${kind}`, capsule = position(name);
          if (!capsule || !holder) continue;
          const y = capsule.y + CAPSULE.speed * seconds;
          if (Math.abs(capsule.x - holder.x) <= paddleWidth() / 2 + CAPSULE.halfWidth && Math.abs(y - PADDLE.y) <= 6 + CAPSULE.halfHeight) {
            falling.delete(kind); park(name); collect(kind);
          } else if (y > WORLD.height + CAPSULE.halfHeight) {
            falling.delete(kind); park(name);
          } else engine.setPhysicsBodyPosition(handles[name]!, capsule.x, y);
        }
      }

      const paddle = position(paddleName);
      if (!paddle) return;
      let velocity = 0;
      const keys = [...held].reduce((sum, code) => sum + KEYS[code]!, 0);
      if (keys) velocity = Math.sign(keys) * PADDLE.speed;
      else if (target !== undefined && Math.abs(target - paddle.x) > 1) velocity = Math.max(-900, Math.min(900, (target - paddle.x) * 12));
      if (velocity) facing = Math.sign(velocity);
      engine.setPhysicsBodyVelocity(handles[paddleName]!, velocity, 0);

      if (phase !== "playing") {
        engine.setPhysicsBodyPosition(handles.ball!, paddle.x, PADDLE.y - 6 - BALL_RADIUS - 1);
        engine.setPhysicsBodyVelocity(handles.ball!, 0, 0);
        return;
      }
      // The engine bounces the balls; keep their speed and keep them from flying nearly flat.
      const speed = ballSpeed();
      for (const name of inPlay) {
        const ball = position(name);
        if (!ball) continue;
        const length = Math.hypot(ball.velocityX, ball.velocityY);
        let vx = length > 1 ? ball.velocityX / length * speed : 0, vy = length > 1 ? ball.velocityY / length * speed : -speed;
        if (Math.abs(vy) < MIN_RISE * speed) {
          vy = Math.sign(vy || -1) * MIN_RISE * speed;
          vx = Math.sign(vx || 1) * Math.sqrt(speed * speed - vy * vy);
        }
        if (Math.abs(vx - ball.velocityX) > 0.5 || Math.abs(vy - ball.velocityY) > 0.5) engine.setPhysicsBodyVelocity(handles[name]!, vx, vy);
      }
    }

    // A new game applies the document again: all bricks back, the paddle in the middle.
    let queued = 0;
    const newGame = () => {
      held.clear();
      target = undefined;
      facing = 1;
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(spec(document));
        if (paused) dataScene.pause();
        physicsSetup();
        phase = "ready"; score = 0; lives = LIVES;
        place(); showHud();
        host.showScene(document, "ball");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));

    const speed = controls.slider({ label: text.speed, min: 180, max: 480, step: 20, value: FIRST.speed, onInput: value => { values = { ...values, speed: value }; } });
    const paddle = controls.choice({ label: text.paddle, value: FIRST.paddle, onChange: value => { values = { ...values, paddle: value }; newGame(); },
      options: [{ value: "narrow", text: text.narrow }, { value: "normal", text: text.normal }, { value: "wide", text: text.wide }] });
    const rows = controls.choice({ label: text.rows, value: String(FIRST.rows), onChange: value => { values = { ...values, rows: Number(value) }; newGame(); },
      options: [3, 5].map(count => ({ value: String(count), text: text.rowCount(count) })) });
    controls.hint(text.hint);
    host.display([
      { label: text.colliders, value: debug.colliders, onChange: value => { debug.colliders = value; showDebug(); } },
      { label: text.contacts, value: debug.contacts, onChange: value => { debug.contacts = value; showDebug(); } },
    ]);

    host.showScene(documentFor(values), "ball");
    ready = true;
    runtime.start();

    return {
      reset() {
        values = { ...FIRST };
        speed.set(FIRST.speed); paddle.set(FIRST.paddle); rows.set(String(FIRST.rows));
        newGame();
      },
      setPaused(next) {
        paused = next;
        lastStep = 0;
        if (next) dataScene.pause(); else dataScene.resume();
        held.clear();
        showHud();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
