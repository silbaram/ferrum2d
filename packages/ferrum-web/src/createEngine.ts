import { markNativeFileCanonicalResolvers } from "./nativeFileAuthoringResolvers.js";
import { createGameplayObservationApi } from "./gameplayObservation.js";
import {markNativeFileCanonicalAuthoringAdapter} from "./dataSceneProgress.js";
import {markNativeFileCanonicalVariableAdapter} from "./dataSceneVariables.js";
import { registerResourceFacade, forgetResourceFacade } from "./nativeFileResourceOwners.js";
import { preflightDataScenePhysics } from "./dataScenePhysicsPreflight.js";
import { configureEncodedDataSceneCollisionTilemap } from "./dataSceneCollisionTilemap.js";
import { configureNativePhysicsSpec, nativePhysicsSpecPayload, usesNativePhysicsSpec, validatePhysicsSpecModeTransition } from "./physicsSpecNativeRuntime.js";
import { createRuntimeCheckpointApi } from "./runtimeCheckpoint.js";
import {createUnifiedPhysicsBindingApi} from "./unifiedPhysicsBindings.js";
import {createUnifiedPhysicsJointApi} from "./unifiedPhysicsJoints.js";
import { createUnifiedPhysicsControlApi } from "./unifiedPhysicsControls.js";
import { createUnifiedPhysicsApi } from "./unifiedPhysics.js";
import { createUnifiedPhysicsAuthoringApi } from "./unifiedPhysicsAuthoring.js";
import { createUnifiedPhysicsCharacterApi } from "./unifiedPhysicsCharacters.js";
import { createUnifiedPhysicsCommandApi } from "./unifiedPhysicsCommands.js";
import { spatialEnvironmentCapabilities, supportsSpatialEnvironment } from "./spatialEnvironmentFeatures.js";
import { supportsSpatialLightSelection } from "./spatialLightSelection.js";
import {supportsSpatialReceiverMasks} from "./spatialReceiverMasks.js";
import {supportsSpriteLightMasks} from "./spriteLightMasks.js";
import { createAssetLoadScope, throwIfAssetLoadAborted } from "./assetLoadTasks.js";
import { supportsDataSceneCombatCrowd, dataSceneCombatCrowdStats } from "./dataSceneCombatCrowd.js";
import { supportsDataSceneNativeCombatMovement, supportsDataSceneNativeCombatCrowd, supportsDataSceneNativeCombatNavigation, supportsDataSceneCombatMovement, supportsDataSceneCombatNavigationScheduler, dataSceneCombatNavigationSchedulerStats, supportsDataSceneCombatNavigation, dataSceneCombatNavigationStats } from "./dataSceneCombatNavigation.js";
import { spatialModelRegistry } from "./spatialModel.js";
import { createSpatialApi, spatialCameraValues } from "./dataSceneSpatial.js";
import { compileSpatialEnvironment } from "./spatialEnvironment.js";
import { createDataSceneMovementApi } from "./dataSceneMovement.js";
import { createDataSceneMovementAnimationApi } from "./dataSceneMovementAnimation.js";
import { attachDataSceneProgressAdapter, forgetDataSceneProgressContext } from "./dataSceneProgress.js";
import type { NativeCombatProgressRuntime } from "./dataSceneCombatProgress.js";
import { configureDataSceneGameplay, dataSceneCombatStats, dataSceneCombatEnabled, supportsDataSceneInputProjectiles, supportsDataSceneCombatActions, supportsDataSceneSpawnPrefabs, supportsDataSceneSpawnPrefabPhysics, supportsDataSceneProjectileVisuals, supportsDataSceneCombatProgress, supportsDataSceneProjectilePrefabs } from "./dataSceneGameplay.js";
import { configureDataSceneSun } from "./dataSceneSun.js";
import { dataSceneSpriteState, updateDataSceneSprites } from "./dataSceneSpriteUpdates.js";
import { configureDataSceneSpriteAnimation, prepareDataSceneSpriteAnimation, updateDataSceneSpriteAnimations, dataSceneSpriteAnimationState } from "./dataSceneSpriteAnimation.js";
import { configureDataSceneCamera } from "./dataSceneCamera.js";
import { configureSpriteNormals, supportsSpriteNormals } from "./spriteNormals.js";
import { configureSpriteLighting, supportsSpriteLighting } from "./spriteLighting.js";
import { configureSpriteSurface,supportsSpriteSurface } from "./spriteSurface.js";
import { configureSpriteNineSlices, supportsSpriteNineSlices } from "./spriteNineSlice.js";
import type { Engine } from "../pkg/ferrum_core";
import { applyShooterGameSpec } from "./gameSpec";
import type { ResolvedShooterGameSpec, ShooterGameSpec } from "./gameSpec";
import {
  applyBehaviorStateMachineStateCommands as applyBehaviorStateMachineStateCommandsToRuntime,
  createBehaviorStateMachineCurrentStateCommandPlan as createBehaviorStateMachineCurrentStateCommandPlanFromRuntime,
  installBehaviorStateMachineRuntime as installBehaviorStateMachineRuntimeOnEngine,
  preflightBehaviorStateMachineStateCommands as preflightBehaviorStateMachineStateCommandsToRuntime,
} from "./behaviorStateMachine.js";
import {
  applyFactionRelationTable as applyFactionRelationTableToRuntime,
  applyGameplayBehaviorCommands as applyGameplayBehaviorCommandsToRuntime,
  registerGameplayPrefabs as registerGameplayPrefabsOnRuntime,
} from "./gameplayAuthoring.js";
import {
  BUILT_IN_SHOOTER_STATE_FORMAT,
  BUILT_IN_SHOOTER_STATE_VERSION,
  validateBuiltInShooterStateSnapshot,
} from "./builtInShooterStateSnapshot.js";
import type { BuiltInShooterStateSnapshot } from "./builtInShooterStateSnapshot.js";
import { resolvePhysicsSpec } from "./physicsSpec.js";
import { requireNativeDebugGeometry } from "./physicsDebugCompatibility.js";
import { configureInitialPhysics, configureDefaultGamePhysics, usesDefaultNativePhysics, resolveDefaultGamePhysics, resolveDefaultPhysicsPolicySpec, resolveInitialPhysicsSpec, activateLegacySpatialDataScene, legacySpatialDataSceneAvailable, synchronizeDefaultPhysicsMetadata } from "./physicsDefaults.js";
import { registerLegacyJsonPhysicsRuntime } from "./physicsLegacyJsonRuntime.js";
import type { ResolvedPhysicsSpec } from "./physicsSpec.js";
import { finiteNumber, particlePresetId, resolveParticlePresetConfigForWasm, uint32Number } from "./particlePreset";
import type { ParticlePresetConfig } from "./particlePreset";
import { createPhysicsBodyApi } from "./physicsBodyApi.js";
import { createPhysicsJointApi } from "./physicsJointApi.js";
import { createPhysicsQueryApi } from "./physicsQueryApi.js";
import { attachDataSceneRuntimeEngineAdapter } from "./dataSceneRuntimeTarget.js";
import { attachNativePhysicsAuthoring } from "./nativePhysicsAuthoring.js";
import type {
  AssetHost,
  CreateEngineOptions,
  EngineLifecycleSnapshot,
  FerrumAssetApi,
  FerrumBufferAccessorApi,
  FerrumEngine,
  FerrumGameplayAuthoringApi,
  FerrumInputActionApi,
  FerrumLifecycleApi,
  FerrumParticleApi,
  FerrumPhysicsRuntimeApi,
  FerrumSceneApi,
  FixedTimestepOptions,
  FrameHandler,
  InputActionActivation,
  InputActionRuntimeBinding,
  InputActionRuntimeControl,
  InputProvider,
  PhysicsDebugOptions,
  PhysicsRigidBodyStepOptions,
  PhysicsRigidBodyStepStats,
  ShooterSoundIds,
  ShooterTextureIds,
  ViewportProvider,
} from "./engineTypes.js";
import type {
  BehaviorRecipeCommand,
  BehaviorRecipeDocumentSpec,
  ResolvedBehaviorRecipeDocument,
} from "./behaviorRecipes.js";
import type {
  ApplyBehaviorStateMachineStateCommandsOptions,
  BehaviorStateMachineDocumentSpec,
  BehaviorStateMachineRuntimeInstallOptions,
  BehaviorStateMachineRuntimeInstallPlan,
  BehaviorStateMachineStateCommandPreflightResult,
  BehaviorStateMachineStateCommandOptions,
  BehaviorStateMachineStateCommandPlan,
  ResolvedBehaviorStateMachineDocument,
} from "./behaviorStateMachine.js";
import type {
  ApplyGameplayBehaviorCommandsOptions,
  ApplyFactionRelationTableOptions,
  ApplyFactionRelationTableResult,
  FactionRelationTableSpec,
  GameplayEntityHandle,
  GameplayEntityHandleMap,
  GameplayPrefabRegistration,
  RegisterGameplayPrefabsOptions,
} from "./gameplayAuthoring.js";
import {
  applyFixedTimestepOptions,
  applyPhysicsDebugLineOptions,
  applyPhysicsRuntimeOptions,
  configureAutoRigidBodyStepOptions,
  physicsDebugFlags,
  stepRigidBodiesWithStats,
} from "./physicsRuntimeControls.js";
import { createTilemapSceneApi } from "./engineTilemapApi.js";
import { GameLoop } from "./gameLoop";
import { runFrame } from "./engineFramePipeline.js";
import type { FramePipelineContext, RenderFrameHandler } from "./engineFramePipeline.js";
import type { ShooterStateBufferView } from "./wasmBridge";
import { WasmBridge } from "./wasmBridge";
import { createBitmapTextApi } from "./worldText.js";
import { resolveDataSceneGameState, resolveGameStateCode } from "./gameState.js";
import { attachDataSceneVariableRuntimeEngineAdapter } from "./dataSceneVariables.js";
import { registerNativeFileEngineOwner, type DetachedEngineMetadata } from "./nativeFileEngineOwner.js";

export {
  PHYSICS_BODY_STATE_BUFFER_FORMAT,
  PHYSICS_BODY_STATE_BUFFER_VERSION,
  PHYSICS_BODY_STATE_FLOATS_PER_BODY,
  PHYSICS_BODY_STATE_U32S_PER_BODY,
  createPhysicsBodyStateBufferSnapshot,
} from "./physicsBodyStateBuffer.js";
export type { PhysicsBodyStateBufferSnapshot } from "./physicsBodyStateBuffer.js";

export type {
  ActionFrameDiagnostics,
  AssetHost,
  AudioBusConfig,
  CreateEngineOptions,
  EngineLifecycleHooks,
  EngineLifecycleSnapshot,
  EngineMemoryStats,
  FerrumAssetApi,
  FerrumBufferAccessorApi,
  FerrumEngine,
  FerrumGameplayAuthoringApi,
  FerrumInputActionApi,
  FerrumLifecycleApi,
  FerrumParticleApi,
  FerrumPhysicsApi,
  FerrumPhysicsBodyApi,
  FerrumPhysicsJointApi,
  FerrumPhysicsQueryApi,
  FerrumPhysicsRuntimeApi,
  FerrumSceneApi,
  FixedTimestepOptions,
  FrameHandler,
  FrameState,
  SpawnFrameDiagnostics,
  InputActionActivation,
  InputActionRuntimeBinding,
  InputActionRuntimeControl,
  InputProvider,
  PhysicsAabbBodyQuery,
  PhysicsAabbBodyShapeCastQuery,
  PhysicsAabbTileObstacleContactQuery,
  PhysicsAabbTileObstacleManifoldQuery,
  PhysicsAabbTileObstacleShapeCastQuery,
  PhysicsBodyHeightSpan,
  PhysicsBodyColliderOptions,
  PhysicsBodyColliderSnapshot,
  PhysicsBodyContactQuery,
  PhysicsBodyHeightSpanQuery,
  PhysicsBodyManifoldQuery,
  PhysicsCapsuleBodyQuery,
  PhysicsCapsuleBodyShapeCastQuery,
  PhysicsCircleBodyQuery,
  PhysicsCircleBodyShapeCastQuery,
  PhysicsColliderType,
  PhysicsCollisionLayer,
  PhysicsConvexPolygonBodyQuery,
  PhysicsConvexPolygonBodyShapeCastQuery,
  PhysicsConvexPolygonVertexBuffer,
  PhysicsDebugOptions,
  PhysicsEntityHandle,
  PhysicsEntitySnapshot,
  PhysicsFrameStats,
  PhysicsHd2dKinematicMoveOptions,
  PhysicsHd2dKinematicMoveResult,
  PhysicsKinematicControllerOptions,
  PhysicsJointBaseOptions,
  PhysicsJointHandle,
  PhysicsJointSnapshot,
  PhysicsJointSpawnOptions,
  PhysicsJointType,
  PhysicsMaterialSnapshot,
  PhysicsNearestBodyHit,
  PhysicsNearestBodyQuery,
  PhysicsNearestTileObstacleHit,
  PhysicsNearestTileObstacleQuery,
  PhysicsOrientedBoxBodyQuery,
  PhysicsOrientedBoxBodyShapeCastQuery,
  PhysicsPointBodyQuery,
  PhysicsRaycastBodyQuery,
  PhysicsRaycastTileObstacleQuery,
  PhysicsRigidBodyCollider,
  PhysicsRigidBodyMassProperties,
  PhysicsRigidBodyMaterial,
  PhysicsRigidBodySpawnOptions,
  PhysicsRigidBodyStepOptions,
  PhysicsRigidBodyStepStats,
  PhysicsRigidBodyTuning,
  PhysicsRigidBodyType,
  PhysicsSegmentCastBodyQuery,
  PhysicsSegmentCastTileObstacleQuery,
  PhysicsShapeCastMotionQuery,
  PhysicsTileShapeCastMotionQuery,
  PhysicsTileHeightSpan,
  PhysicsTileHeightSpanQuery,
  ShooterTileBridgePortalMetadata,
  ShooterTileHd2dMetadata,
  ShooterRuntimeAtlasFrame,
  ShooterRuntimePrefab,
  ShooterSoundIds,
  ShooterTextureIds,
  TilemapNavigationPath,
  TilemapNavigationPathPoint,
  TilemapNavigationPathQuery,
  TilemapNavigationWaypoint,
  TilemapNavigationWaypointQuery,
  TilemapRectEditOptions,
  ViewportProvider,
  ViewportSnapshot,
} from "./engineTypes.js";
export type {
  EffectEventAssetValidationPolicy,
  EffectEventRuntimeOptions,
} from "./effectEventRuntime.js";

export async function createEngine(
  onFrame?: FrameHandler,
  inputProvider?: InputProvider,
  assetHost?: AssetHost,
  viewportProvider?: ViewportProvider,
  options: CreateEngineOptions = {},
): Promise<FerrumEngine> {
  return createEngineWithFramePipeline(
    { onFrame, needsFrameState: onFrame !== undefined },
    inputProvider,
    assetHost,
    viewportProvider,
    options,
  );
}

export interface EngineFramePipelineHandlers {
  onFrame?: FrameHandler;
  onRenderFrame?: RenderFrameHandler;
  needsFrameState?: boolean;
  needsPhysicsDebugLineBuffer?: boolean;
}

export async function createEngineWithFramePipeline(
  frameHandlers: EngineFramePipelineHandlers,
  inputProvider?: InputProvider,
  assetHost?: AssetHost,
  viewportProvider?: ViewportProvider,
  options: CreateEngineOptions = {},
): Promise<FerrumEngine> {
  return buildEngineFacade(frameHandlers, inputProvider, assetHost, viewportProvider, options);
}

/** @internal The file coordinator exclusively owns this bridge and its newly
 * installed native state. No creation configuration or queued output is reset. */
export async function createDetachedEngineFacade(
  bridge: WasmBridge,
  metadata: DetachedEngineMetadata,
  frameHandlers: EngineFramePipelineHandlers,
  inputProvider?: InputProvider,
  assetHost?: AssetHost,
  viewportProvider?: ViewportProvider,
  options: CreateEngineOptions = {},
): Promise<FerrumEngine> {
  return buildEngineFacade(frameHandlers, inputProvider, assetHost, viewportProvider, options, { bridge, metadata });
}

async function buildEngineFacade(
  frameHandlers: EngineFramePipelineHandlers,
  inputProvider: InputProvider | undefined,
  assetHost: AssetHost | undefined,
  viewportProvider: ViewportProvider | undefined,
  options: CreateEngineOptions,
  detached?: { bridge: WasmBridge; metadata: DetachedEngineMetadata },
): Promise<FerrumEngine> {
  // Retain creation policy values even if the caller later reuses its options.
  options = { ...options, fixedTimestep: typeof options.fixedTimestep === "object" && options.fixedTimestep !== null
    ? { ...options.fixedTimestep } : options.fixedTimestep };
  const initialPhysicsSpec = detached ? structuredClone(detached.metadata.initialPhysicsSpec) : resolveInitialPhysicsSpec(options);
  const bridge = detached?.bridge ?? await WasmBridge.init();
  const rustEngine: Engine = bridge.engine();
  try {
    if (!detached) {
      configureInitialPhysics(rustEngine, initialPhysicsSpec, options);
      rustEngine.set_collision_lifecycle_events_enabled(options.includeCollisionEvents === true);
    }
  } catch (error) {
    rustEngine.free();
    throw error;
  }
  const resourceFontSet = typeof document === "undefined" ? undefined : document.fonts;
  const registeredParticlePresetIds = new Set<number>(detached?.metadata.particlePresetIds);
  // A restored file owns its actual saved policy. Old explicit/implicit legacy
  // files must not acquire new-Engine defaults while their facade is attached.
  const nativeDefaultPolicyAtCreation = usesDefaultNativePhysics(options)
    && (!detached || rustEngine.default_physics_policy_scene() !== 0);
  // A physics-omitted HD-2D Data Scene can select legacy compatibility later;
  // rolling that apply back restores the native policy. Rust owns the answer.
  const nativeDefaultPolicy = (): boolean => nativeDefaultPolicyAtCreation
    && rustEngine.default_physics_policy_scene() !== 0;
  const framePipeline: FramePipelineContext = {
    isAlive: () => !destroyed,
    bridge,
    rustEngine,
    physicsSpec: detached ? structuredClone(detached.metadata.physicsSpec) : nativeDefaultPolicyAtCreation ? {
      ...structuredClone(initialPhysicsSpec), solver: { ...initialPhysicsSpec.solver,
        fixedTimestep: rustEngine.fixed_timestep_enabled(), stepSeconds: Math.fround(initialPhysicsSpec.solver.stepSeconds) },
    } : structuredClone(initialPhysicsSpec),
    physicsSpecScene: detached ? detached.metadata.physicsSpecScene : nativeDefaultPolicyAtCreation ? rustEngine.default_physics_policy_scene() : undefined,
    lastViewportWidth: detached?.metadata.lastViewportWidth,
    lastViewportHeight: detached?.metadata.lastViewportHeight,
    viewportDirty: detached?.metadata.viewportDirty,
    onFrame: frameHandlers.onFrame,
    onRenderFrame: frameHandlers.onRenderFrame,
    needsFrameState: frameHandlers.needsFrameState,
    needsPhysicsDebugLineBuffer: frameHandlers.needsPhysicsDebugLineBuffer,
    inputProvider,
    assetHost,
    particlePresetExists: (presetId) => registeredParticlePresetIds.has(presetId),
    viewportProvider,
    options,
  };
  const synchronizePhysicsMetadata = nativeDefaultPolicyAtCreation ? () => {
    if (nativeDefaultPolicy()) {
      synchronizeDefaultPhysicsMetadata(rustEngine, framePipeline, initialPhysicsSpec);
    } else if (framePipeline.physicsSpecScene !== undefined) {
      // After the legacy selection, report the same metadata as a legacy-created facade.
      framePipeline.physicsSpec = structuredClone(initialPhysicsSpec);
      framePipeline.physicsSpecScene = undefined;
    }
  } : undefined;
  framePipeline.synchronizePhysicsMetadata = synchronizePhysicsMetadata;
  const acceptPhysicsMetadata = (spec: ResolvedPhysicsSpec): void => {
    framePipeline.physicsSpec = structuredClone(spec);
    if (nativeDefaultPolicy()) framePipeline.physicsSpecScene = rustEngine.default_physics_policy_scene();
  };

  let frameInProgress = false;
  const loop = new GameLoop(
    (deltaSeconds) => {
      frameInProgress = true;
      try { runFrame(framePipeline, deltaSeconds); }
      catch (error) {
        running = false;
        paused = false;
        throw error;
      }
      finally { frameInProgress = false; }
    },
    0.05,
  );

  const requireAssetHost = (): AssetHost => {
    if (!assetHost) {
      throw new Error("loadAssets() requires an AssetHost. Pass BrowserPlatformHost as the third createEngine() argument.");
    }
    return assetHost;
  };

  const assetLoadLifetime = new AbortController();
  let destroyed = false;
  let running = false;
  let paused = false;

  const requireAlive = (): void => {
    if (destroyed) {
      throw new Error("FerrumEngine has been destroyed.");
    }
  };

  const lifecycleSnapshot = (): EngineLifecycleSnapshot => ({
    timeSeconds: rustEngine.time(),
    score: rustEngine.score(),
    entityCount: rustEngine.entity_count(),
    gameState: resolveGameStateCode(rustEngine.game_state(), "rustEngine.gameState"),
    spriteCount: rustEngine.sprite_count(),
  });

  const destroy = (): void => {
    if (destroyed) {
      return;
    }
    const snapshot = lifecycleSnapshot();
    destroyed = true;
    forgetResourceFacade(engine);
    assetLoadLifetime.abort();
    running = false;
    paused = false;
    loop.stop();
    try {
      options.lifecycle?.onDestroy?.(snapshot);
    } finally {
      spatialModelRegistry(rustEngine).clear();
      rustEngine.free();
    }
  };

  const setTextureIds = (textureIds: ShooterTextureIds): void => {
    requireAlive();
    rustEngine.set_texture_ids(textureIds.player, textureIds.enemy, textureIds.bullet);
  };

  const setSoundIds = (soundIds: ShooterSoundIds): void => {
    requireAlive();
    rustEngine.set_sound_ids(soundIds.shoot, soundIds.hit, soundIds.gameOver);
  };

  const setGameSpec = (spec: ShooterGameSpec): ResolvedShooterGameSpec => {
    requireAlive();
    synchronizePhysicsMetadata?.();
    const nativePolicy = nativeDefaultPolicy();
    const targetPhysics = framePipeline.physicsSpecScene === 1 ? framePipeline.physicsSpec
      : nativePolicy ? resolveDefaultPhysicsPolicySpec(rustEngine, initialPhysicsSpec) : initialPhysicsSpec;
    const policyPhysics = nativePolicy
      ? resolveDefaultGamePhysics(spec.physics, targetPhysics, options)
      : undefined;
    const resolved = applyShooterGameSpec(rustEngine, spec, {
      textureId: (name) => requireAssetHost().textureId(name),
      physicsModeOverride: options.physicsMode,
    });
    if (policyPhysics) {
      resolved.physics = policyPhysics;
      if (options.physicsBackend !== "unified" && spec.physics !== undefined) {
        configureDefaultGamePhysics(rustEngine, policyPhysics);
        resolved.physics.solver.fixedTimestep = rustEngine.fixed_timestep_enabled();
        resolved.physics.solver.stepSeconds = rustEngine.unified_physics_clock_step_seconds();
      }
    }
    acceptPhysicsMetadata(resolved.physics);
    if (nativePolicy) {
      // The retained native world or the actual scene switch already owns its
      // clock. Reapplying creation overrides would overwrite a local setup.
      applyPhysicsDebugLineOptions(rustEngine, options, resolved.physics);
    } else {
      applyPhysicsRuntimeOptions(rustEngine, resolved.physics, options, spec.physics !== undefined || options.physicsMode !== undefined);
    }
    assetHost?.configureAudio?.({
      masterVolume: resolved.audioMasterVolume,
      sfxVolume: resolved.audioSfxVolume,
    });
    assetHost?.setPostProcess?.(resolved.postProcessing);
    return resolved;
  };

  const setShooterAtlasFrame = (
    prefab: Parameters<FerrumSceneApi["setShooterAtlasFrame"]>[0],
    frame: Parameters<FerrumSceneApi["setShooterAtlasFrame"]>[1],
  ): boolean => {
    requireAlive();
    const texture = uint32Number(frame.texture, "shooterAtlasFrame.texture");
    const width = positiveFiniteNumber(frame.width, "shooterAtlasFrame.width");
    const height = positiveFiniteNumber(frame.height, "shooterAtlasFrame.height");
    const u0 = unitUv(frame.u0, "shooterAtlasFrame.u0", 0);
    const v0 = unitUv(frame.v0, "shooterAtlasFrame.v0", 0);
    const u1 = unitUv(frame.u1, "shooterAtlasFrame.u1", 1);
    const v1 = unitUv(frame.v1, "shooterAtlasFrame.v1", 1);
    if (u1 <= u0 || v1 <= v0) {
      throw new Error("shooterAtlasFrame UV max values must be greater than min values.");
    }
    rustEngine.set_shooter_atlas_frame(
      shooterRuntimePrefabCode(prefab),
      texture,
      width,
      height,
      u0,
      v0,
      u1,
      v1,
    );
    return true;
  };

  const validatePhysicsRuntime = (spec: ResolvedPhysicsSpec): void => {
    requireAlive();
    if (usesNativePhysicsSpec(spec)) nativePhysicsSpecPayload(rustEngine, spec, options);
    else validatePhysicsSpecModeTransition(rustEngine, spec);
  };

  const configurePhysicsRuntime = (spec: ResolvedPhysicsSpec): ResolvedPhysicsSpec => {
    validatePhysicsRuntime(spec);
    if (usesNativePhysicsSpec(spec)) {
      configureNativePhysicsSpec(rustEngine, spec, options);
      applyPhysicsDebugLineOptions(rustEngine, options, spec);
    } else {
      validatePhysicsSpecModeTransition(rustEngine, spec);
      applyPhysicsRuntimeOptions(rustEngine, spec, options, true);
    }
    acceptPhysicsMetadata(spec);
    return spec;
  };

  const captureShooterStateSnapshot = (): BuiltInShooterStateSnapshot | undefined => {
    requireAlive();
    if (!rustEngine.capture_shooter_snapshot()) {
      return undefined;
    }
    return copyBuiltInShooterStateSnapshot(bridge.readShooterStateBuffer());
  };

  const restoreShooterStateSnapshot = (snapshot: BuiltInShooterStateSnapshot): boolean => {
    requireAlive();
    validateBuiltInShooterStateSnapshot(snapshot);
    return rustEngine.restore_shooter_snapshot(
      new Float32Array(snapshot.headerFloats),
      new Uint32Array(snapshot.headerU32s),
      new Float32Array(snapshot.entityFloats),
      new Uint32Array(snapshot.entityU32s),
    );
  };

  const builtInShooterPlayerHandle = (): GameplayEntityHandle | undefined => {
    requireAlive();
    const entityId = rustEngine.built_in_shooter_player_entity_id();
    if (entityId === 0xffffffff) {
      return undefined;
    }
    return {
      entityId,
      entityGeneration: rustEngine.built_in_shooter_player_entity_generation(),
    };
  };

  const builtInPlatformerPlayerHandle = (): GameplayEntityHandle | undefined => {
    requireAlive();
    const entityId = rustEngine.built_in_platformer_player_entity_id();
    if (entityId === 0xffffffff) {
      return undefined;
    }
    return {
      entityId,
      entityGeneration: rustEngine.built_in_platformer_player_entity_generation(),
    };
  };

  const builtInBreakoutPaddleHandle = (): GameplayEntityHandle | undefined => {
    requireAlive();
    const entityId = rustEngine.built_in_breakout_paddle_entity_id();
    if (entityId === 0xffffffff) {
      return undefined;
    }
    return {
      entityId,
      entityGeneration: rustEngine.built_in_breakout_paddle_entity_generation(),
    };
  };

  const builtInBreakoutBallHandle = (): GameplayEntityHandle | undefined => {
    requireAlive();
    const entityId = rustEngine.built_in_breakout_ball_entity_id();
    if (entityId === 0xffffffff) {
      return undefined;
    }
    return {
      entityId,
      entityGeneration: rustEngine.built_in_breakout_ball_entity_generation(),
    };
  };

  const setBuiltInSceneEntityPosition = (handle: GameplayEntityHandle, x: number, y: number): boolean => {
    requireAlive();
    return rustEngine.set_built_in_scene_entity_position(
      handle.entityId,
      handle.entityGeneration,
      finiteNumber(x, "setBuiltInSceneEntityPosition.x"),
      finiteNumber(y, "setBuiltInSceneEntityPosition.y"),
    );
  };

  const setParticlePreset = (presetId: number, preset: ParticlePresetConfig): void => {
    requireAlive();
    const id = particlePresetId(presetId);
    const resolved = resolveParticlePresetConfigForWasm(preset, (name) => requireAssetHost().textureId(name));
    rustEngine.set_particle_preset(
      id,
      resolved.textureId,
      resolved.uv.u0,
      resolved.uv.v0,
      resolved.uv.u1,
      resolved.uv.v1,
      resolved.burstCount,
      resolved.lifetime[0],
      resolved.lifetime[1],
      resolved.speed[0],
      resolved.speed[1],
      resolved.startSize[0],
      resolved.startSize[1],
      resolved.endSize[0],
      resolved.endSize[1],
      resolved.startColor[0],
      resolved.startColor[1],
      resolved.startColor[2],
      resolved.startColor[3],
      resolved.endColor[0],
      resolved.endColor[1],
      resolved.endColor[2],
      resolved.endColor[3],
      resolved.accelerationX,
      resolved.accelerationY,
      resolved.damping,
    );
    registeredParticlePresetIds.add(id);
  };

  const spawnParticleBurst = (presetId: number, x: number, y: number): number => {
    requireAlive();
    return rustEngine.spawn_particle_burst(
      particlePresetId(presetId),
      finiteNumber(x, "particle burst x"),
      finiteNumber(y, "particle burst y"),
    );
  };

  const selectScene = (select: () => void): void => {
    requireAlive();
    // Observe an implicit Shooter switch before an explicit return to the old
    // scene, even when no frame was requested between the two cold operations.
    synchronizePhysicsMetadata?.();
    select();
    synchronizePhysicsMetadata?.();
  };

  const useBreakoutGame = (): void => {
    selectScene(() => rustEngine.use_breakout_scene());
  };

  const useDataScene = (): void => {
    selectScene(() => rustEngine.use_data_scene());
  };

  const dataSceneState: FerrumSceneApi["dataSceneState"] = () => {
    requireAlive();
    return resolveDataSceneGameState(
      rustEngine.data_scene_game_state(),
      "rustEngine.dataSceneGameState",
    );
  };

  const pauseDataScene = (): boolean => {
    requireAlive();
    return rustEngine.pause_data_scene();
  };

  const resumeDataScene = (): boolean => {
    requireAlive();
    return rustEngine.resume_data_scene();
  };

  const completeDataScene = (): boolean => {
    requireAlive();
    return rustEngine.complete_data_scene();
  };

  const usePlatformerGame = (): void => {
    selectScene(() => rustEngine.use_platformer_scene());
  };

  const configureFixedTimestep = (fixedTimestep: boolean | FixedTimestepOptions): void => {
    requireAlive();
    const clock = applyFixedTimestepOptions(rustEngine, fixedTimestep);
    if (clock) {
      synchronizePhysicsMetadata?.();
      acceptPhysicsMetadata({ ...framePipeline.physicsSpec, solver: { ...framePipeline.physicsSpec.solver,
        fixedTimestep: clock.enabled, stepSeconds: clock.stepSeconds } });
    }
  };

  const configureAutoRigidBodyStep = (autoStep: boolean | PhysicsRigidBodyStepOptions): void => {
    requireAlive();
    const accepted = configureAutoRigidBodyStepOptions(rustEngine, autoStep);
    // Native steps with the accepted gravity and CCD, so frame physics reports them. The
    // compatibility backend keeps its separate Physics Spec gravity for arcade movement.
    if (accepted && typeof rustEngine.physics_spec_backend_active === "function"
      && rustEngine.physics_spec_backend_active()) {
      synchronizePhysicsMetadata?.();
      acceptPhysicsMetadata({ ...framePipeline.physicsSpec, ...accepted });
    }
  };

  const setPhysicsDebugLinesEnabled = (enabled: boolean | PhysicsDebugOptions): void => {
    requireAlive();
    const flags = physicsDebugFlags(enabled);
    requireNativeDebugGeometry(rustEngine, flags !== 0);
    rustEngine.set_physics_debug_line_flags(flags);
    rustEngine.set_physics_debug_lines_enabled(flags !== 0);
  };

  const setPhysicsDebugOptions = (options: PhysicsDebugOptions): void => {
    requireAlive();
    const flags = physicsDebugFlags(options);
    requireNativeDebugGeometry(rustEngine, flags !== 0);
    rustEngine.set_physics_debug_line_flags(flags);
    rustEngine.set_physics_debug_lines_enabled(flags !== 0);
  };

  let warnedManualStepDuringAutoStep = false;
  const stepRigidBodies = (
    deltaSeconds: number,
    options?: PhysicsRigidBodyStepOptions,
  ): PhysicsRigidBodyStepStats => {
    requireAlive();
    // The native default steps automatically on every update. A manual step
    // while the loop runs is a second solver step in that frame.
    if (!warnedManualStepDuringAutoStep && running && !paused
      && rustEngine.auto_rigid_body_step_active?.() === true) {
      warnedManualStepDuringAutoStep = true;
      console.warn(
        "Ferrum2D: stepRigidBodies() was called while automatic rigid body stepping is active; "
        + "each frame now runs two solver steps. Call configureAutoRigidBodyStep(false) "
        + "or pause the scene for manual stepping.",
      );
    }
    return stepRigidBodiesWithStats(rustEngine, deltaSeconds, options);
  };

  const tilemapSceneApi = createTilemapSceneApi({ rustEngine, bridge, requireAlive,
    textureId: name => requireAssetHost().textureId(name),
  });

  const lifecycleApi: FerrumLifecycleApi = {
    start: () => {
      requireAlive();
      if (running) {
        return;
      }
      loop.start();
      running = true;
      paused = false;
      options.lifecycle?.onStart?.(lifecycleSnapshot());
    },
    pause: () => {
      requireAlive();
      if (!running || paused) {
        return;
      }
      loop.pause();
      paused = true;
      options.lifecycle?.onPause?.(lifecycleSnapshot());
    },
    resume: () => {
      requireAlive();
      if (!running || !paused) {
        return;
      }
      loop.resume();
      paused = false;
      options.lifecycle?.onResume?.(lifecycleSnapshot());
    },
    stop: () => {
      if (destroyed || !running) {
        return;
      }
      const snapshot = lifecycleSnapshot();
      loop.stop();
      running = false;
      paused = false;
      options.lifecycle?.onStop?.(snapshot);
    },
    stepFrame: (deltaSeconds = 1 / 60) => {
      requireAlive();
      if (running && !paused) throw new Error("stepFrame() needs a paused or stopped loop. Call pause() first.");
      if (frameInProgress || nativeAuthoringActive) {
        throw new Error("stepFrame() cannot run inside a frame callback or a native authoring transaction.");
      }
      if (typeof deltaSeconds !== "number" || !Number.isFinite(deltaSeconds) || deltaSeconds < 0 || deltaSeconds > 0.05
        || (deltaSeconds > 0 && deltaSeconds < 0.0001)) {
        throw new Error("stepFrame() deltaSeconds must be 0 or from 0.0001 to 0.05.");
      }
      frameInProgress = true;
      try { runFrame(framePipeline, deltaSeconds); }
      finally { frameInProgress = false; }
    },
    destroy,
    time: () => { requireAlive(); return rustEngine.time(); },
    version: () => { requireAlive(); return bridge.version(); },
    memoryStats: () => { requireAlive(); return { wasmLinearMemoryBytes: bridge.memoryByteLength() }; },
  };

  const sceneApi: FerrumSceneApi = {
    score: () => { requireAlive(); return rustEngine.score(); },
    entityCount: () => { requireAlive(); return rustEngine.entity_count(); },
    gameState: () => {
      requireAlive();
      return resolveGameStateCode(rustEngine.game_state(), "rustEngine.gameState");
    },
    spriteCount: () => { requireAlive(); return rustEngine.sprite_count(); },
    resetGame: () => { requireAlive(); rustEngine.reset_game(); },
    dataSceneState,
    pauseDataScene,
    resumeDataScene,
    completeDataScene,
    builtInShooterPlayerHandle,
    builtInPlatformerPlayerHandle,
    builtInBreakoutPaddleHandle,
    builtInBreakoutBallHandle,
    setBuiltInSceneEntityPosition,
    captureShooterStateSnapshot,
    restoreShooterStateSnapshot,
    useDataScene,
    useBreakoutGame,
    usePlatformerGame,
    dataSceneCombatEnabled: () => { requireAlive(); return dataSceneCombatEnabled(rustEngine); },
    dataSceneCombatStats: () => { requireAlive(); return dataSceneCombatStats(rustEngine); },
    supportsDataSceneInputProjectiles: () => { requireAlive(); return supportsDataSceneInputProjectiles(rustEngine); },
    supportsDataSceneCombatCrowd: () => { requireAlive(); return supportsDataSceneCombatCrowd(rustEngine); },
    dataSceneCombatCrowdStats: () => { requireAlive(); return dataSceneCombatCrowdStats(rustEngine); },
    supportsDataSceneCombatMovement: () => { requireAlive(); return supportsDataSceneCombatMovement(rustEngine); },
    supportsDataSceneProjectileVisuals: () => { requireAlive(); return supportsDataSceneProjectileVisuals(rustEngine); },
    supportsDataSceneSpawnPrefabs: () => { requireAlive(); return supportsDataSceneSpawnPrefabs(rustEngine); },
    supportsDataSceneSpawnPrefabPhysics: () => { requireAlive(); return supportsDataSceneSpawnPrefabPhysics(rustEngine); },
    supportsDataSceneCombatActions: () => { requireAlive(); return supportsDataSceneCombatActions(rustEngine); },
    supportsDataSceneCombatNavigationScheduler: () => { requireAlive(); return supportsDataSceneCombatNavigationScheduler(rustEngine); },
    dataSceneCombatNavigationSchedulerStats: () => { requireAlive(); return dataSceneCombatNavigationSchedulerStats(rustEngine); },
    supportsDataSceneCombatNavigation: () => { requireAlive(); return supportsDataSceneCombatNavigation(rustEngine); },
    supportsDataSceneNativeCombatNavigation: () => { requireAlive(); return supportsDataSceneNativeCombatNavigation(rustEngine); },
    supportsDataSceneNativeCombatCrowd: () => { requireAlive(); return supportsDataSceneNativeCombatCrowd(rustEngine); },
    supportsDataSceneNativeCombatMovement: () => { requireAlive(); return supportsDataSceneNativeCombatMovement(rustEngine); },
    dataSceneCombatNavigationStats: () => { requireAlive(); return dataSceneCombatNavigationStats(rustEngine); },
    supportsDataSceneProjectilePrefabs: () => { requireAlive(); return supportsDataSceneProjectilePrefabs(rustEngine); },
    supportsDataSceneCombatProgress: () => { requireAlive(); return supportsDataSceneCombatProgress(rustEngine); },
    configureDataSceneGameplay: (config) => {
      requireAlive();
      const applied = configureDataSceneGameplay(rustEngine, config, name => requireAssetHost().textureId(name));
      // Reapplying the complete document records fresh metadata after configuration.
      if (applied) forgetDataSceneProgressContext(engine);
      return applied;
    },
    setDataSceneSun: (sun) => { requireAlive(); return configureDataSceneSun(rustEngine, sun); },
    dataSceneGroundShadowStats: () => { requireAlive(); const s = rustEngine.data_scene_ground_shadow_stats(); return { casters: s[0], cacheHits: s[1], rebuilds: s[2], culled: s[3], skippedByBudget: s[4] }; },
    setDataSceneGroundYScale: (scale) => { requireAlive(); return rustEngine.configure_data_scene_projection(scale); },
    setDataSceneCamera: (options) => { requireAlive(); return configureDataSceneCamera(rustEngine, options); },
    configureDataSceneSpriteAnimation: (entity, clips) => { requireAlive(); return configureDataSceneSpriteAnimation(rustEngine, entity, clips); },
    configureSpriteNineSlices: updates => { requireAlive(); return configureSpriteNineSlices(rustEngine, updates); },
    configureSpriteNormalMaterials: updates => { requireAlive(); return configureSpriteNormals(rustEngine,updates); },
    configureSpriteLightingMaterials: updates => { requireAlive(); return configureSpriteLighting(rustEngine,updates); },
    configureSpriteSurfaceMaterials: updates => {requireAlive();return configureSpriteSurface(rustEngine,updates);},
    updateDataSceneSpriteAnimations: (updates) => { requireAlive(); return updateDataSceneSpriteAnimations(rustEngine, updates); },
    dataSceneSpriteAnimationState: (entity) => { requireAlive(); return dataSceneSpriteAnimationState(rustEngine, entity); },
    updateDataSceneSprites: (updates) => { requireAlive(); return updateDataSceneSprites(rustEngine, updates); },
    dataSceneSpriteState: (entity) => { requireAlive(); return dataSceneSpriteState(rustEngine, entity); },
    setViewportSize: (width, height) => {
      requireAlive();
      rustEngine.set_viewport_size(width, height);
      framePipeline.viewportDirty = true;
    },
    setGameSpec,
    setShooterAtlasFrame,
    ...tilemapSceneApi,
    ...createDataSceneMovementApi(rustEngine, requireAlive),
    ...createDataSceneMovementAnimationApi(rustEngine, requireAlive),
    cameraX: () => { requireAlive(); return rustEngine.camera_x(); },
    cameraY: () => { requireAlive(); return rustEngine.camera_y(); },
    cameraGroundYScale: () => { requireAlive(); return rustEngine.camera_ground_y_scale(); },
  };

  const bufferAccessorApi: FerrumBufferAccessorApi = {
    createRenderCommandAccessor: () => {
      requireAlive();
      return bridge.createRenderCommandAccessor();
    },
    createBuiltInShooterStateAccessor: () => {
      requireAlive();
      return bridge.createBuiltInShooterStateAccessor();
    },
  };

  const assetApi: FerrumAssetApi = {
    loadAssets: async (manifest, onProgress, loadOptions) => {
      requireAlive();
      const scope = createAssetLoadScope(assetLoadLifetime.signal, loadOptions?.signal);
      try {
        const assets = await requireAssetHost().loadAssets(manifest, onProgress, { ...loadOptions, signal: scope.controller.signal });
        throwIfAssetLoadAborted(scope.controller.signal);
        requireAlive();
        return assets;
      } finally {
        scope.dispose();
      }
    },
    releaseAssets: (assets) => {
      requireAlive();
      requireAssetHost().releaseAssets?.(assets);
    },
    textureId: (name) => {
      requireAlive();
      return requireAssetHost().textureId(name);
    },
    soundId: (name) => {
      requireAlive();
      const host = requireAssetHost();
      if (!host.soundId) {
        throw new Error("soundId() requires an AssetHost with sound support. Pass BrowserPlatformHost as the third createEngine() argument.");
      }
      return host.soundId(name);
    },
    setTextureIds,
    setSoundIds,
  };

  const particleApi: FerrumParticleApi = {
    setParticlePreset,
    clearParticlePresets: () => {
      requireAlive();
      rustEngine.clear_particle_presets();
      registeredParticlePresetIds.clear();
    },
    setShooterHitParticlePreset: (presetId) => {
      requireAlive();
      rustEngine.set_shooter_hit_particle_preset(particlePresetId(presetId));
    },
    clearShooterHitParticlePreset: () => { requireAlive(); rustEngine.clear_shooter_hit_particle_preset(); },
    setParticleSeed: (seed) => { requireAlive(); rustEngine.set_particle_seed(uint32Number(seed, "particle seed")); },
    spawnParticleBurst,
    clearParticles: () => { requireAlive(); rustEngine.clear_particles(); },
    particleCount: () => { requireAlive(); return rustEngine.particle_count(); },
    particleCapacity: () => { requireAlive(); return rustEngine.particle_capacity(); },
  };

  const bitmapTextApi = createBitmapTextApi({
    rustEngine,
    requireAlive,
    requireAssetHost,
  });

  const physicsRuntimeApi: FerrumPhysicsRuntimeApi = {
    physicsBackend: () => {
      requireAlive();
      if (typeof rustEngine.physics_spec_backend_active !== "function") throw new Error("This Wasm core cannot report the active physics backend.");
      return rustEngine.physics_spec_backend_active() ? "unified-3d" : "legacy";
    },
    validatePhysicsRuntime,
    configurePhysicsRuntime,
    configureFixedTimestep,
    configureAutoRigidBodyStep,
    setPhysicsDebugLinesEnabled,
    setPhysicsDebugOptions,
    stepRigidBodies,
  };

  const physicsBodyApi = createPhysicsBodyApi({ rustEngine, bridge, requireAlive });

  const physicsJointApi = createPhysicsJointApi({ rustEngine, requireAlive });
  const physicsQueryApi = createPhysicsQueryApi({ rustEngine, bridge, requireAlive });
  const inputActionApi: FerrumInputActionApi = {
    setInputActionBinding: (actionId, bindingIndex, binding) => {
      requireAlive();
      return rustEngine.set_input_action_binding(
        positiveUint32Number(actionId, "inputAction.actionId"),
        uint32Number(bindingIndex, "inputAction.bindingIndex"),
        inputActionControlCode(binding.control),
        inputActionActivationCode(binding.activation),
      );
    },
    clearInputActionBindings: (actionId) => {
      requireAlive();
      return rustEngine.clear_input_action_bindings(positiveUint32Number(actionId, "inputAction.actionId"));
    },
    resetInputActionBindings: () => {
      requireAlive();
      rustEngine.reset_input_action_bindings();
    },
  };
  const gameplayAuthoringApi: FerrumGameplayAuthoringApi = {
    gameplayEntityExists: (entity: GameplayEntityHandle) => {
      requireAlive();
      const handle = gameplayAuthoringEntityHandle(entity, "gameplayEntityExists.entity");
      return rustEngine.gameplay_entity_exists(handle.entityId, handle.entityGeneration);
    },
    registerGameplayPrefabs: (
      registrations: readonly GameplayPrefabRegistration[],
      options?: RegisterGameplayPrefabsOptions,
    ) => {
      requireAlive();
      return registerGameplayPrefabsOnRuntime(rustEngine, registrations, options);
    },
    applyGameplayBehaviorCommands: (
      commands: readonly BehaviorRecipeCommand[],
      entityHandles: GameplayEntityHandleMap,
      options?: ApplyGameplayBehaviorCommandsOptions,
    ) => {
      requireAlive();
      return applyGameplayBehaviorCommandsToRuntime(rustEngine, commands, entityHandles, options);
    },
    applyFactionRelationTable: (
      table: FactionRelationTableSpec,
      options?: ApplyFactionRelationTableOptions,
    ): ApplyFactionRelationTableResult => {
      requireAlive();
      return applyFactionRelationTableToRuntime(rustEngine, table, options);
    },
    installBehaviorStateMachineRuntime: (
      document: BehaviorStateMachineDocumentSpec | ResolvedBehaviorStateMachineDocument,
      machineId: string,
      entity: GameplayEntityHandle,
      options?: BehaviorStateMachineRuntimeInstallOptions,
    ) => {
      requireAlive();
      return installBehaviorStateMachineRuntimeOnEngine(
        rustEngine,
        document,
        machineId,
        gameplayAuthoringEntityHandle(entity, "behaviorStateMachines.entity"),
        options,
      );
    },
    gameplayEntityDiagnostics: (entity: GameplayEntityHandle) => {
      requireAlive();
      const handle=gameplayAuthoringEntityHandle(entity,"gameplayEntityDiagnostics.entity");
      if (typeof rustEngine.gameplay_entity_diagnostics !== "function") return undefined;
      const values=rustEngine.gameplay_entity_diagnostics(handle.entityId,handle.entityGeneration);
      if (!values.length) return undefined;
      const count=values[9];
      if(values[0]!==1 || !Number.isInteger(count) || count<0 || count>16 || values.length!==10+count*2 || values.some(value=>!Number.isFinite(value))) throw new Error("Invalid native gameplay diagnostic packet");
      return {
        ...(values[1] ? {stateId:values[2]} : {}),...(values[3] ? {health:values[4]} : {}),
        ...(values[5] ? {timer:{id:values[6],remainingSeconds:values[7],fired:values[8]!==0}} : {}),
        actions:Array.from({length:count},(_,index)=>({id:values[10+index*2],remainingSeconds:values[11+index*2]})),
      };
    },
    gameplayBehaviorState: (entity: GameplayEntityHandle) => {
      requireAlive();
      const handle = gameplayAuthoringEntityHandle(entity, "gameplayBehaviorState.entity");
      return rustEngine.gameplay_behavior_state(handle.entityId, handle.entityGeneration);
    },
    createBehaviorStateMachineCurrentStateCommandPlan: (
      document: BehaviorStateMachineDocumentSpec | ResolvedBehaviorStateMachineDocument,
      recipes: BehaviorRecipeDocumentSpec | ResolvedBehaviorRecipeDocument,
      installPlan: BehaviorStateMachineRuntimeInstallPlan,
      entity: GameplayEntityHandle,
      options?: BehaviorStateMachineStateCommandOptions,
    ) => {
      requireAlive();
      return createBehaviorStateMachineCurrentStateCommandPlanFromRuntime(
        rustEngine,
        document,
        recipes,
        installPlan,
        gameplayAuthoringEntityHandle(entity, "behaviorStateMachines.entity"),
        options,
      );
    },
    applyBehaviorStateMachineStateCommands: (
      plan: BehaviorStateMachineStateCommandPlan,
      entity: GameplayEntityHandle,
      options?: ApplyBehaviorStateMachineStateCommandsOptions,
    ) => {
      requireAlive();
      return applyBehaviorStateMachineStateCommandsToRuntime(
        rustEngine,
        plan,
        gameplayAuthoringEntityHandle(entity, "behaviorStateMachines.entity"),
        options,
      );
    },
    preflightBehaviorStateMachineStateCommands: (
      plan: BehaviorStateMachineStateCommandPlan,
      entity: GameplayEntityHandle,
      options?: ApplyBehaviorStateMachineStateCommandsOptions,
    ): BehaviorStateMachineStateCommandPreflightResult => {
      requireAlive();
      return preflightBehaviorStateMachineStateCommandsToRuntime(
        rustEngine,
        plan,
        gameplayAuthoringEntityHandle(entity, "behaviorStateMachines.entity"),
        options,
      );
    },
  };

  const engine: FerrumEngine = {
    ...createGameplayObservationApi(rustEngine, requireAlive),
    ...createRuntimeCheckpointApi(rustEngine, requireAlive, () => loop.isRunning() || frameInProgress, framePipeline, synchronizePhysicsMetadata),
    queryAudioPoseBuffer(handles) {
      requireAlive();
      if (!(handles instanceof Uint32Array) || handles.length % 2 || handles.length > 130) throw new Error("Audio poses require at most 65 u32 handle pairs.");
      return bridge.queryAudioPoseBuffer(handles);
    },
    ...createSpatialApi(rustEngine, requireAlive, () => ({ width: rustEngine.spatial_viewport_width(), height: rustEngine.spatial_viewport_height() }), name => requireAssetHost().textureId(name)),
    ...lifecycleApi,
    ...bufferAccessorApi,
    ...sceneApi,
    ...assetApi,
    ...bitmapTextApi,
    ...particleApi,
    ...physicsRuntimeApi,
    ...createUnifiedPhysicsAuthoringApi(rustEngine, requireAlive),
    ...createUnifiedPhysicsBindingApi(rustEngine, requireAlive),
    ...createUnifiedPhysicsControlApi(rustEngine, requireAlive),
    ...createUnifiedPhysicsJointApi(rustEngine, bridge, requireAlive),
    ...createUnifiedPhysicsCharacterApi(rustEngine, bridge, requireAlive),
    ...createUnifiedPhysicsCommandApi(rustEngine, bridge, requireAlive),
    setUnifiedPhysicsCollisionEventsEnabled(enabled) { requireAlive(); bridge.setUnifiedPhysicsCollisionEventsEnabled(enabled); },
    drainUnifiedPhysicsCollisionEvents() { requireAlive(); return bridge.readUnifiedPhysicsCollisions(true); },
    queryUnifiedPhysicsCollisionPairs() { requireAlive(); return bridge.readUnifiedPhysicsCollisions(false); },
    queryUnifiedPhysicsContactManifolds(options) { requireAlive(); return bridge.queryUnifiedPhysicsContactManifolds(options); },
    queryUnifiedPhysicsObservations() { requireAlive(); return bridge.queryUnifiedPhysicsObservations(); },
    queryUnifiedPhysicsDiagnostics() { requireAlive(); return bridge.queryUnifiedPhysicsDiagnostics(); },
    queryUnifiedPhysics(batch) { requireAlive(); return bridge.queryUnifiedPhysics(batch); },
    ...createUnifiedPhysicsApi(rustEngine, bridge, requireAlive, config => {
      // Frame diagnostics describe the accepted native setup; no simulation runs in TS.
      synchronizePhysicsMetadata?.();
      acceptPhysicsMetadata({ ...framePipeline.physicsSpec,
        mode: "rigid", gravityX: config.gravity[0], gravityY: config.gravity[1], continuous: config.continuous,
        solver: { ...framePipeline.physicsSpec.solver, fixedTimestep: rustEngine.fixed_timestep_enabled(), stepSeconds: config.stepSeconds,
          velocityIterations: config.velocityIterations, positionIterations: config.positionIterations },
      });
    }),
    ...physicsBodyApi,
    ...physicsJointApi,
    ...physicsQueryApi,
    ...gameplayAuthoringApi,
    ...inputActionApi,
  };
  // Additive hooks are probed at runtime so older Wasm can still run exploration scenes.
  const combatProgressRuntime = rustEngine as Engine & NativeCombatProgressRuntime;
  attachDataSceneProgressAdapter(engine, {
    epoch: () => { requireAlive(); return rustEngine.data_scene_epoch(); },
    capture: (epoch, handles) => { requireAlive(); return rustEngine.capture_data_scene_progress(epoch, handles); },
    navigation: () => { requireAlive(); return rustEngine.capture_data_scene_navigation(); },
    obstacles: () => { requireAlive(); return rustEngine.capture_data_scene_navigation_obstacles(); },
    animations: (epoch, handles) => { requireAlive(); return rustEngine.capture_data_scene_animation_progress(epoch, handles); },
    movingPlatforms: () => { requireAlive(); return rustEngine.capture_spatial_moving_platforms?.() ?? new Float64Array(); },
    spatialRevision: () => { requireAlive(); return rustEngine.spatial_configuration_revision?.() ?? rustEngine.spatial_terrain_revision(); },
    viewport: () => { requireAlive(); return {width:rustEngine.spatial_viewport_width(),height:rustEngine.spatial_viewport_height()}; },
    spatial: (epoch, handles) => { requireAlive(); return rustEngine.capture_data_scene_spatial_progress(epoch, handles); },
    rotations:(epoch,handles)=>{requireAlive();return typeof rustEngine.capture_data_scene_spatial_rotations==='function'?rustEngine.capture_data_scene_spatial_rotations(epoch,handles):undefined;},
    environment: () => {
      requireAlive();
      return typeof rustEngine.capture_spatial_environment === "function"
        ? rustEngine.capture_spatial_environment()
        : undefined;
    },
    lightSelection: () => { requireAlive(); return supportsSpatialLightSelection(rustEngine) ? rustEngine.capture_spatial_light_selection_state() : undefined; },
    preflightLightSelection: (environment, values) => { requireAlive(); return supportsSpatialLightSelection(rustEngine) && rustEngine.preflight_spatial_light_selection_state(environment, values); },
    combat: (epoch, handles) => { requireAlive(); return combatProgressRuntime.capture_data_scene_combat_progress?.(epoch, handles); },
    preflightCombat: (states, values) => { requireAlive(); return combatProgressRuntime.preflight_data_scene_combat_progress?.(states, values) === true; },
    preflightSpatial: (values, metadata, state) => { requireAlive(); return rustEngine.preflight_data_scene_spatial_progress(values, metadata, state); },
    restore: (epoch, handles, states, animations, spatial, environment, rotations, combat, lightSelection) => {
      requireAlive();
      if (lightSelection !== undefined) return supportsSpatialLightSelection(rustEngine) && rustEngine.restore_data_scene_progress_with_spatial_light_selection(
        epoch, handles, states, animations ?? new Float64Array(), spatial ?? new Float64Array(13 + states.length * 8),
        environment ?? new Float32Array(), rotations ?? new Float64Array(states.length), environment !== undefined, combat ?? new Float64Array(), lightSelection,
      );
      if (combat !== undefined) return combatProgressRuntime.restore_data_scene_progress_with_combat?.(
        epoch, handles, states, animations ?? new Float64Array(), spatial ?? new Float64Array(13 + states.length * 8), environment ?? new Float32Array(), rotations ?? new Float64Array(states.length), environment !== undefined, combat,
      ) === true;
      if(rotations!==undefined && spatial!==undefined)return typeof rustEngine.restore_data_scene_progress_with_spatial_motion==='function'&&rustEngine.restore_data_scene_progress_with_spatial_motion(epoch,handles,states,animations??new Float64Array(),spatial,environment??new Float32Array(),rotations,environment!==undefined);
      if (environment !== undefined && spatial !== undefined) {
        return typeof rustEngine.restore_data_scene_progress_with_spatial_environment === "function"
          && rustEngine.restore_data_scene_progress_with_spatial_environment(
            epoch, handles, states, animations ?? new Float64Array(), spatial, environment,
          );
      }
      return spatial !== undefined
        ? rustEngine.restore_data_scene_progress_with_spatial(epoch, handles, states, animations ?? new Float64Array(), spatial)
        : animations === undefined
        ? rustEngine.restore_data_scene_progress(epoch, handles, states)
        : rustEngine.restore_data_scene_progress_with_animations(epoch, handles, states, animations);
    },
  });
  attachDataSceneVariableRuntimeEngineAdapter(engine, {
    clear: () => {
      requireAlive();
      rustEngine.clear_gameplay_variables();
    },
    configure: (slot, type, scope, defaultValue, value) => {
      requireAlive();
      return rustEngine.configure_gameplay_variable(
        slot,
        dataSceneVariableTypeCode(type),
        dataSceneVariableScopeCode(scope),
        dataSceneVariableNumber(defaultValue),
        dataSceneVariableNumber(value),
      );
    },
    get: (slot) => {
      requireAlive();
      return rustEngine.gameplay_variable_value(slot);
    },
    set: (slot, value) => {
      requireAlive();
      return rustEngine.set_gameplay_variable_value(slot, dataSceneVariableNumber(value));
    },
  });
  let nativeAuthoringActive = false;
  attachNativePhysicsAuthoring(engine, {
    supported: () => typeof rustEngine.unified_physics_scene_authoring_version === "function"
      && rustEngine.unified_physics_scene_authoring_version() === 1
      && typeof rustEngine.finalize_unified_physics_authoring === "function"
      && engine.supportsRuntimeCheckpoints(),
    finalize: () => { requireAlive(); rustEngine.finalize_unified_physics_authoring(); },
    run: operation => {
      requireAlive();
      if (frameInProgress || nativeAuthoringActive) throw new Error("Native authoring must run outside frame callbacks and other authoring transactions. From onFrame, defer scene changes such as dataScene.transition() or reapply() with queueMicrotask().");
      if (typeof rustEngine.unified_physics_scene_authoring_version !== "function"
        || rustEngine.unified_physics_scene_authoring_version() !== 1
        || typeof rustEngine.finalize_unified_physics_authoring !== "function" || !engine.supportsRuntimeCheckpoints())
        throw new Error("Native scene authoring requires Wasm scene authoring version 1 and runtime checkpoints.");
      synchronizePhysicsMetadata?.();
      const spec = structuredClone(framePipeline.physicsSpec), scene = framePipeline.physicsSpecScene;
      const viewportDirty = framePipeline.viewportDirty;
      const checkpoint = rustEngine.capture_runtime_checkpoint();
      if (!checkpoint) throw new Error("Native authoring checkpoint exceeds runtime admission limits.");
      nativeAuthoringActive = true;
      try {
        return operation();
      } catch (error) {
        if (!rustEngine.restore_runtime_checkpoint(checkpoint)) throw new Error(`Native authoring rollback was rejected: ${String(error)}`);
        framePipeline.physicsSpec = spec;
        framePipeline.physicsSpecScene = scene;
        framePipeline.viewportDirty = viewportDirty;
        throw error;
      } finally {
        nativeAuthoringActive = false;
        checkpoint.free();
      }
    },
  });
  registerLegacyJsonPhysicsRuntime(engine, spec => {
    requireAlive();
    // Snapshot eligibility was checked before staging. Do not select a backend
    // here, and do not reapply creation clock overrides over the saved clock.
    applyPhysicsRuntimeOptions(rustEngine, spec, { ...options, fixedTimestep: undefined }, true);
    acceptPhysicsMetadata(spec);
  });
  registerNativeFileEngineOwner(engine, {
    bridge, native: rustEngine, options, frame: framePipeline, initialPhysicsSpec,
    particlePresetIds: registeredParticlePresetIds, requireAlive,
    busy: () => loop.isRunning() || frameInProgress || nativeAuthoringActive,
  });
  markNativeFileCanonicalAuthoringAdapter(engine);
  markNativeFileCanonicalVariableAdapter(engine);
  markNativeFileCanonicalResolvers(engine);
  const adapted = attachDataSceneRuntimeEngineAdapter(engine, {
    ...(typeof rustEngine.begin_data_scene_authoring_continuity==="function"&&typeof rustEngine.finish_data_scene_authoring_continuity==="function"&&typeof rustEngine.cancel_data_scene_authoring_continuity==="function"?{
      beginAuthoringContinuity:(handles:Uint32Array,masks:Uint32Array)=>{requireAlive();return rustEngine.begin_data_scene_authoring_continuity(handles,masks);},
      finishAuthoringContinuity:(token:number,handles:Uint32Array)=>{requireAlive();return rustEngine.finish_data_scene_authoring_continuity(token,handles);},
      cancelAuthoringContinuity:(token:number)=>{requireAlive();rustEngine.cancel_data_scene_authoring_continuity(token);},
    }:{}),
    supportsSpriteNineSlices: () => { requireAlive(); return supportsSpriteNineSlices(rustEngine); },
    supportsSpriteNormalMaterials: () => { requireAlive(); return supportsSpriteNormals(rustEngine); },
    supportsSpriteLightingMaterials: () => { requireAlive(); return supportsSpriteLighting(rustEngine); },
    supportsSpriteLightMasks:()=>{requireAlive();return supportsSpriteLightMasks(rustEngine);},
    supportsSpriteSurfaceMaterials:()=>{requireAlive();return supportsSpriteSurface(rustEngine);},
    useDataScene,
    useLegacySpatialDataScene: () => {
      let legacy = false;
      selectScene(() => { legacy = activateLegacySpatialDataScene(rustEngine, options); });
      return legacy;
    },
    canUseLegacySpatialDataScene: () => { requireAlive(); return legacySpatialDataSceneAvailable(rustEngine, options); },
    spatialModelAssets: spec => {
      requireAlive();
      const registry = spatialModelRegistry(rustEngine);
      return [...new Set(Object.values(spec.models ?? {}).flatMap(m=>[m,...(m.lods??[])]).map(m => {
        const entry = registry.get(m.asset);
        if (!entry || entry.handle.contentId !== m.contentId)
          throw Error("Spatial model resource changed after preflight");
        return entry.handle;
      }))];
    },
    supportsSpatialReceiverMasks: () => { requireAlive(); return supportsSpatialReceiverMasks(rustEngine); },
    ...spatialEnvironmentCapabilities(rustEngine, requireAlive),
    supportsSpatialRampAxis: () => {
      requireAlive();
      return typeof rustEngine.spatial_ramp_axis_abi_version === "function" &&
        rustEngine.spatial_ramp_axis_abi_version() === 1;
    },
    supportsSpatialSurfaceProxies: () => {
      requireAlive();
      return typeof rustEngine.spatial_surface_proxy_abi_version === "function" &&
        rustEngine.spatial_surface_proxy_abi_version() === 1;
    },
    preflightPhysics: (world, bodies, joints, path, tilemap) => { requireAlive(); preflightDataScenePhysics(world, bodies, joints, path, tilemap, rustEngine); },
    configureCollisionTilemap: packet => { requireAlive(); return configureEncodedDataSceneCollisionTilemap(rustEngine, packet); },
    preflightSpatialEnvironment: (camera, environment) => {
      requireAlive();
      if (!supportsSpatialEnvironment(rustEngine, environment)) return false;
      const values = compileSpatialEnvironment(environment);
      return typeof rustEngine.preflight_spatial_camera_environment === "function"
        ? rustEngine.preflight_spatial_camera_environment(
          spatialCameraValues(camera, rustEngine.spatial_viewport_width(), rustEngine.spatial_viewport_height()),
          values,
        )
        : values.length === 80;
    },
    textureId: (name) => {
      requireAlive();
      return requireAssetHost().textureId(name);
    },
    spawnDataSceneEntity: (request) => {
      requireAlive();
      if(request.groundShadow?.shape==="volume"&&typeof rustEngine.configure_data_scene_ground_shadow_volume!=="function")
        throw new Error("Ground shadow volume authoring requires a Wasm core with volume shadow support");
      const configureAnimation = request.animationSet === undefined ? undefined : prepareDataSceneSpriteAnimation(rustEngine, request.animationSet);
      const ok = rustEngine.spawn_data_scene_entity(
        request.x,
        request.y,
        finiteNumber(request.rotationRadians, "dataSceneRuntimeTarget.rotationRadians"),
        int32Number(request.renderLayer, "dataSceneRuntimeTarget.renderLayer"),
        uint32Number(request.textureId, "dataSceneRuntimeTarget.textureId"),
        request.spriteWidth,
        request.spriteHeight,
        request.frameU0,
        request.frameV0,
        request.frameU1,
        request.frameV1,
        uint32Number(request.animationFrameCount, "dataSceneRuntimeTarget.animationFrameCount"),
        request.animationFps,
        uint32Number(request.layer, "dataSceneRuntimeTarget.layer"),
        uint32Number(request.colliderType, "dataSceneRuntimeTarget.colliderType"),
        request.colliderOffsetX,
        request.colliderOffsetY,
        request.colliderEnabled,
        request.colliderIsTrigger,
        request.colliderHalfWidth,
        request.colliderHalfHeight,
        request.colliderRadius,
        request.colliderStartX,
        request.colliderStartY,
        request.colliderEndX,
        request.colliderEndY,
        request.colliderRotationRadians,
        request.colliderVertices,
      );
      if (!ok) {
        return undefined;
      }
      const entityId = rustEngine.data_scene_entity_id();
      if (entityId === 0xffffffff) {
        return undefined;
      }
      const entityGeneration = rustEngine.data_scene_entity_generation();
      if (!rustEngine.configure_data_scene_visual(entityId, entityGeneration,
        request.originX, request.originY, request.sortOrder, request.depthSort, ...request.color)) {
        rustEngine.despawn_physics_entity(entityId, entityGeneration);
        return undefined;
      }
      if (!rustEngine.configure_data_scene_sprite_projection(entityId, entityGeneration, request.projectGround ?? false)) {
        rustEngine.despawn_physics_entity(entityId, entityGeneration);
        return undefined;
      }
      if (request.body !== undefined) {
        const body = request.body;
        if (body.type === undefined) {
          rustEngine.despawn_physics_entity(entityId, entityGeneration);
          throw new Error("Shape physics bodies require document binding");
        }
        const span = body.heightSpan;
        const configured = body.type === "dynamic"
          ? rustEngine.configure_data_scene_dynamic_body(entityId, entityGeneration, body.mass ?? 1, body.canSleep ?? true)
            && (span === undefined || rustEngine.set_physics_body_height_span(entityId, entityGeneration, span.floorId ?? 0, span.elevation, span.height))
            && rustEngine.set_physics_body_tuning(entityId, entityGeneration, body.gravityScale ?? 1, body.linearDamping ?? 0, body.angularDamping ?? 0)
            && rustEngine.set_physics_body_material(entityId, entityGeneration, body.material?.restitution ?? 0, body.material?.friction ?? 0.4, 0, 0, 1, 1, 1, 1, 1)
          : rustEngine.configure_data_scene_body(entityId, entityGeneration, body.type === "static" ? 0 : 1,
            span !== undefined, span?.floorId ?? 0, span?.elevation ?? 0, span?.height ?? 1);
        if (!configured) {
          rustEngine.despawn_physics_entity(entityId, entityGeneration);
          return undefined;
        }
      }
      if (request.groundShadow !== undefined) {
        const shadow = request.groundShadow;
        const configured = shadow.shape==="volume"
          ? typeof rustEngine.configure_data_scene_ground_shadow_volume === "function" && rustEngine.configure_data_scene_ground_shadow_volume(
            entityId,entityGeneration,shadow.width,shadow.depth,shadow.height,shadow.roofHeight,shadow.offsetX,shadow.offsetY,shadow.opacity,shadow.layer!==undefined,shadow.layer??0)
          : rustEngine.configure_data_scene_ground_shadow(entityId, entityGeneration, shadow.shape === "ellipse" ? 1 : shadow.shape === "box" ? 2 : 3,
            shadow.width, shadow.height, shadow.opacity, shadow.layer !== undefined, shadow.layer ?? 0);
        if (!configured) {
          rustEngine.despawn_physics_entity(entityId, entityGeneration);
          return undefined;
        }
      }
      if (configureAnimation !== undefined && !configureAnimation({ entityId, entityGeneration })) {
        rustEngine.despawn_physics_entity(entityId, entityGeneration);
        return undefined;
      }
      if (request.nineSlice !== undefined && !configureSpriteNineSlices(rustEngine, [{ entity: {entityId, entityGeneration}, nineSlice: request.nineSlice }])) {
        rustEngine.despawn_physics_entity(entityId, entityGeneration); return undefined;
      }
      if (request.lighting !== undefined && !configureSpriteLighting(rustEngine,[{entity:{entityId,entityGeneration},lighting:request.lighting}])) {
        rustEngine.despawn_physics_entity(entityId, entityGeneration); return undefined;
      }
      if (request.normalTextureId !== undefined && !configureSpriteNormals(rustEngine,[{entity:{entityId,entityGeneration},normalTextureId:request.normalTextureId}])) {
        rustEngine.despawn_physics_entity(entityId,entityGeneration);return undefined;
      }
      if(request.surface!==undefined&&!configureSpriteSurface(rustEngine,[{entity:{entityId,entityGeneration},surface:request.surface}])){
        rustEngine.despawn_physics_entity(entityId,entityGeneration);return undefined;
      }
      return { entityId, entityGeneration };
    },
  });
  registerResourceFacade(adapted, () => ({ rustEngine, ...(assetHost === undefined ? {} : { assetHost }),
    ...(resourceFontSet === undefined ? {} : { fontFaceSet: resourceFontSet }), destroyed, frameInProgress, running: loop.isRunning() }));
  return adapted;
}

function dataSceneVariableNumber(value: number | boolean): number {
  return typeof value === "boolean" ? (value ? 1 : 0) : value;
}

function dataSceneVariableTypeCode(type: "integer" | "real" | "bool"): number {
  if (type === "integer") return 0;
  if (type === "real") return 1;
  return 2;
}

function dataSceneVariableScopeCode(scope: "global" | "scene"): number {
  return scope === "global" ? 0 : 1;
}

function gameplayAuthoringEntityHandle(entity: GameplayEntityHandle, label: string): GameplayEntityHandle {
  return {
    entityId: uint32Number(entity.entityId, `${label}.entityId`),
    entityGeneration: uint32Number(entity.entityGeneration, `${label}.entityGeneration`),
  };
}

function positiveUint32Number(value: number, label: string): number {
  const integer = uint32Number(value, label);
  if (integer === 0) {
    throw new Error(`${label} must be greater than 0.`);
  }
  return integer;
}

function int32Number(value: number, label: string): number {
  if (!Number.isInteger(value) || value < -0x80000000 || value > 0x7fffffff) {
    throw new Error(`${label} must be an integer between -2147483648 and 2147483647.`);
  }
  return value;
}

function positiveFiniteNumber(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a positive finite number.`);
  }
  return value;
}

function unitUv(value: number | undefined, label: string, fallback: number): number {
  const next = value ?? fallback;
  if (!Number.isFinite(next) || next < 0 || next > 1) {
    throw new Error(`${label} must be between 0 and 1.`);
  }
  return next;
}

function shooterRuntimePrefabCode(prefab: Parameters<FerrumSceneApi["setShooterAtlasFrame"]>[0]): number {
  switch (prefab) {
    case "player":
      return 0;
    case "enemy":
      return 1;
    case "bullet":
      return 2;
    default:
      throw new Error("shooterAtlasFrame.prefab must be 'player', 'enemy', or 'bullet'.");
  }
}

function inputActionControlCode(control: InputActionRuntimeControl): number {
  switch (control) {
    case "space":
      return 1;
    case "enter":
      return 2;
    case "mouseLeft":
      return 3;
    default:
      throw new Error("inputAction.control must be 'space', 'enter', or 'mouseLeft'.");
  }
}

function inputActionActivationCode(activation: InputActionActivation): number {
  switch (activation) {
    case "down":
      return 1;
    case "pressed":
      return 2;
    default:
      throw new Error("inputAction.activation must be 'down' or 'pressed'.");
  }
}

function copyBuiltInShooterStateSnapshot(view: ShooterStateBufferView): BuiltInShooterStateSnapshot {
  return {
    format: BUILT_IN_SHOOTER_STATE_FORMAT,
    version: BUILT_IN_SHOOTER_STATE_VERSION,
    headerFloats: Array.from(view.headerFloats),
    headerU32s: Array.from(view.headerU32s),
    entityFloats: Array.from(view.entityFloats),
    entityU32s: Array.from(view.entityU32s),
    entityCount: view.entityCount,
    floatsPerEntity: view.floatsPerEntity,
    u32sPerEntity: view.u32sPerEntity,
  };
}
