import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createPixelMaskTerrain, createPixelMaskTerrainRuntime, type PixelMaskTerrainRuntime } from "@ferrum2d/ferrum-web/labs";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { destructibleTerrainControls as text } from "./messages";
import scene from "./scene.json";

const boundary = { originX: 64, originY: 136, tileWidth: 4, tileHeight: 4 };
const width = 128, height = 48;
const gravity = 300, step = 1 / 60, defaultRadius = scene.variables[0]!.default;
const solver = { velocityIterations: 8, positionIterations: 6 };
const documentFor = (radius: number) => ({ ...scene, variables: [{ ...scene.variables[0], default: radius }] }) as unknown as SceneAuthoringDocumentSpec;

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let terrain: PixelMaskTerrainRuntime | undefined, radius = defaultRadius, queued = 0, last = -Infinity;
    let removed = 0, rebuilt = 0, resetQueued = false;
    const url = (id: string) => new URL(`examples/destructible-terrain/${id}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(radius), assets: { textures: { quarry: url("quarry"), floor: url("floor"), ball: url("ball") } },
      onFrame({ frame, rendererStats, fps }) {
        const ball = engine.getPhysicsEntity(runtime.dataScene!.result.entityHandles.ball!);
        if (ball && ball.y > 353) runtime.dataScene!.pause();
        const now = performance.now();
        if (backend === "custom" || now - last < 200) return;
        last = now;
        host.report({ renderer: backend, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [{ label: text.removed, value: removed }, { label: text.rebuilt, value: rebuilt },
          { label: text.ball, value: ball?.y.toFixed(1) ?? "—" }] });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, renderer, rendererBackend: backend, dataScene } = runtime;
    if (!dataScene || !renderer.createPixelMaskTerrainTexture || !renderer.updatePixelMaskTerrainTexture) {
      throw new Error("Expected a Data Scene and terrain texture support.");
    }
    const target = {
      createPixelMaskTerrainTexture: renderer.createPixelMaskTerrainTexture.bind(renderer),
      updatePixelMaskTerrainTexture: renderer.updatePixelMaskTerrainTexture.bind(renderer),
    };
    function releaseTerrain(): void {
      const previous = terrain;
      terrain = undefined;
      try { previous?.destroy(); } finally { previous?.terrain.destroy(); }
    }
    owner.own(releaseTerrain);
    owner.own(() => cancelAnimationFrame(queued));
    function installTerrain(): void {
      const mask = createPixelMaskTerrain({ width, height, fill: "solid" });
      try {
        terrain = createPixelMaskTerrainRuntime({ terrain: mask, texture: { target, textureId: engine.textureId("floor"), upload: { color: [122, 154, 101] } },
          physics: { engine, baseSpec: { mode: "rigid", gravity: [0, gravity], continuous: true, solver },
            chunkWidth: 32, chunkHeight: 24, maxDirtyChunksPerSync: 8, boundary } });
      } catch (error) { mask.destroy(); throw error; }
      removed = carvedPixels();
      rebuilt = 0;
      engine.configureFixedTimestep({ enabled: true, stepSeconds: step });
      engine.configureAutoRigidBodyStep({ gravityX: 0, gravityY: gravity, continuous: true, ...solver });
      if (!engine.setPhysicsBodyMaterial(runtime.dataScene!.result.entityHandles.ball!, { restitution: 0, friction: .5 })) {
        throw new Error("The terrain ball material could not be applied.");
      }
    }
    function refreshScene(): void {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = documentFor(radius);
        if (resetQueued) {
          resetQueued = false;
          releaseTerrain();
          runtime.dataScene!.reapply(next);
          installTerrain();
          runtime.dataScene!.resume();
        } else {
          // Updating the brush does not replace the carved mask or active bodies.
          runtime.dataScene!.variables.set("brushRadius", radius);
        }
        host.showScene(next, "floor");
        last = -Infinity;
      });
    }
    /** Empty pixels in the engine's mask, so reset shows the fresh mask instead of a zeroed counter. */
    function carvedPixels(): number {
      return terrain ? width * height - terrain.terrain.solidData().reduce((count, pixel) => count + pixel, 0) : 0;
    }
    function carve(x: number, y: number, size: number): void {
      if (!terrain || x < 0 || y < 0 || x >= width || y >= height) return;
      const previous = terrain.terrain.version;
      const result = terrain.carveCircle(x, y, size);
      if (result.terrainVersion === previous) return;
      removed = carvedPixels();
      rebuilt = result.colliderChunksRebuilt;
      last = -Infinity;
    }
    const brush = controls.slider({ label: text.radius, value: radius, min: 4, max: 28, step: 2,
      onInput(value) { radius = value; refreshScene(); } });
    const action = controls.choice({ label: text.action, value: "", options: [{ value: "center", text: text.hole }],
      onChange() { carve(width / 2, height / 2, 28); action.set(""); } });
    controls.hint(text.hint);
    canvas.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      const p = dataScene.view.pointerToWorld(event);
      carve((p.x - boundary.originX) / boundary.tileWidth, (p.y - boundary.originY) / boundary.tileHeight, radius);
    }, { signal });
    installTerrain();
    host.showScene(documentFor(radius), "floor");
    runtime.start();
    return { reset() { radius = defaultRadius; brush.set(radius); resetQueued = true; refreshScene(); }, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}
