export type { SpatialLightProbeSpec } from "./spatialLightProbes.js";
export type { BuiltInShooterProgress, BuiltInShooterPlayerActions, GameplayPosition, FerrumGameplayObservationApi } from "./gameplayObservation.js";
export { TERRAIN_IMPACT_LAYOUT } from "./terrainImpacts.js";
export { loadDataScenePrimitiveTextures } from "./dataScenePrimitiveTextures.js";
export type { TerrainImpactBufferView } from "./terrainImpacts.js";
export { createNativeGameFileSession } from "./public/engineExports.js";
export { NativeGameFileError } from "./public/engineExports.js";
export type {
  NativeGameFileErrorCode,
  NativeGameFilePhase,
  NativeGameFileResourceLimits,
  NativeGameFileUsage,
  NativeGameFileBudget,
  NativeGameFileNativeLimits,
  NativeGameFileRenderFrame,
  NativeGameFileCallbacks,
  NativeGameFileRuntimeRole,
  NativeGameFileData,
  NativeGameFileReadonly,
  NativeGameFileHostMetadata,
  NativeGameFilePlatformContext,
  NativeGameFilePlatform,
  NativeGameFileSessionOptions,
  NativeGameFileReady,
  NativeGameFileCommit,
  NativeGameFileDialogueQuestGraph,
  NativeGameFileFontSelection,
  NativeGameFileExternalFonts,
  NativeGameFileFontSetAdapter,
  NativeGameFileFontFaceAdapter,
  NativeGameFileSession,
} from "./nativeGameFileTypes.js";
export type { SpatialLightShaftSpec } from "./spatialLightShafts.js";
export type { SpatialHeightFogSpec } from "./spatialHeightFog.js";
export type { SpatialPointPcssSpec } from "./spatialPointPcss.js";
export type { SpatialSunPcssSpec } from "./spatialSunPcss.js";
export type { SpatialPointShadowSpec } from "./spatialPointShadows.js";
export type {SpriteLightMaskBufferView} from "./spriteLightMasks.js";
export type {SpatialReceiverMaskBufferView} from "./spatialReceiverMasks.js";
export type { SpriteLightingMaterialSpec, SpriteLightingBufferView } from "./spriteLighting.js";
export type {SpriteSurfaceMaterialSpec,SpriteSurfaceBufferView} from "./spriteSurface.js";
export type { SpriteNineSliceSpec, SpriteNineSliceUpdate } from "./spriteNineSlice.js";
export { createKtx2Transcoder } from "./ktx2Transcoder";
export type { Ktx2Transcoder, Ktx2TranscoderOptions, Ktx2TextureFormat, Ktx2TranscodedImage, Ktx2TranscodeOptions } from "./ktx2Texture";
export type { RendererResourceStats } from "./rendererResources";
export type { RendererGpuTimingStats } from "./gpuTiming.js";
export {
  BITMAP_FONT_ATLAS_FORMAT,
  BITMAP_FONT_ATLAS_VERSION,
  BITMAP_FONT_MAX_GLYPHS,
  BITMAP_FONT_MAX_KERNING_PAIRS,
  PHYSICS_BODY_STATE_BUFFER_FORMAT,
  PHYSICS_BODY_STATE_BUFFER_VERSION,
  PHYSICS_BODY_STATE_FLOATS_PER_BODY,
  PHYSICS_BODY_STATE_U32S_PER_BODY,
  createEngine,
  createFerrumRuntime,
  initializeFerrumWasm,
  createPhysicsBodyStateBufferSnapshot,
  createRenderer,
  GAME_STATE_CODE,
  gameStateName,
  resolveBitmapFontAtlas,
  WORLD_TEXT_MAX_GLYPHS,
  WORLD_TEXT_MAX_ID,
} from "./public/engineExports.js";
export type {
  DataSceneGameState,
  GameStateCode,
  GameStateName,
} from "./public/engineExports.js";
export {
  AssetLoader,
  AudioAssetLoader,
  AudioManager,
  BrowserPlatformHost,
  DEFAULT_INPUT_ACTION_PROFILE,
  DEFAULT_VIRTUAL_CONTROL_BUTTONS,
  InputManager,
  LoadingOverlay,
  SoundRegistry,
  SpriteBatch,
  srgbToLinear,
  linearToSrgb,
  TextureManager,
  TextureRegistry,
  UiOverlay,
  VirtualControls,
  WebGL2Renderer,
  applyVirtualControlStateToSnapshot,
  assetManifestFingerprint,
  createAssetPreloadCachePolicy,
  invalidatePreloadedAssetCache,
  preloadAssetManifest,
  resolveAssetPreloadPlan,
  resolveInputActionProfile,
  resolveInputActionState,
} from "./public/platformExports.js";
export {
  DEFAULT_PHYSICS_MODE,
  PHYSICS_BUILTIN_COLLISION_LAYERS,
  PHYSICS_COMMON_LAYER_PATTERN,
  PHYSICS_MATERIAL_PRESETS,
  bodyLocalToWorld2D,
  bodyWorldToLocal2D,
  clearPhysicsWorld,
  createCollider,
  createJoint,
  createPhysicsLayerMap,
  createPhysicsLayerSpec,
  createPhysicsWorldFromSpec,
  createRigidBody,
  createVehicleRig,
  physicsLayerMaskBits,
  physicsMaterial,
  inverseTransformPoint2D,
  physicsColliderWorldCenter2D,
  physicsColliderWorldReferencePointCount,
  resolvePhysicsMode,
  resolvePhysicsSpec,
  rotatePoint2D,
  transformPoint2D,
  writePhysicsColliderWorldReferencePoints,
} from "./public/physicsAuthoringExports.js";
export {
  DATA_SCENE_VARIABLES_SNAPSHOT_KEY,
  DATA_SCENE_STATE_FORMAT,
  DATA_SCENE_STATE_VERSION,
  GAME_STATE_SNAPSHOT_FORMAT,
  GAME_STATE_SNAPSHOT_VERSION,
  captureGameStateSnapshot,
  hashGameStateSnapshot,
  loadGameStateSnapshotFromStorage,
  parseGameStateSnapshot,
  removeGameStateSnapshotFromStorage,
  restoreGameStateSnapshot,
  saveGameStateSnapshotToStorage,
  stringifyGameStateSnapshot,
  validateDataSceneStateSnapshot,
  validateGameStateSnapshot,
} from "./public/workflowExports.js";
export {
  AUDIO_CHANNEL_BGM,
  AUDIO_CHANNEL_SFX,
  AUDIO_CHANNEL_UI,
  BYTES_PER_EFFECT_EVENT,
  EMPTY_EFFECT_EVENTS,
  GAMEPLAY_EVENT_FLAG_CONSUMED_THIS_FRAME,
  GAMEPLAY_EVENT_FLAG_ONCE,
  GAMEPLAY_EVENT_FLAG_TARGET_REMOVED,
  GAMEPLAY_EVENT_FLAG_TILE_IMPACT_BOUNCED,
  GAMEPLAY_EVENT_FLAG_TILE_IMPACT_IDENTITY_TRUNCATED,
  GAMEPLAY_EVENT_KIND_ACTION_FAILED,
  GAMEPLAY_EVENT_KIND_BEHAVIOR_STATE_CHANGED,
  GAMEPLAY_EVENT_KIND_COLLISION_DAMAGE,
  GAMEPLAY_EVENT_KIND_COLLISION_DESPAWN,
  GAMEPLAY_EVENT_KIND_FACTION_DAMAGE_DENIED,
  GAMEPLAY_EVENT_KIND_INTERACTION,
  GAMEPLAY_EVENT_KIND_PICKUP_COLLECTED,
  GAMEPLAY_EVENT_KIND_PREFAB_SPAWNED,
  GAMEPLAY_EVENT_KIND_PRESENTATION_EFFECT,
  GAMEPLAY_EVENT_KIND_SPRITE_ANIMATION_FRAME,
  GAMEPLAY_EVENT_KIND_SPRITE_ANIMATION_COMPLETED,
  GAMEPLAY_EVENT_KIND_SPRITE_ANIMATION_OVERFLOW,
  GAMEPLAY_EVENT_KIND_TILE_IMPACT,
  GAMEPLAY_EVENT_KIND_TIMER,
  GAMEPLAY_EVENT_TILE_IMPACT_LAYER_MASK,
  GAMEPLAY_EVENT_TILE_IMPACT_LAYER_SHIFT,
  GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_MASK,
  GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_NEGATIVE_X,
  GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_NEGATIVE_Y,
  GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_NONE,
  GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_POSITIVE_X,
  GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_POSITIVE_Y,
  GAMEPLAY_EVENT_TILE_IMPACT_NORMAL_SHIFT,
  GAMEPLAY_EVENT_TILE_IMPACT_TILE_MASK,
  GAMEPLAY_PRESENTATION_EFFECT_TYPE_CAMERA_SHAKE,
  GAMEPLAY_PRESENTATION_EFFECT_TYPE_CUSTOM,
  GAMEPLAY_PRESENTATION_EFFECT_TYPE_PARTICLE,
  GAMEPLAY_PRESENTATION_EFFECT_TYPE_SOUND,
  decodeCollisionEvents,
  decodeEffectEvents,
  decodeGameplayEvents,
  decodePhysicsBodyContactHits,
  decodePhysicsBodyManifoldHits,
  decodePhysicsDebugLines,
  decodePhysicsQueryHits,
  decodePhysicsRaycastHits,
  decodePhysicsRigidContactImpulseHits,
  decodePhysicsShapeCastHits,
  decodePhysicsTileContactHits,
  decodePhysicsTileManifoldHits,
  decodePhysicsTileRaycastHits,
  decodePhysicsTileShapeCastHits,
  decodeRenderCommands,
} from "./public/wasmBufferExports.js";
export type {
  ActionFrameDiagnostics,
  AssetHost,
  AudioBusConfig,
  BitmapFontAtlasSpec,
  BitmapFontGlyphSpec,
  BitmapFontKerningSpec,
  BitmapFontPolicySpec,
  CreateEngineOptions,
  EffectEventAssetValidationPolicy,
  EffectEventRuntimeOptions,
  EngineLifecycleHooks,
  EngineLifecycleSnapshot,
  EngineMemoryStats,
  FerrumAssetApi,
  FerrumBitmapTextApi,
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
  FerrumRuntime,
  FerrumRuntimeAccessibility,
  FerrumRuntimeAccessibilityOptions,
  FerrumRuntimeFrame,
  FerrumRuntimeOptions,
  FerrumRuntimeRenderer,
  FerrumSceneApi,
  FixedTimestepOptions,
  FrameHandler,
  FrameState,
  InputProvider,
  PhysicsBodyColliderOptions,
  PhysicsBodyColliderSnapshot,
  PhysicsBodyStateBufferSnapshot,
  PhysicsDebugOptions,
  PhysicsDebugLineComposer,
  PhysicsEntityHandle,
  PhysicsEntitySnapshot,
  PhysicsFrameStats,
  PhysicsJointHandle,
  PhysicsJointSpawnOptions,
  PhysicsJointType,
  PhysicsKinematicControllerOptions,
  PhysicsMaterialSnapshot,
  PhysicsRigidBodySpawnOptions,
  PhysicsRigidBodyStepOptions,
  PhysicsRigidBodyStepStats,
  PhysicsRigidBodyType,
  ResolvedBitmapFontAtlas,
  ResolvedBitmapFontGlyph,
  ResolvedBitmapFontKerning,
  ShooterRuntimeAtlasFrame,
  ShooterRuntimePrefab,
  SpawnFrameDiagnostics,
  ViewportProvider,
  ViewportSnapshot,
  WorldTextAlignment,
  WorldTextColor,
  WorldTextSpec,
} from "./public/engineExports.js";
export type {
  AssetLoadOptions,
  AssetLoadProgress,
  AssetLoadProgressCallback,
  AssetManifest,
  AssetReleaseEntry,
  AssetReleaseKind,
  AssetReleasePayload,
  AssetPreloadCache,
  AssetPreloadCachePolicy,
  AssetPreloadEntry,
  AssetPreloadInvalidationResult,
  AssetPreloadKind,
  AssetPreloadPlan,
  AudioBus,
  AudioManagerConfig,
  AudioManagerState,
  CreateAssetPreloadCachePolicyOptions,
  CreateRendererOptions,
  CreatedRenderer,
  GamepadInputMapping,
  InputActionBinding,
  InputActionProfile,
  InputActionProfileId,
  InputActionState,
  InputAxisBinding,
  InputDigitalControl,
  InputActionSnapshot,
  InputKeyBindings,
  InputManagerConfiguration,
  InputManagerOptions,
  VirtualInputState,
  InputSnapshot,
  InvalidatePreloadedAssetCacheOptions,
  LoadedAssets,
  LoadingOverlayOptions,
  LoadingOverlayState,
  LoadingOverlayStatus,
  PlayBgmOptions,
  PreloadAssetManifestOptions,
  PreloadedAssetManifest,
  Renderer,
  RendererFallbackInfo,
  RendererStats,
  RenderTexture,
  RenderTextureOptions,
  ColorManagementMode,
  TextureColorSpace,
  TextureLoadOptions,
  RenderToTextureOptions,
  ResolveInputActionStateOptions,
  SoundAssetManager,
  SoundRegistryEntry,
  SpatialAudioOptions,
  StopBgmOptions,
  TextureAssetManager,
  TextureRegistryEntry,
  UiAction,
  UiDialog,
  UiMeter,
  UiOverlayActionEvent,
  UiOverlayActionTone,
  UiOverlayOptions,
  UiOverlayRegion,
  UiOverlayState,
  UiOverlayTone,
  UiPanel,
  UiTextLine,
  VirtualButtonOptions,
  VirtualControlsOptions,
  VirtualControlsState,
  VirtualJoystickOptions,
  WebGL2RendererOptions,
} from "./public/platformExports.js";
export type {
  AudioEventBufferView,
  AudioEventView,
  BuiltInShooterEntityKind,
  BuiltInShooterGameState,
  BuiltInShooterStateAccessor,
  BuiltInShooterStateBuffers,
  CollisionEventBufferView,
  CollisionEventKind,
  CollisionEventView,
  EffectEventBufferView,
  EffectEventView,
  GameplayEventBufferView,
  GameplayEventKind,
  GameplayEventView,
  GameplayPresentationEffectKind,
  PhysicsBodyContactHit,
  PhysicsBodyContactHitBufferView,
  PhysicsBodyManifoldHit,
  PhysicsBodyManifoldHitBufferView,
  PhysicsBodyQueryHit,
  PhysicsDebugLineBufferView,
  PhysicsDebugLineView,
  PhysicsQueryHitBufferView,
  PhysicsRaycastBodyHit,
  PhysicsRaycastHitBufferView,
  PhysicsRigidContactImpulseHit,
  PhysicsRigidContactImpulseHitBufferView,
  PhysicsShapeCastBodyHit,
  PhysicsShapeCastHitBufferView,
  PhysicsTileContactHit,
  PhysicsTileContactHitBufferView,
  PhysicsTileManifoldHit,
  PhysicsTileManifoldHitBufferView,
  PhysicsTileRaycastHit,
  PhysicsTileRaycastHitBufferView,
  PhysicsTileShapeCastHit,
  PhysicsTileShapeCastHitBufferView,
  MutableBuiltInShooterStateBuffers,
  MutableNumberBuffer,
  RenderCommandAccessor,
  RenderCommandBufferView,
  RenderCommandView,
} from "./public/wasmBufferExports.js";
export type {
  MutablePoint2D,
  MutablePointBuffer2D,
  PhysicsBodyTransform2D,
  PhysicsGeometryCollider2D,
  PhysicsAuthoringContext,
  PhysicsAuthoringJointHandle,
  PhysicsBodySpec,
  PhysicsBoxColliderSpec,
  PhysicsCapsuleColliderSpec,
  PhysicsCircleColliderSpec,
  PhysicsColliderAuthoringOptions,
  PhysicsColliderSpec,
  PhysicsJointAuthoringOptions,
  PhysicsJointEndpoint,
  PhysicsJointSpec,
  PhysicsLayerMapOptions,
  PhysicsLayerPattern,
  PhysicsLayerSpec,
  PhysicsMaterialAuthoringInput,
  PhysicsMaterialPresetName,
  PhysicsMaterialSpec,
  PhysicsMode,
  PhysicsRigidBodyAuthoringOptions,
  PhysicsSpec,
  PhysicsSpecBodyType,
  PhysicsSpecColliderShape,
  PhysicsSpecJointType,
  PhysicsSpecVector2,
  PhysicsVehicleRigAuthoringOptions,
  PhysicsVehicleRigResult,
  PhysicsVehicleWheelAuthoringOptions,
  PhysicsWorldApplyOptions,
  PhysicsWorldApplyResult,
  PhysicsWorldApplyWarning,
  Point2D,
  ResolvedPhysicsBodySpec,
  ResolvedPhysicsColliderSpec,
  ResolvedPhysicsJointSpec,
  ResolvedPhysicsLayerSpec,
  ResolvedPhysicsMaterialSpec,
  ResolvedPhysicsSpec,
  ResolvePhysicsSpecOptions,
  Transform2DInput,
  ParticleColor,
  ParticlePresetConfig,
  ParticleRangeInput,
  ParticleTextureRef,
  ParticleUvRect,
} from "./public/physicsAuthoringExports.js";
export type {
  CaptureGameStateSnapshotOptions,
  DataSceneStateSnapshot,
  DataSceneProgressSnapshot,
  DataSceneVariableScope,
  DataSceneVariableStore,
  DataSceneVariableType,
  DataSceneVariableValue,
  DataSceneVariableValues,
  GameStateSceneSnapshot,
  GameStateSnapshot,
  GameStateSnapshotJsonValue,
  GameStateSnapshotRestoreResult,
  GameStateSnapshotStorage,
  RestoreGameStateSnapshotOptions,
} from "./public/workflowExports.js";

export type { ShaderPreparationOptions, ShaderPreparationProgress } from "./shaderPreparation";

export { createDataSceneView } from "./dataSceneView.js";
export type { DataSceneView, DataSceneViewOptions, DataSceneViewSnapshot, DataSceneViewRenderer } from "./dataSceneView.js";
export type { DataSceneCameraOptions } from "./dataSceneCamera.js";

export { CameraRigController, resolveCameraRigSpec, clampCameraToBounds } from "./cameraPostProcessing.js";
export type { CameraRigSpec, CameraRigSnapshot, CameraBounds } from "./cameraPostProcessing.js";

export { resolveDataSceneSpriteAnimationSet } from "./dataSceneSpriteAnimation.js";
export type { DataSceneSpriteAnimationDirection, DataSceneSpriteClipSpec, DataSceneSpriteAnimationSetSpec, DataSceneSpriteAnimationUpdate, DataSceneSpriteAnimationState } from "./dataSceneSpriteAnimation.js";
export type { DataSceneSpriteUpdate, DataSceneSpriteState } from "./dataSceneSpriteUpdates.js";

export { resolveDirectionalLight2D, resolveDataSceneGroundShadow } from "./dataSceneSun.js";
export type { DataSceneGroundShadowSpec, ResolvedDataSceneGroundShadow, DataSceneGroundShadowStats } from "./dataSceneSun.js";
export type { FlatHdrOptions, ResolvedFlatHdrOptions, DirectionalLight2D, ResolvedDirectionalLight2D } from "./lightingTypes.js";

export type { DataSceneGameplayOptions, DataSceneGameplaySpec, DataSceneCombatStats } from "./dataSceneGameplay.js";
export type { DataSceneCombatLegacyProgressSnapshot, DataSceneCombatProgressSnapshot, DataSceneCombatActorSnapshot, DataSceneCombatProjectileSnapshot } from "./dataSceneCombatProgress.js";
export { resolveDataSceneGameplaySpec } from "./dataSceneGameplay.js";
export type { DataSceneNavigationSpec } from "./dataSceneNavigation.js";
export { resolveDataSceneNavigationSpec } from "./dataSceneNavigation.js";

export type { DataSceneMoveOptions, DataSceneMoveStatus } from "./dataSceneMovement.js";
export type { DataSceneCollisionTilemapOptions, DataSceneCollisionTileDefinition } from "./dataSceneCollisionTilemap.js";
export type { DataSceneMovementAnimationSpec, DataSceneMovementAnimationPose, DataSceneMovementDirection } from "./dataSceneMovementAnimation.js";

export { resolveDataSceneSpatialSpec, resolveSpatialCameraSpec, createDataSceneSpatialView } from "./dataSceneSpatial.js";
export type { DataSceneSpatialSpec, SpatialModelInstanceSpec, SpatialCameraSpec, SpatialPoint, SpatialTerrainSurface, SpatialSurfaceConnection, SpatialMoveOptions, SpatialMoveStats, SpatialBillboardSpec, SpatialDebugOptions, SpatialDebugBufferView, SpatialRenderBufferView, SpatialSurfaceHit, SpatialModelDrawSnapshot, FerrumSpatialApi } from "./dataSceneSpatial.js";

export type { SpatialRendererStats } from "./webgl2SpatialPass.js";
export type { DataSceneSpatialPoseSnapshot, DataSceneSpatialProgressSnapshot } from "./dataSceneSpatialProgress.js";

export { resolveSpatialEnvironmentSpec } from "./spatialEnvironment.js";
export type { SpatialRgb, SpatialDirectionalLightSpec, SpatialHemisphereLightSpec, SpatialPointLightSpec, SpatialLightingSpec, SpatialDepthOfFieldSpec, SpatialColorGradingSpec, SpatialFogSpec, SpatialEnvironmentSpec, SpatialEnvironmentBufferView } from "./spatialEnvironment.js";

export { loadSpatialGlb } from "./spatialModel.js";
export { raycastSpatialModel } from "./spatialModelPicking.js";
export type { SpatialModelRay, SpatialModelRayHit } from "./spatialModelPicking.js";
export { createSpatialModelThumbnailSvg } from "./spatialModelThumbnail.js";
export { loadSpatialGltf } from "./spatialGltf.js";
export { SpatialModelAssetCache } from "./spatialModelAssetCache.js";
export type { SpatialModelAssetSource, SpatialModelAssetCacheOptions, SpatialModelAssetAcquireOptions, SpatialModelAssetLease, SpatialModelAssetCacheStats } from "./spatialModelAssetCache.js";
export type { SpatialGltfOptions } from "./spatialGltf.js";
export type { SpatialModelAsset, SpatialModelPrimitive, SpatialGlbOptions, SpatialModelPreparation, SpatialModelPreparer } from "./spatialModel.js";

export type { RuntimeFrameTraceOptions, RuntimeFrameTraceSample, RuntimeFrameTraceCapture, RuntimeFrameTraceSnapshot } from "./runtimeFrameTrace.js";

export type { DataSceneProjectilePrefabSpec, DataSceneProjectilePrefabBinding } from "./dataSceneProjectilePrefabs.js";

export type { DataSceneCombatNavigationSpec, DataSceneCombatNavigationStats, DataSceneCombatNavigationSchedulerStats } from "./dataSceneCombatNavigation.js";

export type { DataSceneCombatChaseBinding, DataSceneCombatCrowdStats } from "./dataSceneCombatCrowd.js";

export type { DataSceneSpawnPrefabSpec, DataSceneSpawnPrefabBinding } from "./dataSceneSpawnPrefabs.js";

export type { DataSceneCombatActorReference, DataSceneCombatSpawnedActorState, DataSceneCombatSpawnedActorSnapshot, DataSceneCombatSpawnProjectileSnapshot, DataSceneCombatSpawnProgressSnapshot } from "./dataSceneSpawnProgress.js";

export type { DataSceneProjectileAnimationSpec } from "./dataSceneProjectilePrefabs.js";
export type { DataSceneProjectileAnimationProgress, DataSceneCombatVisualProjectileSnapshot, DataSceneCombatVisualProgressSnapshot } from "./dataSceneProjectileVisualProgress.js";

export type { SpatialAudioVoice } from "./spatialAudio.js";
export type { AudioPoseBufferView } from "./audioPoseBuffer.js";
export { createSpatialAudioScene } from "./spatialAudioScene.js";
export type { SpatialAudioScene, SpatialAudioSceneSpec, SpatialAudioSourceSpec, SpatialAudioListener } from "./spatialAudioScene.js";
export { resolvePixelPerfectOptions, resolvePixelPerfectPresentation, pixelPerfectPointToViewport } from "./pixelPerfect.js";
export type { PixelPerfectOptions, PixelPerfectPresentation } from "./pixelPerfect.js";
export { resolveSceneDisplay } from "./sceneDisplay.js";
export type { SceneDisplaySpec, SceneFitSpec } from "./sceneDisplay.js";

export type { PhysicsSolverStateBuffer } from "./engineTypes/physicsBodies.js";
export type { PhysicsWorldSolverState } from "./physicsSnapshotTypes.js";

export type { PhysicsBatchCastRequest, PhysicsBatchCastResult } from "./engineTypes/physicsQueries.js";
export type { PhysicsDiagnostics, PhysicsJointBreakEvents } from "./physicsDiagnostics.js";
export type { PhysicsImpactFeedbackProfile, PhysicsImpactFeedbackStats } from "./physicsImpactFeedback.js";

export type { SpatialMovingPlatformSpec } from "./spatialMovingPlatforms.js";

export type { FlatLightingAsset, FlatLightingPreparer } from "./flatLit.js";

export type { SpatialLightSelectionSpec, SpatialLightSelectionBufferView } from "./spatialLightSelection.js";
export type { SpatialLightSelectionProgressSnapshot } from "./spatialLightSelectionProgress.js";

export { UNIFIED_PHYSICS_STATE_LAYOUT } from "./unifiedPhysics.js";
export type { FerrumUnifiedPhysicsApi, UnifiedPhysicsOptions, UnifiedPhysicsBodyStateBufferView } from "./unifiedPhysics.js";

export type { UnifiedPhysicsVector3, UnifiedPhysicsPose, UnifiedPhysicsConvexShape, UnifiedPhysicsShape,
  UnifiedPhysicsContactCorrection, UnifiedPhysicsCollider, UnifiedPhysicsBodyOptions, FerrumUnifiedPhysicsAuthoringApi } from "./unifiedPhysicsAuthoring.js";
export { encodeUnifiedPhysicsCharacter, UNIFIED_PHYSICS_CHARACTER_LAYOUT, UNIFIED_PHYSICS_CHARACTER_SUPPORT_LAYOUT } from "./unifiedPhysicsCharacters.js";
export type { FerrumUnifiedPhysicsCommandApi } from "./unifiedPhysicsCommands.js";
export { createUnifiedPhysicsQueryBatch, UNIFIED_PHYSICS_QUERY_LAYOUT } from "./unifiedPhysicsQueries.js";
export type { FerrumUnifiedPhysicsQueryApi, UnifiedPhysicsQuery, UnifiedPhysicsQueryFilter,
  UnifiedPhysicsColliderHandle, UnifiedPhysicsQueryBatch, UnifiedPhysicsQueryBufferView } from "./unifiedPhysicsQueries.js";
export type { UnifiedPhysicsCharacterOptions, UnifiedPhysicsCharacterStateBufferView, FerrumUnifiedPhysicsCharacterApi } from "./unifiedPhysicsCharacters.js";

export { UNIFIED_PHYSICS_COLLISION_LAYOUT } from "./unifiedPhysicsCollisions.js";
export type { FerrumUnifiedPhysicsCollisionApi, UnifiedPhysicsCollisionBufferView } from "./unifiedPhysicsCollisions.js";
export { encodePhysicsEntityHandles, encodeUnifiedPhysicsPlanarPoses, readUnifiedPhysicsBodyStates,
  readUnifiedPhysicsCharacterStates, readUnifiedPhysicsCollisionEvents, unifiedPhysicsCollisionPartner } from "./unifiedPhysicsReaders.js";
export type { UnifiedPhysicsBodyState, UnifiedPhysicsCharacterState, UnifiedPhysicsCollisionEvent,
  UnifiedPhysicsCollisionParticipant, UnifiedPhysicsPlanarPose } from "./unifiedPhysicsReaders.js";

export { UNIFIED_PHYSICS_CONTACT_LAYOUT, UNIFIED_PHYSICS_OBSERVATION_LAYOUT, UNIFIED_PHYSICS_COUNTER_LAYOUT } from "./unifiedPhysicsObservations.js";
export type { FerrumUnifiedPhysicsObservationApi, UnifiedPhysicsContactQuery, UnifiedPhysicsNumericRows,
  UnifiedPhysicsContactBufferView, UnifiedPhysicsObservationBufferView, UnifiedPhysicsDiagnostics, UnifiedPhysicsCounters } from "./unifiedPhysicsObservations.js";

export type { FerrumUnifiedPhysicsControlApi, UnifiedPhysicsBodySettings, UnifiedPhysicsMassProperties } from "./unifiedPhysicsControls.js";

export {UNIFIED_PHYSICS_JOINT_LAYOUT} from "./unifiedPhysicsJoints.js";
export type {UnifiedPhysicsJointHandle, UnifiedPhysicsJointMotor, UnifiedPhysicsJointSpring, UnifiedPhysicsJointKind,
  UnifiedPhysicsJointOptions, UnifiedPhysicsJointBufferView, FerrumUnifiedPhysicsJointApi} from "./unifiedPhysicsJoints.js";

export type {FerrumUnifiedPhysicsBindingApi} from "./unifiedPhysicsBindings.js";
export type { RuntimeCheckpoint, FerrumRuntimeCheckpointApi } from "./runtimeCheckpoint.js";

export type { DataScenePhysicsBodySpec, DataScenePhysicsSpec } from "./dataScenePhysics.js";
export type { DataScenePhysicsJointSpec } from "./dataScenePhysicsJoints.js";

// Names that were reachable only through the root aggregate before 1.0.
export type {
  FerrumRuntimeAnimationTimeline,
  FerrumRuntimeAnimationTimelineOptions,
  FerrumRuntimeAnimationTimelineSignalProvider,
  FerrumRuntimeCutscene,
  FerrumRuntimeCutsceneDialogueOptions,
  FerrumRuntimeCutsceneDialogueValues,
  FerrumRuntimeCutsceneOptions,
  FerrumRuntimeCutsceneTextMode,
  FerrumRuntimeDataScene,
  FerrumRuntimeDataSceneOptions,
  FerrumRuntimeDataSceneSpriteUpdate,
  FerrumRuntimeDialogue,
  FerrumRuntimeDialogueOptions,
  FerrumRuntimeEnvironment,
  FerrumRuntimeHud,
  FerrumRuntimeHudComponentProvider,
  FerrumRuntimeHudOptions,
  FerrumRuntimeLocalization,
  FerrumRuntimeLocalizationOptions,
  FerrumRuntimeSubtitleProvider,
  LightingSceneProvider,
  PostProcessProvider,
  SpriteMaterialProvider,
  UiOverlayStateProvider,
} from "./createFerrumRuntime.js";
export type {
  EffectEventDispatchTargetFactoryOptions,
} from "./effectEventRuntime.js";
export type {
  InputActionActivation,
  InputActionRuntimeBinding,
  InputActionRuntimeControl,
} from "./engineTypes/api.js";
export type {
  ShooterSoundIds,
  ShooterTextureIds,
} from "./engineTypes/frame.js";
export type {
  PhysicsBodyHeightSpan,
  PhysicsColliderType,
  PhysicsCollisionLayer,
  PhysicsHd2dKinematicMoveOptions,
  PhysicsHd2dKinematicMoveResult,
  PhysicsRigidBodyCollider,
  PhysicsRigidBodyMassProperties,
  PhysicsRigidBodyMaterial,
  PhysicsRigidBodyTuning,
} from "./engineTypes/physicsBodies.js";
export type {
  PhysicsConvexPolygonVertexBuffer,
} from "./engineTypes/physicsGeometry.js";
export type {
  PhysicsJointBaseOptions,
  PhysicsJointSnapshot,
} from "./engineTypes/physicsJoints.js";
export type {
  PhysicsAabbBodyQuery,
  PhysicsAabbBodyShapeCastQuery,
  PhysicsAabbTileObstacleContactQuery,
  PhysicsAabbTileObstacleManifoldQuery,
  PhysicsAabbTileObstacleShapeCastQuery,
  PhysicsBodyContactQuery,
  PhysicsBodyHeightSpanQuery,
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
  PhysicsTileHeightSpan,
  PhysicsTileHeightSpanQuery,
  PhysicsTileShapeCastMotionQuery,
  ShooterTileBridgePortalMetadata,
  ShooterTileHd2dMetadata,
  TilemapNavigationPath,
  TilemapNavigationPathPoint,
  TilemapNavigationPathQuery,
  TilemapNavigationWaypoint,
  TilemapNavigationWaypointQuery,
  TilemapRectEditOptions,
} from "./engineTypes/physicsQueries.js";
export type {
  PhysicsAuthoringLayer,
  PhysicsLayerPatternEntry,
} from "./physicsAuthoringTypes.js";
export type {
  PhysicsChainColliderSpec,
  PhysicsConvexPolygonColliderSpec,
  PhysicsDebugSpec,
  PhysicsEdgeColliderSpec,
  PhysicsFloorId,
  PhysicsHd2dSpec,
  PhysicsJointLimitSpec,
  PhysicsJointMotorSpec,
  PhysicsOrientedBoxColliderSpec,
  PhysicsSolverSpec,
  ResolvedPhysicsBoxColliderSpec,
  ResolvedPhysicsCapsuleColliderSpec,
  ResolvedPhysicsChainColliderSpec,
  ResolvedPhysicsCircleColliderSpec,
  ResolvedPhysicsColliderBaseSpec,
  ResolvedPhysicsDebugSpec,
  ResolvedPhysicsEdgeColliderSpec,
  ResolvedPhysicsHd2dSpec,
  ResolvedPhysicsOrientedBoxColliderSpec,
  ResolvedPhysicsSolverSpec,
  ResolvedPhysicsVector2,
} from "./physicsSpecTypes.js";
export type {
  PhysicsDebugLineCamera,
} from "./renderer.js";
export type {
  SpriteDrawOptions,
} from "./spriteBatch.js";
