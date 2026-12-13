import type { Engine } from "../pkg/ferrum_core.js";
import type { GameplayEntityHandle } from "./gameplayAuthoring.js";
import { sceneCompositionDiagnosticError } from "./diagnostics.js";
import { physicsEntityHandle } from "./physicsHandles.js";

/**
 * One low-frequency edit of an applied Data Scene sprite. Omitted fields keep their value. Pairs (`x`/`y`,
 * `width`/`height`, `originX`/`originY`) are given together.
 */
export interface DataSceneSpriteUpdate {
  entity: GameplayEntityHandle;
  /** World position. An entity with a physics body is moved through its body instead and rejects this. */
  x?: number;
  y?: number;
  /** false stops drawing the sprite and its ground shadow; the entity, body and playback keep running. */
  visible?: boolean;
  rotationRadians?: number;
  /** Positive size in world units. */
  width?: number;
  height?: number;
  /** Visual pivot, 0..1 across the sprite by convention. */
  originX?: number;
  originY?: number;
  /** Render color 0..1, multiplied with the texture: linear values when the scene uses linear color management. */
  tint?: readonly [number, number, number];
  /** 0..1 */
  opacity?: number;
}

export interface DataSceneSpriteState {
  visible: boolean;
  rotationRadians: number;
  width: number;
  height: number;
  originX: number;
  originY: number;
  tint: [number, number, number];
  opacity: number;
}

const MASK = { position: 1, visible: 2, visibleValue: 4, rotation: 8, size: 16, origin: 32, tint: 64, opacity: 128 } as const;
const VALUES = 11;

/** Atomic batch: invalid input throws; a stale handle, body-owned position or engine rejection returns false. */
export function updateDataSceneSprites(engine: Engine, updates: readonly DataSceneSpriteUpdate[]): boolean {
  if (!Array.isArray(updates)) fail("spriteUpdates", "must be an array");
  const handles = new Uint32Array(updates.length * 3);
  const values = new Float32Array(updates.length * VALUES);
  for (let index = 0; index < updates.length; index++) {
    const path = `spriteUpdates[${index}]`;
    const update = updates[index];
    if (typeof update !== "object" || update === null || Array.isArray(update)) fail(path, "must be an object");
    const handle = physicsEntityHandle(update.entity);
    let mask = 0;
    const slot = index * VALUES;
    const pair = (a: "x" | "width" | "originX", b: "y" | "height" | "originY", bit: number, offset: number, positive = false): void => {
      if (update[a] === undefined && update[b] === undefined) return;
      if (update[a] === undefined || update[b] === undefined) fail(`${path}.${a}`, `${a} and ${b} are given together`);
      values[slot + offset] = f32(update[a], `${path}.${a}`, positive);
      values[slot + offset + 1] = f32(update[b], `${path}.${b}`, positive);
      mask |= bit;
    };
    pair("x", "y", MASK.position, 0);
    pair("width", "height", MASK.size, 3, true);
    pair("originX", "originY", MASK.origin, 5);
    if (update.visible !== undefined) {
      if (typeof update.visible !== "boolean") fail(`${path}.visible`, "must be a boolean");
      mask |= MASK.visible | (update.visible ? MASK.visibleValue : 0);
    }
    if (update.rotationRadians !== undefined) {
      values[slot + 2] = f32(update.rotationRadians, `${path}.rotationRadians`);
      mask |= MASK.rotation;
    }
    if (update.tint !== undefined) {
      if (!Array.isArray(update.tint) || update.tint.length !== 3) fail(`${path}.tint`, "must be [r, g, b]");
      update.tint.forEach((channel: unknown, offset: number) => { values[slot + 7 + offset] = unit(channel, `${path}.tint.${offset}`); });
      mask |= MASK.tint;
    }
    if (update.opacity !== undefined) {
      values[slot + 10] = unit(update.opacity, `${path}.opacity`);
      mask |= MASK.opacity;
    }
    handles.set([handle.entityId, handle.entityGeneration, mask], index * 3);
  }
  return engine.update_data_scene_sprites(handles, values);
}

/** Diagnostic read; avoid per-entity queries in the frame loop. */
export function dataSceneSpriteState(engine: Engine, entity: GameplayEntityHandle): DataSceneSpriteState | undefined {
  const handle = physicsEntityHandle(entity);
  const state = engine.data_scene_sprite_state(handle.entityId, handle.entityGeneration);
  if (state.length !== 10) return undefined;
  return {
    visible: state[0] !== 0, rotationRadians: state[1], width: state[2], height: state[3], originX: state[4], originY: state[5],
    tint: [state[6], state[7], state[8]], opacity: state[9],
  };
}

/**
 * Cold edit of a rectangle of the Data Scene grid (`physics.collisionTilemap`). `tiles` is one id that fills the
 * rectangle or `width * height` row-major ids; each is 0 or a declared definition. Collision and graphics change
 * together. Invalid input throws; out-of-grid cells, undeclared ids or a native rejection return false.
 */
export function setDataSceneCollisionTiles(
  engine: Engine, column: number, row: number, width: number, height: number, tiles: number | ArrayLike<number>,
): boolean {
  const cells = typeof tiles === "number" ? [tiles] : Array.from(tiles);
  for (const [name, value] of [["column", column], ["row", row], ["width", width], ["height", height]] as const) {
    if (!Number.isInteger(value) || value < 0 || value > 0xffff_ffff) fail(`collisionTiles.${name}`, "must be a non-negative integer");
  }
  cells.forEach((id, index) => {
    if (!Number.isInteger(id) || id < 0 || id > 0xffff_ffff) fail(`collisionTiles.tiles.${index}`, "must be a non-negative integer tile id");
  });
  return engine.set_data_scene_collision_tiles(column, row, width, height, Uint32Array.from(cells));
}

function f32(value: unknown, path: string, positive = false): number {
  if (typeof value !== "number" || !Number.isFinite(Math.fround(value)) || (positive && !(Math.fround(value) > 0)))
    fail(path, positive ? "must be a positive finite f32 number" : "must be a finite f32 number");
  return value;
}
function unit(value: unknown, path: string): number {
  if (typeof value !== "number" || !(value >= 0 && value <= 1)) fail(path, "must be a number in [0, 1]");
  return value;
}
function fail(path: string, message: string): never { throw sceneCompositionDiagnosticError(path, message); }
