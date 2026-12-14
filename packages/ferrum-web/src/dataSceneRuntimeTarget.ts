import { fileMaterializedComponentTemplates } from "./dataSceneComponentTemplates.js";
import { rememberNativeFileApplySource } from "./nativeFileAuthoringResolvers.js";
import { compileDataScenePhysicsBody } from "./dataScenePhysics.js";
import { compileDataScenePhysicsJoints, type CompiledDataScenePhysicsJoint } from "./dataScenePhysicsJoints.js";
import type { CompiledDataScenePhysicsBody } from "./dataScenePhysicsPreflight.js";
import { encodeDataSceneCollisionTilemap, type EncodedDataSceneCollisionTilemap } from "./dataSceneCollisionTilemap.js";
import type { UnifiedPhysicsJointHandle } from "./unifiedPhysicsJoints.js";
import type { UnifiedPhysicsOptions } from "./unifiedPhysics.js";
import { spatialEnvironmentFeature, unsupportedSpatialEnvironmentFeature, type SpatialEnvironmentCapabilities } from "./spatialEnvironmentFeatures.js";
import { resolveLightingCookieReferences } from "./lightingCookie.js";
import {requestsSpatialReceiverMasks} from "./spatialReceiverMasks.js";
import {requestsSpriteLightMasks} from "./spriteLightMasks.js";
import type {SpriteSurfaceMaterialSpec} from "./spriteSurface.js";
import type { FlatLightingPreparer } from "./flatLit.js";
import { MAX_SPRITE_LIGHTING_UPDATES } from "./spriteLighting.js";
import { resolveSpriteNineSlice, MAX_SPRITE_NINE_SLICE_UPDATES, type SpriteNineSliceSpec } from "./spriteNineSlice.js";
import { combatChaseCommands, combatCrowdRequired } from "./dataSceneCombatCrowd.js";
import { MAX_SPRITE_NORMAL_UPDATES } from "./spriteNormals.js";
import { MAX_DATA_SCENE_PROJECTILE_BINDINGS, compileDataSceneProjectilePrefabs, resolveDataSceneProjectileTextures } from "./dataSceneProjectilePrefabs.js";
import type { SpatialModelAsset, SpatialModelPreparation, SpatialModelPreparer } from "./spatialModel.js";
import { forgetDataSceneProgressContext, rememberDataSceneProgressContext, preserveDataSceneProgressContext } from "./dataSceneProgress.js";
import { finalizeNativePhysicsAuthoring, supportsNativePhysicsAuthoring, withNativePhysicsAuthoring } from "./nativePhysicsAuthoring.js";
import {prepareDataSceneAuthoringContinuity} from "./dataSceneAuthoringContinuity.js";
import { resolveDataSceneGroundShadow, type ResolvedDataSceneGroundShadow } from "./dataSceneSun.js";
import type { DataSceneSpriteAnimationSetSpec } from "./dataSceneSpriteAnimation.js";
import { dataSceneVisualColor } from "./dataSceneVisualColor.js";
import { resolveColorManagementMode, type ColorManagementMode } from "./colorManagement.js";
import { sceneCompositionDiagnosticError } from "./diagnostics.js";
import type { FerrumEngine } from "./engineTypes.js";
import {
  resolveDataSceneComponentsSpec,
  resolveDataSceneInstanceComponents,
  type DataSceneComponentsSpec,
  type DataSceneBodySpec,
  type ResolvedDataSceneColliderComponent,
  type ResolvedDataSceneComponents,
  type ResolvedDataSceneSpriteComponent,
} from "./dataSceneComponents.js";
import { applySceneBehaviorRecipes, bindSceneBehaviorRecipes } from "./gameplayAuthoring.js";
import { preflightDataSceneGameplay } from "./dataSceneGameplayAuthoring.js";
import { resolvedSceneAuthoringComponentTemplates } from "./dataSceneComponentTemplates.js";
import { resolveSceneAuthoringDocument, type SceneAuthoringDocumentSpec } from "./sceneAuthoringDocument.js";
import {
  captureDataSceneVariableRuntimeSnapshot,
  compileDataSceneVariableRuntimeIds,
  preflightDataSceneVariableRuntime,
  restoreDataSceneVariableRuntimeSnapshot,
  synchronizeDataSceneVariableStore,
} from "./dataSceneVariables.js";
import type {
  ApplySceneBehaviorRecipesOptions,
  GameplayEntityHandle,
  SceneBehaviorApplyResult,
  SceneBehaviorRuntimeTarget,
} from "./gameplayAuthoring.js";
import type { ResolvedSceneAuthoringDocument } from "./sceneAuthoringDocument.js";
import type { ResolvedSceneCompositionInstance, SceneCompositionJsonValue } from "./sceneComposition.js";
import type { DataSceneSpatialSpec, SpatialCameraSpec } from "./dataSceneSpatial.js";
import { resolveSpatialNormalTextures } from "./dataSceneSpatial.js";
import type { SpatialEnvironmentSpec } from "./spatialEnvironment.js";
import type { DataSceneVariableStore } from "./dataSceneVariables.js";

const DATA_SCENE_RUNTIME_ENGINE_ADAPTER = Symbol("ferrum2d.dataSceneRuntimeEngineAdapter");

const DATA_SCENE_COLLIDER_TYPE_NONE = 0;
const DATA_SCENE_COLLIDER_TYPE_AABB = 1;
const DATA_SCENE_COLLIDER_TYPE_CIRCLE = 2;
const DATA_SCENE_COLLIDER_TYPE_CAPSULE = 3;
const DATA_SCENE_COLLIDER_TYPE_ORIENTED_BOX = 4;
const DATA_SCENE_COLLIDER_TYPE_CONVEX_POLYGON = 5;

export type DataSceneRuntimeTextureIdResolver = (name: string) => number;
export type DataSceneRuntimeComponentTemplateCatalog = Readonly<Record<string, DataSceneComponentsSpec>>;
export type DataSceneRuntimeComponentTemplateResolver = (template: string) => DataSceneComponentsSpec | undefined;
export type DataSceneRuntimeComponentTemplates =
  | DataSceneRuntimeComponentTemplateCatalog
  | DataSceneRuntimeComponentTemplateResolver;

export interface CreateDataSceneRuntimeTargetOptions {
  path?: string;
  activateDataScene?: boolean;
  /** Match the renderer working space when compiling sRGB authoring colors. */
  colorManagement?: ColorManagementMode;
  textureId?: DataSceneRuntimeTextureIdResolver;
  componentTemplates?: DataSceneRuntimeComponentTemplates;
}

export interface ApplyDataSceneAuthoringDocumentOptions
  extends Omit<CreateDataSceneRuntimeTargetOptions, "path">,
    Omit<ApplySceneBehaviorRecipesOptions, "path"> {
  path?: string;
  validateBindings?: boolean;
  validateComponents?: boolean;
  allowComponentTemplates?: boolean;
  /** Opt-in model GPU preparation before replacing the active scene; not serialized. */
  spatialModelPreparer?: SpatialModelPreparer;
  /** Required for lit documents: verifies receiver assets before scene activation. */
  flatLightingPreparer?: FlatLightingPreparer;
  /** Cold preview reapply only: retain compatible named animation phase and native LOD hysteresis. Default false. */
  preserveAnimationAndLod?: boolean;
}

export interface ApplyDataSceneAuthoringDocumentResult extends SceneBehaviorApplyResult {
  document: ResolvedSceneAuthoringDocument;
  variables: DataSceneVariableStore;
  /** Present for physics documents. Names map to this world's live generational handles. */
  physicsJoints?: Readonly<Record<string, UnifiedPhysicsJointHandle>>;
}

export interface DataSceneRuntimeSpawnRequest {
  x: number;
  y: number;
  rotationRadians: number;
  renderLayer: number;
  body?: DataSceneBodySpec;
  originX: number;
  originY: number;
  sortOrder: number;
  depthSort: boolean;
  projectGround?: boolean;
  groundShadow?: ResolvedDataSceneGroundShadow;
  color: readonly [number, number, number, number];
  textureId: number;
  normalTextureId?: number;
  lighting?: import("./spriteLighting.js").SpriteLightingMaterialSpec;
  surface?:import("./spriteSurface.js").SpriteSurfaceMaterialSpec;
  nineSlice?: SpriteNineSliceSpec;
  spriteWidth: number;
  spriteHeight: number;
  frameU0: number;
  frameV0: number;
  frameU1: number;
  frameV1: number;
  animationFrameCount: number;
  animationFps: number;
  animationSet?: DataSceneSpriteAnimationSetSpec;
  layer: number;
  colliderType: number;
  colliderOffsetX: number;
  colliderOffsetY: number;
  colliderEnabled: boolean;
  colliderIsTrigger: boolean;
  colliderHalfWidth: number;
  colliderHalfHeight: number;
  colliderRadius: number;
  colliderStartX: number;
  colliderStartY: number;
  colliderEndX: number;
  colliderEndY: number;
  colliderRotationRadians: number;
  colliderVertices: Float32Array;
}

export interface DataSceneRuntimeEngineAdapter extends SpatialEnvironmentCapabilities {
  supportsSpriteNormalMaterials?(): boolean;
  supportsSpriteLightingMaterials?(): boolean;
  supportsSpriteLightMasks?():boolean;
  supportsSpriteSurfaceMaterials?():boolean;
  supportsSpriteNineSlices?(): boolean;
  useDataScene(): void;
  /** Activates a physics-omitted HD-2D actor scene on the legacy path when the
   * untouched engine-owned defaults allow it, otherwise activates it normally. */
  useLegacySpatialDataScene?(): boolean;
  /** Read-only: whether `useLegacySpatialDataScene` would take the legacy path now. */
  canUseLegacySpatialDataScene?(): boolean;
  preflightPhysics?(world: UnifiedPhysicsOptions, bodies: readonly CompiledDataScenePhysicsBody[], joints: readonly CompiledDataScenePhysicsJoint[], path: string, tilemap?: EncodedDataSceneCollisionTilemap): void;
  /** Publish the exact packet admitted by cold physics preflight. Required for graphical grids. */
  configureCollisionTilemap?(tilemap: EncodedDataSceneCollisionTilemap): boolean;
  /** Optional cold capability; absence rejects render:false before scene activation. */
  supportsSpatialSurfaceProxies?(): boolean;
  /** Optional cold capability; absence rejects X ramps before activation. */
  supportsSpatialRampAxis?(): boolean;
  supportsSpatialReceiverMasks?(): boolean;
  /** Opaque registered handles only; available after model/content preflight. */
  spatialModelAssets?(spec: DataSceneSpatialSpec): readonly SpatialModelAsset[];
  textureId(name: string): number;
  spawnDataSceneEntity(request: DataSceneRuntimeSpawnRequest): GameplayEntityHandle | undefined;
  /** Cold native camera/environment validation before destructive authoring activation. */
  preflightSpatialEnvironment?(camera: SpatialCameraSpec, environment: SpatialEnvironmentSpec): boolean;
  /** Internal native-owned, single-use cold authoring handoff. */
  beginAuthoringContinuity?(handles:Uint32Array,masks:Uint32Array):number;
  finishAuthoringContinuity?(token:number,handles:Uint32Array):boolean;
  cancelAuthoringContinuity?(token:number):void;
}

interface DataSceneRuntimeEngine {
  [DATA_SCENE_RUNTIME_ENGINE_ADAPTER]?: DataSceneRuntimeEngineAdapter;
}

export function attachDataSceneRuntimeEngineAdapter(
  engine: FerrumEngine,
  adapter: DataSceneRuntimeEngineAdapter,
): FerrumEngine {
  Object.defineProperty(engine, DATA_SCENE_RUNTIME_ENGINE_ADAPTER, {
    configurable: false,
    enumerable: false,
    value: adapter,
  });
  return engine;
}

type LegacySpatialActorDocument = Pick<ResolvedSceneAuthoringDocument, "physics" | "spatial" | "gameplay">;
/** @internal A physics-omitted HD-2D document on the documented heightSpan/AABB
 * actor path. The planar default world cannot run its spatial actor or legacy
 * combat navigation. The apply and the JSON progress guard share this test. */
export function usesLegacySpatialActorPath(document: LegacySpatialActorDocument): boolean {
  return document.physics === undefined && document.spatial !== undefined
    && (document.spatial.actor !== undefined || document.gameplay?.combatNavigation !== undefined);
}
/** @internal Read-only: whether a full apply of this resolved document would
 * activate the Data Scene on the legacy path of `engine` now. */
export function dataSceneApplySelectsLegacySpatialPath(engine: FerrumEngine, document: LegacySpatialActorDocument): boolean {
  const adapter = (engine as DataSceneRuntimeEngine)[DATA_SCENE_RUNTIME_ENGINE_ADAPTER];
  return usesLegacySpatialActorPath(document) && adapter?.useLegacySpatialDataScene !== undefined
    && adapter.canUseLegacySpatialDataScene?.() === true;
}

export function createDataSceneRuntimeTarget(
  engine: FerrumEngine,
  options: CreateDataSceneRuntimeTargetOptions = {},
): SceneBehaviorRuntimeTarget {
  return createRuntimeTarget(engine, options, false);
}
function createRuntimeTarget(engine:FerrumEngine, options:CreateDataSceneRuntimeTargetOptions, deferSpriteBindings:boolean, physics?: UnifiedPhysicsOptions,
  resolvedComponents?: ReadonlyMap<string, Extract<ResolvedDataSceneComponents, {mode:"inline"}>>):SceneBehaviorRuntimeTarget {
  const path = options.path ?? "dataSceneRuntimeTarget";
  const adapter = dataSceneRuntimeEngineAdapter(engine, `${path}.engine`);
  const textureId = options.textureId ?? ((name: string) => adapter.textureId(name));
  const colorManagement = resolveColorManagementMode(options.colorManagement);
  let dataSceneActivated = false;

  const activateDataScene = (): void => {
    if (options.activateDataScene === false || dataSceneActivated) {
      return;
    }
    adapter.useDataScene();
    dataSceneActivated = true;
  };

  return {
    spawnSceneInstance: (instance) => {
      const components = resolvedComponents?.get(instance.id);
      const request = components ? inlineDataSceneRuntimeSpawnRequest(instance, components, textureId, colorManagement) : dataSceneRuntimeSpawnRequest(
        instance,
        textureId,
        options.componentTemplates,
        `${path}.instances.${instance.id}`,
        colorManagement,
      );
      if (request.body?.type === "kinematic" && request.body.kinematicController !== undefined && physics?.space !== "planar-xy")
        throw sceneCompositionDiagnosticError(`${path}.instances.${instance.id}.body.kinematicController`, "requires full planar-xy document application");
      if (request.body && request.body.type === undefined) {
        if (!physics) throw sceneCompositionDiagnosticError(`${path}.instances.${instance.id}.body`, "shape bodies require applyDataSceneAuthoringDocument with physics configuration");
        // The document binder attaches all validated bodies after visual entities exist.
        delete request.body;
        if (physics.space === "planar-xy") request.rotationRadians = 0;
      }
      if(request.normalTextureId!==undefined&&!adapter.supportsSpriteNormalMaterials?.())throw sceneCompositionDiagnosticError(`${path}.instances.${instance.id}`,"sprite normal materials require native v1 support");
      if(request.surface!==undefined&&!adapter.supportsSpriteSurfaceMaterials?.())throw sceneCompositionDiagnosticError(`${path}.instances.${instance.id}`,"sprite surfaces require native v1 support");
      if(request.lighting!==undefined&&!adapter.supportsSpriteLightingMaterials?.())throw sceneCompositionDiagnosticError(`${path}.instances.${instance.id}`,"sprite lighting requires native v1 support");
      if(request.nineSlice!==undefined&&!adapter.supportsSpriteNineSlices?.())throw sceneCompositionDiagnosticError(`${path}.instances.${instance.id}`,"9-slice requires native v1 support");
      if(requestsSpriteLightMasks(request.lighting)&&!adapter.supportsSpriteLightMasks?.())throw sceneCompositionDiagnosticError(`${path}.instances.${instance.id}.lighting`,"light masks require native support");
      activateDataScene();
      const {normalTextureId:_normal,nineSlice:_nineSlice,lighting:_lighting,surface:_surface,...unmapped}=request;
      const handle = adapter.spawnDataSceneEntity(deferSpriteBindings?unmapped:request);
      if (handle === undefined) {
        throw sceneCompositionDiagnosticError(`${path}.instances.${instance.id}`, "failed to spawn data-scene entity");
      }
      return handle;
    },
  };
}

/** Internal cold preflight, shared by authored apply and snapshot restore before mutation. */
function preflightSpatialLightingSupport(engine: FerrumEngine, spec: DataSceneSpatialSpec | undefined, path: string): void {
  const receivers = requestsSpatialReceiverMasks(spec);
  if (!receivers && !spatialEnvironmentFeature(spec?.environment)) return;
  const adapter = dataSceneRuntimeEngineAdapter(engine, `${path}.engine`);
  const unsupported = unsupportedSpatialEnvironmentFeature(spec?.environment, adapter);
  if (unsupported) throw sceneCompositionDiagnosticError(`${path}.environment`, `${unsupported} requires native v1 support`);
  if (receivers && !adapter.supportsSpatialReceiverMasks?.())
    throw sceneCompositionDiagnosticError(path, "receiver masks require native v1 support");
}

function dataSceneAuthoringResolutionOptions(options: ApplyDataSceneAuthoringDocumentOptions) {
  const {
    path,
    validateBindings = true,
    validateComponents = true,
    allowComponentTemplates,
    componentTemplates,
    activateDataScene: _activateDataScene,
    colorManagement: _colorManagement,
    textureId: _textureId,
    spatialModelPreparer: _spatialModelPreparer,
    flatLightingPreparer: _flatLightingPreparer,
    preserveAnimationAndLod: _preserveAnimationAndLod,
    ids: _ids,
    instanceHandleRegistry: _instanceHandleRegistry,
    ...bindingOptions
  } = options;
  return {
    bindingOptions,
    resolveOptions: {
      ...bindingOptions,
      path: path ?? "dataSceneAuthoring",
      validateBindings,
      validateComponents,
      allowComponentTemplates,
      componentTemplates,
    },
  };
}

export function preflightDataSceneLighting(engine: FerrumEngine, document: unknown, options: ApplyDataSceneAuthoringDocumentOptions = {}): void {
  preflightDataSceneLightingWithResolution(engine, document, options);
}

function preflightDataSceneLightingWithResolution(
  engine: FerrumEngine,
  document: unknown,
  options: ApplyDataSceneAuthoringDocumentOptions,
  resolvedDocument?: ResolvedSceneAuthoringDocument,
): void {
  if(!document || typeof document!=="object")return;
  const { resolveOptions } = dataSceneAuthoringResolutionOptions(options);
  const { path } = resolveOptions;
  if((document as {lighting?:{profile?:string}}).lighting?.profile!=="lit"){
    // Validate a restored surface declaration before any saved native state is changed.
    const resolved = resolvedDocument ?? resolveSceneAuthoringDocument(document, resolveOptions);
    preflightSpatialLightingSupport(engine, resolved.spatial, `${path}.spatial`);
    const plan=bindSceneBehaviorRecipes(resolved.sceneComposition,resolved.behaviorRecipes,options);
    for(const instance of plan.instances){
      const raw=instance.props.components;
      if(!raw||typeof raw!=="object"||Array.isArray(raw))continue;
      const components=raw as Record<string,unknown>;
      const declared=[components.visual,components.sprite].some(v=>v&&typeof v==="object"&&"surface" in v&&(v as {surface?:unknown}).surface!==undefined);
      const masks=[components.visual,components.sprite].some(v=>v&&typeof v==="object"&&requestsSpriteLightMasks((v as {lighting?:import("./spriteLighting.js").SpriteLightingMaterialSpec}).lighting));
      if(masks)throw sceneCompositionDiagnosticError(`${path}.components.lighting`,"light masks require a flat lit lighting profile");
      if(declared)throw sceneCompositionDiagnosticError(`${path}.components.surface`,"requires a flat lit lighting profile");
      if(components.template!==undefined&&resolvedSceneAuthoringComponentTemplates(resolved)){
        const component=dataSceneRuntimeInlineComponents(resolveDataSceneInstanceComponents(instance,{allowTemplate:true,path}),resolvedSceneAuthoringComponentTemplates(resolved),path);
        if(requestsSpriteLightMasks(component.sprite.lighting))throw sceneCompositionDiagnosticError(`${path}.components.lighting`,"light masks require a flat lit lighting profile");
        if(component.sprite.surface)throw sceneCompositionDiagnosticError(`${path}.components.surface`,"requires a flat lit lighting profile");
      }
    }
    return;
  }
  const adapter=dataSceneRuntimeEngineAdapter(engine,`${path}.runtimeTarget.engine`);
  if(!adapter.supportsSpriteLightingMaterials?.())throw sceneCompositionDiagnosticError(`${path}.lighting.profile`,"lit requires native sprite lighting v1 support");
  const preparer=options.flatLightingPreparer;
  if(!preparer||typeof preparer.prepareFlatLighting!=="function")throw sceneCompositionDiagnosticError(`${path}.flatLightingPreparer`,"lit requires a renderer asset preflight before activation");
  const resolved = resolvedDocument ?? resolveSceneAuthoringDocument(document, resolveOptions);
    preflightSpatialLightingSupport(engine, resolved.spatial, `${path}.spatial`);
  if (resolved.lighting?.pointLights?.some(light => light.cookie !== undefined) && preparer.flatLightingCookieVersion?.() !== 1)
    throw sceneCompositionDiagnosticError(`${path}.lighting`, "cookies require renderer cookie v1 support");
  if (resolved.lighting?.polygonOccluders?.length && preparer.flatLightingPolygonVersion?.() !== 1)
    throw sceneCompositionDiagnosticError(`${path}.lighting`, "polygon occluders require renderer polygon v1 support");
  const plan=bindSceneBehaviorRecipes(resolved.sceneComposition,resolved.behaviorRecipes,options);
  const textureId=options.textureId??(name=>adapter.textureId(name));
  const lighting = resolved.lighting!;
  const hdr = lighting.enabled !== false && lighting.hdr !== undefined && lighting.hdr !== false && lighting.hdr.enabled !== false;
  const components=plan.instances.map(instance=>dataSceneRuntimeInlineComponents(resolveDataSceneInstanceComponents(instance,{allowTemplate:true,path}),resolvedSceneAuthoringComponentTemplates(resolved),path));
  const maskCount=components.filter(component=>requestsSpriteLightMasks(component.sprite.lighting)).length;
  if(maskCount>MAX_SPRITE_LIGHTING_UPDATES)throw sceneCompositionDiagnosticError(`${path}.components.lighting`,"supports at most65536 light mask bindings");
  if(maskCount&&resolved.spatial)throw sceneCompositionDiagnosticError(`${path}.components.lighting`,"light masks require a flat lit lighting profile");
  if(maskCount&&!adapter.supportsSpriteLightMasks?.())throw sceneCompositionDiagnosticError(`${path}.components.lighting`,"light masks require native support");
  const surfaceCount=components.filter(component=>component.sprite.surface!==undefined).length;
  if(surfaceCount>MAX_SPRITE_LIGHTING_UPDATES)throw sceneCompositionDiagnosticError(`${path}.components.surface`,"supports at most 65536 surface materials");
  if(surfaceCount&&resolved.spatial)throw sceneCompositionDiagnosticError(`${path}.components.surface`,"requires a flat lit lighting profile");
  if(surfaceCount&&(!adapter.supportsSpriteSurfaceMaterials?.()||typeof engine.configureSpriteSurfaceMaterials!=="function"))throw sceneCompositionDiagnosticError(`${path}.components.surface`,"sprite surfaces require native v1 support");
  const assets=components.flatMap(component=>{
    const sprite=component.sprite;
    return sprite.lighting===undefined && (!hdr || component.visual.kind !== "sprite") ? [] : [{textureId:dataSceneTextureId(sprite,textureId),normalTextureId:sprite.normalTexture===undefined?undefined:normalTextureId(sprite.normalTexture,textureId),lighting:sprite.lighting ?? {mode:"unlit" as const},...(sprite.surface===undefined?{}:{surface:surfaceMaterial(sprite.surface,textureId)})}];
  });
  preparer.prepareFlatLighting(resolveLightingCookieReferences(resolved.lighting!, textureId),assets);
}

export function applyDataSceneAuthoringDocument(
  engine: FerrumEngine,
  document: unknown,
  options: ApplyDataSceneAuthoringDocumentOptions = {},
): ApplyDataSceneAuthoringDocumentResult {
  return applyDataSceneAuthoringDocumentWithCommit(engine, document, options);
}

/** Run a runtime display commit before publishing the scene and releasing its native checkpoint. */
export function applyDataSceneAuthoringDocumentWithCommit(
  engine: FerrumEngine,
  document: unknown,
  options: ApplyDataSceneAuthoringDocumentOptions,
  commitDisplay?: () => void,
): ApplyDataSceneAuthoringDocumentResult {
  const {
    activateDataScene,
    colorManagement,
    textureId,
    spatialModelPreparer,
    flatLightingPreparer,
    preserveAnimationAndLod=false,
    ids,
    instanceHandleRegistry,
  } = options;
  const { bindingOptions, resolveOptions } = dataSceneAuthoringResolutionOptions(options);
  const { path, allowComponentTemplates: suppliedAllowComponentTemplates } = resolveOptions;
  if(typeof preserveAnimationAndLod!=="boolean"||preserveAnimationAndLod&&activateDataScene===false)
    throw sceneCompositionDiagnosticError(`${path}.preserveAnimationAndLod`,"requires a boolean and full scene activation");
  resolveColorManagementMode(colorManagement);
  const resolved = resolveSceneAuthoringDocument(document, resolveOptions);
  const componentTemplates = resolvedSceneAuthoringComponentTemplates(resolved);
  const allowComponentTemplates = suppliedAllowComponentTemplates ?? componentTemplates !== undefined;
  const runtimeOptions = { ...options, componentTemplates };
  const resolvedVariables = resolved.variables ?? [];
  const baseRuntimeIds = ids ?? resolved.ids;
  const runtimeVariableIds = compileDataSceneVariableRuntimeIds(
    resolvedVariables,
    baseRuntimeIds?.variables,
    `${path}.ids.variables`,
  );
  const runtimeIds = baseRuntimeIds === undefined && resolvedVariables.length === 0
    ? undefined
    : {
        ...baseRuntimeIds,
        ...(resolvedVariables.length === 0 ? {} : { variables: runtimeVariableIds }),
      };
  const runtimeAdapter = dataSceneRuntimeEngineAdapter(engine, `${path}.runtimeTarget.engine`);
  const nativePhysics = resolved.physics !== undefined
    || (typeof engine.physicsBackend === "function" && engine.physicsBackend() === "unified-3d");
  const legacySpatialPhysics = usesLegacySpatialActorPath(resolved);
  let collisionTilemap: EncodedDataSceneCollisionTilemap | undefined;
  if (resolved.physics?.collisionTilemap !== undefined) {
    const tileTextureIds = new Map<string, number>();
    try {
      collisionTilemap = encodeDataSceneCollisionTilemap(resolved.physics.collisionTilemap, {
        colorManagement,
        textureId: name => {
          if (!tileTextureIds.has(name)) tileTextureIds.set(name, (textureId ?? (n => runtimeAdapter.textureId(n)))(name));
          return tileTextureIds.get(name)!;
        },
      });
    } catch (error) {
      throw sceneCompositionDiagnosticError(`${path}.physics.collisionTilemap`, error instanceof Error ? error.message : String(error));
    }
    if (collisionTilemap.version === 2) {
      if (resolved.spatial !== undefined)
        throw sceneCompositionDiagnosticError(`${path}.physics.collisionTilemap`, "graphical tilemaps require the planar camera");
      if (!runtimeAdapter.configureCollisionTilemap)
        throw sceneCompositionDiagnosticError(`${path}.physics.collisionTilemap`, "runtime does not support graphical tilemap authoring");
    }
  }
  preflightSpatialLightingSupport(engine, resolved.spatial, `${path}.spatial`);
  // Resolve every normal reference before activation/spawn can replace the previous scene.
  const runtimeSpatial = resolved.spatial === undefined ? undefined : resolveSpatialNormalTextures(resolved.spatial, textureId ?? (name => runtimeAdapter.textureId(name)));
  if (
    resolved.spatial?.terrain.some(s => s.render === false) &&
    !runtimeAdapter.supportsSpatialSurfaceProxies?.()
  )
    throw sceneCompositionDiagnosticError(
      `${path}.spatial.terrain`,
      "render:false surfaces require native spatial surface proxy v1 support",
    );
  if (resolved.spatial?.terrain.some(s => s.rampAxis === "x") && !runtimeAdapter.supportsSpatialRampAxis?.())
    throw sceneCompositionDiagnosticError(`${path}.spatial.terrain`, "X ramps require native spatial ramp axis v1 support");
  const bindingPlan = bindSceneBehaviorRecipes(resolved.sceneComposition, resolved.behaviorRecipes, { ...bindingOptions, path });
  const resolvedComponents = new Map<string, Extract<ResolvedDataSceneComponents, {mode:"inline"}>>();
  const componentsFor = (instance: ResolvedSceneCompositionInstance) => {
    const previous = resolvedComponents.get(instance.id);
    if (previous) return previous;
    const location = `${path}.instances.${instance.id}`;
    const components = dataSceneRuntimeInlineComponents(resolveDataSceneInstanceComponents(instance, {allowTemplate:allowComponentTemplates,path:location}), componentTemplates, location);
    resolvedComponents.set(instance.id, components);
    return components;
  };
  // Resolve optional sprite bindings and capabilities before replacing the active scene.
  const spriteBindings = bindingPlan.instances.flatMap(instance => {
    const raw = instance.props.components;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
    const component = raw as Record<string, unknown>;
    const hasBinding = [component.visual, component.sprite].some(v => v && typeof v === "object" && ("normalTexture" in v || "nineSlice" in v || "lighting" in v || "surface" in v));
    if (!hasBinding && !(component.template !== undefined && componentTemplates !== undefined)) return [];
    const components = componentsFor(instance);
    const sprite = components.sprite;
    return [{id:instance.id, lighting:sprite.lighting,surface:sprite.surface===undefined?undefined:surfaceMaterial(sprite.surface,textureId??(name=>runtimeAdapter.textureId(name))), normalTextureId:sprite.normalTexture === undefined ? undefined : normalTextureId(sprite.normalTexture, textureId ?? (name => runtimeAdapter.textureId(name))),
      nineSlice:scaledNineSlice(sprite.nineSlice, instance.scale, `${path}.instances.${instance.id}.nineSlice`)}];
  });
  const surfaceMaterials=spriteBindings.filter(b=>b.surface!==undefined);
  if(surfaceMaterials.length>MAX_SPRITE_LIGHTING_UPDATES)throw sceneCompositionDiagnosticError(`${path}.components.surface`,"supports at most 65536 surface materials");
  if(surfaceMaterials.length&&(resolved.lighting?.profile!=="lit"||resolved.spatial))throw sceneCompositionDiagnosticError(`${path}.components.surface`,"requires a flat lit lighting profile");
  if(surfaceMaterials.length&&(!runtimeAdapter.supportsSpriteSurfaceMaterials?.()||typeof engine.configureSpriteSurfaceMaterials!=="function"))throw sceneCompositionDiagnosticError(`${path}.components.surface`,"sprite surfaces require native v1 support");
  const maskBindings=spriteBindings.filter(binding=>requestsSpriteLightMasks(binding.lighting));
  if(maskBindings.length&&(resolved.lighting?.profile!=="lit"||resolved.spatial))throw sceneCompositionDiagnosticError(`${path}.components.lighting`,"light masks require a flat lit lighting profile");
  if(maskBindings.length&&!runtimeAdapter.supportsSpriteLightMasks?.())throw sceneCompositionDiagnosticError(`${path}.components.lighting`,"light masks require native support");
  const lightingMaterials = spriteBindings.filter(b => b.lighting !== undefined);
  if (lightingMaterials.length > MAX_SPRITE_LIGHTING_UPDATES)
    throw sceneCompositionDiagnosticError(`${path}.components.lighting`, `supports at most ${MAX_SPRITE_LIGHTING_UPDATES} sprite lighting materials`);
  if (lightingMaterials.length && (!runtimeAdapter.supportsSpriteLightingMaterials?.() || typeof engine.configureSpriteLightingMaterials !== "function"))
    throw sceneCompositionDiagnosticError(`${path}.components.lighting`, "sprite lighting requires native v1 support");
  preflightDataSceneLightingWithResolution(engine, document, runtimeOptions, resolved);
  const normalMaterials = spriteBindings.filter((b): b is typeof b & {normalTextureId:number} => b.normalTextureId !== undefined);
  const nineSlices = spriteBindings.filter((b): b is typeof b & {nineSlice:SpriteNineSliceSpec} => b.nineSlice !== undefined);
  if(normalMaterials.length>MAX_SPRITE_NORMAL_UPDATES)
    throw sceneCompositionDiagnosticError(`${path}.components.normalTexture`, `supports at most ${MAX_SPRITE_NORMAL_UPDATES} sprite normal materials`);
  if(normalMaterials.length&&(!runtimeAdapter.supportsSpriteNormalMaterials?.()||typeof engine.configureSpriteNormalMaterials!=="function"))
    throw sceneCompositionDiagnosticError(`${path}.components.normalTexture`,"sprite normal materials require native v1 support");
  if(nineSlices.length>MAX_SPRITE_NINE_SLICE_UPDATES)
    throw sceneCompositionDiagnosticError(`${path}.components.nineSlice`, `supports at most ${MAX_SPRITE_NINE_SLICE_UPDATES} 9-slice bindings`);
  if(nineSlices.length&&(!runtimeAdapter.supportsSpriteNineSlices?.()||typeof engine.configureSpriteNineSlices!=="function"))
    throw sceneCompositionDiagnosticError(`${path}.components.nineSlice`,"9-slice requires native v1 support");
  // Existing gameplay validators consume inline JSON props. Expand only this
  // ephemeral plan; the result document and progress source retain catalog refs.
  const semanticBindingPlan = { ...bindingPlan, instances: bindingPlan.instances.map(instance => {
    const declared = instance.props.components;
    if (!declared || typeof declared !== "object" || Array.isArray(declared) || !("template" in declared) || declared.template === undefined) return instance;
    const raw = resolveDataSceneInstanceComponents(instance, {allowTemplate:allowComponentTemplates,path});
    if (raw.mode === "inline") return instance;
    componentsFor(instance);
    // Referenced catalog specs have already passed component validation above.
    const components = dataSceneRuntimeComponentTemplateSpec(componentTemplates!, raw.template)! as unknown as SceneCompositionJsonValue;
    return { ...instance, props: { ...instance.props, components } };
  }) };
  preflightDataSceneGameplay(engine, resolved, semanticBindingPlan, runtimeIds, path);
  const crowd = combatCrowdRequired(resolved.gameplay?.combatNavigation, bindingPlan.commands);
  const chaseCommands = combatChaseCommands(bindingPlan);
  const projectileActions = finalCombatActions(bindingPlan.commands, runtimeIds).filter(command => command.type === "configureProjectileAction");
  if (projectileActions.filter(command => command.projectilePrefab !== undefined).length > MAX_DATA_SCENE_PROJECTILE_BINDINGS) throw sceneCompositionDiagnosticError(`${path}.gameplay.projectilePrefabs`, "supports at most 8192 source/action bindings");
  const projectilePrefabs = resolved.gameplay?.projectilePrefabs === undefined ? undefined : resolveDataSceneProjectileTextures(resolved.gameplay.projectilePrefabs, textureId ?? (name => runtimeAdapter.textureId(name)));
  if (projectilePrefabs !== undefined) compileDataSceneProjectilePrefabs(projectilePrefabs, [], colorManagement);

  if (resolved.spatial) preflightDataSceneSpatialEnvironment(engine, resolved.spatial, bindingPlan.instances, runtimeOptions, resolved.spatial.environment);
  if(resolved.spatial?.models) {
    const hasNativeModel = bindingPlan.instances.some(instance => {
      if (!resolved.spatial?.models?.[instance.id]) return false;
      const c = componentsFor(instance);
      return c.mode === "inline" && c.body !== undefined && c.body.type === undefined;
    });
    if (resolved.physics?.space === "spatial" && hasNativeModel && !supportsNativePhysicsAuthoring(engine))
      throw sceneCompositionDiagnosticError(`${path}.spatial.models`, "native model orientation requires scene authoring version 1");
    const origins=Object.fromEntries(bindingPlan.instances.map(i=>{
      const c=componentsFor(i);
      return [i.id,{x:i.x,y:i.y,elevation:c.mode==="inline" ? (c.body?.type === undefined ? c.body?.elevation : c.body.heightSpan?.elevation) ?? 0 : 0}];
    }));
    const derived=new Map<string,{x:number;y:number;elevation:number;yaw:number}>();
    const derive=(id:string):{x:number;y:number;elevation:number;yaw:number}=>{const existing=derived.get(id);if(existing)return existing;const a=resolved.spatial!.attachments?.[id],origin=origins[id];let pose={...origin,yaw:0};if(a){const p=derive(a.parent),s=Math.fround(Math.sin(p.yaw)),c=Math.fround(Math.cos(p.yaw));pose={x:Math.fround(p.x+Math.fround(c*Math.fround(a.x??0))-Math.fround(s*Math.fround(a.y??0))),y:Math.fround(p.y+Math.fround(s*Math.fround(a.x??0))+Math.fround(c*Math.fround(a.y??0))),elevation:Math.fround(p.elevation+Math.fround(a.elevation??0)),yaw:Math.fround(p.yaw+Math.fround((a.yawDegrees??0)*Math.PI/180))};}derived.set(id,pose);return pose;};
    for(const id of Object.keys(resolved.spatial.models))origins[id]=derive(id);
    if(!engine.preflightDataSceneSpatialModels(resolved.spatial,origins))
      throw sceneCompositionDiagnosticError(`${path}.spatial.models`,"model resource/content/transform or submission budget preflight failed");
  }
  const physicsBodies: CompiledDataScenePhysicsBody[] = [];
  const physicsJoints = compileDataScenePhysicsJoints(resolved.physics?.joints, bindingPlan.instances);
  for (const instance of bindingPlan.instances) {
    const location = `${path}.instances.${instance.id}`;
    const c = componentsFor(instance);
    if (c.body && c.body.type === undefined && !resolved.physics)
      throw sceneCompositionDiagnosticError(`${path}.physics`, "is required for bodies with a shape collider");
    if (c.body?.type === "kinematic" && c.body.kinematicController !== undefined && resolved.physics?.space !== "planar-xy")
      throw sceneCompositionDiagnosticError(`${location}.body.kinematicController`, "requires explicit planar-xy scene physics");
  }
  if (resolved.physics) {
    if (activateDataScene === false) throw sceneCompositionDiagnosticError(`${path}.physics`, "requires full scene activation");
    for (const instance of bindingPlan.instances) {
      const c = componentsFor(instance);
      if (c.mode === "inline" && c.body && c.body.type === undefined) physicsBodies.push({
        id: instance.id, options: compileDataScenePhysicsBody(c.body, instance, resolved.physics, `${path}.instances.${instance.id}.body`, c.layer.code),
        character: c.body.character && resolved.spatial?.actor?.instanceId === instance.id
          ? { ...c.body.character, stepHeight: resolved.spatial.actor.maxStepHeight, snapDistance: resolved.spatial.actor.maxDropHeight }
          : c.body.character,
      });
    }
    if (!runtimeAdapter.preflightPhysics) throw sceneCompositionDiagnosticError(`${path}.physics`, "runtime does not support physics authoring preflight");
    runtimeAdapter.preflightPhysics(resolved.physics, physicsBodies, physicsJoints, path, collisionTilemap);
  }
  const continuityMetadata = {
    animations: Object.fromEntries(bindingPlan.instances.flatMap(instance => {
      const animation = componentsFor(instance).sprite.animationSet;
      return animation === undefined ? [] : [[instance.id, animation]];
    })),
    ...(resolved.spatial?.models === undefined ? {} : {models:resolved.spatial.models}),
  };
  preflightDataSceneVariableRuntime(engine, resolvedVariables, `${path}.variables`);
  const previousVariables = captureDataSceneVariableRuntimeSnapshot(engine);
  let preparation: SpatialModelPreparation | undefined;
  if (spatialModelPreparer !== undefined) {
    if (!spatialModelPreparer || typeof spatialModelPreparer.prepareSpatialModels !== "function")
      throw sceneCompositionDiagnosticError(`${path}.spatialModelPreparer`, "requires prepareSpatialModels");
    if (resolved.spatial && Object.keys(resolved.spatial.models ?? {}).length) {
      if (!runtimeAdapter.spatialModelAssets)
        throw sceneCompositionDiagnosticError(`${path}.spatialModelPreparer`, "runtime cannot resolve registered model assets");
      preparation = spatialModelPreparer.prepareSpatialModels(runtimeAdapter.spatialModelAssets(resolved.spatial));
      if (!preparation || typeof preparation.commit !== "function" || typeof preparation.dispose !== "function" ||
          !Number.isSafeInteger(preparation.uploadBytes) || preparation.uploadBytes < 0) {
        if (preparation && typeof preparation.dispose === "function") preparation.dispose();
        throw sceneCompositionDiagnosticError(`${path}.spatialModelPreparer`, "invalid model preparation lease");
      }
    }
  }
  let continuity:ReturnType<typeof prepareDataSceneAuthoringContinuity>|undefined;
  const restoreProgress = preserveDataSceneProgressContext(engine);
  const previousRegistry = instanceHandleRegistry?.entries();
  const apply = (): ApplyDataSceneAuthoringDocumentResult => { try {
    if(preserveAnimationAndLod)continuity=prepareDataSceneAuthoringContinuity(engine,continuityMetadata,bindingPlan.instances,runtimeAdapter,`${path}.preserveAnimationAndLod`);
    forgetDataSceneProgressContext(engine);
    if (activateDataScene !== false) {
      // The documented heightSpan/AABB actor path omits physics, and the planar
      // default world cannot run it. Rust never drops a Data Scene's own world.
      if (legacySpatialPhysics && runtimeAdapter.useLegacySpatialDataScene) runtimeAdapter.useLegacySpatialDataScene();
      else runtimeAdapter.useDataScene();
    }
    if (resolved.physics) engine.configureUnifiedPhysics(resolved.physics);
    const variables = synchronizeDataSceneVariableStore(
      engine,
      resolvedVariables,
      `${path}.variables`,
      runtimeVariableIds,
    );
    const target = createRuntimeTarget(engine, {
      path: `${path}.runtimeTarget`,
      activateDataScene: false,
      colorManagement,
      textureId,
      componentTemplates,
    }, true, resolved.physics, resolvedComponents);
    // Full authoring consumes prefab references in one configuration batch after action storage.
    // Standalone gameplay command application rejects these references instead of silently ignoring them.
    const recipeEngine: Pick<FerrumEngine, "applyGameplayBehaviorCommands"> = {
      applyGameplayBehaviorCommands: (commands, handles, options) => engine.applyGameplayBehaviorCommands(commands.map(command => {
        if (resolved.gameplay?.combatNavigation && command.type === "configureChase") return { ...command, stopDistance: 0 };
        if (command.type !== "configureProjectileAction") return command;
        const { projectilePrefab: _prefab, ...runtimeCommand } = command;
        return runtimeCommand;
      }), handles, options),
    };
    const result = applySceneBehaviorRecipes(
      projectilePrefabs === undefined && !resolved.gameplay?.combatNavigation && !bindingPlan.commands.some(command => command.type === "configureProjectileAction" && command.projectilePrefab !== undefined) ? engine : recipeEngine,
      target,
      resolved.sceneComposition,
      resolved.behaviorRecipes,
      {
        ...bindingOptions,
        path,
        ids: runtimeIds,
        instanceHandleRegistry,
      },
    );
    for (const body of physicsBodies) {
      const handle = result.entityHandles[body.id];
      engine.bindUnifiedPhysicsBody(handle, body.options);
      if (body.character !== undefined) engine.configureUnifiedPhysicsCharacter(handle, body.character);
    }
    const jointHandles = Object.fromEntries(physicsJoints.map(({name, options}) => [name, engine.createUnifiedPhysicsJoint({
      ...options, bodyA: result.entityHandles[options.bodyA], bodyB: result.entityHandles[options.bodyB],
    })]));
    // Catalog capture must see the authored per-body controller overrides.
    // Final terrain/grid admission below still owns the complete transaction.
    for (const instance of bindingPlan.instances) {
      const c = componentsFor(instance);
      if (c.body?.type === "kinematic" && c.body.kinematicController !== undefined
        && !engine.configureDataSceneKinematicController(result.entityHandles[instance.id], c.body.kinematicController)) {
        // The boolean controller API can also reject pending aggregate geometry.
        // Preserve that native reason rather than masking capacity/shape failures.
        try { finalizeNativePhysicsAuthoring(engine); }
        catch (error) {
          throw sceneCompositionDiagnosticError(`${path}.instances.${instance.id}.body.kinematicController`,
            error instanceof Error ? error.message : String(error));
        }
        throw sceneCompositionDiagnosticError(`${path}.instances.${instance.id}.body.kinematicController`, "native controller admission rejected");
      }
    }
    if(lightingMaterials.length&&!engine.configureSpriteLightingMaterials(lightingMaterials.map(({id,lighting})=>({entity:result.entityHandles[id],lighting}))))
      throw sceneCompositionDiagnosticError(`${path}.components.lighting`, "runtime rejected sprite lighting material batch");
    if(surfaceMaterials.length&&!engine.configureSpriteSurfaceMaterials(surfaceMaterials.map(({id,surface})=>({entity:result.entityHandles[id],surface}))))
      throw sceneCompositionDiagnosticError(`${path}.components.surface`,"runtime rejected surface material batch");
    if(normalMaterials.length&&!engine.configureSpriteNormalMaterials(normalMaterials.map(({id,normalTextureId})=>({entity:result.entityHandles[id],normalTextureId}))))
      throw sceneCompositionDiagnosticError(`${path}.components.normalTexture`,"runtime rejected sprite normal material batch");
    if(nineSlices.length&&!engine.configureSpriteNineSlices(nineSlices.map(({id,nineSlice})=>({entity:result.entityHandles[id],nineSlice}))))
      throw sceneCompositionDiagnosticError(`${path}.components.nineSlice`,"runtime rejected 9-slice batch");
    // Spawn definitions capture authored billboard styles; configure space before native v7.
    const spawnCatalog = resolved.gameplay?.spawnPrefabs;
    const spatialBeforeGameplay = spawnCatalog !== undefined || (resolved.physics?.space === "spatial" && resolved.gameplay?.combatNavigation !== undefined);
    if (spatialBeforeGameplay && runtimeSpatial !== undefined && !engine.configureDataSceneSpatial(runtimeSpatial, result.entityHandles)) throw sceneCompositionDiagnosticError(`${path}.spatial`, "runtime rejected spatial scene configuration");
    if (resolved.gameplay !== undefined && !engine.configureDataSceneGameplay({
      ...(spawnCatalog === undefined ? {} : { spawnPrefabs: Object.entries(spawnCatalog).map(([name, prefab]) => ({ prefabId: runtimeIds!.prefabs![name], prototype: result.entityHandles[prefab.prototypeInstanceId] })) }),
      ...(crowd ? { chaseBindings: chaseCommands.filter(command => command.entity !== resolved.gameplay?.primaryActor && (resolved.physics?.space !== "spatial" || command.entity !== resolved.spatial?.actor?.instanceId) && (resolved.gameplay?.combatNavigation?.crowdAvoidance !== undefined || command.stopDistance > 0)).map(command => ({ source: result.entityHandles[command.entity], stopDistance: command.stopDistance })) } : {}),
      ...(resolved.gameplay.combatNavigation === undefined ? {} : { combatNavigation: resolved.gameplay.combatNavigation }),
      ...(projectilePrefabs === undefined ? {} : { projectilePrefabs, colorManagement, projectileBindings: projectileActions.filter(command => command.projectilePrefab !== undefined).map(command => ({ source: result.entityHandles[command.entity], actionId: command.actionId ?? runtimeIds!.actions![command.action], prefab: command.projectilePrefab! })) }),
      ...(resolved.gameplay.combat === undefined ? {} : { combat: resolved.gameplay.combat }),
      ...(resolved.gameplay.primaryActor === undefined ? {} : { primaryActor: result.entityHandles[resolved.gameplay.primaryActor] }),
      ...(resolved.gameplay.interactionInputActionId === undefined ? {} : { interactionInputActionId: resolved.gameplay.interactionInputActionId }),
    })) throw sceneCompositionDiagnosticError(`${path}.gameplay`, "runtime rejected Data Scene gameplay configuration");
    if (resolved.navigation !== undefined && !engine.configureDataSceneNavigation(resolved.navigation, result.entityHandles)) {
      throw sceneCompositionDiagnosticError(`${path}.navigation`, "runtime rejected Data Scene navigation configuration");
    }
    if (!spatialBeforeGameplay && runtimeSpatial !== undefined && !engine.configureDataSceneSpatial(runtimeSpatial,result.entityHandles)) throw sceneCompositionDiagnosticError(`${path}.spatial`, "runtime rejected spatial scene configuration");
    if (collisionTilemap !== undefined && !(runtimeAdapter.configureCollisionTilemap
      ? runtimeAdapter.configureCollisionTilemap(collisionTilemap)
      : engine.configureDataSceneCollisionTilemap(resolved.physics!.collisionTilemap!)))
      throw sceneCompositionDiagnosticError(`${path}.physics.collisionTilemap`, "native collision grid admission rejected");
    if (resolved.physics || (typeof engine.physicsBackend === "function" && engine.physicsBackend() === "unified-3d"))
      finalizeNativePhysicsAuthoring(engine);
    // Every apply builds a new world with the stream off; the scene can ask for it back.
    if (resolved.physics?.collisionEvents === true) engine.setUnifiedPhysicsCollisionEventsEnabled(true);
    continuity?.restore(result.entityHandles);
    commitDisplay?.();
    preparation?.commit();
    rememberDataSceneProgressContext(engine, document, result.entityHandles, options, continuityMetadata);
    if (options.activateDataScene !== false) rememberNativeFileApplySource(engine, document, fileMaterializedComponentTemplates(resolved), options.textureId);
    return {
      document: resolved,
      variables,
      ...(resolved.physics ? { physicsJoints: jointHandles } : {}),
      ...result,
    };
  } finally {
    try { continuity?.dispose(); }
    finally { preparation?.dispose(); }
  } };
  try {
    return nativePhysics || commitDisplay ? withNativePhysicsAuthoring(engine, apply) : apply();
  } catch (error) {
    try {
      restoreDataSceneVariableRuntimeSnapshot(engine, previousVariables, `${path}.variables`);
    } finally {
      restoreProgress();
      if (instanceHandleRegistry && previousRegistry) {
        instanceHandleRegistry.clear();
        for (const entry of previousRegistry) instanceHandleRegistry.set(entry.instanceId, entry.handle);
      }
    }
    throw error;
  }
}

function dataSceneRuntimeEngineAdapter(engine: FerrumEngine, path: string): DataSceneRuntimeEngineAdapter {
  const adapter = (engine as DataSceneRuntimeEngine)[DATA_SCENE_RUNTIME_ENGINE_ADAPTER];
  if (adapter === undefined) {
    throw sceneCompositionDiagnosticError(
      path,
      "must be a FerrumEngine created by createEngine() from @ferrum2d/ferrum-web",
    );
  }
  return adapter;
}

function dataSceneRuntimeSpawnRequest(
  instance: ResolvedSceneCompositionInstance,
  textureId: DataSceneRuntimeTextureIdResolver,
  componentTemplates: DataSceneRuntimeComponentTemplates | undefined,
  path: string,
  colorManagement: ColorManagementMode,
): DataSceneRuntimeSpawnRequest {
  const components = resolveDataSceneInstanceComponents(instance, {
    allowTemplate: true,
    path,
  });
  const inlineComponents = dataSceneRuntimeInlineComponents(components, componentTemplates, path);

  return inlineDataSceneRuntimeSpawnRequest(instance, inlineComponents, textureId, colorManagement);
}

function dataSceneRuntimeInlineComponents(
  components: ResolvedDataSceneComponents,
  componentTemplates: DataSceneRuntimeComponentTemplates | undefined,
  path: string,
): Extract<ResolvedDataSceneComponents, { mode: "inline" }> {
  if (components.mode === "inline") {
    return components;
  }
  const templatePath = `${path}.props.components.template`;
  if (componentTemplates === undefined) {
    throw sceneCompositionDiagnosticError(
      templatePath,
      "requires createDataSceneRuntimeTarget(..., { componentTemplates }) to spawn catalog templates",
    );
  }
  const spec = dataSceneRuntimeComponentTemplateSpec(componentTemplates, components.template);
  if (spec === undefined) {
    throw sceneCompositionDiagnosticError(
      templatePath,
      `must resolve to a component template catalog entry: ${components.template}`,
    );
  }
  const resolved = resolveDataSceneComponentsSpec(spec, {
    allowTemplate: false,
    path: `${templatePath}(${components.template})`,
  });
  if (resolved.mode === "template") {
    throw sceneCompositionDiagnosticError(
      templatePath,
      "must resolve to inline sprite, collider, and layer components",
    );
  }
  return resolved;
}

function dataSceneRuntimeComponentTemplateSpec(
  componentTemplates: DataSceneRuntimeComponentTemplates,
  template: string,
): DataSceneComponentsSpec | undefined {
  if (typeof componentTemplates === "function") {
    return componentTemplates(template);
  }
  if (!Object.prototype.hasOwnProperty.call(componentTemplates, template)) {
    return undefined;
  }
  return componentTemplates[template];
}

function inlineDataSceneRuntimeSpawnRequest(
  instance: ResolvedSceneCompositionInstance,
  components: Extract<ResolvedDataSceneComponents, { mode: "inline" }>,
  textureId: DataSceneRuntimeTextureIdResolver,
  colorManagement: ColorManagementMode,
): DataSceneRuntimeSpawnRequest {
  const scale = instance.scale;
  const sprite = components.sprite;
  const visual = components.visual;
  const spriteVisual = visual.kind === "sprite" ? visual : undefined;
  const groundShadow = visual.shadow === undefined ? undefined : resolveDataSceneGroundShadow({
    ...visual.shadow, width: visual.shadow.width * scale, height: visual.shadow.height * scale,
    ...(visual.shadow.shape==="volume"?{depth:visual.shadow.depth*scale,roofHeight:visual.shadow.roofHeight*scale,offsetX:visual.shadow.offsetX*scale,offsetY:visual.shadow.offsetY*scale}:{}),
  }, visual.width * scale, visual.height * scale);
  const collider = components.collider;
  const colliderShape = colliderRuntimeShape(collider, scale, instance.rotationRadians);
  return {
    ...(components.body === undefined ? {} : { body: components.body }),
    x: instance.x,
    y: instance.y,
    rotationRadians: instance.rotationRadians,
    renderLayer: spriteVisual?.layer ?? instance.layer,
    originX: spriteVisual?.originX ?? 0.5,
    originY: spriteVisual?.originY ?? 0.5,
    sortOrder: spriteVisual?.sortOrder ?? 0,
    depthSort: spriteVisual?.depthSort === "hd2d",
    projectGround: visual.projection === "ground",
    ...(groundShadow === undefined ? {} : { groundShadow }),
    color: dataSceneVisualColor(spriteVisual?.tint ?? visual.color, "visual.color", colorManagement),
    textureId: dataSceneTextureId(sprite, textureId),
    ...(sprite.lighting===undefined?{}:{lighting:sprite.lighting}),
    ...(sprite.surface===undefined?{}:{surface:surfaceMaterial(sprite.surface,textureId)}),
    ...(sprite.normalTexture===undefined?{}:{normalTextureId:normalTextureId(sprite.normalTexture,textureId)}),
    ...(sprite.nineSlice===undefined?{}:{nineSlice:scaledNineSlice(sprite.nineSlice,scale,`instances.${instance.id}.nineSlice`)}),
    spriteWidth: sprite.width * scale,
    spriteHeight: sprite.height * scale,
    frameU0: sprite.frame.u0,
    frameV0: sprite.frame.v0,
    frameU1: sprite.frame.u1,
    frameV1: sprite.frame.v1,
    animationFrameCount: sprite.animation?.frameCount ?? 0,
    animationFps: sprite.animation?.fps ?? 0,
    ...(sprite.animationSet === undefined ? {} : { animationSet: sprite.animationSet }),
    layer: components.layer.code,
    colliderType: colliderShape.type,
    colliderOffsetX: colliderShape.offsetX,
    colliderOffsetY: colliderShape.offsetY,
    colliderEnabled: colliderShape.enabled,
    colliderIsTrigger: colliderShape.isTrigger,
    colliderHalfWidth: colliderShape.halfWidth,
    colliderHalfHeight: colliderShape.halfHeight,
    colliderRadius: colliderShape.radius,
    colliderStartX: colliderShape.startX,
    colliderStartY: colliderShape.startY,
    colliderEndX: colliderShape.endX,
    colliderEndY: colliderShape.endY,
    colliderRotationRadians: colliderShape.rotationRadians,
    colliderVertices: colliderShape.vertices,
  };
}

/** Internal cold preflight shared by authoring activation and prospective saved progress. */
export function preflightDataSceneSpatialEnvironment(
  engine: FerrumEngine,
  spec: DataSceneSpatialSpec,
  instances: readonly ResolvedSceneCompositionInstance[],
  options: CreateDataSceneRuntimeTargetOptions,
  environment: SpatialEnvironmentSpec | null | undefined,
  removed: ReadonlySet<string> = new Set(),
  camera: SpatialCameraSpec = spec.camera,
  spawnedPrototypeIds: readonly string[] = [],
): void {
  if (!environment) return;
  const environmentPath = `${options.path ?? "dataScene"}.spatial.environment`;
  const adapter = dataSceneRuntimeEngineAdapter(engine, `${environmentPath}.engine`);
  const unsupported = unsupportedSpatialEnvironmentFeature(environment, adapter);
  if (unsupported) throw sceneCompositionDiagnosticError(environmentPath, `${unsupported} requires native v1 support`);
  if (adapter.preflightSpatialEnvironment) {
    if (!adapter.preflightSpatialEnvironment(camera, environment))
      throw sceneCompositionDiagnosticError(environmentPath, "native camera/environment preflight rejected configuration");
  } else if (environment.pixelArt || environment.lighting?.directional) {
    throw sceneCompositionDiagnosticError(environmentPath, "native camera/environment preflight is unavailable");
  }
  if (!environment.lighting?.shadows && !environment.lighting?.pointShadows && !environment.lighting?.directional?.shadows) return;
  const path = `${environmentPath}.lighting.${environment.lighting.pointShadows ? "pointShadows" : "shadows"}`;
  if (Object.keys(spec.billboards).length > 1024) {
    throw sceneCompositionDiagnosticError(path, "shadow caster budget exceeds 1024 authored billboards");
  }
  let previous = -1, batches = 0;
  for (const surface of spec.terrain) {
    if (surface.castShadow === false) { previous = -1; continue; }
    const texture = surface.textureId ?? 16777215;
    if (texture !== previous) batches++;
    previous = texture;
  }
  const byId = new Map(instances.map(instance => [instance.id, instance]));
  const textureId = options.textureId ?? ((name: string) => adapter.textureId(name));
  const textures = new Set<number>();
  let casters = 0;
  const casting = [...Object.keys(spec.billboards).filter(id => !removed.has(id)), ...spawnedPrototypeIds];
  for (const id of casting) {
    if (!spec.billboards[id] || spec.billboards[id].castShadow === false) continue;
    if (++casters > 1024) throw sceneCompositionDiagnosticError(path, "shadow caster budget exceeds 1024 authored and spawned billboards");
    const instance = byId.get(id);
    if (!instance) throw sceneCompositionDiagnosticError(path, `unknown billboard '${id}'`);
    const components = dataSceneRuntimeInlineComponents(resolveDataSceneInstanceComponents(instance, { allowTemplate: options.componentTemplates !== undefined, path }), options.componentTemplates, path);
    if (components.mode !== "inline") throw sceneCompositionDiagnosticError(path, "requires inline billboard components");
    textures.add(dataSceneTextureId(components.sprite, textureId));
  }
  if (batches + textures.size > 64) {
    throw sceneCompositionDiagnosticError(path, "shadow texture batch budget exceeds 64 per shadow face");
  }
}

function surfaceMaterial(surface:NonNullable<ResolvedDataSceneSpriteComponent["surface"]>,resolve:DataSceneRuntimeTextureIdResolver):SpriteSurfaceMaterialSpec{
  const {emissionTexture,specularTexture,roughnessTexture,...factors}=surface;
  return {...factors,
    ...(emissionTexture===undefined?{}:{emissionTextureId:surfaceTextureId(emissionTexture,resolve,"emissionTexture")}),
    ...(specularTexture===undefined?{}:{specularTextureId:surfaceTextureId(specularTexture,resolve,"specularTexture")}),
    ...(roughnessTexture===undefined?{}:{roughnessTextureId:surfaceTextureId(roughnessTexture,resolve,"roughnessTexture")})};
}
function surfaceTextureId(ref:ResolvedDataSceneSpriteComponent["texture"],resolve:DataSceneRuntimeTextureIdResolver,map:string):number{
  let id:number;try{id=ref.kind==="id"?(ref.id??Number(ref.value)):resolve(ref.name??String(ref.value));}catch{throw sceneCompositionDiagnosticError(`components.surface.${map}`,"texture is not registered");}
  if(!Number.isInteger(id)||id<0||id>=16777215)throw sceneCompositionDiagnosticError(`components.surface.${map}`,"requires a registered texture ID below16777215");
  return id;
}
function normalTextureId(ref:ResolvedDataSceneSpriteComponent["texture"],resolve:DataSceneRuntimeTextureIdResolver):number {
  const id=ref.kind==="id"?(ref.id??Number(ref.value)):resolve(ref.name??String(ref.value));
  if(!Number.isInteger(id)||id<0||id>=16777215)throw sceneCompositionDiagnosticError("components.normalTexture","must resolve to a registered texture ID below 16777215");
  return id;
}

function dataSceneTextureId(
  sprite: ResolvedDataSceneSpriteComponent,
  textureId: DataSceneRuntimeTextureIdResolver,
): number {
  if (sprite.texture.kind === "id") {
    return sprite.texture.id ?? Number(sprite.texture.value);
  }
  return textureId(sprite.texture.name ?? String(sprite.texture.value));
}

interface RuntimeColliderShape {
  type: number;
  offsetX: number;
  offsetY: number;
  enabled: boolean;
  isTrigger: boolean;
  halfWidth: number;
  halfHeight: number;
  radius: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  rotationRadians: number;
  vertices: Float32Array;
}

function colliderRuntimeShape(
  collider: ResolvedDataSceneColliderComponent,
  scale: number,
  rotationRadians: number,
): RuntimeColliderShape {
  const base = colliderBase(collider, scale, rotationRadians);
  switch (collider.type) {
    case "none":
      return base;
    case "aabb":
      if (rotationRadians !== 0) {
        return {
          ...base,
          type: DATA_SCENE_COLLIDER_TYPE_ORIENTED_BOX,
          halfWidth: scaleNumber(collider.halfWidth, scale),
          halfHeight: scaleNumber(collider.halfHeight, scale),
          rotationRadians,
        };
      }
      return {
        ...base,
        type: DATA_SCENE_COLLIDER_TYPE_AABB,
        halfWidth: scaleNumber(collider.halfWidth, scale),
        halfHeight: scaleNumber(collider.halfHeight, scale),
      };
    case "circle":
      return {
        ...base,
        type: DATA_SCENE_COLLIDER_TYPE_CIRCLE,
        radius: scaleNumber(collider.radius, scale),
      };
    case "capsule": {
      const start = transformLocalPoint(collider.startX, collider.startY, scale, rotationRadians);
      const end = transformLocalPoint(collider.endX, collider.endY, scale, rotationRadians);
      return {
        ...base,
        type: DATA_SCENE_COLLIDER_TYPE_CAPSULE,
        radius: scaleNumber(collider.radius, scale),
        startX: start.x,
        startY: start.y,
        endX: end.x,
        endY: end.y,
      };
    }
    case "orientedBox":
      return {
        ...base,
        type: DATA_SCENE_COLLIDER_TYPE_ORIENTED_BOX,
        halfWidth: scaleNumber(collider.halfWidth, scale),
        halfHeight: scaleNumber(collider.halfHeight, scale),
        rotationRadians: collider.rotationRadians + rotationRadians,
      };
    case "convexPolygon":
      return {
        ...base,
        type: DATA_SCENE_COLLIDER_TYPE_CONVEX_POLYGON,
        rotationRadians: collider.rotationRadians + rotationRadians,
        vertices: new Float32Array(collider.vertices.flatMap((vertex) => [
          scaleNumber(vertex.x, scale),
          scaleNumber(vertex.y, scale),
        ])),
      };
  }
  const _exhaustive: never = collider;
  return _exhaustive;
}

function colliderBase(
  collider: ResolvedDataSceneColliderComponent,
  scale: number,
  rotationRadians: number,
): RuntimeColliderShape {
  if (collider.type === "none") {
    return {
      type: DATA_SCENE_COLLIDER_TYPE_NONE,
      offsetX: 0,
      offsetY: 0,
      enabled: false,
      isTrigger: true,
      halfWidth: 0,
      halfHeight: 0,
      radius: 0,
      startX: 0,
      startY: 0,
      endX: 0,
      endY: 0,
      rotationRadians: 0,
      vertices: new Float32Array(),
    };
  }
  const offset = transformLocalPoint(collider.offsetX, collider.offsetY, scale, rotationRadians);
  return {
    type: DATA_SCENE_COLLIDER_TYPE_NONE,
    offsetX: offset.x,
    offsetY: offset.y,
    enabled: collider.enabled,
    isTrigger: collider.isTrigger,
    halfWidth: 0,
    halfHeight: 0,
    radius: 0,
    startX: 0,
    startY: 0,
    endX: 0,
    endY: 0,
    rotationRadians: 0,
    vertices: new Float32Array(),
  };
}

function transformLocalPoint(
  x: number,
  y: number,
  scale: number,
  rotationRadians: number,
): { x: number; y: number } {
  const scaledX = scaleNumber(x, scale);
  const scaledY = scaleNumber(y, scale);
  if (rotationRadians === 0) {
    return { x: scaledX, y: scaledY };
  }
  const cos = Math.cos(rotationRadians);
  const sin = Math.sin(rotationRadians);
  return {
    x: scaledX * cos - scaledY * sin,
    y: scaledX * sin + scaledY * cos,
  };
}

function scaleNumber(value: number, scale: number): number {
  return value * scale;
}
import { finalCombatActions } from "./dataSceneCombatActions.js";

function scaledNineSlice(spec: SpriteNineSliceSpec | undefined, scale: number, path: string): SpriteNineSliceSpec | undefined {
  return spec === undefined ? undefined : resolveSpriteNineSlice({...spec, borderScale:(spec.borderScale ?? 1)*scale}, path);
}

export interface DataSceneInstanceEdit {
  /** Instances to place in `fragment` (default: the initial fragment). */
  add?: readonly import("./sceneComposition.js").SceneCompositionFragmentInstanceSpec[];
  fragment?: string;
  /** Ids of instances the document lists directly. */
  remove?: readonly string[];
}

/**
 * @internal Adds or removes visual-only instances in the active scene without reapplying it, so every other entity
 * keeps its handle and state. The edited document becomes the save/reconnect baseline. Instances with a body or
 * collider, instances other document sections name, and spatial documents are rejected before any change.
 */
export function editDataSceneVisualInstances(
  engine: FerrumEngine,
  currentDocument: SceneAuthoringDocumentSpec | ResolvedSceneAuthoringDocument,
  previous: ApplyDataSceneAuthoringDocumentResult,
  edit: DataSceneInstanceEdit,
  options: ApplyDataSceneAuthoringDocumentOptions,
): { document: SceneAuthoringDocumentSpec | ResolvedSceneAuthoringDocument; result: ApplyDataSceneAuthoringDocumentResult } {
  const path = `${options.path ?? "dataScene"}.instances`;
  const added = edit.add ?? [], removed = edit.remove ?? [];
  if (!Array.isArray(added) || !Array.isArray(removed)) throw sceneCompositionDiagnosticError(path, "add and remove must be arrays");
  if (options.instanceHandleRegistry !== undefined)
    throw sceneCompositionDiagnosticError(path, "cannot be edited while an instanceHandleRegistry tracks the scene; reapply instead");
  const next = structuredClone(currentDocument) as { sceneComposition: { initialFragment?: string; fragments?: Record<string, { instances?: { id: string }[] }> } };
  const fragments = next.sceneComposition.fragments ??= {};
  for (const id of removed) {
    if (typeof id !== "string" || previous.entityHandles[id] === undefined)
      throw sceneCompositionDiagnosticError(`${path}.${String(id)}`, "is not an instance of the applied scene");
    const owner = Object.values(fragments).find(fragment => fragment.instances?.some(instance => instance.id === id));
    if (!owner) throw sceneCompositionDiagnosticError(`${path}.${id}`, "can be removed only when a fragment lists it directly");
    owner.instances = owner.instances!.filter(instance => instance.id !== id);
  }
  if (added.length > 0) {
    const name = edit.fragment ?? next.sceneComposition.initialFragment ?? Object.keys(fragments)[0];
    if (name === undefined || fragments[name] === undefined) throw sceneCompositionDiagnosticError(`${path}.fragment`, "names no fragment of the document");
    fragments[name]!.instances = [...(fragments[name]!.instances ?? []), ...structuredClone(added as { id: string }[])];
  }
  const { resolveOptions, bindingOptions } = dataSceneAuthoringResolutionOptions({ ...options, path: options.path ?? "dataScene" });
  const resolved = resolveSceneAuthoringDocument(next, resolveOptions);
  if (resolved.spatial !== undefined) throw sceneCompositionDiagnosticError(path, "cannot be edited in a spatial document; reapply instead");
  const plan = bindSceneBehaviorRecipes(resolved.sceneComposition, resolved.behaviorRecipes, { ...bindingOptions, path: resolveOptions.path });
  const componentTemplates = resolvedSceneAuthoringComponentTemplates(resolved);
  const allowTemplate = resolveOptions.allowComponentTemplates ?? componentTemplates !== undefined;
  const previousResolved = previous.document;
  const previousPlan = previous.plan;
  const referenced = documentReferences(next);
  const visualOnly = (instance: ResolvedSceneCompositionInstance, document: ResolvedSceneAuthoringDocument, commands: readonly object[]) => {
    const location = `${path}.${instance.id}`;
    const components = dataSceneRuntimeInlineComponents(resolveDataSceneInstanceComponents(instance, { allowTemplate, path: location }),
      resolvedSceneAuthoringComponentTemplates(document), location);
    if (components.body !== undefined || components.collider.type !== "none")
      throw sceneCompositionDiagnosticError(location, "has a body or collider; only visual instances can be added or removed at runtime");
    if (referenced.has(instance.id) || commands.some(command => Object.values(command).includes(instance.id)))
      throw sceneCompositionDiagnosticError(location, "is named by another part of the document; reapply instead");
    return components;
  };
  for (const id of removed) {
    const instance = previousPlan.instances.find(candidate => candidate.id === id);
    if (!instance) throw sceneCompositionDiagnosticError(`${path}.${id}`, "is not an instance of the applied scene");
    visualOnly(instance, previousResolved, previousPlan.commands);
  }
  const addedInstances = added.map((spec, index) => {
    const id = (spec as { id?: unknown } | undefined)?.id;
    if (typeof id !== "string" || previous.entityHandles[id] !== undefined && !removed.includes(id))
      throw sceneCompositionDiagnosticError(`${path}.add.${index}.id`, "must be a new instance id");
    const instance = plan.instances.find(candidate => candidate.id === id);
    if (!instance) throw sceneCompositionDiagnosticError(`${path}.add.${index}`, "is not part of the applied fragments");
    return instance;
  });
  const resolvedComponents = new Map(addedInstances.map(instance => [instance.id, visualOnly(instance, resolved, plan.commands)]));
  const target = createRuntimeTarget(engine, {
    path: resolveOptions.path, activateDataScene: false, colorManagement: options.colorManagement, textureId: options.textureId, componentTemplates,
  }, false, undefined, resolvedComponents);
  const spawned: Record<string, GameplayEntityHandle> = {};
  try {
    for (const instance of addedInstances) spawned[instance.id] = target.spawnSceneInstance(instance);
  } catch (error) {
    for (const handle of Object.values(spawned)) engine.despawnPhysicsEntity(handle);
    throw error;
  }
  for (const id of removed) engine.despawnPhysicsEntity(previous.entityHandles[id]!);
  const entityHandles: Record<string, GameplayEntityHandle> = Object.fromEntries(
    Object.entries(previous.entityHandles).filter(([id]) => !removed.includes(id)));
  Object.assign(entityHandles, spawned);
  const removedHandles = new Set(removed.map(id => previous.entityHandles[id]));
  const result: ApplyDataSceneAuthoringDocumentResult = {
    ...previous,
    document: resolved,
    plan,
    entityHandles,
    spawnResults: [...previous.spawnResults.filter(handle => !removedHandles.has(handle)), ...Object.values(spawned)],
  };
  const continuityMetadata = {
    animations: Object.fromEntries(plan.instances.flatMap(instance => {
      const components = resolvedComponents.get(instance.id);
      const animation = (components ?? dataSceneRuntimeInlineComponents(
        resolveDataSceneInstanceComponents(instance, { allowTemplate, path: `${path}.${instance.id}` }), componentTemplates, `${path}.${instance.id}`,
      )).sprite.animationSet;
      return animation === undefined ? [] : [[instance.id, animation]];
    })),
  };
  rememberDataSceneProgressContext(engine, next, entityHandles, options, continuityMetadata);
  if (options.activateDataScene !== false) rememberNativeFileApplySource(engine, next, fileMaterializedComponentTemplates(resolved), options.textureId);
  return { document: next as SceneAuthoringDocumentSpec, result };
}

/**
 * Every string and object key outside the scene composition (recipes are keyed by instance id), so an instance a
 * recipe, light or rule names is not edited away. A false match only refuses the edit; it never edits wrongly.
 */
function documentReferences(document: object): Set<string> {
  const values = new Set<string>();
  const visit = (value: unknown): void => {
    if (typeof value === "string") values.add(value);
    else if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === "object") for (const [key, item] of Object.entries(value)) { values.add(key); visit(item); }
  };
  for (const [key, value] of Object.entries(document)) if (key !== "sceneComposition") visit(value);
  return values;
}
