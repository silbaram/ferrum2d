import {
  createFerrumRuntime, GAMEPLAY_EVENT_FLAG_TILE_IMPACT_BOUNCED, GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_MASK,
  GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_NEGATIVE_X, GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_NEGATIVE_Y, GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_POSITIVE_X,
  GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_POSITIVE_Y, GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_SHIFT, GAMEPLAY_EVENT_TILE_IMPACT_TILE_MASK, GAME_STATE_CODE,
} from "@ferrum2d/ferrum-web/core";
import { behaviorRecipeCommandsForEntity, compileWeaponProfiles, projectile, weapon } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { projectilesControls as text } from "./messages";
import scene from "./scene.json";

// An indoor turret test range seen from above, run by the built-in shooter scene with no enemy waves. The turret fires
// at the pointer; each wall response has its own shot: a pulse that stops at the first wall, a lance that passes
// through every wall, and an orb that bounces around the range until its lifetime ends. Wall hits come back as
// tile-impact gameplay events, which the example turns into sparks where the shot met the face it hit.
// Art: scripts/assets/build-example-projectiles.mjs (2×).

const MODES = ["despawn", "passThrough", "bounce"] as const;
type Mode = (typeof MODES)[number];
type Point = { x: number; y: number };
const { width, height } = scene.display.fit;
const TURRET = scene.turret, DEFAULT_AIM = scene.aim;
const { tileWidth, tileHeight } = scene.game.tilemap;
const COLUMNS = scene.game.tilemap.layers[0]!.columns;
/** Spark frames last this long each; the sheet has four. */
const SPARK_FRAME_MS = 60, SPARK_FRAMES = 4;
/** A tile-impact event's normal is the shot's direction into the tile, not the face's outward normal. */
const INTO_TILE: Record<number, Point> = {
  [GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_POSITIVE_X]: { x: 1, y: 0 },
  [GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_NEGATIVE_X]: { x: -1, y: 0 },
  [GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_POSITIVE_Y]: { x: 0, y: 1 },
  [GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_NEGATIVE_Y]: { x: 0, y: -1 },
};
/** A shot moves at most 8 per frame: the same shot one frame earlier is within this distance. */
const MATCH = 16;
const DEFAULTS = { mode: "despawn" as Mode, speed: scene.shot.speed, aim: true, sparks: true };

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let active: Mode = DEFAULTS.mode, mode: Mode = active, speed = DEFAULTS.speed, queued = 0, last = -Infinity;
    let fire = false, starting = true, hits = 0, bounces = 0;
    let shotSpeed = speed;
    let aim: Point = { ...DEFAULT_AIM };
    const show = { aim: DEFAULTS.aim, sparks: DEFAULTS.sparks };
    let sparks: { x: number; y: number; born: number }[] = [];
    /** Where the engine drew each shot in the last two frames, with half its size (its box is its sprite). */
    let drawn: (Point & { half: number })[] = [], drawnBefore: Point[] = [];
    let dirty = true;
    const url = (name: string) => new URL(`examples/projectiles/${name}.png`, document.baseURI).href;
    const marks = document.createElement("canvas");
    marks.className = "projectile-marks";
    marks.setAttribute("aria-hidden", "true");
    host.overlay.append(marks);
    owner.own(() => marks.remove());
    const pen = marks.getContext("2d");
    if (!pen) throw new Error("Canvas 2D is required to draw the aim line.");
    const spark = new Image();
    spark.src = url("spark");
    /** The range is shown whole and centred, so a world point maps to the canvas by one zoom. */
    const zoom = () => Math.min(canvas.clientWidth / width, canvas.clientHeight / height);
    const toScreen = (p: Point) => ({ x: canvas.clientWidth / 2 + (p.x - width / 2) * zoom(), y: canvas.clientHeight / 2 + (p.y - height / 2) * zoom() });
    const toWorld = (clientX: number, clientY: number) => {
      const box = canvas.getBoundingClientRect(), scale = zoom();
      return { x: width / 2 + (clientX - box.left - box.width / 2) / scale, y: height / 2 + (clientY - box.top - box.height / 2) / scale };
    };
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      engine: { includeGameplayEvents: true },
      assets: { textures: Object.fromEntries(["tiles", "turret", "shots"].map(name => [name, url(name)])) },
      inputTransform(input) {
        const viewport = runtime.renderer.viewportSize();
        const canFire = !starting && !queued;
        const space = canFire && (fire || input.space);
        if (canFire) fire = false;
        // The engine aims at the mouse in viewport pixels; the turret aims at the last pointed spot instead.
        const point = toScreen(aim), scaleX = viewport.width / (canvas.clientWidth || 1), scaleY = viewport.height / (canvas.clientHeight || 1);
        return { ...input, w: false, a: false, s: false, d: false, mouseLeft: false, enter: starting, space,
          mouseX: point.x * scaleX, mouseY: point.y * scaleY };
      },
      onFrame({ frame, rendererStats, fps }) {
        if (frame.gameState === GAME_STATE_CODE.playing) starting = false;
        const now = performance.now();
        for (const event of frame.gameplayEvents) {
          if (event.kind !== "tileImpact") continue;
          last = -Infinity;
          hits++;
          if (event.flags & GAMEPLAY_EVENT_FLAG_TILE_IMPACT_BOUNCED) bounces++;
          // The event names the tile and the direction the shot entered it: the spark sits where the shot met that face.
          const tile = event.payloadBits & GAMEPLAY_EVENT_TILE_IMPACT_TILE_MASK;
          const into = INTO_TILE[(event.flags & GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_MASK) >> GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_SHIFT] ?? { x: 0, y: 0 };
          sparks.push({ ...impactPoint(tile % COLUMNS, Math.floor(tile / COLUMNS), into), born: now });
          dirty = true;
        }
        paint(now);
        if (renderer === "custom") return;
        // Note where the shots the engine drew this frame are in the range; a shot that left the view is not drawn.
        // A draw command holds its top-left corner on the screen, where the camera's centre is the middle of the view.
        const view = runtime.renderer.viewportSize();
        const left = frame.cameraX - view.width / 2, top = frame.cameraY - view.height / 2;
        drawnBefore = drawn; drawn = [];
        commands.bind(frame.renderCommandBuffer);
        for (let i = 0; i < frame.renderCommandBuffer.commandCount; i++) {
          commands.select(i);
          if (commands.textureId === shotTexture) {
            drawn.push({ x: left + commands.x + commands.width / 2, y: top + commands.y + commands.height / 2, half: commands.width / 2 });
          }
        }
        if (now - last < 200) return;
        last = now;
        const count = drawn.length, x = drawn.at(-1)?.x;
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.mode, value: text[active] }, { label: text.speed, value: shotSpeed },
            { label: text.angle, value: `${angle()}°` },
            { label: text.alive, value: count }, { label: text.x, value: x === undefined ? "—" : Math.round(x) },
            { label: text.hits, value: hits }, { label: text.bounces, value: bounces },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, rendererBackend: renderer } = runtime;
    const commands = engine.createRenderCommandAccessor();
    const shotTexture = engine.textureId("shots");
    const fit = () => {
      const scale = zoom();
      if (scale > 0) runtime.renderer.setViewportZoom?.(scale);
      dirty = true;
    };
    const resize = new ResizeObserver(fit);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());
    fit();
    /** The aim in degrees, counter-clockwise from straight right as on a protractor. */
    const angle = () => Math.round(-Math.atan2(aim.y - TURRET.y, aim.x - TURRET.x) * 180 / Math.PI);

    /**
     * Where a shot met the face of a wall tile. The event names the tile and the shot's direction into it but not the
     * point, and a stopped shot is already gone. So the example takes the shots the engine drew in the last frame, finds
     * each one's line from where it was the frame before (or from the turret, for a shot drawn only once), and moves it
     * on until the front of its box touches the face. The shot that gets there soonest, beside the tile, is the one that
     * hit; the spark goes on the face beside the shot's centre.
     */
    function impactPoint(column: number, row: number, into: Point): Point {
      const left = column * tileWidth, top = row * tileHeight;
      // A shot moving right came through the tile's left face, and so on.
      const faceX = into.x > 0 ? left : left + tileWidth, faceY = into.y > 0 ? top : top + tileHeight;
      let best: Point | undefined, soonest = Infinity;
      for (const at of drawn) {
        const before = drawnBefore.reduce<Point | undefined>((near, p) =>
          Math.hypot(p.x - at.x, p.y - at.y) < (near ? Math.hypot(near.x - at.x, near.y - at.y) : MATCH) ? p : near, undefined) ?? TURRET;
        const dx = at.x - before.x, dy = at.y - before.y;
        if ((into.x ? dx * into.x : dy * into.y) <= 0) continue;
        // Frames until the box's front edge reaches the face, and where the centre is then.
        const t = into.x ? (faceX - into.x * at.half - at.x) / dx : (faceY - into.y * at.half - at.y) / dy;
        const centre = { x: at.x + dx * t, y: at.y + dy * t };
        const across = into.x ? centre.y - top : centre.x - left, edge = into.x ? tileHeight : tileWidth;
        if (t <= -1 || t >= soonest || across <= -at.half || across >= edge + at.half) continue;
        // The box can reach past the tile's edge; keep the spark on the face of the tile that was hit.
        const along = Math.max(0, Math.min(edge, across));
        best = into.x ? { x: faceX, y: top + along } : { x: left + along, y: faceY };
        soonest = t;
      }
      // No drawn shot lines up (the view was hidden, say): fall back to the middle of the face.
      return best ?? (into.x ? { x: faceX, y: top + tileHeight / 2 } : { x: left + tileWidth / 2, y: faceY });
    }

    /** Draws the aim line from the turret to the aimed spot, and the sparks still burning. */
    function paint(now: number): void {
      sparks = sparks.filter(item => now - item.born < SPARK_FRAMES * SPARK_FRAME_MS);
      if (!dirty && !sparks.length) return;
      dirty = sparks.length > 0;
      const cssWidth = canvas.clientWidth, cssHeight = canvas.clientHeight;
      if (!cssWidth || !cssHeight) return;
      if (marks.width !== canvas.width) marks.width = canvas.width;
      if (marks.height !== canvas.height) marks.height = canvas.height;
      pen!.setTransform(marks.width / cssWidth, 0, 0, marks.height / cssHeight, 0, 0);
      pen!.clearRect(0, 0, cssWidth, cssHeight);
      const scale = zoom();
      if (show.aim) {
        const from = toScreen(TURRET), to = toScreen(aim);
        pen!.strokeStyle = "rgba(255, 236, 170, 0.75)";
        pen!.lineWidth = Math.max(1, 1.5 * scale);
        pen!.setLineDash([6 * scale, 5 * scale]);
        pen!.beginPath(); pen!.moveTo(from.x, from.y); pen!.lineTo(to.x, to.y); pen!.stroke();
        pen!.setLineDash([]);
        const r = 7 * scale;
        pen!.beginPath(); pen!.arc(to.x, to.y, r, 0, Math.PI * 2);
        pen!.moveTo(to.x - r * 1.6, to.y); pen!.lineTo(to.x - r * .5, to.y); pen!.moveTo(to.x + r * .5, to.y); pen!.lineTo(to.x + r * 1.6, to.y);
        pen!.moveTo(to.x, to.y - r * 1.6); pen!.lineTo(to.x, to.y - r * .5); pen!.moveTo(to.x, to.y + r * .5); pen!.lineTo(to.x, to.y + r * 1.6);
        pen!.stroke();
      }
      if (show.sparks && spark.complete && spark.naturalWidth) {
        pen!.imageSmoothingEnabled = false;
        const size = 16 * scale, cell = spark.naturalWidth / SPARK_FRAMES;
        for (const item of sparks) {
          const index = Math.min(SPARK_FRAMES - 1, Math.floor((now - item.born) / SPARK_FRAME_MS)), p = toScreen(item);
          pen!.drawImage(spark, index * cell, 0, cell, spark.naturalHeight, p.x - size / 2, p.y - size / 2, size, size);
        }
      }
    }
    const { actionId, damage, lifetime, cooldown } = scene.shot;
    function apply(): void {
      const game = structuredClone(scene.game);
      game.prefabs.bullet.frame = `shot-${mode}`;
      engine.setGameSpec(game as Parameters<typeof engine.setGameSpec>[0]);
      engine.setTextureIds({ player: engine.textureId("turret"), enemy: engine.textureId("turret"), bullet: shotTexture });
      engine.resetGame();
      const player = engine.builtInShooterPlayerHandle();
      if (!player || !engine.setBuiltInSceneEntityPosition(player, TURRET.x, TURRET.y)) throw new Error("Missing range turret.");
      const profiles = compileWeaponProfiles([weapon("range").actionId(actionId).cooldown(cooldown)
        .fire(projectile(mode).speed(speed).damage(damage).lifetime(lifetime).tileImpact(mode))]);
      engine.applyGameplayBehaviorCommands(behaviorRecipeCommandsForEntity(profiles, "range"), { range: player });
      if (!engine.setInputActionBinding(actionId, 0, { control: "space", activation: "pressed" })) throw new Error("Could not bind fire.");
      active = mode;
      const configured = engine.builtInShooterPlayerActions()?.primaryAction;
      if (!configured) throw new Error("The engine did not retain the projectile profile.");
      shotSpeed = configured.speed;
      // The built-in reset returns to Title. Enter starts the range without consuming a shot.
      hits = bounces = 0; starting = true; last = -Infinity; sparks = []; drawn = []; drawnBefore = []; dirty = true;
      runtime.input.clear();
      showRange();
    }
    /** The scene file carries the turret's aim and the shot it fires. */
    let shownAim = "";
    function showRange(): void {
      const at = { x: Math.round(aim.x), y: Math.round(aim.y) };
      shownAim = `${at.x},${at.y}`;
      host.showScene({ ...scene, aim: at, shot: { ...scene.shot, speed, tileImpact: active } });
    }
    function queueApply(): void {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (!signal.aborted) apply();
      });
    }
    owner.own(() => cancelAnimationFrame(queued));
    const select = controls.choice({ label: text.mode, value: mode, options: MODES.map(value => ({ value, text: text[value] })),
      onChange(value) { fire = false; mode = value as Mode; queueApply(); },
    });
    const trigger = controls.choice({ label: text.action, value: "", options: [{ value: "fire", text: text.fire }],
      onChange() { fire = true; trigger.set(""); },
    });
    const speedSlider = controls.slider({ label: text.speed, min: 120, max: 480, step: 20, value: speed,
      onInput(value) { fire = false; speed = value; queueApply(); },
    });
    const display = () => host.display([
      { label: text.aimLine, value: show.aim, onChange: value => { show.aim = value; dirty = true; } },
      { label: text.sparks, value: show.sparks, onChange: value => { show.sparks = value; dirty = true; } },
    ]);
    display();
    controls.hint(text.hint);
    canvas.tabIndex = 0;
    canvas.dataset.cursor = "crosshair";
    const clampAim = (p: Point) => ({ x: Math.max(0, Math.min(width, p.x)), y: Math.max(0, Math.min(height, p.y)) });
    canvas.addEventListener("pointermove", event => {
      if (!event.isPrimary || event.pointerType === "touch") return;
      aim = clampAim(toWorld(event.clientX, event.clientY)); dirty = true;
    }, { signal });
    canvas.addEventListener("pointerdown", event => {
      canvas.focus({ preventScroll: true });
      aim = clampAim(toWorld(event.clientX, event.clientY)); dirty = true;
      fire = true;
      if (shownAim !== `${Math.round(aim.x)},${Math.round(aim.y)}`) showRange();
    }, { signal });
    // The input snapshot holds keys that are down when a frame samples it, so a tap between two frames is lost.
    canvas.addEventListener("keydown", event => { if (event.code === "Space" && !event.repeat) fire = true; }, { signal });
    apply();
    runtime.start();
    return {
      reset() {
        fire = false; mode = DEFAULTS.mode; speed = DEFAULTS.speed; aim = { ...DEFAULT_AIM };
        show.aim = DEFAULTS.aim; show.sparks = DEFAULTS.sparks;
        select.set(mode); speedSlider.set(speed); display();
        queueApply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
