import { createFerrumRuntime, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import {
  createPixelMaskTerrain, createPixelMaskTerrainRuntime,
  type PixelMaskTerrain, type PixelMaskTerrainRuntime, type PixelMaskTerrainTextureTarget,
} from "@ferrum2d/ferrum-web/labs";
import { translate } from "../../locale";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { destructibleTerrainControls as text } from "./messages";
import scene from "./scene.json";

// A quarry cliff that can be dug with a shovel or blasted with dynamite, so its three rocks roll down into the mine cart
// below. The cliff's picture is ground.png; its alpha is the terrain mask, one texel per 2 × 2 world cell, and the
// collision chunks are rebuilt from that mask where it changes. The engine's mask texture is one color with alpha, so it
// is drawn as the dug-out hollow over the picture: a cell shows dark where the cliff had rock and the mask is now empty.
// Art: scripts/assets/build-example-destructible-terrain.mjs (2×).

const CELL = 2;
const boundary = { originX: 64, originY: 136, tileWidth: CELL, tileHeight: CELL };
const WIDTH = 256, HEIGHT = 96;
const GRAVITY = 300, STEP = 1 / 60, DEFAULT_RADIUS = scene.variables[0]!.default;
const solver = { velocityIterations: 8, positionIterations: 6 };
/** The hollow left where rock was dug out. */
const HOLLOW: [number, number, number] = [44, 32, 28];
const ROCKS = ["boulder", "ore", "crystal"] as const;
type Rock = typeof ROCKS[number];
const MATERIALS: Record<Rock, { restitution: number; friction: number }> = {
  boulder: { restitution: 0.05, friction: 0.8 }, ore: { restitution: 0, friction: 0.6 }, crystal: { restitution: 0.35, friction: 0.3 },
};
/** The cart's inside, between its two walls, and the height a rock rests at on the quarry floor. */
const CART = { left: 292, right: 348, floor: 340 };
const FUSE_SECONDS = 1;
const BLAST = { scale: 1.6, reach: 3, speed: 420 };
const TOOLS = ["shovel", "dynamite"] as const;
type Tool = typeof TOOLS[number];
const PARTICLES = { dirt: 31, stone: 32, grass: 33, spark: 34 } as const;

const documentFor = (radius: number) => ({ ...scene, variables: [{ ...scene.variables[0], default: radius }] }) as unknown as SceneAuthoringDocumentSpec;

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let terrain: PixelMaskTerrainRuntime | undefined, radius = DEFAULT_RADIUS, tool: Tool = "shovel", queued = 0, last = -Infinity;
    let removed = 0, rebuilt = 0, resetQueued = false, time = 0;
    let rocks: Record<Rock, PhysicsEntityHandle> = {} as Record<Rock, PhysicsEntityHandle>;
    let loaded = new Set<Rock>();
    const charges: { x: number; y: number; at: number }[] = [];
    const url = (id: string) => new URL(`examples/destructible-terrain/${id}.png`, document.baseURI).href;
    /** The cliff's mask comes from the picture's alpha, read once. */
    const original = await (async () => {
      const response = await fetch(url("ground"), { signal });
      const picture = await createImageBitmap(await response.blob());
      const sheet = new OffscreenCanvas(WIDTH, HEIGHT), pen = sheet.getContext("2d")!;
      pen.drawImage(picture, 0, 0);
      picture.close();
      const pixels = pen.getImageData(0, 0, WIDTH, HEIGHT).data, mask = new Uint8Array(WIDTH * HEIGHT);
      for (let i = 0; i < mask.length; i++) mask[i] = pixels[i * 4 + 3]! >= 128 ? 255 : 0;
      return mask;
    })();
    const solidCells = original.reduce((count, cell) => count + (cell ? 1 : 0), 0);
    const marks = document.createElement("canvas");
    marks.className = "terrain-charges";
    marks.setAttribute("aria-hidden", "true");
    host.overlay.append(marks);
    owner.own(() => marks.remove());
    const context = marks.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the charges.");
    const pen = context;
    const stick = new Image();
    stick.src = url("dynamite");
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(radius),
      // The hollow texture starts as any picture; the terrain runtime replaces it with the mask texture.
      assets: { textures: { ...Object.fromEntries(["sky", "ground", "rocks", "cart", "chips"].map(id => [id, url(id)])), holes: url("ground") } },
      onFrame({ frame, rendererStats, fps }) {
        time += frame.physics.fixedConsumedSeconds;
        fuse();
        count();
        draw();
        const now = performance.now();
        if (backend === "custom" || now - last < 200) return;
        last = now;
        host.report({ renderer: backend, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.tool, value: text.tools[tool] },
            { label: text.removed, value: removed },
            { label: text.rebuilt, value: rebuilt },
            { label: text.cart, value: `${loaded.size} / ${ROCKS.length}` },
          ] });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, renderer, rendererBackend: backend, dataScene } = runtime;
    if (!dataScene || !renderer.createPixelMaskTerrainTexture || !renderer.updatePixelMaskTerrainTexture) {
      throw new Error("Expected a Data Scene and terrain texture support.");
    }
    const create = renderer.createPixelMaskTerrainTexture.bind(renderer), update = renderer.updatePixelMaskTerrainTexture.bind(renderer);
    /** Turns the runtime's texture uploads of the mask into the hollow: rock in the picture, empty in the mask. */
    const hollow: PixelMaskTerrainTextureTarget = {
      createPixelMaskTerrainTexture(textureId, _terrain, options) {
        const empty = createPixelMaskTerrain({ width: WIDTH, height: HEIGHT, fill: "empty" });
        try { return create(textureId, empty, options); } finally { empty.destroy(); }
      },
      updatePixelMaskTerrainTexture(textureId, { rect, alpha }, options) {
        const cells = new Uint8Array(alpha.length);
        for (let y = 0; y < rect.height; y++) for (let x = 0; x < rect.width; x++) {
          const i = y * rect.width + x;
          cells[i] = original[(rect.y + y) * WIDTH + rect.x + x]! && alpha[i]! < 128 ? 255 : 0;
        }
        update(textureId, { rect, alpha: cells }, options);
      },
    };
    function releaseTerrain(): void {
      const previous = terrain;
      terrain = undefined;
      try { previous?.destroy(); } finally { previous?.terrain.destroy(); }
    }
    owner.own(releaseTerrain);
    owner.own(() => cancelAnimationFrame(queued));
    function installTerrain(): void {
      const mask: PixelMaskTerrain = createPixelMaskTerrain({ width: WIDTH, height: HEIGHT, data: original });
      try {
        terrain = createPixelMaskTerrainRuntime({ terrain: mask, texture: { target: hollow, textureId: engine.textureId("holes"), upload: { color: HOLLOW } },
          physics: { engine, baseSpec: { mode: "rigid", gravity: [0, GRAVITY], continuous: true, solver },
            chunkWidth: 32, chunkHeight: 24, maxDirtyChunksPerSync: 32, boundary } });
      } catch (error) { mask.destroy(); throw error; }
      removed = 0;
      rebuilt = 0;
      loaded = new Set();
      charges.length = 0;
      engine.configureFixedTimestep({ enabled: true, stepSeconds: STEP });
      engine.configureAutoRigidBodyStep({ gravityX: 0, gravityY: GRAVITY, continuous: true, ...solver });
      const handles = runtime.dataScene!.result.entityHandles;
      rocks = Object.fromEntries(ROCKS.map(rock => [rock, handles[`rock-${rock}`]!])) as Record<Rock, PhysicsEntityHandle>;
      for (const rock of ROCKS) {
        if (!engine.setPhysicsBodyMaterial(rocks[rock], MATERIALS[rock])) throw new Error(`The ${rock} material could not be applied.`);
      }
      engine.clearParticles();
      const chip = (cell: number, color: [number, number, number, number], extra: object) => ({
        texture: "chips", uv: { u0: cell / 4, v0: 0, u1: (cell + 1) / 4, v1: 1 }, startColor: color, endColor: [color[0], color[1], color[2], 0] as const, ...extra,
      });
      engine.setParticlePreset(PARTICLES.dirt, chip(0, [1, 1, 1, 1], { burstCount: 14, lifetime: [0.4, 0.8], speed: [60, 200], startSize: [6, 8], endSize: [4, 6], accelerationY: 500 }));
      engine.setParticlePreset(PARTICLES.stone, chip(1, [1, 1, 1, 1], { burstCount: 6, lifetime: [0.5, 0.9], speed: [80, 240], startSize: [6, 8], endSize: [6, 8], accelerationY: 600 }));
      engine.setParticlePreset(PARTICLES.grass, chip(2, [1, 1, 1, 1], { burstCount: 6, lifetime: [0.4, 0.7], speed: [40, 140], startSize: [6, 6], endSize: [4, 4], accelerationY: 400 }));
      engine.setParticlePreset(PARTICLES.spark, chip(3, [1, 1, 1, 1], { burstCount: 18, lifetime: [0.2, 0.45], speed: [160, 420], startSize: [8, 8], endSize: [2, 2], damping: 2 }));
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
          // Updating the brush does not replace the carved mask or the rocks.
          runtime.dataScene!.variables.set("brushRadius", radius);
        }
        host.showScene(next, "ground");
        last = -Infinity;
      });
    }
    /** Cells dug out of the cliff so far: the picture's rock cells that the mask no longer holds. */
    function dugCells(): number {
      return terrain ? solidCells - terrain.terrain.solidData().reduce((count, cell) => count + cell, 0) : 0;
    }
    /** Clears a circle of the mask (world units), rebuilds the touched collision chunks, and throws chips. */
    function carve(x: number, y: number, size: number, blast: boolean): number {
      if (!terrain) return 0;
      const cx = (x - boundary.originX) / CELL, cy = (y - boundary.originY) / CELL;
      if (cx < -size / CELL || cy < -size / CELL || cx >= WIDTH + size / CELL || cy >= HEIGHT + size / CELL) return 0;
      const before = removed, previous = terrain.terrain.version;
      const result = terrain.carveCircle(cx, cy, size / CELL);
      if (result.terrainVersion === previous) return 0;
      removed = dugCells();
      rebuilt = result.colliderChunksRebuilt;
      engine.spawnParticleBurst(PARTICLES.dirt, x, y);
      engine.spawnParticleBurst(PARTICLES.stone, x, y);
      if (blast) engine.spawnParticleBurst(PARTICLES.spark, x, y);
      else if (y < boundary.originY + 40) engine.spawnParticleBurst(PARTICLES.grass, x, y);
      for (const rock of ROCKS) engine.setPhysicsBodyVelocity(rocks[rock], ...nudge(rock, x, y, size, blast));
      last = -Infinity;
      return removed - before;
    }
    /** A blast throws nearby rocks away from its center; any dig wakes the rocks so they fall into new holes. */
    function nudge(rock: Rock, x: number, y: number, size: number, blast: boolean): [number, number] {
      const body = engine.getPhysicsEntity(rocks[rock]);
      if (!body) return [0, 0];
      const dx = body.x - x, dy = body.y - y, distance = Math.hypot(dx, dy), reach = size * BLAST.reach;
      if (!blast || distance >= reach || distance === 0) return [body.velocityX, body.velocityY];
      const push = BLAST.speed * (1 - distance / reach);
      return [body.velocityX + push * dx / distance, body.velocityY + push * dy / distance];
    }
    /** Lit charges go off after their fuse burns. */
    function fuse(): void {
      for (let i = charges.length - 1; i >= 0; i--) {
        const charge = charges[i]!;
        if (time - charge.at < FUSE_SECONDS) continue;
        charges.splice(i, 1);
        const size = radius * BLAST.scale, cells = carve(charge.x, charge.y, size, true);
        host.event({ kind: text.events.blast, detail: `${Math.round(charge.x)}, ${Math.round(charge.y)} · ${cells}`, tone: "exit" });
      }
    }
    /** A rock counts as loaded once it rests between the cart's walls. */
    function count(): void {
      for (const rock of ROCKS) {
        const body = engine.getPhysicsEntity(rocks[rock]);
        if (!body || loaded.has(rock) || body.y < CART.floor || body.x < CART.left || body.x > CART.right) continue;
        loaded.add(rock);
        host.event({ kind: text.events.loaded, detail: translate(text.rocks[rock]), tone: "enter" });
        last = -Infinity;
      }
    }
    function draw(): void {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      if (marks.width !== canvas.width) marks.width = canvas.width;
      if (marks.height !== canvas.height) marks.height = canvas.height;
      pen.setTransform(marks.width / width, 0, 0, marks.height / height, 0, 0);
      pen.clearRect(0, 0, width, height);
      if (!charges.length || !stick.complete || !stick.naturalWidth) return;
      pen.imageSmoothingEnabled = false;
      const snapshot = dataScene!.view.snapshot();
      const unit = (dataScene!.view.worldToScreen({ x: 100, y: 0 }, snapshot).x - dataScene!.view.worldToScreen({ x: 0, y: 0 }, snapshot).x) / 100;
      for (const charge of charges) {
        const at = dataScene!.view.worldToScreen(charge, snapshot), frame = Math.floor((time - charge.at) / 0.12) % 2;
        pen.drawImage(stick, frame * 12, 0, 12, 12, at.x - 12 * unit, at.y - 12 * unit, 24 * unit, 24 * unit);
      }
    }
    const choice = controls.choice({ label: text.tool, value: tool, options: TOOLS.map(value => ({ value, text: text.tools[value] })),
      onChange(value) { tool = value as Tool; last = -Infinity; } });
    const brush = controls.slider({ label: text.radius, value: radius, min: 8, max: 56, step: 4,
      onInput(value) { radius = value; refreshScene(); } });
    controls.hint(text.hint);
    canvas.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      const p = dataScene.view.pointerToWorld(event);
      if (tool === "dynamite") {
        charges.push({ x: p.x, y: p.y, at: time });
        host.event({ kind: text.events.lit, detail: `${Math.round(p.x)}, ${Math.round(p.y)}`, tone: "info" });
      } else carve(p.x, p.y, radius, false);
    }, { signal });
    installTerrain();
    host.showScene(documentFor(radius), "ground");
    runtime.start();
    return {
      reset() { radius = DEFAULT_RADIUS; tool = "shovel"; brush.set(radius); choice.set(tool); resetQueued = true; refreshScene(); },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
