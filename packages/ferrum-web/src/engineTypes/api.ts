/// <reference lib="esnext.disposable" preserve="true" />
import type { FerrumUnifiedPhysicsApi } from "../unifiedPhysics.js";
import type { FerrumRuntimeCheckpointApi } from "../runtimeCheckpoint.js";
import type { FerrumGameplayObservationApi } from "../gameplayObservation.js";

import type { PhysicsSolverStateBuffer } from "./physicsBodies.js";

import type { AudioPoseBufferView } from "../audioPoseBuffer.js";
import type { DataSceneCombatCrowdStats } from "../dataSceneCombatCrowd.js";
import type { DataSceneCombatNavigationStats, DataSceneCombatNavigationSchedulerStats } from "../dataSceneCombatNavigation.js";
import type { FerrumSpatialApi } from "../dataSceneSpatial.js";
import type { DataSceneMoveOptions, DataSceneMoveStatus } from "../dataSceneMovement.js";
import type { DataSceneMovementAnimationSpec } from "../dataSceneMovementAnimation.js";
import type { DataSceneGameplayOptions, DataSceneCombatStats } from "../dataSceneGameplay.js";
import type { DataSceneNavigationSpec } from "../dataSceneNavigation.js";
import type { DataSceneCollisionTilemapOptions } from "../dataSceneCollisionTilemap.js";
import type { DirectionalLight2D } from "../lightingTypes.js";
import type { DataSceneGroundShadowStats } from "../dataSceneSun.js";
import type { DataSceneSpriteAnimationSetSpec, DataSceneSpriteAnimationUpdate, DataSceneSpriteAnimationState } from "../dataSceneSpriteAnimation.js";
import type { DataSceneCameraOptions } from "../dataSceneCamera.js";
import type { AssetLoadOptions, AssetLoadProgressCallback, AssetManifest, AssetReleasePayload, LoadedAssets } from "../assetLoader";
import type { BuiltInShooterStateSnapshot } from "../builtInShooterStateSnapshot.js";
import type {
  BuiltInShooterStateAccessor,
  RenderCommandAccessor,
} from "../bufferAccessors.js";
import type {
  BehaviorRecipeApplyResult,
  BehaviorRecipeCommand,
  BehaviorRecipeDocumentSpec,
  ResolvedBehaviorRecipeDocument,
} from "../behaviorRecipes.js";
import type {
  ApplyBehaviorStateMachineStateCommandsOptions,
  BehaviorStateMachineDocumentSpec,
  BehaviorStateMachineRuntimeInstallOptions,
  BehaviorStateMachineRuntimeInstallPlan,
  BehaviorStateMachineRuntimeInstallResult,
  BehaviorStateMachineStateCommandApplyResult,
  BehaviorStateMachineStateCommandOptions,
  BehaviorStateMachineStateCommandPlan,
  BehaviorStateMachineStateCommandPreflightResult,
  ResolvedBehaviorStateMachineDocument,
} from "../behaviorStateMachine.js";
import type { ResolvedShooterGameSpec, ShooterGameSpec } from "../gameSpec";
import type {
  ApplyFactionRelationTableOptions,
  ApplyFactionRelationTableResult,
  ApplyGameplayBehaviorCommandsOptions,
  FactionRelationTableSpec,
  GameplayEntityHandle,
  GameplayEntityHandleMap,
  GameplayPrefabRegistration,
  RegisterGameplayPrefabsOptions,
  RegisterGameplayPrefabsResult,
} from "../gameplayAuthoring.js";
import type { InputSnapshot } from "../inputManager";
import type { ParticlePresetConfig } from "../particlePreset";
import type { EffectEventRuntimeOptions } from "../effectEventRuntime.js";
import type { FerrumBitmapTextApi } from "../worldText.js";
import type { DataSceneGameState, GameStateCode } from "../gameState.js";
import type { PhysicsMode, ResolvedPhysicsSpec } from "../physicsSpec.js";
import type { PhysicsBodyStateBufferSnapshot } from "../physicsBodyStateBuffer.js";
import type {
  PhysicsBodyContactHit,
  PhysicsBodyManifoldHit,
  PhysicsBodyQueryHit,
  PhysicsRaycastBodyHit,
  PhysicsRigidContactImpulseHit,
  PhysicsShapeCastBodyHit,
  PhysicsTileContactHit,
  PhysicsTileManifoldHit,
  PhysicsTileRaycastHit,
  PhysicsTileShapeCastHit,
} from "../wasmBridge";
import type {
  AssetHost,
  FixedTimestepOptions,
  PhysicsDebugOptions,
  PhysicsRigidBodyStepOptions,
  PhysicsRigidBodyStepStats,
  ShooterSoundIds,
  ShooterTextureIds,
} from "./frame.js";
import type {
  PhysicsBodyColliderOptions,
  PhysicsBodyColliderSnapshot,
  PhysicsBodyHeightSpan,
  PhysicsHd2dKinematicMoveOptions,
  PhysicsHd2dKinematicMoveResult,
  PhysicsKinematicControllerOptions,
  PhysicsEntityHandle,
  PhysicsEntitySnapshot,
  PhysicsRigidBodyMassProperties,
  PhysicsRigidBodyMaterial,
  PhysicsRigidBodySpawnOptions,
  PhysicsRigidBodyTuning,
} from "./physicsBodies.js";
import type { PhysicsJointHandle, PhysicsJointSnapshot, PhysicsJointSpawnOptions } from "./physicsJoints.js";
import type {
  PhysicsAabbBodyQuery,
  PhysicsAabbBodyShapeCastQuery,
  PhysicsAabbTileObstacleContactQuery,
  PhysicsAabbTileObstacleManifoldQuery,
  PhysicsAabbTileObstacleShapeCastQuery,
  PhysicsBodyContactQuery,
  PhysicsBodyManifoldQuery,
  PhysicsCapsuleBodyQuery,
  PhysicsCapsuleBodyShapeCastQuery,
  PhysicsCircleBodyQuery,
  PhysicsCircleBodyShapeCastQuery,
  PhysicsConvexPolygonBodyQuery,
  PhysicsConvexPolygonBodyShapeCastQuery,
  PhysicsNearestBodyHit,
  PhysicsNearestBodyQuery,
  PhysicsNearestTileObstacleHit,
  PhysicsNearestTileObstacleQuery,
  PhysicsOrientedBoxBodyQuery,
  PhysicsOrientedBoxBodyShapeCastQuery,
  PhysicsPointBodyQuery,
  PhysicsRaycastBodyQuery,
  PhysicsRaycastTileObstacleQuery,
  PhysicsSegmentCastBodyQuery,
  PhysicsSegmentCastTileObstacleQuery,
  PhysicsShapeCastMotionQuery,
  PhysicsTileShapeCastMotionQuery,
  ShooterTileBridgePortalMetadata,
  ShooterTileHd2dMetadata,
  TilemapNavigationPath,
  TilemapNavigationPathQuery,
  TilemapNavigationWaypoint,
  TilemapNavigationWaypointQuery,
  TilemapRectEditOptions,
} from "./physicsQueries.js";

export interface EngineLifecycleSnapshot {
  timeSeconds: number;
  score: number;
  entityCount: number;
  gameState: GameStateCode;
  spriteCount: number;
}

export interface EngineLifecycleHooks {
  onStart?(snapshot: EngineLifecycleSnapshot): void;
  onPause?(snapshot: EngineLifecycleSnapshot): void;
  onResume?(snapshot: EngineLifecycleSnapshot): void;
  onStop?(snapshot: EngineLifecycleSnapshot): void;
  onDestroy?(snapshot: EngineLifecycleSnapshot): void;
}

export interface CreateEngineOptions {
  /** FrameState에 decoded audio event object 배열을 포함할지 여부입니다. 기본값은 true입니다. */
  includeAudioEvents?: boolean;
  /** Rust collision lifecycle tracking과 FrameState decoded collision event 배열을 켤지 여부입니다. 기본값은 false입니다. */
  includeCollisionEvents?: boolean;
  /** FrameState에 gameplay event buffer와 decoded object 배열을 포함할지 여부입니다. 기본값은 true입니다. */
  includeGameplayEvents?: boolean;
  /** FrameState에 presentation effect event buffer와 decoded object 배열을 포함할지 여부입니다. 기본값은 true입니다. */
  includeEffectEvents?: boolean;
  /** EffectEvent frame-end dispatch를 켤 때 사용합니다. 기본값은 disabled입니다. */
  effectEvents?: EffectEventRuntimeOptions | false;
  /** Rust core에서 physics debug line buffer를 만들지 여부입니다. 기본값은 false입니다. */
  enablePhysicsDebugLines?: boolean | PhysicsDebugOptions;
  /** Physics debug line category 옵션입니다. enablePhysicsDebugLines=true면 기본 broadphase/contact를 사용합니다. */
  physicsDebugOptions?: PhysicsDebugOptions;
  /** FrameState에 decoded physics debug line object 배열을 포함할지 여부입니다. 기본값은 false입니다. */
  includePhysicsDebugLines?: boolean;
  /** Simulation clock. 무옵션 생성은 native variable/automatic입니다.
   * 명시 unified 정책은 기존 fixed 기본값을 유지하며 enabled=false도 native로 실행합니다. */
  fixedTimestep?: boolean | FixedTimestepOptions;
  /** Engine-owned default selection across scenes. Omitted selects native planar
   * variable/automatic physics. legacy explicitly selects the compatibility path.
   * unified retains its fixed/automatic default; fixedTimestep overrides its clock.
   * Native none is rejected. Scene-local physics remains until the next different scene.
   */
  physicsBackend?: "legacy" | "unified";
  /** Runtime physics mode override. 지정하면 Game Spec의 physics.mode보다 우선합니다. */
  physicsMode?: PhysicsMode;
  /** Platform lifecycle callbacks. These receive snapshots only and must not own simulation state. */
  lifecycle?: EngineLifecycleHooks;
}
export interface FerrumLifecycleApi {
  /** Module-wide allocated Wasm capacity; not live heap usage or leak proof. */
  memoryStats(): EngineMemoryStats;
  start(): void;
  pause(): void;
  resume(): void;
  stop(): void;
  /**
   * Runs exactly one frame now, as the animation loop would: input, simulation, frame callbacks and
   * rendering. For tests and play checks. Works before `start()`, after `pause()` or after `stop()`,
   * and throws while the loop is running or inside a frame callback. `deltaSeconds` defaults to 1/60;
   * use 0 or 0.0001..0.05, the loop's own range.
   */
  stepFrame(deltaSeconds?: number): void;
  destroy(): void;
  time(): number;
  version(): string;
}

export interface EngineMemoryStats {
  /** Current linear memory capacity in bytes, shared by engines in this Wasm module. */
  wasmLinearMemoryBytes: number;
}

export interface FerrumBufferAccessorApi {
  /** Rust에서 읽은 layout을 고정해 frame마다 재사용할 render command accessor를 만듭니다. */
  createRenderCommandAccessor(): RenderCommandAccessor;
  /** Rust에서 읽은 layout을 고정해 snapshot마다 재사용할 Built-in Shooter accessor를 만듭니다. */
  createBuiltInShooterStateAccessor(): BuiltInShooterStateAccessor;
}

export interface FerrumSceneApi {
  score(): number;
  entityCount(): number;
  gameState(): GameStateCode;
  spriteCount(): number;
  resetGame(): void;
  dataSceneState(): DataSceneGameState | undefined;
  pauseDataScene(): boolean;
  resumeDataScene(): boolean;
  completeDataScene(): boolean;
  builtInShooterPlayerHandle(): GameplayEntityHandle | undefined;
  builtInPlatformerPlayerHandle(): GameplayEntityHandle | undefined;
  builtInBreakoutPaddleHandle(): GameplayEntityHandle | undefined;
  builtInBreakoutBallHandle(): GameplayEntityHandle | undefined;
  /** Low-frequency authoring hook for an existing generation-safe scene entity. */
  setBuiltInSceneEntityPosition(handle: GameplayEntityHandle, x: number, y: number): boolean;
  captureShooterStateSnapshot(): BuiltInShooterStateSnapshot | undefined;
  restoreShooterStateSnapshot(snapshot: BuiltInShooterStateSnapshot): boolean;
  useDataScene(): void;
  /** Camera follow resolves generation-safe transforms in Rust, before rendering. */
  setDataSceneCamera(options: DataSceneCameraOptions): boolean;
  setDataSceneGroundYScale(scale: number): boolean;
  setDataSceneSun(light: DirectionalLight2D | false): boolean;
  dataSceneGroundShadowStats(): DataSceneGroundShadowStats;
  configureDataSceneSpriteAnimation(entity: GameplayEntityHandle, clips: DataSceneSpriteAnimationSetSpec): boolean;
  /** Cold atomic batch. Omitted normalTextureId detaches; no per-frame entity calls. */
  /** Atomically configure flat-sprite borders, or detach with nineSlice omitted. */
  configureSpriteNineSlices(updates: readonly import("../spriteNineSlice.js").SpriteNineSliceUpdate[]): boolean;
  configureSpriteNormalMaterials(updates: readonly { entity: GameplayEntityHandle; normalTextureId?: number }[]): boolean;
  configureSpriteLightingMaterials(updates: readonly { entity: GameplayEntityHandle; lighting?: import("../spriteLighting.js").SpriteLightingMaterialSpec }[]): boolean;
  configureSpriteSurfaceMaterials(updates: readonly {entity:GameplayEntityHandle;surface?:import("../spriteSurface.js").SpriteSurfaceMaterialSpec}[]):boolean;
  /** Opt-in idle/walk and facing policy for the primary actor. false preserves playback and detaches. */
  configureDataSceneMovementAnimation(spec: DataSceneMovementAnimationSpec | false): boolean;
  /** Atomic batch. Duplicate/stale handles or unknown clip/frame reject the entire batch. */
  updateDataSceneSpriteAnimations(updates: readonly DataSceneSpriteAnimationUpdate[]): boolean;
  /** Diagnostic read; avoid per-entity queries in the frame loop. */
  dataSceneSpriteAnimationState(entity: GameplayEntityHandle): DataSceneSpriteAnimationState | undefined;
  /**
   * Cold atomic batch that moves, hides, turns, resizes, re-pivots or recolors applied Data Scene sprites by handle,
   * without reapplying the scene. Invalid input throws; a stale handle or a body-owned position returns false.
   */
  updateDataSceneSprites(updates: readonly import("../dataSceneSpriteUpdates.js").DataSceneSpriteUpdate[]): boolean;
  /** Diagnostic read; avoid per-entity queries in the frame loop. */
  dataSceneSpriteState(entity: GameplayEntityHandle): import("../dataSceneSpriteUpdates.js").DataSceneSpriteState | undefined;
  useBreakoutGame(): void;
  usePlatformerGame(): void;
  setViewportSize(width: number, height: number): void;
  setGameSpec(spec: ShooterGameSpec): ResolvedShooterGameSpec;
  setShooterAtlasFrame(prefab: ShooterRuntimePrefab, frame: ShooterRuntimeAtlasFrame): boolean;
  setShooterTilemapTile(layerIndex: number, column: number, row: number, tileId: number): boolean;
  setShooterTilemapTilesRect(
    layerIndex: number,
    column: number,
    row: number,
    width: number,
    height: number,
    tileId: number,
    options?: TilemapRectEditOptions,
  ): boolean;
  setShooterTileHeightSpan(tileId: number, heightSpan: PhysicsBodyHeightSpan): boolean;
  clearShooterTileHeightSpan(tileId: number): boolean;
  setShooterTileHd2dMetadata(tileId: number, metadata: ShooterTileHd2dMetadata): boolean;
  clearShooterTileHd2dMetadata(tileId: number): boolean;
  setShooterTileBridgePortal(tileId: number, portal: ShooterTileBridgePortalMetadata): boolean;
  clearShooterTileBridgePortal(tileId: number): boolean;
  dataSceneCombatEnabled(): boolean;
  /** Low-frequency cumulative diagnostics; undefined on older Wasm builds. */
  dataSceneCombatStats(): DataSceneCombatStats | undefined;
  /** Whether this Wasm build executes primary-actor input/enemies projectiles in Data Scene combat. */
  supportsDataSceneInputProjectiles(): boolean;
  /** Native melee/dash input and timer actions with checkpoint state. */
  supportsDataSceneCombatActions(): boolean;
  supportsDataSceneSpawnPrefabs(): boolean;
  /** Exact native body/controller inheritance capability, independent of the legacy prefab packet. */
  supportsDataSceneSpawnPrefabPhysics(): boolean;
  supportsDataSceneProjectileVisuals(): boolean;
  /** Whether the native build supports complete Data Scene combat checkpoint capture/restore. */
  supportsDataSceneCombatProgress(): boolean;
  /** Named static projectile presentation with checkpoint v2 support. */
  supportsDataSceneProjectilePrefabs(): boolean;
  supportsDataSceneCombatNavigation(): boolean;
  /** Native Y-up capsule Chase authoring and stop-distance bindings. */
  supportsDataSceneNativeCombatNavigation(): boolean;
  /** Native capsule peer forecasts and terrain-safe local steering. */
  supportsDataSceneNativeCombatCrowd(): boolean;
  /** Native SeekTarget/Accelerate with shared route/crowd budgets. */
  supportsDataSceneNativeCombatMovement(): boolean;
  supportsDataSceneCombatMovement(): boolean;
  supportsDataSceneCombatNavigationScheduler(): boolean;
  dataSceneCombatNavigationSchedulerStats(): DataSceneCombatNavigationSchedulerStats | undefined;
  supportsDataSceneCombatCrowd(): boolean;
  dataSceneCombatCrowdStats(): DataSceneCombatCrowdStats | undefined;
  dataSceneCombatNavigationStats(): DataSceneCombatNavigationStats | undefined;
  configureDataSceneGameplay(options: DataSceneGameplayOptions): boolean;
  configureDataSceneNavigation(spec: DataSceneNavigationSpec, entityHandles?: Readonly<Record<string, GameplayEntityHandle>>): boolean;
  configureDataSceneCollisionTilemap(options: DataSceneCollisionTilemapOptions | false): boolean;
  /**
   * Cold edit of a rectangle of the Data Scene grid without reapplying the scene. `tiles` is one id for the whole
   * rectangle or `width * height` row-major ids, each 0 or declared. Invalid input throws; other rejections return false.
   */
  setDataSceneCollisionTiles(column: number, row: number, width: number, height: number, tiles: number | ArrayLike<number>): boolean;
  setDataSceneNavigationCost(column: number, row: number, cost: number): boolean;
  clearDataSceneNavigation(): boolean;
  /** Request a Rust-owned route for the primary actor; rejection preserves any active route. */
  moveDataSceneActorTo(options: DataSceneMoveOptions): boolean;
  cancelDataSceneMove(): boolean;
  /** Low-frequency diagnostic; undefined outside Data Scene. */
  dataSceneMoveStatus(): DataSceneMoveStatus | undefined;
  setShooterTilemapNavigationCost(layerIndex: number, column: number, row: number, cost: number): boolean;
  queryTilemapNavigationWaypoint(query: TilemapNavigationWaypointQuery): TilemapNavigationWaypoint | undefined;
  queryTilemapNavigationPath(query: TilemapNavigationPathQuery): TilemapNavigationPath | undefined;
  cameraX(): number;
  cameraY(): number;
  cameraGroundYScale(): number;
}

export type ShooterRuntimePrefab = "player" | "enemy" | "bullet";

export interface ShooterRuntimeAtlasFrame {
  texture: number;
  width: number;
  height: number;
  u0?: number;
  v0?: number;
  u1?: number;
  v1?: number;
}

export interface FerrumAssetApi {
  loadAssets(manifest: AssetManifest, onProgress?: AssetLoadProgressCallback, options?: AssetLoadOptions): Promise<LoadedAssets>;
  releaseAssets(assets: AssetReleasePayload): void;
  textureId(name: string): number;
  soundId(name: string): number;
  setTextureIds(textureIds: ShooterTextureIds): void;
  setSoundIds(soundIds: ShooterSoundIds): void;
}

export interface FerrumParticleApi {
  setParticlePreset(presetId: number, preset: ParticlePresetConfig): void;
  clearParticlePresets(): void;
  setShooterHitParticlePreset(presetId: number): void;
  clearShooterHitParticlePreset(): void;
  setParticleSeed(seed: number): void;
  spawnParticleBurst(presetId: number, x: number, y: number): number;
  clearParticles(): void;
  particleCount(): number;
  particleCapacity(): number;
}

export interface FerrumPhysicsRuntimeApi {
  configurePhysicsRuntime(spec: ResolvedPhysicsSpec): ResolvedPhysicsSpec;
  /** Cold mode/clock/capability preflight. Does not allocate native bodies or step simulation. */
  validatePhysicsRuntime(spec: ResolvedPhysicsSpec): void;
  /** Reads the authoritative backend. Native component views are not JSON solver saves. */
  physicsBackend(): "legacy" | "unified-3d";
  /** Native boolean/omitted-step changes preserve the world's nominal step.
   * Rejected native changes preserve clock, render interpolation and diagnostic metadata. */
  configureFixedTimestep(options: boolean | FixedTimestepOptions): void;
  configureAutoRigidBodyStep(options: boolean | PhysicsRigidBodyStepOptions): void;
  setPhysicsDebugLinesEnabled(enabled: boolean | PhysicsDebugOptions): void;
  setPhysicsDebugOptions(options: PhysicsDebugOptions): void;
  stepRigidBodies(
    deltaSeconds: number,
    options?: PhysicsRigidBodyStepOptions,
  ): PhysicsRigidBodyStepStats;
}

export interface FerrumPhysicsBodyApi {
  spawnRigidBody(options: PhysicsRigidBodySpawnOptions): PhysicsEntityHandle;
  addPhysicsBodyCollider(handle: PhysicsEntityHandle, options: PhysicsBodyColliderOptions): boolean;
  getPhysicsBodyColliderCount(handle: PhysicsEntityHandle): number;
  getPhysicsBodyCollider(
    handle: PhysicsEntityHandle,
    colliderIndex: number,
  ): PhysicsBodyColliderSnapshot | undefined;
  getPhysicsEntity(handle: PhysicsEntityHandle): PhysicsEntitySnapshot | undefined;
  capturePhysicsBodyStateBuffer(handles: readonly PhysicsEntityHandle[]): PhysicsBodyStateBufferSnapshot;
  restorePhysicsBodyStateBuffer(snapshot: PhysicsBodyStateBufferSnapshot): boolean;
  capturePhysicsSolverState(handles: readonly PhysicsEntityHandle[]): PhysicsSolverStateBuffer;
  restorePhysicsSolverState(buffer: PhysicsSolverStateBuffer): boolean;
  /** Cold-path, synchronous entity/solver transaction; runtime configuration is separate. */
  withPhysicsWorldTransaction<T>(operation: () => T): T;
  despawnPhysicsEntity(handle: PhysicsEntityHandle): boolean;
  setPhysicsBodyPosition(handle: PhysicsEntityHandle, x: number, y: number): boolean;
  setPhysicsBodyVelocity(handle: PhysicsEntityHandle, velocityX: number, velocityY: number): boolean;
  setPhysicsBodyFixedRotation(handle: PhysicsEntityHandle, fixed: boolean): boolean;
  setPhysicsBodyRotation(handle: PhysicsEntityHandle, rotationRadians: number): boolean;
  setPhysicsBodyAngularVelocity(handle: PhysicsEntityHandle, radiansPerSecond: number): boolean;
  setPhysicsBodyHeightSpan(handle: PhysicsEntityHandle, span: PhysicsBodyHeightSpan): boolean;
  clearPhysicsBodyHeightSpan(handle: PhysicsEntityHandle): boolean;
  getPhysicsBodyHeightSpan(handle: PhysicsEntityHandle): PhysicsBodyHeightSpan | undefined;
  moveHd2dKinematicBodyWithTilemap(
    handle: PhysicsEntityHandle,
    options: PhysicsHd2dKinematicMoveOptions,
  ): PhysicsHd2dKinematicMoveResult | undefined;
  /** Replaces native planar component-controller settings; false restores defaults. */
  configureDataSceneKinematicController(
    handle: PhysicsEntityHandle,
    options: PhysicsKinematicControllerOptions | false,
  ): boolean;
  setPhysicsBodyEnabled(handle: PhysicsEntityHandle, enabled: boolean): boolean;
  setPhysicsColliderOffset(handle: PhysicsEntityHandle, offsetX: number, offsetY: number): boolean;
  setPhysicsColliderEnabled(handle: PhysicsEntityHandle, enabled: boolean): boolean;
  setPhysicsColliderMaterial(
    handle: PhysicsEntityHandle,
    material: PhysicsRigidBodyMaterial,
  ): boolean;
  setPhysicsBodyColliderMaterial(
    handle: PhysicsEntityHandle,
    colliderIndex: number,
    material: PhysicsRigidBodyMaterial,
  ): boolean;
  clearPhysicsColliderMaterial(handle: PhysicsEntityHandle): boolean;
  setPhysicsBodyMassProperties(
    handle: PhysicsEntityHandle,
    properties: PhysicsRigidBodyMassProperties,
  ): boolean;
  setPhysicsBodyTuning(handle: PhysicsEntityHandle, tuning: PhysicsRigidBodyTuning): boolean;
  setPhysicsBodyMaterial(handle: PhysicsEntityHandle, material: PhysicsRigidBodyMaterial): boolean;
  applyPhysicsBodyForce(handle: PhysicsEntityHandle, forceX: number, forceY: number): boolean;
  applyPhysicsBodyImpulse(handle: PhysicsEntityHandle, impulseX: number, impulseY: number): boolean;
  applyPhysicsBodyTorque(handle: PhysicsEntityHandle, torque: number): boolean;
  applyPhysicsBodyAngularImpulse(handle: PhysicsEntityHandle, angularImpulse: number): boolean;
}

export interface FerrumPhysicsJointApi {
  setPhysicsJointLoadLimits(handle: PhysicsJointHandle, limits: { breakForce?: number; breakTorque?: number }): boolean;
  spawnPhysicsJoint(options: PhysicsJointSpawnOptions): PhysicsJointHandle;
  getPhysicsJoint(handle: PhysicsJointHandle): PhysicsJointSnapshot | undefined;
  clearPhysicsJoint(handle: PhysicsJointHandle): boolean;
  setPhysicsJointEnabled(handle: PhysicsJointHandle, enabled: boolean): boolean;
}

export interface FerrumPhysicsQueryApi {
  configurePhysicsImpactFeedback(profiles: readonly import("../physicsImpactFeedback.js").PhysicsImpactFeedbackProfile[]): void;
  physicsImpactFeedbackStats(): import("../physicsImpactFeedback.js").PhysicsImpactFeedbackStats;
  configurePhysicsDiagnostics(enabled: boolean): void;
  queryPhysicsDiagnostics(): import("../physicsDiagnostics.js").PhysicsDiagnostics;
  drainPhysicsJointBreaks(): import("../physicsDiagnostics.js").PhysicsJointBreakEvents;
  batchCastBodies(requests: readonly import("./physicsQueries.js").PhysicsBatchCastRequest[]): readonly import("./physicsQueries.js").PhysicsBatchCastResult[];
  queryNearestBody(query: PhysicsNearestBodyQuery): PhysicsNearestBodyHit | undefined;
  queryNearestTileObstacle(query: PhysicsNearestTileObstacleQuery): PhysicsNearestTileObstacleHit | undefined;
  queryBodyContacts(query?: PhysicsBodyContactQuery): readonly PhysicsBodyContactHit[];
  queryBodyManifolds(query?: PhysicsBodyManifoldQuery): readonly PhysicsBodyManifoldHit[];
  queryRigidContactImpulses(): readonly PhysicsRigidContactImpulseHit[];
  /** Opt-in impact collection. Defaults to minimum approach speed 1 world unit/second. */
  configurePhysicsContactImpacts(options: boolean | { minApproachSpeed?: number }): void;
  /** All fixed/substep impacts since the last update; non-destructive, capped at 4096. */
  queryPhysicsContactImpacts(): readonly PhysicsRigidContactImpulseHit[];
  getPhysicsContactImpactsDropped(): number;
  queryPointBodies(query: PhysicsPointBodyQuery): readonly PhysicsBodyQueryHit[];
  queryAabbBodies(query: PhysicsAabbBodyQuery): readonly PhysicsBodyQueryHit[];
  queryCircleBodies(query: PhysicsCircleBodyQuery): readonly PhysicsBodyQueryHit[];
  queryOrientedBoxBodies(query: PhysicsOrientedBoxBodyQuery): readonly PhysicsBodyQueryHit[];
  queryCapsuleBodies(query: PhysicsCapsuleBodyQuery): readonly PhysicsBodyQueryHit[];
  queryConvexPolygonBodies(query: PhysicsConvexPolygonBodyQuery): readonly PhysicsBodyQueryHit[];
  raycastBodies(query: PhysicsRaycastBodyQuery): readonly PhysicsRaycastBodyHit[];
  segmentCastBodies(query: PhysicsSegmentCastBodyQuery): readonly PhysicsRaycastBodyHit[];
  raycastTileObstacles(query: PhysicsRaycastTileObstacleQuery): readonly PhysicsTileRaycastHit[];
  segmentCastTileObstacles(query: PhysicsSegmentCastTileObstacleQuery): readonly PhysicsTileRaycastHit[];
  shapeCastAabbBodies(query: PhysicsAabbBodyShapeCastQuery): readonly PhysicsShapeCastBodyHit[];
  shapeCastCircleBodies(query: PhysicsCircleBodyShapeCastQuery): readonly PhysicsShapeCastBodyHit[];
  shapeCastOrientedBoxBodies(query: PhysicsOrientedBoxBodyShapeCastQuery): readonly PhysicsShapeCastBodyHit[];
  shapeCastCapsuleBodies(query: PhysicsCapsuleBodyShapeCastQuery): readonly PhysicsShapeCastBodyHit[];
  shapeCastConvexPolygonBodies(query: PhysicsConvexPolygonBodyShapeCastQuery): readonly PhysicsShapeCastBodyHit[];
  shapeCastAabbTileObstacles(query: PhysicsAabbTileObstacleShapeCastQuery): readonly PhysicsTileShapeCastHit[];
  queryAabbTileObstacleContacts(query: PhysicsAabbTileObstacleContactQuery): readonly PhysicsTileContactHit[];
  queryAabbTileObstacleManifolds(query: PhysicsAabbTileObstacleManifoldQuery): readonly PhysicsTileManifoldHit[];
}

export interface FerrumPhysicsApi
  extends FerrumPhysicsRuntimeApi,
    FerrumUnifiedPhysicsApi,
    FerrumPhysicsBodyApi,
    FerrumPhysicsJointApi,
    FerrumPhysicsQueryApi {}

export interface FerrumGameplayAuthoringApi {
  gameplayEntityExists(entity: GameplayEntityHandle): boolean;
  registerGameplayPrefabs(
    registrations: readonly GameplayPrefabRegistration[],
    options?: RegisterGameplayPrefabsOptions,
  ): RegisterGameplayPrefabsResult;
  applyGameplayBehaviorCommands(
    commands: readonly BehaviorRecipeCommand[],
    entityHandles: GameplayEntityHandleMap,
    options?: ApplyGameplayBehaviorCommandsOptions,
  ): BehaviorRecipeApplyResult;
  applyFactionRelationTable(
    table: FactionRelationTableSpec,
    options?: ApplyFactionRelationTableOptions,
  ): ApplyFactionRelationTableResult;
  installBehaviorStateMachineRuntime(
    document: BehaviorStateMachineDocumentSpec | ResolvedBehaviorStateMachineDocument,
    machineId: string,
    entity: GameplayEntityHandle,
    options?: BehaviorStateMachineRuntimeInstallOptions,
  ): BehaviorStateMachineRuntimeInstallResult;
  gameplayBehaviorState(entity: GameplayEntityHandle): number;
  /** Read-only, bounded selected entity query. Missing/stale handles return undefined. */
  gameplayEntityDiagnostics(entity: GameplayEntityHandle): {stateId?:number;health?:number;timer?:{id:number;remainingSeconds:number;fired:boolean};actions:readonly {id:number;remainingSeconds:number}[]} | undefined;
  createBehaviorStateMachineCurrentStateCommandPlan(
    document: BehaviorStateMachineDocumentSpec | ResolvedBehaviorStateMachineDocument,
    recipes: BehaviorRecipeDocumentSpec | ResolvedBehaviorRecipeDocument,
    installPlan: BehaviorStateMachineRuntimeInstallPlan,
    entity: GameplayEntityHandle,
    options?: BehaviorStateMachineStateCommandOptions,
  ): BehaviorStateMachineStateCommandPlan;
  applyBehaviorStateMachineStateCommands(
    plan: BehaviorStateMachineStateCommandPlan,
    entity: GameplayEntityHandle,
    options?: ApplyBehaviorStateMachineStateCommandsOptions,
  ): BehaviorStateMachineStateCommandApplyResult;
  preflightBehaviorStateMachineStateCommands(
    plan: BehaviorStateMachineStateCommandPlan,
    entity: GameplayEntityHandle,
    options?: ApplyBehaviorStateMachineStateCommandsOptions,
  ): BehaviorStateMachineStateCommandPreflightResult;
}

export type InputActionRuntimeControl = "space" | "enter" | "mouseLeft";
export type InputActionActivation = "down" | "pressed";

export interface InputActionRuntimeBinding {
  control: InputActionRuntimeControl;
  activation: InputActionActivation;
}

export interface FerrumInputActionApi {
  setInputActionBinding(actionId: number, bindingIndex: number, binding: InputActionRuntimeBinding): boolean;
  clearInputActionBindings(actionId: number): boolean;
  resetInputActionBindings(): void;
}

export interface FerrumEngine
  extends FerrumRuntimeCheckpointApi,
    FerrumGameplayObservationApi,
    FerrumSpatialApi,
    FerrumLifecycleApi,
    FerrumBufferAccessorApi,
    FerrumSceneApi,
    FerrumAssetApi,
    FerrumBitmapTextApi,
    FerrumParticleApi,
    FerrumPhysicsApi,
    FerrumGameplayAuthoringApi,
    FerrumInputActionApi {
  /** Borrowed native views; consume synchronously before any other Wasm call or memory growth. Max 65 handles. */
  queryAudioPoseBuffer(handles: Uint32Array): AudioPoseBufferView;
}

export interface ViewportSnapshot {
  width: number;
  height: number;
}

export type InputProvider = () => InputSnapshot;
export type ViewportProvider = () => ViewportSnapshot;
