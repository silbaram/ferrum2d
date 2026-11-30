import { createFerrumRuntime, GAME_STATE_CODE, gameStateName, VirtualControls, type GameStateCode } from "@ferrum2d/ferrum-web/core";
import type { ShooterGameSpec } from "@ferrum2d/ferrum-web/starter-scenes";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText, translate, uiAttribute, uiText } from "../../locale";
import gameSpec from "../../../../topdown-shooter/public/game.json";
import { topdownShooterControls as text } from "./messages";
import scene from "./scene.json";

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let state: GameStateCode = GAME_STATE_CODE.title, paused = false, startRequested = false, last = -Infinity;
    let aim = { x: .76, y: .5 };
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
      assets: { textures: Object.fromEntries(["player", "enemy", "bullet", "arena"].map(name => [name, url(name)])) },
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
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        let enemies = 0, shots = 0;
        commands.bind(frame.renderCommandBuffer);
        for (let i = 0; i < frame.renderCommandBuffer.commandCount; i++) {
          commands.select(i);
          if (commands.textureId === enemyTexture) enemies++;
          if (commands.textureId === bulletTexture) shots++;
        }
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

    const fit = () => {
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
        startRequested = false; aim = { x: .76, y: .5 }; last = -Infinity;
        fit();
        state = engine.gameState();
        showBanner();
        if (!paused) runtime.resume();
      },
      setPaused(next) {
        paused = next; last = -Infinity;
        runtime.input.clear();
        // The built-in Shooter has no simulation-only pause (Data Scenes have one), so the whole loop stops.
        // A resize while paused clears the canvas until resume; see the SDK candidates in docs/planning.
        if (paused) runtime.pause();
        else runtime.resume();
        showBanner();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
