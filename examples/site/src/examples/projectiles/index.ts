import { createFerrumRuntime, GAMEPLAY_EVENT_FLAG_TILE_IMPACT_BOUNCED, GAME_STATE_CODE } from "@ferrum2d/ferrum-web/core";
import { behaviorRecipeCommandsForEntity, compileWeaponProfiles, projectile, weapon } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { projectilesControls as text } from "./messages";
import scene from "./scene.json";

const MODES = ["despawn", "passThrough", "bounce"] as const;
type Mode = (typeof MODES)[number];

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let active: Mode = "despawn", mode: Mode = active, queued = 0, last = -Infinity;
    let fire = false, starting = true, hits = 0, bounces = 0;
    let shotSpeed = scene.shot.speed;
    const url = (name: string) => new URL(`examples/projectiles/${name}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      engine: { includeGameplayEvents: true },
      assets: { textures: Object.fromEntries(["floor", "lane", "wall", "launcher", "pulse"].map(name => [name, url(name)])) },
      inputTransform(input) {
        const viewport = runtime.renderer.viewportSize();
        const canFire = !starting && !queued;
        const space = canFire && (fire || input.space);
        if (canFire) fire = false;
        return { ...input, w: false, a: false, s: false, d: false, mouseLeft: false, enter: starting, space,
          mouseX: viewport.width * .9, mouseY: viewport.height / 2 };
      },
      onFrame({ frame, rendererStats, fps }) {
        if (frame.gameState === GAME_STATE_CODE.playing) starting = false;
        for (const event of frame.gameplayEvents) {
          if (event.kind !== "tileImpact") continue;
          last = -Infinity;
          hits++;
          if (event.flags & GAMEPLAY_EVENT_FLAG_TILE_IMPACT_BOUNCED) bounces++;
        }
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        // Count the shots the engine drew this frame; a shot that left the view is not drawn.
        let count = 0, x: number | undefined;
        commands.bind(frame.renderCommandBuffer);
        for (let i = 0; i < frame.renderCommandBuffer.commandCount; i++) {
          commands.select(i);
          if (commands.textureId === pulseTexture) { count++; x = commands.x; }
        }
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.mode, value: text[active] }, { label: text.speed, value: shotSpeed },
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
    const pulseTexture = engine.textureId("pulse");
    const fit = () => {
      const zoom = Math.min(canvas.clientWidth / scene.display.fit.width, canvas.clientHeight / scene.display.fit.height);
      if (zoom > 0) runtime.renderer.setViewportZoom?.(zoom);
    };
    const resize = new ResizeObserver(fit);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());
    fit();
    const { actionId, speed, damage, lifetime, cooldown } = scene.shot;
    function apply(): void {
      engine.setGameSpec(scene.game as Parameters<typeof engine.setGameSpec>[0]);
      engine.setTextureIds({ player: engine.textureId("launcher"), enemy: engine.textureId("launcher"), bullet: engine.textureId("pulse") });
      engine.resetGame();
      const player = engine.builtInShooterPlayerHandle();
      if (!player || !engine.setBuiltInSceneEntityPosition(player, scene.launcher.x, scene.launcher.y)) throw new Error("Missing range launcher.");
      const profiles = compileWeaponProfiles([weapon("pulse").actionId(actionId).cooldown(cooldown)
        .fire(projectile("pulse").speed(speed).damage(damage).lifetime(lifetime).tileImpact(mode))]);
      engine.applyGameplayBehaviorCommands(behaviorRecipeCommandsForEntity(profiles, "pulse"), { pulse: player });
      if (!engine.setInputActionBinding(actionId, 0, { control: "space", activation: "pressed" })) throw new Error("Could not bind fire.");
      active = mode;
      const configured = engine.builtInShooterPlayerActions()?.primaryAction;
      if (!configured) throw new Error("The engine did not retain the projectile profile.");
      shotSpeed = configured.speed;
      // The built-in reset returns to Title. Enter starts the range without consuming a shot.
      hits = bounces = 0; starting = true; last = -Infinity;
      runtime.input.clear();
      host.showScene({ ...scene, shot: { ...scene.shot, tileImpact: active } });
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
    controls.hint(text.hint);
    canvas.tabIndex = 0;
    canvas.addEventListener("pointerdown", () => { canvas.focus({ preventScroll: true }); fire = true; }, { signal });
    // The input snapshot holds keys that are down when a frame samples it, so a tap between two frames is lost.
    canvas.addEventListener("keydown", event => { if (event.code === "Space" && !event.repeat) fire = true; }, { signal });
    apply();
    runtime.start();
    return { reset() { fire = false; mode = "despawn"; select.set(mode); queueApply(); }, destroy: owner.destroy };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
