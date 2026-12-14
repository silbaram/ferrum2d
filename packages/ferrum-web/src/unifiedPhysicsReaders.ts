import type { PhysicsEntityHandle } from "./engineTypes/physicsBodies.js";
import { physicsEntityHandleBuffer } from "./physicsHandles.js";
import { UNIFIED_PHYSICS_STATE_LAYOUT, type UnifiedPhysicsBodyStateBufferView } from "./unifiedPhysics.js";
import type { UnifiedPhysicsVector3 } from "./unifiedPhysicsAuthoring.js";
import { UNIFIED_PHYSICS_CHARACTER_LAYOUT, type UnifiedPhysicsCharacterStateBufferView } from "./unifiedPhysicsCharacters.js";
import { UNIFIED_PHYSICS_COLLISION_LAYOUT, type UnifiedPhysicsCollisionBufferView } from "./unifiedPhysicsCollisions.js";
import type { UnifiedPhysicsColliderHandle } from "./unifiedPhysicsQueries.js";

// Readable copies of the borrowed unified physics buffers. The engine APIs stay
// buffer based for bulk speed; these helpers trade one small object per row for
// named fields, so game code does not index layout offsets by hand.

/** One body row of `queryUnifiedPhysicsBodyStates`, copied out of Wasm memory. */
export interface UnifiedPhysicsBodyState {
  readonly entity: PhysicsEntityHandle;
  readonly position: UnifiedPhysicsVector3;
  /** XYZW unit quaternion. */
  readonly rotation: readonly [number, number, number, number];
  /** Rotation about +Z in radians, the only rotation a `planar-xy` body has. */
  readonly planarRotationRadians: number;
  readonly linearVelocity: UnifiedPhysicsVector3;
  readonly angularVelocity: UnifiedPhysicsVector3;
  readonly sleeping: boolean;
}

/** One character row of `queryUnifiedPhysicsCharacterStates`, copied out of Wasm memory. */
export interface UnifiedPhysicsCharacterState {
  readonly entity: PhysicsEntityHandle;
  /** Standing on a walkable surface at the end of the last physics tick. */
  readonly grounded: boolean;
  /** Sliding down a surface steeper than `maxSlopeAngle`. */
  readonly sliding: boolean;
  /** Upward movement hit a ceiling in the last tick. */
  readonly hitCeiling: boolean;
  readonly blockedByCharacter: boolean;
  readonly blockedByObstacle: boolean;
  /** A moving body (a platform, for example) carried the character in the last tick. */
  readonly carried: boolean;
  /** The collider under the character while grounded. A native physics identity, not an entity. */
  readonly groundCollider?: UnifiedPhysicsColliderHandle;
  /** Movement applied in the last tick, not the position. Read the position with `readUnifiedPhysicsBodyStates`. */
  readonly translation: UnifiedPhysicsVector3;
  /** `translation` divided by the fixed step. */
  readonly velocity: UnifiedPhysicsVector3;
  /** Part of `translation` that came from a carrying support. */
  readonly carryTranslation: UnifiedPhysicsVector3;
  /** Speed along the character's `up`, including gravity and jumps. */
  readonly verticalSpeed: number;
}

/** One side of a collider contact. */
export interface UnifiedPhysicsCollisionParticipant {
  /** The entity whose body owns the collider. Missing for terrain such as a collision tilemap. */
  readonly entity?: PhysicsEntityHandle;
  /** This collider is a sensor. */
  readonly sensor: boolean;
  /** Native collider identity, valid only in the current physics world. */
  readonly collider: UnifiedPhysicsColliderHandle;
  /** Authored terrain the contact came from: a tile (layer id, row-major tile index) or a spatial surface. */
  readonly terrain?: { readonly kind: "tile" | "spatial-surface"; readonly id: number; readonly tileIndex: number };
}

/** One row of `drainUnifiedPhysicsCollisionEvents` or `queryUnifiedPhysicsCollisionPairs`. */
export interface UnifiedPhysicsCollisionEvent {
  /** `active` rows come only from `queryUnifiedPhysicsCollisionPairs`. */
  readonly phase: "enter" | "exit" | "active";
  /** At least one of the two colliders is a sensor. */
  readonly sensor: boolean;
  /** An exit caused by removing a body or collider. */
  readonly removed: boolean;
  readonly first: UnifiedPhysicsCollisionParticipant;
  readonly second: UnifiedPhysicsCollisionParticipant;
}

/** A `planar-xy` pose for kinematic targets. */
export interface UnifiedPhysicsPlanarPose {
  readonly x: number;
  readonly y: number;
  /** Rotation about +Z in radians. Defaults to 0. */
  readonly rotationRadians?: number;
}

/** Packs entity handles into the `[entityId, generation, ...]` array the unified physics batch APIs take. */
export function encodePhysicsEntityHandles(handles: readonly PhysicsEntityHandle[]): Uint32Array<ArrayBuffer> {
  if (!Array.isArray(handles)) throw new Error("encodePhysicsEntityHandles() requires an array of entity handles.");
  return new Uint32Array(physicsEntityHandleBuffer(handles));
}

/** Copies every row of a body state view into objects. Call it before the next body state query. */
export function readUnifiedPhysicsBodyStates(view: UnifiedPhysicsBodyStateBufferView): UnifiedPhysicsBodyState[] {
  const L = UNIFIED_PHYSICS_STATE_LAYOUT;
  const { words, floats } = rows(view, L.stride, "body state");
  const states: UnifiedPhysicsBodyState[] = [];
  for (let row = 0; row < view.count * L.stride; row += L.stride) {
    const rotation = [floats[row + L.rotation], floats[row + L.rotation + 1],
      floats[row + L.rotation + 2], floats[row + L.rotation + 3]] as const;
    states.push({
      entity: { entityId: words[row + L.entityId], entityGeneration: words[row + L.entityGeneration] },
      position: vector(floats, row + L.position),
      rotation,
      planarRotationRadians: 2 * Math.atan2(rotation[2], rotation[3]),
      linearVelocity: vector(floats, row + L.linearVelocity),
      angularVelocity: vector(floats, row + L.angularVelocity),
      sleeping: (words[row + L.flags] & L.sleepingFlag) !== 0,
    });
  }
  return states;
}

/** Copies every row of a character state view into objects. Call it before the next character query. */
export function readUnifiedPhysicsCharacterStates(view: UnifiedPhysicsCharacterStateBufferView): UnifiedPhysicsCharacterState[] {
  const L = UNIFIED_PHYSICS_CHARACTER_LAYOUT;
  const { words, floats } = rows(view, L.stride, "character state");
  const states: UnifiedPhysicsCharacterState[] = [];
  for (let row = 0; row < view.count * L.stride; row += L.stride) {
    const flags = words[row + L.flags];
    states.push({
      entity: { entityId: words[row + L.entityId], entityGeneration: words[row + L.entityGeneration] },
      grounded: (flags & L.groundedFlag) !== 0,
      sliding: (flags & L.slidingFlag) !== 0,
      hitCeiling: (flags & L.ceilingFlag) !== 0,
      blockedByCharacter: (flags & L.blockedByCharacterFlag) !== 0,
      blockedByObstacle: (flags & L.blockedByObstacleFlag) !== 0,
      carried: (flags & L.carryPresentFlag) !== 0,
      ...((flags & L.groundPresentFlag) !== 0
        ? { groundCollider: { slot: words[row + L.groundCollider], generation: words[row + L.groundCollider + 1] } }
        : {}),
      translation: vector(floats, row + L.translation),
      velocity: vector(floats, row + L.velocity),
      carryTranslation: vector(floats, row + L.carryTranslation),
      verticalSpeed: floats[row + L.verticalSpeed],
    });
  }
  return states;
}

/**
 * Copies every collision row into objects. Call it before the next collision read. The view's
 * `droppedEvents` and `droppedTransitions` still tell whether events were lost.
 */
export function readUnifiedPhysicsCollisionEvents(view: UnifiedPhysicsCollisionBufferView): UnifiedPhysicsCollisionEvent[] {
  const C = UNIFIED_PHYSICS_COLLISION_LAYOUT;
  const { words } = rows(view, C.stride, "collision");
  const events: UnifiedPhysicsCollisionEvent[] = [];
  for (let row = 0; row < view.count * C.stride; row += C.stride) {
    const phase = words[row + C.phase], flags = words[row + C.flags];
    if (phase !== C.enter && phase !== C.exit && phase !== C.active) throw new Error(`Unknown collision phase ${phase}.`);
    events.push({
      phase: phase === C.enter ? "enter" : phase === C.exit ? "exit" : "active",
      sensor: (flags & C.sensorFlag) !== 0,
      removed: (flags & C.removedFlag) !== 0,
      first: participant(words, row + C.first),
      second: participant(words, row + C.second),
    });
  }
  return events;
}

/** The other side of a contact that involves `entity`, or undefined when neither side is that entity. */
export function unifiedPhysicsCollisionPartner(event: UnifiedPhysicsCollisionEvent,
  entity: PhysicsEntityHandle): UnifiedPhysicsCollisionParticipant | undefined {
  const same = (side: UnifiedPhysicsCollisionParticipant) => side.entity !== undefined
    && side.entity.entityId === entity.entityId && side.entity.entityGeneration === entity.entityGeneration;
  return same(event.first) ? event.second : same(event.second) ? event.first : undefined;
}

/**
 * Encodes `planar-xy` poses as the seven floats per body (x, y, z, qx, qy, qz, qw) that
 * `setUnifiedPhysicsKinematicTargets` takes: z and the X/Y quaternion parts are zero. Pass `into`
 * (exactly 7 floats per pose) to reuse one array every frame.
 */
export function encodeUnifiedPhysicsPlanarPoses(poses: readonly UnifiedPhysicsPlanarPose[],
  into?: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  if (!Array.isArray(poses)) throw new Error("encodeUnifiedPhysicsPlanarPoses() requires an array of poses.");
  if (into !== undefined && (!(into instanceof Float32Array) || into.length !== poses.length * 7))
    throw new Error("encodeUnifiedPhysicsPlanarPoses() into must be a Float32Array with 7 floats per pose.");
  const out = into ?? new Float32Array(poses.length * 7);
  poses.forEach((pose, index) => {
    const angle = pose.rotationRadians ?? 0;
    for (const [name, value] of [["x", pose.x], ["y", pose.y], ["rotationRadians", angle]] as const)
      if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`Planar pose ${index} ${name} must be a finite number.`);
    out.set([pose.x, pose.y, 0, 0, 0, Math.sin(angle / 2), Math.cos(angle / 2)], index * 7);
  });
  return out;
}

function rows(view: { count: number; stride: number; words: Uint32Array; floats?: Float32Array }, stride: number, name: string) {
  if (!view || view.stride !== stride || !Number.isSafeInteger(view.count) || view.count < 0
    || !(view.words instanceof Uint32Array) || view.words.length < view.count * stride)
    throw new Error(`Expected a unified physics ${name} buffer view.`);
  return { words: view.words, floats: view.floats ?? new Float32Array(view.words.buffer, view.words.byteOffset, view.words.length) };
}

function vector(floats: Float32Array, offset: number): UnifiedPhysicsVector3 {
  return [floats[offset], floats[offset + 1], floats[offset + 2]];
}

function participant(words: Uint32Array, base: number): UnifiedPhysicsCollisionParticipant {
  const C = UNIFIED_PHYSICS_COLLISION_LAYOUT;
  const flags = words[base + C.participantFlags], terrainKind = words[base + C.terrainKind];
  return {
    ...((flags & C.entityPresentFlag) !== 0
      ? { entity: { entityId: words[base + C.entity], entityGeneration: words[base + C.entity + 1] } }
      : {}),
    sensor: (flags & C.participantSensorFlag) !== 0,
    collider: { slot: words[base + C.collider], generation: words[base + C.collider + 1] },
    ...(terrainKind === C.tileTerrain || terrainKind === C.spatialSurfaceTerrain
      ? { terrain: { kind: terrainKind === C.tileTerrain ? "tile" as const : "spatial-surface" as const,
        id: words[base + C.terrainId], tileIndex: words[base + C.terrainTileIndex] } }
      : {}),
  };
}
