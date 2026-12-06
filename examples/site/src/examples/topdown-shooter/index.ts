import { createFerrumRuntime, GAME_STATE_CODE, gameStateName, VirtualControls, type FrameState, type GameStateCode } from "@ferrum2d/ferrum-web/core";
import type { ShooterGameSpec } from "@ferrum2d/ferrum-web/starter-scenes";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText, translate, uiAttribute, uiText } from "../../locale";
import gameSpec from "../../../../topdown-shooter/public/game.json";
import { topdownShooterControls as text } from "./messages";
import scene from "./scene.json";

// The top-down shooter runs the original Game Spec in the engine's built-in shooter scene. The scene reports no kill or
// shot events, so this page reads them from the draw commands: an enemy gone in a frame whose score rose was shot down,
// and a bullet with no bullet near it in the frame before was just fired. Explosions, scorch marks and muzzle flashes
// are particles over the arena. Art: scripts/assets/build-example-topdown-shooter.mjs (1×).

/** Particle presets: the four explosion frames, the scorch mark and the muzzle flash. */
const BURST = [1, 2, 3, 4], SCORCH = 5, MUZZLE = 6;
/** Seconds each explosion frame shows. */
const FRAME_SECONDS = [0.06, 0.08, 0.1, 0.22];
/** An enemy moves a few units a frame; one with no enemy this near a frame later is gone. A bullet moves farther. */
const ENEMY_MATCH = 12, SHOT_MATCH = 28;

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let state: GameStateCode = GAME_STATE_CODE.title, paused = false, startRequested = false, last = -Infinity;
    let aim = { x: .76, y: .5 };
    // World centers of the enemies and bullets in the last frame, explosion frames still to show, and the counts.
    let enemiesBefore: number[] = [], shotsBefore: number[] = [], lastScore = 0, enemies = 0, shots = 0, explosions = 0;
    let pending: { at: number; preset: number; x: number; y: number }[] = [];
    const banner = el("div", "game-banner");
    const caption = document.createTextNode("");
    banner.style.cssText = "left:50%;top:50%";
    banner.setAttribute("role", "status");
    banner.append(caption);
    overlay.append(banner);
    owner.own(() => banner.remove());
    const virtual = new VirtualControls(overlay, {
      enabled: matchMedia("(pointer: coarse)").matches,
      className: "shooter-virtual",
      joystick: { label: translate(text.move) },
      buttons: [{ id: "fire", label: translate(text.fire), controls: ["space"] }],
    });
    owner.own(() => virtual.destroy());
    const joystick = overlay.querySelector("[data-ferrum-virtual-joystick]");
    if (joystick) uiAttribute(joystick, "aria-label", text.move);
    const touchFire = overlay.querySelector("[data-ferrum-virtual-button]");
    if (touchFire) {
      uiAttribute(touchFire, "aria-label", text.fire);
      touchFire.replaceChildren(uiText(text.fire));
    }
    const url = (name: string) => new URL(`examples/topdown-shooter/${name}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      assets: { textures: Object.fromEntries(["player", "enemy", "bullet", "arena", "explosion", "scorch", "muzzle"].map(name => [name, url(name)])) },
      inputOptions: { pointerGestures: false, virtualControls: virtual,
        keyBindings: { w: ["KeyW", "ArrowUp"], a: ["KeyA", "ArrowLeft"], s: ["KeyS", "ArrowDown"], d: ["KeyD", "ArrowRight"] } },
      inputTransform(input) {
        const viewport = runtime.renderer.viewportSize();
        return { ...input, enter: input.enter || startRequested, mouseX: aim.x * viewport.width, mouseY: aim.y * viewport.height };
      },
      onFrame({ frame, rendererStats, fps }) {
        if (frame.gameState !== state) {
          state = frame.gameState;
          if (state === GAME_STATE_CODE.playing) startRequested = false;
          showBanner();
          last = -Infinity;
        }
        if (renderer !== "custom") effects(frame);
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        const progress = engine.builtInShooterProgress();
        const player = engine.builtInShooterPlayerHandle();
        const position = player && engine.queryGameplayPositions([player])[0];
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.state, value: text[gameStateName(state)] },
            { label: text.score, value: frame.score },
            { label: text.wave, value: progress ? progress.activeWaveIndex + 1 : "—" },
            { label: text.time, value: `${(progress?.waveElapsedSeconds ?? 0).toFixed(1)} s` },
            { label: text.enemies, value: enemies }, { label: text.shots, value: shots },
            { label: text.position, value: position ? `${Math.round(position.x)}, ${Math.round(position.y)}` : "—" },
            { label: text.explosions, value: explosions }, { label: text.particles, value: engine.particleCount() },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, rendererBackend: renderer } = runtime;
    const commands = engine.createRenderCommandAccessor();
    const enemyTexture = engine.textureId("enemy"), bulletTexture = engine.textureId("bullet");
    engine.setTextureIds({ player: engine.textureId("player"), enemy: enemyTexture, bullet: bulletTexture });
    engine.setGameSpec(gameSpec as unknown as ShooterGameSpec);
    const cell = (n: number) => ({ u0: n / 4, v0: 0, u1: (n + 1) / 4, v1: 1 });
    BURST.forEach((id, n) => engine.setParticlePreset(id, {
      texture: "explosion", uv: cell(n), burstCount: 1, lifetime: [FRAME_SECONDS[n]!, FRAME_SECONDS[n]!], speed: [0, 0],
      startSize: [32 + 4 * n, 32 + 4 * n], endSize: [n === 3 ? 44 : 32 + 4 * n, n === 3 ? 44 : 32 + 4 * n],
      startColor: [1, 1, 1, 1], endColor: [1, 1, 1, n === 3 ? 0 : 1],
    }));
    engine.setParticlePreset(SCORCH, { texture: "scorch", burstCount: 1, lifetime: [6, 6], speed: [0, 0],
      startSize: [34, 34], endSize: [34, 34], startColor: [1, 1, 1, 0.85], endColor: [1, 1, 1, 0] });
    engine.setParticlePreset(MUZZLE, { texture: "muzzle", burstCount: 1, lifetime: [0.07, 0.07], speed: [0, 0],
      startSize: [16, 16], endSize: [10, 10], startColor: [1, 1, 1, 1], endColor: [1, 1, 1, 0] });

    /** Reads this frame's enemies and bullets, and shows what happened since the last frame. */
    function effects({ renderCommandBuffer: buffer, score, timeSeconds: time, cameraX, cameraY, cameraGroundYScale }: FrameState): void {
      const enemiesNow: number[] = [], shotsNow: number[] = [];
      // Draw commands sit on the screen: the camera's centre is the middle of the view. Particles sit in the world.
      const viewport = runtime.renderer.viewportSize(), scaleY = cameraGroundYScale || 1;
      const left = cameraX - viewport.width / 2, top = cameraY - viewport.height / scaleY / 2;
      commands.bind(buffer);
      for (let i = 0; i < buffer.commandCount; i++) {
        commands.select(i);
        const list = commands.textureId === enemyTexture ? enemiesNow : commands.textureId === bulletTexture ? shotsNow : undefined;
        list?.push(left + commands.x + commands.width / 2, top + (commands.y + commands.height / 2) / scaleY);
      }
      enemies = enemiesNow.length / 2; shots = shotsNow.length / 2;
      const nearest = (list: number[], x: number, y: number) => {
        let best = Infinity;
        for (let j = 0; j < list.length; j += 2) best = Math.min(best, Math.hypot(list[j]! - x, list[j + 1]! - y));
        return best;
      };
      if (state === GAME_STATE_CODE.playing) {
        if (score > lastScore) {
          for (let i = 0; i < enemiesBefore.length; i += 2) {
            const x = enemiesBefore[i]!, y = enemiesBefore[i + 1]!;
            if (nearest(enemiesNow, x, y) <= ENEMY_MATCH) continue;
            explosions++;
            engine.spawnParticleBurst(SCORCH, x, y);
            let at = time;
            BURST.forEach((preset, n) => { pending.push({ at, preset, x, y }); at += FRAME_SECONDS[n]!; });
          }
        }
        for (let i = 0; i < shotsNow.length; i += 2) {
          if (nearest(shotsBefore, shotsNow[i]!, shotsNow[i + 1]!) > SHOT_MATCH) engine.spawnParticleBurst(MUZZLE, shotsNow[i]!, shotsNow[i + 1]!);
        }
      }
      pending = pending.filter(item => {
        if (item.at > time) return true;
        engine.spawnParticleBurst(item.preset, item.x, item.y);
        return false;
      });
      enemiesBefore = enemiesNow; shotsBefore = shotsNow; lastScore = score;
    }

    const fit = () => {
      if (paused) return;
      const zoom = Math.min(canvas.clientWidth / scene.display.fit.width, canvas.clientHeight / scene.display.fit.height);
      if (zoom <= 0) return;
      runtime.renderer.setViewportZoom?.(zoom);
      const viewport = runtime.renderer.viewportSize();
      engine.setViewportSize(viewport.width, viewport.height);
    };
    const resize = new ResizeObserver(fit);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());
    fit();

    function showBanner(): void {
      banner.hidden = !paused && state === GAME_STATE_CODE.playing;
      setUiText(caption, paused ? text.pause : state === GAME_STATE_CODE.gameOver ? text.lost : text.ready);
    }
    const aimAt = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) aim = { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
    };
    canvas.tabIndex = 0;
    canvas.addEventListener("pointermove", aimAt, { signal });
    canvas.addEventListener("pointerdown", event => {
      canvas.focus({ preventScroll: true });
      if (!paused && state === GAME_STATE_CODE.title) startRequested = true;
      aimAt(event);
    }, { signal });

    engine.resetGame();
    // The built-in reset restarts a running round. Keep the real title state for the site reset.
    const initial = engine.captureRuntimeCheckpoint();
    owner.own(() => initial.dispose());
    state = engine.gameState();
    showBanner();
    controls.hint(text.hint);
    host.showScene(scene);
    host.showGameSpec(gameSpec);
    runtime.start();
    return {
      reset() {
        runtime.pause();
        runtime.input.clear();
        engine.restoreRuntimeCheckpoint(initial);
        engine.clearParticles();
        startRequested = false; aim = { x: .76, y: .5 }; last = -Infinity;
        enemiesBefore = []; shotsBefore = []; pending = []; lastScore = 0; explosions = 0;
        fit();
        state = engine.gameState();
        showBanner();
        if (!paused) runtime.resume();
      },
      setPaused(next) {
        paused = next; last = -Infinity;
        runtime.input.clear();
        if (paused) {
          canvas.style.objectFit = "contain";
          runtime.pause();
        } else {
          canvas.style.objectFit = "";
          fit();
          runtime.resume();
        }
        showBanner();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
