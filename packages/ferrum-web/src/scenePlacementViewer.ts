import { snapshotDataSceneComponentTemplates } from "./dataSceneComponentTemplates.js";
import { validateTileMapImportMetadata, sameTileMapImportIdentity } from "./scenePlacementTileMapMetadata.js";
import {
  mergeScenePlacementPatch,
  rejectPartialComponents,
  assertSceneSpatialMigrationAllowed,
} from "./scenePlacementPatch.js";
import {
  applySceneSpatialPatch,
  diffSceneSpatialPatch,
  sceneSpatialPatchVersion,
  sceneSpatialReferencesInstance,
  type SceneSpatialPatch,
  type SceneSpatialPatchOperation,
} from "./sceneSpatialPatch.js";
import {
  resolveDataSceneSpatialSpec,
  type DataSceneSpatialSpec,
} from "./dataSceneSpatial.js";
import {
  ScenePlacementHistory,
  type ScenePlacementHistoryState,
} from "./scenePlacementHistory.js";
import { gameplayAuthoringDiagnosticError } from "./diagnostics.js";
import {
  DATA_SCENE_COMPONENTS_PROP,
  resolveDataSceneComponentsSpec,
  resolveDataSceneInstanceComponents,
  type DataSceneBodySpec,
  type ResolvedDataSceneColliderComponent,
  type ResolvedDataSceneCollisionLayer,
  type ResolvedDataSceneComponents,
  type ResolvedDataSceneObjectVisual,
} from "./dataSceneComponents.js";
import {
  scenePlacementVisualGeometry,
  type ScenePlacementVisualGeometry,
} from "./scenePlacementGeometry.js";
import {
  GAMEPLAY_BEHAVIOR_BINDING_PROP,
  classifySceneInstance,
  type GameplayEntityHandle,
  type GameplayBehaviorBindingSpec,
  type SceneInstanceAuthoringKind,
  type SceneInstanceHandleRegistry,
} from "./gameplayAuthoring.js";
import {
  createScenePlacementViewport,
  screenToSceneWorld,
  type ScenePlacementPoint,
  type ScenePlacementViewport,
  type ScenePlacementViewportOptions,
} from "./scenePlacementViewport.js";
import {
  resolveSceneAuthoringDocument,
  type SceneAuthoringDocumentSpec,
} from "./sceneAuthoringDocument.js";
import { prefabLibraryChildOutsideItsFile, validateScenePrefabLibraryPath } from "./scenePrefabLibrary.js";
import {
  instantiateSceneFragmentPlacements,
  instantiatePrefabChildren,
  mergePropsLayer,
  resolveSceneCompositionSpec,
  type InstantiateSceneFragmentOptions,
} from "./sceneComposition.js";
import {
  DATA_SCENE_COMPONENT_OVERRIDES_PROP,
  dataSceneComponentOverridePaths,
  diffDataSceneComponents,
  removeDataSceneComponentOverride,
} from "./sceneComponentOverrides.js";
import type { ResolvedSceneAuthoringDocument } from "./sceneAuthoringDocument.js";
import { resolveSceneLighting } from "./sceneLighting.js";
import type { LightingScene2D } from "./lightingTypes.js";
import type {
  ResolvedSceneCompositionInstance,
  ResolvedSceneCompositionPlacementInstance,
  ResolvedSceneCompositionSpec,
  ResolvedSceneCompositionPrefab,
  SceneCompositionInstancePlacement,
  SceneCompositionPrefabChildPlacement,
  SceneCompositionFragmentInstanceSpec,
  SceneCompositionJsonValue,
  SceneCompositionPrefabSpec,
  SceneCompositionPrefabVariantSpec,
  SceneCompositionPrefabChildSpec,
  SceneCompositionProps,
  SceneCompositionSpec,
} from "./sceneComposition.js";

export const SCENE_PLACEMENT_PATCH_FORMAT =
  "ferrum2d.scene-placement.patch" as const;
export const SCENE_PLACEMENT_PATCH_LEGACY_VERSION = 1 as const;
export const SCENE_PLACEMENT_PATCH_VERSION = 2 as const;
/** Patches that edit, rename or remove an ObjectDefinition, or return an instance to its definition. */
export const SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION = 5 as const;
/** Patches that move an ObjectDefinition between the scene and a prefab library, or list a library. */
export const SCENE_PLACEMENT_PATCH_PREFAB_VERSION = 6 as const;
/** Marks instances that carry their own components while the constructor resolves a probe copy. */
const OWNED_COMPONENTS_PROBE_PROP = "ferrum2d.scenePlacementViewer.ownsComponents";
/** Carries an unnamed instance of the edited fragment to its resolved id through the same probe copy. */
const UNNAMED_USER_PROBE_PROP = "ferrum2d.scenePlacementViewer.unnamedUser";

/** One authored instance that names an ObjectDefinition. */
interface SourceDefinitionUser {
  fragment: string;
  instanceId?: string;
  /** Set for an unnamed instance of the edited fragment: the id draft edits use for it. */
  resolvedId?: string;
  ownsComponents: boolean;
  overridesComponents: boolean;
}

export type ScenePlacementViewerDocument =
  | SceneAuthoringDocumentSpec
  | ResolvedSceneAuthoringDocument;

export type ScenePlacementViewerComposition =
  | SceneCompositionSpec
  | ResolvedSceneCompositionSpec;

export interface CreateScenePlacementViewerOptions
  extends InstantiateSceneFragmentOptions {
  document?: ScenePlacementViewerDocument;
  /** Explicit catalog overrides matching document-local names; never serialized into patches. */
  componentTemplates?: import("./dataSceneRuntimeTarget.js").DataSceneRuntimeComponentTemplates;
  sceneComposition?: ScenePlacementViewerComposition;
  viewport: ScenePlacementViewport | ScenePlacementViewportOptions;
  instanceHandleRegistry?: SceneInstanceHandleRegistry;
  validateLiveHandles?: boolean;
  behaviorProp?: string;
  selectedInstanceId?: string;
  hoveredInstanceId?: string;
  pointerScreen?: ScenePlacementPoint;
  /** Cold host validation before edits/history restoration commit. Throw to reject; do not reenter edits/history. */
  validateDraft?(state: ScenePlacementViewerState): void;
}

export interface ScenePlacementTransform {
  x: number;
  y: number;
  rotationRadians: number;
  scale: number;
  layer: number;
}

export interface ScenePlacementViewerInstance {
  /** Shared component ownership; component-body edits remain agent-owned. */
  componentTemplate?: string;
  instanceId: string;
  sourceId: string;
  prefab: string;
  variant?: string;
  role: SceneInstanceAuthoringKind;
  hasDataSceneComponents: boolean;
  /** True when the instance carries its own props.components instead of following its ObjectDefinition. */
  ownsComponents: boolean;
  /**
   * The fields the instance changes on top of the components it inherits, as dotted paths such as
   * `visual.color`. The rest follows its ObjectDefinition. Absent when it changes none.
   */
  overriddenComponentPaths?: readonly string[];
  visual?: ResolvedDataSceneObjectVisual;
  collider?: ResolvedDataSceneColliderComponent;
  componentLayer?: ResolvedDataSceneCollisionLayer;
  body?: DataSceneBodySpec;
  behaviorProfiles: readonly string[];
  entity?: GameplayEntityHandle;
  transform: ScenePlacementTransform;
  /**
   * Present when a prefab child became this instance. It moves with the scene instance that placed
   * the outermost prefab and changes only where the prefab lists it; selecting it selects that instance.
   */
  prefabChild?: { instanceId: string; prefab: string; childId: string };
}

/** A variant of an ObjectDefinition, as it resolves with the draft applied. */
export interface ScenePlacementObjectDefinitionVariantSummary {
  id: string;
  /** Another variant of the same definition this one builds on; absent when it builds on the definition. */
  extends?: string;
  /** Fragment instances in the whole document that use this variant, counting the draft. */
  instanceCount: number;
  /** True when the variant carries a whole props.components set instead of changing fields of what it inherits. */
  ownsComponents: boolean;
  /** The fields the variant changes on what it inherits, as dotted paths; absent when it changes none. */
  overriddenComponentPaths?: readonly string[];
  hasDataSceneComponents: boolean;
  visual?: ResolvedDataSceneObjectVisual;
  collider?: ResolvedDataSceneColliderComponent;
  componentLayer?: ResolvedDataSceneCollisionLayer;
  body?: DataSceneBodySpec;
}

/** A prefab placed inside an ObjectDefinition, with the ids it has after the draft. */
export interface ScenePlacementObjectDefinitionChildSummary {
  id: string;
  prefab: string;
  variant?: string;
  /** Relative to the definition that lists it. */
  transform: ScenePlacementTransform;
}

export interface ScenePlacementObjectDefinitionSummary {
  componentTemplate?: string;
  id: string;
  /** The prefab library file that keeps this definition; absent when the scene file does. */
  library?: string;
  variants: readonly string[];
  /** The variants in the same order, with what each one sets and who uses it. */
  variantDetails: readonly ScenePlacementObjectDefinitionVariantSummary[];
  /** Other definitions placed with this one, in order; empty when it places none. */
  children: readonly ScenePlacementObjectDefinitionChildSummary[];
  /** How many children of definitions name this one, so it cannot be removed while any do. */
  childUseCount: number;
  /** Fragment instances in the whole document that name this definition, counting the draft. */
  instanceCount: number;
  /** How many of those carry their own props.components, so a definition edit does not reach them. */
  ownComponentsCount: number;
  /** How many follow the definition except for some fields of their own (props.componentOverrides). */
  overriddenComponentsCount: number;
  hasDataSceneComponents: boolean;
  visual?: ResolvedDataSceneObjectVisual;
  collider?: ResolvedDataSceneColliderComponent;
  componentLayer?: ResolvedDataSceneCollisionLayer;
  body?: DataSceneBodySpec;
  behaviorProfiles: readonly string[];
}

export interface ScenePlacementViewerState {
  lighting?: LightingScene2D;
  fragment: string;
  viewport: ScenePlacementViewport;
  objectDefinitions: readonly ScenePlacementObjectDefinitionSummary[];
  /** The prefab library files the scene lists, one a draft move adds included. Absent when it lists none. */
  prefabLibraries?: readonly string[];
  instances: readonly ScenePlacementViewerInstance[];
  /** Ordered selection; the last member is the legacy primary selectedInstanceId. */
  selectedInstanceIds: readonly string[];
  /** Transient edit locks; never serialized into the document or patch. */
  lockedInstanceIds: readonly string[];
  /** Individual locks, separate from transient render-layer locks. */
  individuallyLockedInstanceIds?: readonly string[];
  /** Editor-only policy; never serialized into a scene or patch. */
  layerEditing?: { hiddenLayers: readonly number[]; lockedLayers: readonly number[] };
  selectedInstanceId?: string;
  hoveredInstanceId?: string;
  pointerWorld?: ScenePlacementPoint;
  selected?: ScenePlacementViewerInstance;
  draftPatch?: ScenePlacementPatch;
  spatial?: DataSceneSpatialSpec;
}

export type ScenePlacementPatchOperation =
  | ScenePlacementUpdateTransformOperation
  | ScenePlacementUpdateResolvedTransformOperation
  | ScenePlacementUpdateComponentsOperation
  | ScenePlacementUpdateComponentOverridesOperation
  | ScenePlacementUpdateBehaviorBindingOperation
  | ScenePlacementRenameInstanceOperation
  | ScenePlacementAddObjectDefinitionOperation
  | ScenePlacementUpdateObjectDefinitionOperation
  | ScenePlacementRenameObjectDefinitionOperation
  | ScenePlacementRemoveObjectDefinitionOperation
  | ScenePlacementMoveObjectDefinitionOperation
  | ScenePlacementAddObjectDefinitionVariantOperation
  | ScenePlacementUpdateObjectDefinitionVariantOperation
  | ScenePlacementRenameObjectDefinitionVariantOperation
  | ScenePlacementRemoveObjectDefinitionVariantOperation
  | ScenePlacementUpdateInstanceVariantOperation
  | ScenePlacementUpdateInstancePrefabOperation
  | ScenePlacementAddObjectDefinitionChildOperation
  | ScenePlacementUpdateObjectDefinitionChildOperation
  | ScenePlacementRemoveObjectDefinitionChildOperation
  | ScenePlacementAddPrefabLibraryOperation
  | ScenePlacementRemovePrefabLibraryOperation
  | ScenePlacementAddInstanceOperation
  | ScenePlacementRemoveInstanceOperation;

/**
 * Version 6. Sets the fields an instance changes on top of the components it inherits; null makes
 * it follow its ObjectDefinition in full again. The instance must not carry its own props.components.
 */
export interface ScenePlacementUpdateComponentOverridesOperation {
  kind: "updateComponentOverrides";
  instanceId: string;
  overrides: SceneCompositionProps | null;
}

export interface ScenePlacementUpdateTransformOperation {
  kind: "updateTransform";
  instanceId: string;
  transform: Partial<ScenePlacementTransform>;
}

export type ScenePlacementResolvedTransformTarget =
  | ScenePlacementFragmentInstanceTransformTarget
  | ScenePlacementFragmentIncludeInstanceTransformTarget;

export interface ScenePlacementFragmentInstanceTransformTarget {
  kind: "fragmentInstance";
  fragment: string;
  instanceId: string;
}

export interface ScenePlacementFragmentIncludeInstanceTransformTarget {
  kind: "fragmentIncludeInstance";
  fragment: string;
  includeIndex: number;
  includedFragment: string;
  instanceId: string;
}

export interface ScenePlacementUpdateResolvedTransformOperation {
  kind: "updateResolvedTransform";
  instanceId: string;
  target: ScenePlacementResolvedTransformTarget;
  transform: ScenePlacementTransform;
}

export interface ScenePlacementUpdateComponentsOperation {
  kind: "updateComponents";
  instanceId: string;
  /** Version 5: null removes the instance's own components so it follows its ObjectDefinition again. */
  components: SceneCompositionJsonValue;
}

export type ScenePlacementBehaviorBindingPatch =
  GameplayBehaviorBindingSpec | null;

export type ScenePlacementBehaviorBindingTarget =
  | { kind: "instance"; instanceId: string }
  | { kind: "objectDefinition"; id: string };

export interface ScenePlacementUpdateBehaviorBindingOperation {
  kind: "updateBehaviorBinding";
  target: ScenePlacementBehaviorBindingTarget;
  behaviorRecipes: ScenePlacementBehaviorBindingPatch;
}

export interface ScenePlacementRenameInstanceOperation {
  kind: "renameInstance";
  instanceId: string;
  nextInstanceId: string;
}

export interface ScenePlacementAddObjectDefinitionOperation {
  kind: "addObjectDefinition";
  id: string;
  definition: SceneCompositionPrefabSpec;
}

/** Version 5. Replaces props.components; other props and variants are kept. */
export interface ScenePlacementUpdateObjectDefinitionOperation {
  kind: "updateObjectDefinition";
  id: string;
  components: SceneCompositionJsonValue;
}

/** Version 5. Every fragment instance that names the definition follows the new id. */
export interface ScenePlacementRenameObjectDefinitionOperation {
  kind: "renameObjectDefinition";
  id: string;
  nextId: string;
}

/** Version 5. Rejected while any fragment instance still names the definition. */
export interface ScenePlacementRemoveObjectDefinitionOperation {
  kind: "removeObjectDefinition";
  id: string;
}

/**
 * Version 6. Keeps the definition in a prefab library file, or with null in the scene file itself.
 * A library the scene does not list yet is listed; see MergeScenePlacementPatchOptions.prefabLibraries.
 */
export interface ScenePlacementMoveObjectDefinitionOperation {
  kind: "moveObjectDefinition";
  id: string;
  library: string | null;
}

/**
 * Version 6. Adds a variant to an ObjectDefinition. `extends` names another variant of the same
 * definition; props carry either a whole components set or componentOverrides on what it inherits.
 */
export interface ScenePlacementAddObjectDefinitionVariantOperation {
  kind: "addObjectDefinitionVariant";
  id: string;
  variantId: string;
  variant: SceneCompositionPrefabVariantSpec;
}

/**
 * Version 6. Changes what a variant sets: `components` replaces or (null) drops its whole set,
 * `componentOverrides` replaces or (null) drops the fields it changes. Other props stay.
 */
export interface ScenePlacementUpdateObjectDefinitionVariantOperation {
  kind: "updateObjectDefinitionVariant";
  id: string;
  variantId: string;
  components?: SceneCompositionProps | null;
  componentOverrides?: SceneCompositionProps | null;
}

/** Version 6. Renames a variant, together with the instances that use it and the variants that extend it. */
export interface ScenePlacementRenameObjectDefinitionVariantOperation {
  kind: "renameObjectDefinitionVariant";
  id: string;
  variantId: string;
  nextVariantId: string;
}

/** Version 6. Removes a variant that no instance uses and no variant extends. */
export interface ScenePlacementRemoveObjectDefinitionVariantOperation {
  kind: "removeObjectDefinitionVariant";
  id: string;
  variantId: string;
}

/**
 * Version 6. Makes an instance use another variant of its ObjectDefinition, or (null) the definition
 * itself. Fields the instance changes itself stay.
 */
export interface ScenePlacementUpdateInstanceVariantOperation {
  kind: "updateInstanceVariant";
  instanceId: string;
  variant: string | null;
}

/**
 * Version 6. Makes an instance use another ObjectDefinition. Its variant, its own components and its
 * field overrides go with the old definition, so it looks as the new one does; its id, transform,
 * behavior binding and other props stay.
 */
export interface ScenePlacementUpdateInstancePrefabOperation {
  kind: "updateInstancePrefab";
  instanceId: string;
  prefab: string;
}

/**
 * Version 6. Places another ObjectDefinition inside this one, relative to it. Every instance of the
 * definition gets it, named `<instance id>/<child id>`.
 */
export interface ScenePlacementAddObjectDefinitionChildOperation {
  kind: "addObjectDefinitionChild";
  id: string;
  child: SceneCompositionPrefabChildSpec;
}

/** What a child edit changes: its place relative to the definition, and its variant (null for none). */
export interface ScenePlacementObjectDefinitionChildChanges extends Partial<ScenePlacementTransform> {
  variant?: string | null;
}

/** Version 6. Moves a child of an ObjectDefinition, or gives it another variant. */
export interface ScenePlacementUpdateObjectDefinitionChildOperation {
  kind: "updateObjectDefinitionChild";
  id: string;
  childId: string;
  changes: ScenePlacementObjectDefinitionChildChanges;
}

/** Version 6. Takes a child out of an ObjectDefinition and out of every instance of it. */
export interface ScenePlacementRemoveObjectDefinitionChildOperation {
  kind: "removeObjectDefinitionChild";
  id: string;
  childId: string;
}

/** Version 6. Lists a prefab library file, so the scene can use its prefabs. */
export interface ScenePlacementAddPrefabLibraryOperation {
  kind: "addPrefabLibrary";
  path: string;
}

/** Version 6. Stops listing a prefab library file. Rejected while the scene uses one of its prefabs. */
export interface ScenePlacementRemovePrefabLibraryOperation {
  kind: "removePrefabLibrary";
  path: string;
}

export interface ScenePlacementAddInstanceOperation {
  kind: "addInstance";
  fragment: string;
  instance: SceneCompositionFragmentInstanceSpec;
}

export interface ScenePlacementRemoveInstanceOperation {
  kind: "removeInstance";
  instanceId: string;
}

export interface ScenePlacementPatch {
  format: typeof SCENE_PLACEMENT_PATCH_FORMAT;
  version:
    | typeof SCENE_PLACEMENT_PATCH_LEGACY_VERSION
    | typeof SCENE_PLACEMENT_PATCH_VERSION
    | 3
    | 4
    | typeof SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION
    | typeof SCENE_PLACEMENT_PATCH_PREFAB_VERSION;
  /** Version 3, 5 or 6. Older readers reject this version before saving. */
  spatial?: SceneSpatialPatch;
  /** Version 4, 5 or 6. null removes authored flat lighting; spatial cannot coexist. */
  lighting?: LightingScene2D | null;
  operations: readonly ScenePlacementPatchOperation[];
}

export interface CreateScenePlacementPatchStoreOptions {
  patch?: ScenePlacementPatch;
}

export interface ScenePlacementPatchStoreState {
  dirty: boolean;
  operationCount: number;
  patch?: ScenePlacementPatch;
}

export interface ScenePlacementPatchStore {
  state(): ScenePlacementPatchStoreState;
  replacePatch(patch?: ScenePlacementPatch): ScenePlacementPatchStoreState;
  exportPatch(): ScenePlacementPatch | undefined;
  clear(): ScenePlacementPatchStoreState;
}

type ScenePlacementSpatialAddition =
  | Omit<Extract<SceneSpatialPatchOperation, { kind: "addBillboard" }>, "id">
  | Omit<Extract<SceneSpatialPatchOperation, { kind: "addModel" }>, "id">;

export interface ScenePlacementViewer {
  historyState(): ScenePlacementHistoryState;
  /** Cold source/draft/history query, optionally including a runtime numeric texture alias. */
  retainsAssetReference(assetId: string, textureId?: number): boolean;
  beginEdit(label: string): void;
  commitEdit(): ScenePlacementViewerState;
  cancelEdit(): ScenePlacementViewerState;
  undo(): ScenePlacementViewerState;
  redo(): ScenePlacementViewerState;
  state(): ScenePlacementViewerState;
  selectInstance(instanceId?: string): ScenePlacementViewerState;
  selectInstances(instanceIds: readonly string[]): ScenePlacementViewerState;
  setInstancesLocked(
    instanceIds: readonly string[],
    locked: boolean,
  ): ScenePlacementViewerState;
  setLayerEditing(options: { hiddenLayers: readonly number[]; lockedLayers: readonly number[] }): ScenePlacementViewerState;
  updateInstanceRenderLayers(updates: readonly { instanceId: string; layer?: number; sortOrder?: number; depthSort?: "layer" | "hd2d" }[]): ScenePlacementViewerState;
  selectInstanceAtScreen(point: ScenePlacementPoint): ScenePlacementViewerState;
  hoverInstance(instanceId?: string): ScenePlacementViewerState;
  hoverInstanceAtScreen(point?: ScenePlacementPoint): ScenePlacementViewerState;
  pointerAtScreen(point?: ScenePlacementPoint): ScenePlacementViewerState;
  pickInstanceAtScreen(
    point: ScenePlacementPoint,
  ): ScenePlacementViewerInstance | undefined;
  updateInstanceTransform(
    instanceId: string,
    transform: Partial<ScenePlacementTransform>,
  ): ScenePlacementViewerState;
  updateInstanceTransforms(
    updates: readonly {
      instanceId: string;
      transform: Partial<ScenePlacementTransform>;
    }[],
  ): ScenePlacementViewerState;
  updateSpatial(
    operations: readonly SceneSpatialPatchOperation[],
  ): ScenePlacementViewerState;
  updateLighting(lighting: LightingScene2D | null): ScenePlacementViewerState;
  updateInstanceComponents(
    instanceId: string,
    components: SceneCompositionJsonValue,
  ): ScenePlacementViewerState;
  updateBehaviorBinding(
    target: ScenePlacementBehaviorBindingTarget,
    behaviorRecipes: ScenePlacementBehaviorBindingPatch,
  ): ScenePlacementViewerState;
  renameInstance(
    instanceId: string,
    nextInstanceId: string,
  ): ScenePlacementViewerState;
  /**
   * With options.instanceId, made from that instance: in the same edit the instance starts to use the
   * new definition, as updateInstancePrefab makes it, and the definition takes the behavior binding
   * the instance inherits unless it sets one. Rejected when the instance would lose something it
   * inherits: children, or props other than components and a behavior binding.
   */
  addObjectDefinition(
    id: string,
    definition: SceneCompositionPrefabSpec,
    options?: { instanceId?: string },
  ): ScenePlacementViewerState;
  /** Replaces the definition's props.components; instances without their own components follow. */
  updateObjectDefinition(
    id: string,
    components: SceneCompositionJsonValue,
  ): ScenePlacementViewerState;
  renameObjectDefinition(id: string, nextId: string): ScenePlacementViewerState;
  /** Rejected while any fragment instance in the document still names the definition. */
  removeObjectDefinition(id: string): ScenePlacementViewerState;
  /** Keeps the definition in a prefab library file, or with null in the scene file itself. */
  moveObjectDefinition(id: string, library: string | null): ScenePlacementViewerState;
  /** Drops the instance's own props.components, or its field overrides, so it follows its ObjectDefinition again. */
  resetInstanceComponents(instanceId: string): ScenePlacementViewerState;
  /** Gives one overridden field, named as in overriddenComponentPaths, back to the ObjectDefinition. */
  resetInstanceComponentOverride(instanceId: string, path: string): ScenePlacementViewerState;
  /** Adds a variant that starts out the same as the definition, or as the variant it extends. */
  addObjectDefinitionVariant(id: string, variantId: string, variant?: { extends?: string }): ScenePlacementViewerState;
  /**
   * Sets what a variant looks like. A variant with a whole props.components set keeps replacing it;
   * otherwise only the fields that differ from what it inherits are kept.
   */
  updateObjectDefinitionVariant(id: string, variantId: string, components: SceneCompositionJsonValue): ScenePlacementViewerState;
  /** Gives one field the variant changes, or with no path all of them, back to what it inherits. */
  resetObjectDefinitionVariantOverride(id: string, variantId: string, path?: string): ScenePlacementViewerState;
  /** Renames a variant together with the instances that use it and the variants that extend it. */
  renameObjectDefinitionVariant(id: string, variantId: string, nextVariantId: string): ScenePlacementViewerState;
  /** Rejected while an instance uses the variant or another variant extends it. */
  removeObjectDefinitionVariant(id: string, variantId: string): ScenePlacementViewerState;
  /** Makes an instance use another variant of its definition, or with null the definition itself. */
  updateInstanceVariant(instanceId: string, variant: string | null): ScenePlacementViewerState;
  /**
   * Version 6. Makes an instance use another ObjectDefinition, saved or drafted. Its variant, its own
   * components and its field overrides go, so it looks as that definition does.
   */
  updateInstancePrefab(instanceId: string, prefab: string): ScenePlacementViewerState;
  /**
   * Version 6. Places a saved ObjectDefinition inside another saved one, relative to it. Every
   * instance of the outer definition gets it, named `<instance id>/<child id>`.
   */
  addObjectDefinitionChild(id: string, child: SceneCompositionPrefabChildSpec): ScenePlacementViewerState;
  /** Version 6. Moves a child of an ObjectDefinition relative to it, or gives it another variant (null for none). */
  updateObjectDefinitionChild(id: string, childId: string, changes: ScenePlacementObjectDefinitionChildChanges): ScenePlacementViewerState;
  /** Version 6. Takes a child out of an ObjectDefinition and out of every instance of it. */
  removeObjectDefinitionChild(id: string, childId: string): ScenePlacementViewerState;
  addInstance(
    fragment: string,
    instance: SceneCompositionFragmentInstanceSpec,
    spatial?: ScenePlacementSpatialAddition,
  ): ScenePlacementViewerState;
  /** Flat 2D import batch: validate atomically and rebuild derived state once. */
  addInstances(fragment: string, instances: readonly SceneCompositionFragmentInstanceSpec[]): ScenePlacementViewerState;
  removeInstance(instanceId: string): ScenePlacementViewerState;
  removeInstances(instanceIds: readonly string[]): ScenePlacementViewerState;
  duplicateInstances(
    instanceIds: readonly string[],
    offset?: ScenePlacementPoint,
  ): ScenePlacementViewerState;
  clearDraftPatch(): ScenePlacementViewerState;
  updateViewport(
    viewport: ScenePlacementViewport | ScenePlacementViewportOptions,
  ): ScenePlacementViewerState;
  exportPatch(): ScenePlacementPatch | undefined;
}

export function createScenePlacementViewer(
  options: CreateScenePlacementViewerOptions,
): ScenePlacementViewer {
  return new ScenePlacementViewerController(options);
}

export function createScenePlacementPatchStore(
  options: CreateScenePlacementPatchStoreOptions = {},
): ScenePlacementPatchStore {
  return new ScenePlacementPatchStoreController(options);
}

class ScenePlacementViewerController implements ScenePlacementViewer {
  private readonly history = new ScenePlacementHistory(
    () => this.captureDraft(),
    (snapshot) => this.restoreDraft(snapshot),
    (snapshot) => snapshot.signature,
  );

  historyState(): ScenePlacementHistoryState {
    return this.history.state();
  }

  retainsAssetReference(assetId: string, textureId?: number): boolean {
    if (!assetId.trim()) throw new Error("Asset id must not be empty.");
    if (textureId !== undefined && (!Number.isInteger(textureId) || textureId < 0 || textureId > 0xffffffff))
      throw new Error("Texture id must be a u32 integer.");
    const needle = JSON.stringify(assetId);
    // Match complete numeric property values, never unrelated dimensions or an ID prefix.
    const numeric = textureId === undefined ? undefined :
      new RegExp(`"(?:texture|textureId|normalTexture|normalTextureId|emissionTexture|specularTexture|roughnessTexture|asset)":${textureId}(?=[,}])`);
    const contains = (value: unknown) => {
      const serialized = JSON.stringify(value);
      return serialized !== undefined && (serialized.includes(needle) || numeric?.test(serialized) === true);
    };
    // The source, not the composition: definition drafts re-resolve the composition.
    return contains(this.sourceDocument ?? this.sourceCompositionSpec) || this.history.someSnapshot(contains);
  }

  beginEdit(label: string): void {
    this.assertNotValidating();
    this.history.begin(label);
  }

  commitEdit(): ScenePlacementViewerState {
    this.assertNotValidating();
    this.history.commit();
    this.pruneSelectionAndLocks();
    return this.state();
  }

  cancelEdit(): ScenePlacementViewerState {
    return this.restoreHistory(() => this.history.cancel());
  }

  undo(): ScenePlacementViewerState {
    return this.restoreHistory(() => this.history.undo());
  }

  redo(): ScenePlacementViewerState {
    return this.restoreHistory(() => this.history.redo());
  }

  private restoreHistory(restore: () => void): ScenePlacementViewerState {
    this.assertNotValidating();
    this.editingDraft = true;
    try {
      restore();
      return this.state();
    } finally {
      this.editingDraft = false;
      this.pruneSelectionAndLocks();
    }
  }

  private captureDraft() {
    return structuredClone({
      signature: JSON.stringify(this.exportPatch() ?? null),
      transforms: [...this.draftTransforms],
      components: [...this.draftComponents],
      instanceBindings: [...this.draftInstanceBehaviorBindings],
      definitionBindings: [...this.draftObjectDefinitionBehaviorBindings],
      renames: [...this.draftRenames],
      copySources: [...this.spatialCopySources],
      removed: [...this.draftRemovedInstanceIds],
      definitions: [...this.draftObjectDefinitions],
      definitionComponents: [...this.draftDefinitionComponents],
      definitionRenames: [...this.draftDefinitionRenames],
      definitionLibraries: [...this.draftDefinitionLibraries],
      removedDefinitions: [...this.draftRemovedDefinitionIds],
      clearedComponents: [...this.draftClearedComponents],
      componentOverrides: [...this.draftComponentOverrides],
      definitionVariants: [...this.draftDefinitionVariants],
      variantRenames: [...this.draftVariantRenames],
      instanceVariants: [...this.draftInstanceVariants],
      instancePrefabs: [...this.draftInstancePrefabs],
      definitionChildren: [...this.draftDefinitionChildren],
      added: this.draftAddedInstances,
      selected: [...this.selectedInstanceIds],
      hovered: this.hoveredInstanceId,
      spatial: this.spatial,
      lighting: this.lighting,
    });
  }

  private restoreDraft(
    snapshot: ReturnType<ScenePlacementViewerController["captureDraft"]>,
  ): void {
    const copy = structuredClone(snapshot);
    replaceDraftMap(this.draftTransforms, copy.transforms);
    replaceDraftMap(this.draftComponents, copy.components);
    replaceDraftMap(this.draftInstanceBehaviorBindings, copy.instanceBindings);
    replaceDraftMap(
      this.draftObjectDefinitionBehaviorBindings,
      copy.definitionBindings,
    );
    replaceDraftMap(this.draftRenames, copy.renames);
    replaceDraftMap(this.spatialCopySources, copy.copySources);
    replaceDraftMap(this.draftObjectDefinitions, copy.definitions);
    replaceDraftMap(this.draftDefinitionComponents, copy.definitionComponents);
    replaceDraftMap(this.draftDefinitionRenames, copy.definitionRenames);
    replaceDraftMap(this.draftDefinitionLibraries, copy.definitionLibraries);
    this.draftRemovedDefinitionIds.clear();
    for (const id of copy.removedDefinitions) this.draftRemovedDefinitionIds.add(id);
    this.draftClearedComponents.clear();
    for (const id of copy.clearedComponents) this.draftClearedComponents.add(id);
    replaceDraftMap(this.draftComponentOverrides, copy.componentOverrides);
    replaceDraftMap(this.draftDefinitionVariants, copy.definitionVariants);
    replaceDraftMap(this.draftVariantRenames, copy.variantRenames);
    replaceDraftMap(this.draftInstanceVariants, copy.instanceVariants);
    replaceDraftMap(this.draftInstancePrefabs, copy.instancePrefabs);
    replaceDraftMap(this.draftDefinitionChildren, copy.definitionChildren);
    this.syncComposition();
    this.draftRemovedInstanceIds.clear();
    for (const id of copy.removed) this.draftRemovedInstanceIds.add(id);
    this.draftAddedInstances.splice(
      0,
      this.draftAddedInstances.length,
      ...copy.added,
    );
    this.selectedInstanceIds = copy.selected;
    this.hoveredInstanceId = copy.hovered;
    this.spatial = copy.spatial;
    this.lighting = copy.lighting;
    this.pickBounds = this.createPickBounds(this.path);
    this.pruneSelectionAndLocks();
    this.runDraftValidation(this.state());
  }

  private readonly sourceDocument?: SceneAuthoringDocumentSpec;
  private readonly sourceSpatial?: DataSceneSpatialSpec;
  private spatial?: DataSceneSpatialSpec;
  private readonly sourceLighting?: LightingScene2D;
  private lighting?: LightingScene2D;
  private editingDraft = false;
  private validatingDraft = false;

  private assertNotValidating(): void {
    if (this.validatingDraft)
      throw new Error("Draft validation cannot reenter edits or history");
  }

  private runDraftValidation(state: ScenePlacementViewerState): void {
    if (!this.validateDraft) return;
    this.validatingDraft = true;
    try {
      this.validateDraft(state);
    } finally {
      this.validatingDraft = false;
    }
  }

  private edit(
    label: string,
    run: () => ScenePlacementViewerState,
  ): ScenePlacementViewerState {
    this.assertNotValidating();
    this.editingDraft = true;
    try {
      return this.history.edit(label, () => {
        let state = run();
        // An instance switched to a drafted definition follows edits of that definition too.
        if (this.draftInstancePrefabs.size > 0 && this.syncComposition()) {
          this.pickBounds = this.createPickBounds(this.path);
          state = this.state();
        }
        if (this.hiddenLayers.size) {
          this.pruneSelectionAndLocks();
          state = this.state();
        }
        const patch = this.exportPatch();
        if (this.sourceDocument?.spatial && patch)
          mergeScenePlacementPatch(this.sourceDocument, patch, { componentTemplates: this.componentTemplates });
        this.runDraftValidation(state);
        return this.validateDraft ? this.state() : state;
      });
    } finally {
      this.editingDraft = false;
      this.pruneSelectionAndLocks();
    }
  }

  updateSpatial(
    operations: readonly SceneSpatialPatchOperation[],
  ): ScenePlacementViewerState {
    return this.edit("Spatial Placement", () => {
      const state = this.state(), blocked = new Set(state.lockedInstanceIds);
      for (const instance of state.instances) {
        const layer = instance.visual?.kind === "sprite" ? instance.visual.layer ?? instance.transform.layer : instance.transform.layer;
        if (this.hiddenLayers.has(layer)) blocked.add(instance.instanceId);
      }
      if (
        operations.some(
          (operation) =>
            operation.kind !== "updateTerrainSurface" &&
            operation.kind !== "setCamera" &&
            operation.kind !== "setEnvironment" &&
            blocked.has(operation.id),
        )
      )
        throw new Error("Cannot edit a hidden or locked spatial instance");
      for (const op of operations)
        if (op.kind === "copyReference") {
          const source =
            [...this.draftRenames].find(
              ([, current]) => current === op.changes.sourceId,
            )?.[0] ??
            this.spatialCopySources.get(op.changes.sourceId) ??
            op.changes.sourceId;
          this.spatialCopySources.set(op.id, source);
        }
      this.spatial = applySceneSpatialPatch(this.spatial, {
        format: "ferrum2d.scene-spatial.patch",
        version: sceneSpatialPatchVersion(operations),
        operations,
      });
      return this.state();
    });
  }

  updateLighting(lighting: LightingScene2D | null): ScenePlacementViewerState {
    return this.edit("Scene Lighting", () => {
      if (this.spatial) throw new Error("Spatial scenes use spatial.environment.lighting");
      this.lighting = lighting === null ? undefined : resolveSceneLighting(lighting);
      return this.state();
    });
  }

  private assertSpatialReferenceEditable(id: string): void {
    if (this.sourceDocument)
      assertSceneSpatialMigrationAllowed(this.sourceDocument, id, false);
    if (!this.spatial || !sceneSpatialReferencesInstance(this.spatial, id))
      return;
    if (this.sourceDocument)
      assertSceneSpatialMigrationAllowed(this.sourceDocument, id);
    if (
      this.spatial?.actor?.instanceId === id ||
      this.spatial?.attachments?.[id] ||
      Object.values(this.spatial?.attachments ?? {}).some(
        (link) => link.parent === id,
      )
    )
      throw new Error(
        `spatial.${id}: agent-owned reference requires explicit reference migration`,
      );
  }

  private readonly componentTemplates?: import("./dataSceneRuntimeTarget.js").DataSceneRuntimeComponentTemplates;
  private readonly path: string;
  private readonly fragment: string;
  /** The authored composition as given; ObjectDefinition drafts are applied to a copy of it. */
  private readonly sourceCompositionSpec: SceneCompositionSpec;
  private readonly instantiateOptions: InstantiateSceneFragmentOptions;
  /** Resolved from sourceCompositionSpec with the ObjectDefinition drafts applied, keyed by current ids. */
  private composition: ResolvedSceneCompositionSpec;
  private sourceInstances: readonly ResolvedSceneCompositionInstance[];
  private appliedDefinitionDrafts = "";
  /** Resolved ids of source instances whose authored spec carries its own props.components. */
  private readonly sourceOwnedComponents = new Set<string>();
  /** Authored users of each source ObjectDefinition id, across every fragment. */
  private readonly sourceDefinitionUsers = new Map<string, SourceDefinitionUser[]>();
  private readonly instancesById = new Map<
    string,
    ResolvedSceneCompositionInstance
  >();
  private readonly placementsById = new Map<
    string,
    SceneCompositionInstancePlacement
  >();
  private readonly draftTransforms = new Map<string, ScenePlacementTransform>();
  private readonly draftComponents = new Map<
    string,
    SceneCompositionJsonValue
  >();
  private readonly draftInstanceBehaviorBindings = new Map<
    string,
    ScenePlacementBehaviorBindingPatch
  >();
  private readonly draftObjectDefinitionBehaviorBindings = new Map<
    string,
    ScenePlacementBehaviorBindingPatch
  >();
  private readonly spatialCopySources = new Map<string, string>();
  private readonly draftRenames = new Map<string, string>();
  private readonly draftRemovedInstanceIds = new Set<string>();
  private readonly draftObjectDefinitions = new Map<
    string,
    SceneCompositionPrefabSpec
  >();
  // ObjectDefinition drafts are keyed by the id in the source document, so a rename never moves them.
  private readonly draftDefinitionComponents = new Map<
    string,
    SceneCompositionJsonValue
  >();
  private readonly draftDefinitionRenames = new Map<string, string>();
  /** Where a source definition is kept after the draft: a prefab library path, or null for the scene file. */
  private readonly draftDefinitionLibraries = new Map<string, string | null>();
  private readonly draftRemovedDefinitionIds = new Set<string>();
  /** Source instances that gave up their own components to follow their definition. */
  private readonly draftClearedComponents = new Set<string>();
  /** The field overrides a source instance has after the draft; null when it gave them all up. */
  private readonly draftComponentOverrides = new Map<string, SceneCompositionProps | null>();
  /** The field overrides the source instances of the edited fragment were authored with. */
  private readonly sourceComponentOverrides = new Map<string, SceneCompositionProps>();
  /** Authored ids of the edited fragment's own instances: the ones a field override can be written to. */
  private readonly authoredInstanceIds = new Set<string>();
  /** The variants of a source definition after the draft, keyed by the ids they have now. */
  private readonly draftDefinitionVariants = new Map<string, Record<string, SceneCompositionPrefabVariantSpec>>();
  /** Per source definition, the source variant ids renamed in the draft and the ids they have now. */
  private readonly draftVariantRenames = new Map<string, Record<string, string>>();
  /** The variant a source instance of the edited fragment uses after the draft; null for the definition itself. */
  private readonly draftInstanceVariants = new Map<string, string | null>();
  /** The definition a source instance of the edited fragment uses after the draft, by the id it has now. */
  private readonly draftInstancePrefabs = new Map<string, string>();
  /** The children of a source definition after the draft, naming definitions and variants by their saved ids. */
  private readonly draftDefinitionChildren = new Map<string, SceneCompositionPrefabChildSpec[]>();
  private readonly draftAddedInstances: ScenePlacementDraftAddedInstance[] = [];
  private readonly instanceHandleRegistry?: SceneInstanceHandleRegistry;
  private readonly validateLiveHandles: boolean;
  private readonly validateDraft?: CreateScenePlacementViewerOptions["validateDraft"];
  private readonly behaviorProp?: string;
  private pickBounds: readonly ScenePlacementPickBounds[];
  private viewport: ScenePlacementViewport;
  private selectedInstanceIds: string[] = [];
  private readonly lockedKeys = new Set<string>();
  private hiddenLayers = new Set<number>();
  private lockedLayers = new Set<number>();
  private nextDraftKey = 0;
  private get selectedInstanceId(): string | undefined {
    return this.selectedInstanceIds[this.selectedInstanceIds.length - 1];
  }
  private hoveredInstanceId?: string;
  private pointerWorld?: ScenePlacementPoint;

  constructor(options: CreateScenePlacementViewerOptions) {
    const path = options.path ?? "scenePlacementViewer";
    this.componentTemplates = snapshotDataSceneComponentTemplates(options.document?.componentTemplates, options.componentTemplates, `${path}.componentTemplates`).templates;
    if (options.document)
      this.sourceDocument = structuredClone(
        options.document,
      ) as SceneAuthoringDocumentSpec;
    if (options.document?.spatial) {
      this.sourceSpatial = resolveDataSceneSpatialSpec(
        options.document.spatial,
        `${path}.spatial`,
      );
      this.spatial = structuredClone(this.sourceSpatial);
    }
    this.path = path;
    if (options.document?.lighting !== undefined) {
      if (this.spatial) throw new Error("Spatial scenes cannot contain flat lighting");
      this.sourceLighting = resolveSceneLighting(options.document.lighting);
      this.lighting = structuredClone(this.sourceLighting);
    }
    const composition = viewerComposition({ ...options, componentTemplates: this.componentTemplates }, path);
    this.sourceCompositionSpec = structuredClone(
      options.document?.sceneComposition ?? options.sceneComposition,
    ) as SceneCompositionSpec;
    this.instantiateOptions = {
      x: options.x, y: options.y, rotationRadians: options.rotationRadians, scale: options.scale, layer: options.layer,
      idPrefix: options.idPrefix, props: options.props, maxDepth: options.maxDepth,
    };
    this.composition = composition;
    this.fragment = options.fragment ?? composition.initialFragment;
    this.sourceInstances = [];
    this.loadPlacements();
    // An unnamed instance, or one behind nested includes, has no authored id to look its spec up by.
    // Resolve a marked copy instead: the mark rides each instance's own props to its resolved form.
    const probe = structuredClone(this.sourceCompositionSpec) as {
      fragments?: Record<string, { instances?: SceneCompositionFragmentInstanceSpec[] }>;
    };
    let marked = 0;
    const unnamedUsers: SourceDefinitionUser[] = [];
    for (const [fragmentId, fragment] of Object.entries(probe.fragments ?? {})) {
      for (const instance of fragment.instances ?? []) {
        const users = this.sourceDefinitionUsers.get(instance.prefab) ?? [];
        const ownsComponents = instance.props?.[DATA_SCENE_COMPONENTS_PROP] !== undefined;
        const overrides = instance.props?.[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
        if (fragmentId === this.fragment && instance.id !== undefined) {
          this.authoredInstanceIds.add(instance.id);
          if (isScenePlacementJsonObject(overrides)) this.sourceComponentOverrides.set(instance.id, structuredClone(overrides));
        }
        const user: SourceDefinitionUser = {
          fragment: fragmentId,
          ...(instance.id === undefined ? {} : { instanceId: instance.id }),
          ownsComponents,
          overridesComponents: overrides !== undefined,
        };
        users.push(user);
        this.sourceDefinitionUsers.set(instance.prefab, users);
        // A draft edit is keyed by resolved id, which an unnamed instance of the edited fragment only gets when resolved.
        const unnamed = instance.id === undefined && fragmentId === this.fragment;
        if (!ownsComponents && !unnamed) continue;
        instance.props = {
          ...instance.props,
          ...(ownsComponents ? { [OWNED_COMPONENTS_PROBE_PROP]: true } : {}),
          ...(unnamed ? { [UNNAMED_USER_PROBE_PROP]: unnamedUsers.push(user) - 1 } : {}),
        };
        marked += 1;
      }
    }
    if (marked > 0)
      for (const { instance } of instantiateSceneFragmentPlacements(this.resolveCompositionSpec(probe as SceneCompositionSpec), {
        ...this.instantiateOptions,
        fragment: this.fragment,
        path: `${this.path}.sceneComposition`,
      })) {
        if (instance.props[OWNED_COMPONENTS_PROBE_PROP] === true) this.sourceOwnedComponents.add(instance.id);
        const unnamed = instance.props[UNNAMED_USER_PROBE_PROP];
        if (typeof unnamed === "number" && unnamedUsers[unnamed]) unnamedUsers[unnamed].resolvedId = instance.id;
      }
    this.pickBounds = this.createPickBounds(path);
    this.instanceHandleRegistry = options.instanceHandleRegistry;
    this.validateLiveHandles = options.validateLiveHandles ?? false;
    this.validateDraft = options.validateDraft;
    this.behaviorProp = options.behaviorProp;
    this.viewport = scenePlacementViewport(
      options.viewport,
      `${path}.viewport`,
    );
    const selectedInstanceId = this.optionalKnownInstanceId(
      options.selectedInstanceId,
      `${path}.selectedInstanceId`,
    );
    this.selectedInstanceIds =
      selectedInstanceId === undefined ? [] : [selectedInstanceId];
    this.hoveredInstanceId = this.optionalKnownInstanceId(
      options.hoveredInstanceId,
      `${path}.hoveredInstanceId`,
    );
    if (options.pointerScreen !== undefined) {
      this.pointerWorld = screenToSceneWorld(
        this.viewport,
        options.pointerScreen,
      );
    }
  }

  private loadPlacements() {
    const placements = instantiateSceneFragmentPlacements(this.composition, {
      ...this.instantiateOptions,
      fragment: this.fragment,
      path: `${this.path}.sceneComposition`,
    });
    this.sourceInstances = placements.map((placement) => placement.instance);
    this.placementsById.clear();
    this.instancesById.clear();
    for (const placement of placements) {
      this.placementsById.set(placement.instance.id, placement.placement);
      this.instancesById.set(placement.instance.id, placement.instance);
    }
    return placements;
  }

  /** Re-resolves the source instances after an ObjectDefinition draft changed what they inherit. */
  private syncComposition(): boolean {
    // A drafted definition an instance now uses resolves with the saved ones; edits of it count too.
    const usedDrafts = [...new Set(this.draftInstancePrefabs.values())]
      .filter((id) => this.draftObjectDefinitions.has(id))
      .map((id) => [id, this.draftObjectDefinitions.get(id) as SceneCompositionPrefabSpec] as const);
    const drafts = JSON.stringify([
      [...this.draftInstancePrefabs],
      usedDrafts,
      [...this.draftDefinitionComponents],
      [...this.draftDefinitionRenames],
      [...this.draftClearedComponents],
      [...this.draftDefinitionLibraries],
      [...this.draftComponentOverrides],
      [...this.draftDefinitionVariants],
      [...this.draftVariantRenames],
      [...this.draftInstanceVariants],
      [...this.draftDefinitionChildren],
    ]);
    if (drafts === this.appliedDefinitionDrafts) return false;
    const spec = structuredClone(this.sourceCompositionSpec) as {
      prefabLibraries?: string[];
      prefabs: Record<string, SceneCompositionPrefabSpec>;
      fragments?: Record<string, { instances?: SceneCompositionFragmentInstanceSpec[] }>;
    };
    for (const [id, library] of this.draftDefinitionLibraries) {
      const { library: _library, ...definition } = spec.prefabs[id];
      spec.prefabs[id] = library === null ? definition : { ...definition, library };
      if (library !== null && !spec.prefabLibraries?.includes(library))
        spec.prefabLibraries = [...(spec.prefabLibraries ?? []), library];
    }
    for (const [id, components] of this.draftDefinitionComponents)
      spec.prefabs[id] = {
        ...spec.prefabs[id],
        props: { ...spec.prefabs[id]?.props, [DATA_SCENE_COMPONENTS_PROP]: components },
      };
    if (this.draftClearedComponents.size > 0)
      for (const instance of spec.fragments?.[this.fragment]?.instances ?? [])
        if (instance.id !== undefined && this.draftClearedComponents.has(instance.id) && instance.props) {
          const props = { ...instance.props };
          delete props[DATA_SCENE_COMPONENTS_PROP];
          instance.props = props;
        }
    if (this.draftComponentOverrides.size > 0)
      for (const instance of spec.fragments?.[this.fragment]?.instances ?? []) {
        if (instance.id === undefined || !this.draftComponentOverrides.has(instance.id)) continue;
        const overrides = this.draftComponentOverrides.get(instance.id) as SceneCompositionProps | null;
        const props: Record<string, SceneCompositionJsonValue> = { ...instance.props };
        if (overrides === null) delete props[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
        else props[DATA_SCENE_COMPONENT_OVERRIDES_PROP] = overrides;
        instance.props = props;
      }
    for (const [id, variants] of this.draftDefinitionVariants) {
      const { variants: _variants, ...definition } = spec.prefabs[id];
      spec.prefabs[id] = Object.keys(variants).length === 0 ? definition : { ...definition, variants };
    }
    for (const [id, children] of this.draftDefinitionChildren) {
      const { children: _children, ...definition } = spec.prefabs[id];
      spec.prefabs[id] = children.length === 0 ? definition : { ...definition, children: structuredClone(children) };
    }
    if (this.draftVariantRenames.size > 0) {
      for (const fragment of Object.values(spec.fragments ?? {}))
        for (const instance of fragment.instances ?? []) {
          const renamed = instance.variant === undefined ? undefined : this.draftVariantRenames.get(instance.prefab)?.[instance.variant];
          if (renamed !== undefined) instance.variant = renamed;
        }
      for (const definition of Object.values(spec.prefabs))
        definition.children?.forEach((child, index, children) => {
          const renamed = child.variant === undefined ? undefined : this.draftVariantRenames.get(child.prefab)?.[child.variant];
          if (renamed !== undefined) (children as SceneCompositionPrefabChildSpec[])[index] = { ...child, variant: renamed };
        });
    }
    if (this.draftInstanceVariants.size > 0)
      for (const instance of spec.fragments?.[this.fragment]?.instances ?? []) {
        if (instance.id === undefined || !this.draftInstanceVariants.has(instance.id)) continue;
        const variant = this.draftInstanceVariants.get(instance.id) as string | null;
        if (variant === null) delete instance.variant;
        else instance.variant = variant;
      }
    if (this.draftDefinitionRenames.size > 0) {
      spec.prefabs = Object.fromEntries(Object.entries(spec.prefabs)
        .map(([id, definition]) => [this.draftDefinitionRenames.get(id) ?? id, definition]));
      for (const fragment of Object.values(spec.fragments ?? {}))
        for (const instance of fragment.instances ?? [])
          instance.prefab = this.draftDefinitionRenames.get(instance.prefab) ?? instance.prefab;
      for (const definition of Object.values(spec.prefabs))
        if (definition.children?.some((child) => this.draftDefinitionRenames.has(child.prefab)))
          definition.children = definition.children.map((child) => ({ ...child, prefab: this.draftDefinitionRenames.get(child.prefab) ?? child.prefab }));
    }
    // Instances switched to another definition name it by the id it has now, so this comes after the renames.
    if (this.draftInstancePrefabs.size > 0) {
      for (const [id, draft] of usedDrafts) {
        const { library: _library, ...definition } = draft;
        spec.prefabs[id] = structuredClone(definition);
      }
      for (const instance of spec.fragments?.[this.fragment]?.instances ?? [])
        if (instance.id !== undefined && this.draftInstancePrefabs.has(instance.id))
          instance.prefab = this.draftInstancePrefabs.get(instance.id) as string;
    }
    this.composition = this.resolveCompositionSpec(spec as SceneCompositionSpec);
    this.loadPlacements();
    this.appliedDefinitionDrafts = drafts;
    return true;
  }

  /** The libraries the saved scene would list: the composition's, and one only a drafted definition names. */
  private prefabLibraryList(): { prefabLibraries?: string[] } {
    const list = [...(this.composition.prefabLibraries ?? [])];
    for (const definition of this.draftObjectDefinitions.values())
      if (definition.library !== undefined && !list.includes(definition.library)) list.push(definition.library);
    return list.length > 0 ? { prefabLibraries: list } : {};
  }

  /** Resolves an edited copy of the source composition the way the constructor resolved the source. */
  private resolveCompositionSpec(spec: SceneCompositionSpec): ResolvedSceneCompositionSpec {
    return this.sourceDocument
      ? resolveSceneAuthoringDocument(
          { ...this.sourceDocument, sceneComposition: spec },
          { path: `${this.path}.document`, componentTemplates: this.componentTemplates },
        ).sceneComposition
      : resolveSceneCompositionSpec(spec, { path: `${this.path}.sceneComposition` });
  }

  /** The id a source ObjectDefinition had before any draft rename. */
  private sourceDefinitionId(id: string): string {
    for (const [sourceId, next] of this.draftDefinitionRenames)
      if (next === id) return sourceId;
    return id;
  }

  private isSourceDefinition(id: string): boolean {
    // A drafted definition an instance uses is in the composition too, but it is not saved yet.
    return Object.prototype.hasOwnProperty.call(this.composition.prefabs, id) &&
      !this.draftObjectDefinitions.has(id) &&
      !this.draftRemovedDefinitionIds.has(this.sourceDefinitionId(id));
  }

  /**
   * Source ids stay reserved until save, even after a draft rename or removal. Reads through the
   * prototype like the patch merge does, so a name such as "constructor" is refused here too.
   */
  private definitionIdTaken(id: string): boolean {
    return (this.sourceCompositionSpec.prefabs as Record<string, unknown>)[id] !== undefined ||
      (this.composition.prefabs as Record<string, unknown>)[id] !== undefined ||
      this.draftObjectDefinitions.has(id);
  }

  /** Current ids of the fragment instances that name a definition; unnamed ones are counted by position. */
  private definitionUsers(id: string): string[] {
    const users: string[] = [];
    if (!this.draftObjectDefinitions.has(id))
      for (const user of this.sourceDefinitionUsers.get(this.sourceDefinitionId(id)) ?? []) {
        if (user.instanceId === undefined) { users.push(`${user.fragment}#`); continue; }
        if (user.fragment !== this.fragment) { users.push(user.instanceId); continue; }
        if (this.draftInstancePrefabs.has(user.instanceId)) continue;
        if (!this.draftRemovedInstanceIds.has(user.instanceId)) users.push(this.currentInstanceId(user.instanceId));
      }
    for (const ref of this.switchedInstanceRefs(id)) users.push(this.refId(ref));
    for (const draft of this.draftAddedInstances)
      if (draft.instance.prefab === id) users.push(String(draft.instance.id));
    return users;
  }

  /** Source instances of the edited fragment switched to definition `id` in the draft, and not removed. */
  private switchedInstanceRefs(id: string): ScenePlacementInstanceRef[] {
    const refs: ScenePlacementInstanceRef[] = [];
    for (const [instanceId, prefab] of this.draftInstancePrefabs) {
      if (prefab !== id || this.draftRemovedInstanceIds.has(instanceId)) continue;
      const ref = this.instanceRefForId(this.currentInstanceId(instanceId));
      if (ref !== undefined) refs.push(ref);
    }
    return refs;
  }

  /**
   * How many of definitionUsers(id) carry their own components. Instances of the edited fragment
   * count with the draft applied; the rest of the document counts as saved.
   */
  private definitionOwnComponentsCount(id: string): number {
    let count = 0;
    if (!this.draftObjectDefinitions.has(id))
      for (const user of this.sourceDefinitionUsers.get(this.sourceDefinitionId(id)) ?? []) {
        const draftId = user.fragment === this.fragment ? (user.instanceId ?? user.resolvedId) : undefined;
        if (draftId === undefined) { if (user.ownsComponents) count += 1; continue; }
        if (this.draftInstancePrefabs.has(draftId)) continue;
        // definitionUsers keeps an unnamed instance listed after a draft removal, so it counts as saved.
        if (this.draftRemovedInstanceIds.has(draftId)) { if (user.instanceId === undefined && user.ownsComponents) count += 1; continue; }
        if (this.draftComponents.has(draftId) || (user.ownsComponents && !this.draftClearedComponents.has(draftId))) count += 1;
      }
    for (const ref of this.switchedInstanceRefs(id)) if (this.refOwnsComponents(ref)) count += 1;
    for (const draft of this.draftAddedInstances)
      if (draft.instance.prefab === id && draft.instance.props?.[DATA_SCENE_COMPONENTS_PROP] !== undefined) count += 1;
    return count;
  }

  /** How many of definitionUsers(id) follow the definition except for some fields of their own. */
  private definitionOverriddenComponentsCount(id: string): number {
    let count = 0;
    if (!this.draftObjectDefinitions.has(id))
      for (const user of this.sourceDefinitionUsers.get(this.sourceDefinitionId(id)) ?? []) {
        const draftId = user.fragment === this.fragment ? user.instanceId : undefined;
        if (draftId === undefined) { if (user.overridesComponents) count += 1; continue; }
        if (this.draftRemovedInstanceIds.has(draftId) || this.draftComponents.has(draftId)) continue;
        if (this.draftInstancePrefabs.has(draftId)) continue;
        const drafted = this.draftComponentOverrides.get(draftId);
        if (drafted === undefined ? user.overridesComponents : drafted !== null) count += 1;
      }
    for (const ref of this.switchedInstanceRefs(id)) if (this.refComponentOverrides(ref) !== undefined) count += 1;
    for (const draft of this.draftAddedInstances)
      if (draft.instance.prefab === id && draft.instance.props?.[DATA_SCENE_COMPONENT_OVERRIDES_PROP] !== undefined) count += 1;
    return count;
  }

  /** The field overrides an instance has now, with the draft applied. */
  private refComponentOverrides(ref: ScenePlacementInstanceRef): SceneCompositionProps | undefined {
    if (ref.kind === "added") {
      const overrides = ref.draft.instance.props?.[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
      return isScenePlacementJsonObject(overrides) ? overrides : undefined;
    }
    return this.refOwnsComponents(ref) ? undefined : ref.instance.componentOverrides;
  }

  /**
   * The components an instance would have without anything of its own: what a field override is
   * measured against. Undefined when it cannot take field overrides: it carries its own whole set,
   * inherits none or a shared template, or is not an authored instance of the edited fragment.
   */
  private overridableComponents(ref: ScenePlacementInstanceRef): SceneCompositionProps | undefined {
    let inherited: SceneCompositionJsonValue | undefined;
    if (ref.kind === "added") {
      const { [DATA_SCENE_COMPONENTS_PROP]: own, [DATA_SCENE_COMPONENT_OVERRIDES_PROP]: _overrides, ...rest } = ref.draft.instance.props ?? {};
      if (own !== undefined) return undefined;
      inherited = resolveDraftAddedInstance(
        (prefabId) => this.prefabForId(prefabId),
        { ...ref.draft.instance, props: rest },
        "scenePlacementViewer.addedInstances",
      ).props[DATA_SCENE_COMPONENTS_PROP];
    } else {
      if (this.refOwnsComponents(ref) || !this.authoredInstanceIds.has(ref.instance.id)) return undefined;
      const placement = this.placementsById.get(ref.instance.id);
      if (placement !== undefined && !isFlatPlacement(ref.instance, placement)) return undefined;
      inherited = ref.instance.inheritedComponents ?? ref.instance.props[DATA_SCENE_COMPONENTS_PROP];
    }
    return isScenePlacementJsonObject(inherited) && inherited.template === undefined ? inherited : undefined;
  }

  /** Stores the overrides a source instance should end up with; an empty set means it follows in full. */
  private setComponentOverridesDraft(instanceId: string, overrides: SceneCompositionProps | undefined): void {
    const next = overrides === undefined || Object.keys(overrides).length === 0 ? null : overrides;
    const source = this.sourceComponentOverrides.get(instanceId) ?? null;
    // An instance that gave up its own whole set had no overrides to go back to.
    const saved = this.draftClearedComponents.has(instanceId) ? null : source;
    if (sameSceneCompositionJsonValue(next, saved)) this.draftComponentOverrides.delete(instanceId);
    else this.draftComponentOverrides.set(instanceId, next);
    this.syncComposition();
  }

  private refOwnsComponents(ref: ScenePlacementInstanceRef): boolean {
    if (ref.kind === "added") return ref.draft.instance.props?.[DATA_SCENE_COMPONENTS_PROP] !== undefined;
    return this.draftComponents.has(ref.instance.id) ||
      (this.sourceOwnedComponents.has(ref.instance.id) && !this.draftClearedComponents.has(ref.instance.id));
  }

  state(): ScenePlacementViewerState {
    const refs = this.visibleInstanceRefs();
    // An added instance's prefab children follow it, read-only, as a saved instance's do.
    const instances = refs.flatMap((ref) => [
      this.viewerInstance(ref),
      ...(ref.kind === "added" ? this.addedChildViewerInstances(ref) : []),
    ]);
    const selected =
      this.selectedInstanceId === undefined
        ? undefined
        : instances.find(
            (instance) => instance.instanceId === this.selectedInstanceId,
          );
    const draftPatch = this.exportPatch();
    return {
      fragment: this.fragment,
      ...(this.spatial ? { spatial: structuredClone(this.spatial) } : {}),
      ...(this.lighting ? { lighting: structuredClone(this.lighting) } : {}),
      viewport: { ...this.viewport },
      objectDefinitions: this.objectDefinitions(),
      ...this.prefabLibraryList(),
      instances,
      selectedInstanceIds: [...this.selectedInstanceIds],
      lockedInstanceIds: refs
        .filter((ref) => this.isRefLocked(ref))
        .map((ref) => this.refId(ref)),
      individuallyLockedInstanceIds: refs.filter(ref => this.lockedKeys.has(this.refKey(ref))).map(ref => this.refId(ref)),
      layerEditing: { hiddenLayers: [...this.hiddenLayers], lockedLayers: [...this.lockedLayers] },
      ...(this.selectedInstanceId === undefined
        ? {}
        : { selectedInstanceId: this.selectedInstanceId }),
      ...(this.hoveredInstanceId === undefined
        ? {}
        : { hoveredInstanceId: this.hoveredInstanceId }),
      ...(this.pointerWorld === undefined
        ? {}
        : { pointerWorld: { ...this.pointerWorld } }),
      ...(selected === undefined ? {} : { selected }),
      ...(draftPatch === undefined ? {} : { draftPatch }),
    };
  }

  selectInstance(instanceId?: string): ScenePlacementViewerState {
    return this.selectInstances(instanceId === undefined ? [] : [instanceId]);
  }

  selectInstances(instanceIds: readonly string[]): ScenePlacementViewerState {
    const unique = [...new Set(instanceIds.map((id) => this.selectableInstanceId(id)))];
    const refs = this.checkedRefs(unique, "scenePlacementViewer.selectInstances", false);
    this.selectedInstanceIds = refs.filter(ref => !this.hiddenLayers.has(this.renderLayer(ref))).map(ref => this.refId(ref));
    return this.state();
  }

  setInstancesLocked(
    instanceIds: readonly string[],
    locked: boolean,
  ): ScenePlacementViewerState {
    if (this.historyState().transactionLabel !== undefined)
      throw new Error("Finish the current edit before changing locks.");
    const refs = this.checkedRefs(
      [...new Set(instanceIds)],
      "scenePlacementViewer.setInstancesLocked",
      false,
    );
    for (const ref of refs) {
      if (locked) this.lockedKeys.add(this.refKey(ref));
      else this.lockedKeys.delete(this.refKey(ref));
    }
    if (
      this.hoveredInstanceId &&
      refs.some((ref) => this.refId(ref) === this.hoveredInstanceId)
    )
      this.hoveredInstanceId = undefined;
    return this.state();
  }

  setLayerEditing(options: { hiddenLayers: readonly number[]; lockedLayers: readonly number[] }): ScenePlacementViewerState {
    this.assertNotValidating();
    if (this.historyState().transactionLabel !== undefined) throw new Error("Finish the current edit before changing layers.");
    const checked = (values: readonly number[]) => {
      if (values.length > 1024 || values.some(v => !Number.isInteger(v) || v < -2147483648 || v > 2147482647))
        throw new Error("Render layers must be bounded integers (maximum 1024).");
      return new Set(values);
    };
    const hidden = checked(options.hiddenLayers), locked = checked(options.lockedLayers);
    this.hiddenLayers = hidden; this.lockedLayers = locked;
    this.pruneSelectionAndLocks();
    this.hoveredInstanceId = undefined;
    return this.state();
  }

  updateInstanceRenderLayers(updates: readonly { instanceId: string; layer?: number; sortOrder?: number; depthSort?: "layer" | "hd2d" }[]): ScenePlacementViewerState {
    return this.edit("Render Layers", () => {
      const refs = this.checkedRefs(updates.map(update => update.instanceId), "scenePlacementViewer.updateInstanceRenderLayers");
      if (updates.some(update => update.layer !== undefined && (!Number.isInteger(update.layer) || update.layer < -2147483648 || update.layer > 2147482647)))
        throw new Error("Render layer must be an integer in [-2147483648, 2147482647].");
      if (updates.some(update => update.layer !== undefined && (this.hiddenLayers.has(update.layer) || this.lockedLayers.has(update.layer))))
        throw new Error("The target layer is hidden or locked.");
      if (updates.some(update => (update.sortOrder !== undefined && !Number.isFinite(Math.fround(update.sortOrder))) || (update.depthSort !== undefined && !["layer", "hd2d"].includes(update.depthSort))))
        throw new Error("Invalid sprite sorting settings.");
      refs.forEach((ref, index) => {
        const update = updates[index];
        if ((update.sortOrder !== undefined || update.depthSort !== undefined) && this.viewerInstance(ref).visual?.kind !== "sprite")
          throw new Error("Sorting settings require a sprite.");
        const resolved = this.resolvedInstanceForRef(ref);
        if (templateOwnership(resolved.props).componentTemplate !== undefined && (update.sortOrder !== undefined || update.depthSort !== undefined))
          throw new Error("Shared template sorting is read-only; edit componentTemplates with an agent.");
        const raw = resolved.props[DATA_SCENE_COMPONENTS_PROP];
        if (raw && typeof raw === "object" && !Array.isArray(raw)) {
          const components = structuredClone(raw) as Record<string, SceneCompositionJsonValue>, key = components.visual ? "visual" : "sprite";
          const visual = components[key] as Record<string, SceneCompositionJsonValue> | undefined;
          if (visual && typeof visual === "object" && !Array.isArray(visual) && (visual.layer !== undefined || update.sortOrder !== undefined || update.depthSort !== undefined)) {
            if (visual.layer !== undefined && update.layer !== undefined) visual.layer = update.layer;
            if (update.sortOrder !== undefined) visual.sortOrder = update.sortOrder;
            if (update.depthSort !== undefined) visual.depthSort = update.depthSort;
            this.applyComponentsDraft(ref, components);
          }
        }
        if (update.layer !== undefined) this.applyTransformDraft(ref, { layer: update.layer });
      });
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    });
  }

  selectInstanceAtScreen(
    point: ScenePlacementPoint,
  ): ScenePlacementViewerState {
    this.pointerWorld = screenToSceneWorld(this.viewport, point);
    const id = this.pickInstanceIdAtWorld(this.pointerWorld);
    this.selectedInstanceIds = id === undefined ? [] : [this.selectableInstanceId(id)];
    return this.state();
  }

  hoverInstance(instanceId?: string): ScenePlacementViewerState {
    this.hoveredInstanceId = this.optionalKnownInstanceId(
      instanceId,
      "scenePlacementViewer.hoveredInstanceId",
    );
    return this.state();
  }

  hoverInstanceAtScreen(
    point?: ScenePlacementPoint,
  ): ScenePlacementViewerState {
    if (point === undefined) {
      this.pointerWorld = undefined;
      this.hoveredInstanceId = undefined;
      return this.state();
    }
    this.pointerWorld = screenToSceneWorld(this.viewport, point);
    this.hoveredInstanceId = this.pickInstanceIdAtWorld(this.pointerWorld);
    return this.state();
  }

  pointerAtScreen(point?: ScenePlacementPoint): ScenePlacementViewerState {
    this.pointerWorld =
      point === undefined
        ? undefined
        : screenToSceneWorld(this.viewport, point);
    return this.state();
  }

  pickInstanceAtScreen(
    point: ScenePlacementPoint,
  ): ScenePlacementViewerInstance | undefined {
    const instanceId = this.pickInstanceIdAtWorld(
      screenToSceneWorld(this.viewport, point),
    );
    const ref =
      instanceId === undefined ? undefined : this.instanceRefForId(instanceId);
    return ref === undefined ? undefined : this.viewerInstance(ref);
  }

  updateInstanceTransform(
    instanceId: string,
    transform: Partial<ScenePlacementTransform>,
  ): ScenePlacementViewerState {
    return this.updateInstanceTransforms([{ instanceId, transform }]);
  }

  updateInstanceTransforms(
    updates: readonly {
      instanceId: string;
      transform: Partial<ScenePlacementTransform>;
    }[],
  ): ScenePlacementViewerState {
    return this.edit("Transform", () => {
      const refs = this.checkedRefs(
        updates.map((update) => update.instanceId),
        "scenePlacementViewer.updateInstanceTransform",
      );
      const patches = updates.map((update) =>
        validatedTransformPatch(
          update.transform,
          "scenePlacementViewer.updateInstanceTransform.transform",
        ),
      );
      refs.forEach((ref, index) =>
        this.applyTransformDraft(ref, patches[index]),
      );
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    });
  }

  private applyTransformDraft(
    ref: ScenePlacementInstanceRef,
    patch: Partial<ScenePlacementTransform>,
  ): void {
    const instance = this.resolvedInstanceForRef(ref);
    if (patch.layer !== undefined && templateOwnership(instance.props).componentTemplate !== undefined) {
      const visual = this.inlineComponentsForInstance(instance, this.path)?.visual;
      if (visual?.kind === "sprite" && visual.layer !== undefined && patch.layer !== visual.layer)
        throw new Error("Shared template visual.layer is read-only; edit componentTemplates with an agent.");
    }
    if (ref.kind === "added") {
      ref.draft.instance = {
        ...ref.draft.instance,
        ...patch,
      };
    } else {
      const base = sourceTransform(ref.instance);
      const previous = this.draftTransforms.get(ref.instance.id) ?? base;
      const next = { ...previous, ...patch };
      if (sameTransform(base, next)) {
        this.draftTransforms.delete(ref.instance.id);
      } else {
        this.draftTransforms.set(ref.instance.id, next);
      }
    }
  }

  updateInstanceComponents(
    instanceId: string,
    components: SceneCompositionJsonValue,
  ): ScenePlacementViewerState {
    return this.edit("Components", () => {
      const ref = this.knownInstanceRef(
        instanceId,
        "scenePlacementViewer.updateInstanceComponents.instanceId",
      );
      this.assertUnlocked(ref);
      this.applyComponentsDraft(ref, components);
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    });
  }

  /** The caller validates the target and rebuilds derived bounds once per edit. */
  private applyComponentsDraft(
    ref: ScenePlacementInstanceRef,
    components: SceneCompositionJsonValue,
  ): void {
    const path = "scenePlacementViewer.updateInstanceComponents.components";
    const inherited = this.overridableComponents(ref);
    if (inherited !== undefined) {
      // It follows its definition: keep only the fields that differ, so the rest goes on following.
      if (templateOwnership(this.resolvedInstanceForRef(ref).props).componentTemplate !== undefined)
        throw new Error("Shared component template is read-only; edit the authored componentTemplates catalog with an agent.");
      const overrides = diffDataSceneComponents(
        inherited,
        validatedComponentsPatch(components, path) as SceneCompositionProps,
      );
      if (ref.kind === "added") {
        const props: Record<string, SceneCompositionJsonValue> = { ...ref.draft.instance.props };
        if (Object.keys(overrides).length === 0) delete props[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
        else props[DATA_SCENE_COMPONENT_OVERRIDES_PROP] = overrides;
        const next = { ...ref.draft.instance, props };
        if (Object.keys(props).length === 0) delete (next as { props?: unknown }).props;
        ref.draft.instance = next;
      } else {
        this.setComponentOverridesDraft(ref.instance.id, overrides);
      }
      return;
    }
    if (ref.kind === "source" && this.draftClearedComponents.has(ref.instance.id)) {
      // Writing the values it already follows changes nothing; it keeps following its definition.
      const following = this.resolvedInstanceForRef(ref).props[DATA_SCENE_COMPONENTS_PROP];
      if (sameSceneCompositionJsonValue(following, validatedComponentsPatch(components, path))) return;
      // Its own authored components are back in the source; the draft below replaces them.
      this.draftClearedComponents.delete(ref.instance.id);
      this.syncComposition();
      ref = { kind: "source", instance: this.instancesById.get(ref.instance.id) as ResolvedSceneCompositionInstance };
    }
    const instance = this.resolvedInstanceForRef(ref);
    // Before validating: a template-owned instance answers every edit, valid or not, with read-only.
    if (templateOwnership(instance.props).componentTemplate !== undefined)
      throw new Error("Shared component template is read-only; edit the authored componentTemplates catalog with an agent.");
    const patch = validatedComponentsPatch(components, path);
    if (ref.kind === "added") {
      ref.draft.instance = {
        ...ref.draft.instance,
        props: {
          ...(ref.draft.instance.props ?? {}),
          [DATA_SCENE_COMPONENTS_PROP]: patch,
        },
      };
    } else if (
      sameSceneCompositionJsonValue(
        ref.instance.props[DATA_SCENE_COMPONENTS_PROP],
        patch,
      )
    ) {
      this.assertFlatInstancePatch(
        ref.instance,
        "scenePlacementViewer.updateInstanceComponents.instanceId",
      );
      this.draftComponents.delete(ref.instance.id);
    } else {
      this.assertFlatInstancePatch(
        ref.instance,
        "scenePlacementViewer.updateInstanceComponents.instanceId",
      );
      this.draftComponents.set(ref.instance.id, patch);
    }
  }

  updateBehaviorBinding(
    target: ScenePlacementBehaviorBindingTarget,
    behaviorRecipes: ScenePlacementBehaviorBindingPatch,
  ): ScenePlacementViewerState {
    return this.edit("Behavior Binding", () =>
      this.updateBehaviorBindingDraft(target, behaviorRecipes),
    );
  }

  private updateBehaviorBindingDraft(
    target: ScenePlacementBehaviorBindingTarget,
    behaviorRecipes: ScenePlacementBehaviorBindingPatch,
  ): ScenePlacementViewerState {
    const patch = validatedBehaviorBindingPatch(
      behaviorRecipes,
      "scenePlacementViewer.updateBehaviorBinding.behaviorRecipes",
    );
    const behaviorProp = this.behaviorBindingProp();
    if (target.kind === "instance") {
      const ref = this.knownInstanceRef(
        target.instanceId,
        "scenePlacementViewer.updateBehaviorBinding.target.instanceId",
      );
      this.assertUnlocked(ref);
      if (ref.kind === "added") {
        ref.draft.instance = instanceWithBehaviorBinding(
          ref.draft.instance,
          patch,
          behaviorProp,
        );
      } else if (
        sameBehaviorBindingPatch(ref.instance.props[behaviorProp], patch)
      ) {
        this.assertFlatInstancePatch(
          ref.instance,
          "scenePlacementViewer.updateBehaviorBinding.target.instanceId",
        );
        this.draftInstanceBehaviorBindings.delete(ref.instance.id);
      } else {
        this.assertFlatInstancePatch(
          ref.instance,
          "scenePlacementViewer.updateBehaviorBinding.target.instanceId",
        );
        this.draftInstanceBehaviorBindings.set(ref.instance.id, patch);
      }
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    }

    const id = requiredPlacementInstanceId(
      target.id,
      "scenePlacementViewer.updateBehaviorBinding.target.id",
    );
    const draftDefinition = this.draftObjectDefinitions.get(id);
    if (draftDefinition !== undefined) {
      this.draftObjectDefinitions.set(
        id,
        objectDefinitionWithBehaviorBinding(
          draftDefinition,
          patch,
          behaviorProp,
        ),
      );
      return this.state();
    }
    if (!this.isSourceDefinition(id)) {
      throw gameplayAuthoringDiagnosticError(
        "scenePlacementViewer.updateBehaviorBinding.target.id",
        `references unknown object definition '${id}'`,
      );
    }
    const prefab = this.composition.prefabs[id];
    const sourceId = this.sourceDefinitionId(id);
    if (sameBehaviorBindingPatch(prefab.props[behaviorProp], patch)) {
      this.draftObjectDefinitionBehaviorBindings.delete(sourceId);
    } else {
      this.draftObjectDefinitionBehaviorBindings.set(sourceId, patch);
    }
    this.pickBounds = this.createPickBounds(this.path);
    return this.state();
  }

  renameInstance(
    instanceId: string,
    nextInstanceId: string,
  ): ScenePlacementViewerState {
    return this.edit("Rename", () =>
      this.renameInstanceDraft(instanceId, nextInstanceId),
    );
  }

  private renameInstanceDraft(
    instanceId: string,
    nextInstanceId: string,
  ): ScenePlacementViewerState {
    this.assertSpatialReferenceEditable(instanceId);
    const ref = this.knownInstanceRef(
      instanceId,
      "scenePlacementViewer.renameInstance.instanceId",
    );
    this.assertUnlocked(ref);
    const next = requiredPlacementInstanceId(
      nextInstanceId,
      "scenePlacementViewer.renameInstance.nextInstanceId",
    );
    if (next !== instanceId) assertNoPrefabChildSeparator(next, "scenePlacementViewer.renameInstance.nextInstanceId");
    if (
      this.instanceRefForId(next, ref) !== undefined ||
      (next !== (ref.kind === "source" ? ref.instance.id : instanceId) &&
        this.instancesById.has(next))
    ) {
      throw gameplayAuthoringDiagnosticError(
        "scenePlacementViewer.renameInstance.nextInstanceId",
        `scene instance '${next}' already exists`,
      );
    }
    if (next !== instanceId && this.spatial) {
      for (const target of ["billboard", "model"] as const) {
        const map =
          target === "billboard"
            ? this.spatial.billboards
            : this.spatial.models;
        if (map && Object.prototype.hasOwnProperty.call(map, instanceId))
          this.spatial = applySceneSpatialPatch(this.spatial, {
            format: "ferrum2d.scene-spatial.patch",
            version: 3,
            operations: [
              {
                kind: "renameReference",
                id: instanceId,
                changes: { target, nextId: next },
              },
            ],
          });
      }
    }
    if (ref.kind === "added") {
      const origin = this.spatialCopySources.get(instanceId);
      this.spatialCopySources.delete(instanceId);
      if (origin) this.spatialCopySources.set(next, origin);

      ref.draft.instance = {
        ...ref.draft.instance,
        id: next,
      };
    } else if (next === ref.instance.id) {
      this.assertFlatInstancePatch(
        ref.instance,
        "scenePlacementViewer.renameInstance.instanceId",
      );
      this.draftRenames.delete(ref.instance.id);
    } else {
      this.assertFlatInstancePatch(
        ref.instance,
        "scenePlacementViewer.renameInstance.instanceId",
      );
      this.draftRenames.set(ref.instance.id, next);
    }
    this.retargetSelectedAndHovered(instanceId, next);
    this.pickBounds = this.createPickBounds(this.path);
    return this.state();
  }

  addInstance(
    fragment: string,
    instance: SceneCompositionFragmentInstanceSpec,
    spatial?: ScenePlacementSpatialAddition,
  ): ScenePlacementViewerState {
    return this.edit("Add Instance", () => {
      const state = this.addInstanceDraft(fragment, instance);
      if (spatial) {
        if (spatial.kind !== "addBillboard" && spatial.kind !== "addModel")
          throw new Error(
            "Instance placement requires an addBillboard or addModel reference",
          );
        this.spatial = applySceneSpatialPatch(this.spatial, {
          format: "ferrum2d.scene-spatial.patch",
          version: 2,
          operations: [{ ...spatial, id: state.selectedInstanceId! }],
        });
      }
      return this.state();
    });
  }

  private addInstanceDraft(
    fragment: string,
    instance: SceneCompositionFragmentInstanceSpec,
  ): ScenePlacementViewerState {
    this.appendInstanceDraft(fragment, instance);
    this.pickBounds = this.createPickBounds(this.path);
    return this.state();
  }

  addInstances(fragment: string, instances: readonly SceneCompositionFragmentInstanceSpec[]): ScenePlacementViewerState {
    return this.edit("Add Instances", () => {
      if (this.spatial) throw new Error("Batch instance addition requires a flat 2D document.");
      if (!Array.isArray(instances) || instances.length > 2048)
        throw new Error("Instance batch must contain at most 2048 entries.");
      const ids = new Set(this.visibleInstanceRefs().map(ref => this.refId(ref)));
      for (const instance of instances) this.appendInstanceDraft(fragment, instance, ids);
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    });
  }

  private appendInstanceDraft(
    fragment: string,
    instance: SceneCompositionFragmentInstanceSpec,
    ids?: Set<string>,
  ): void {
    const checkedFragment = requiredPlacementInstanceId(
      fragment,
      "scenePlacementViewer.addInstance.fragment",
    );
    if (checkedFragment !== this.fragment) {
      throw gameplayAuthoringDiagnosticError(
        "scenePlacementViewer.addInstance.fragment",
        `fragment '${checkedFragment}' is not visible in this viewer`,
      );
    }
    if (this.composition.fragments[checkedFragment] === undefined) {
      throw gameplayAuthoringDiagnosticError(
        "scenePlacementViewer.addInstance.fragment",
        `references unknown fragment '${checkedFragment}'`,
      );
    }
    const checkedInstance = copySceneCompositionFragmentInstance(instance);
    const instanceId = requiredPlacementInstanceId(
      checkedInstance.id,
      "scenePlacementViewer.addInstance.instance.id",
    );
    validateDraftInstancePrefab(
      (prefabId) => this.prefabForId(prefabId),
      checkedInstance,
      "scenePlacementViewer.addInstance.instance",
    );
    assertNoPrefabChildSeparator(instanceId, "scenePlacementViewer.addInstance.instance.id");
    if (
      (ids ? ids.has(instanceId) : this.instanceRefForId(instanceId) !== undefined) ||
      (this.instancesById.has(instanceId) && !(
        !this.spatial && this.draftRemovedInstanceIds.has(instanceId) &&
        sameTileMapImportIdentity(
          this.instancesById.get(instanceId)?.props.tileMapImport,
          checkedInstance.props?.tileMapImport,
        )
      ))
    ) {
      throw gameplayAuthoringDiagnosticError(
        "scenePlacementViewer.addInstance.instance.id",
        `scene instance '${instanceId}' already exists or is reserved until save`,
      );
    }
    this.draftAddedInstances.push({
      key: this.nextDraftKey++,
      fragment: checkedFragment,
      instance: checkedInstance,
    });
    ids?.add(instanceId);
    this.selectedInstanceIds = [instanceId];
  }

  addObjectDefinition(
    id: string,
    definition: SceneCompositionPrefabSpec,
    options: { instanceId?: string } = {},
  ): ScenePlacementViewerState {
    return this.edit("Add Definition", () => {
      if (options.instanceId === undefined) return this.addObjectDefinitionDraft(id, definition);
      const path = "scenePlacementViewer.addObjectDefinition";
      const ref = this.knownInstanceRef(options.instanceId, `${path}.options.instanceId`);
      const instance = this.resolvedInstanceForRef(ref);
      const current = this.prefabForId(instance.prefab);
      if ((current?.children?.length ?? 0) > 0)
        throw gameplayAuthoringDiagnosticError(
          `${path}.options.instanceId`,
          `scene instance '${options.instanceId}' uses object definition '${instance.prefab}', which has children; ` +
            "a new object definition starts without children, so the instance would lose them",
        );
      // What the instance inherits besides its look must stay with it. A placement patch writes a
      // behavior binding; any other prop would be lost, so the instance is not switched then.
      const inherited = (instance.variant === undefined ? current?.props : current?.variants[instance.variant]?.props) ?? {};
      const behaviorProp = this.behaviorBindingProp();
      const lost = Object.keys(inherited).filter((key) =>
        key !== DATA_SCENE_COMPONENTS_PROP && key !== DATA_SCENE_COMPONENT_OVERRIDES_PROP && key !== behaviorProp);
      if (lost.length > 0)
        throw gameplayAuthoringDiagnosticError(
          `${path}.options.instanceId`,
          `scene instance '${options.instanceId}' inherits ${lost.map((key) => `props.${key}`).join(", ")} from object definition ` +
            `'${instance.prefab}', which a placement patch cannot write to a new object definition, so the instance would lose them`,
        );
      this.addObjectDefinitionDraft(id, definition);
      const binding = behaviorBindingPatchFromProps(inherited, behaviorProp);
      const draft = this.draftObjectDefinitions.get(id) as SceneCompositionPrefabSpec;
      if (binding !== undefined && draft.props?.[behaviorProp] === undefined)
        this.draftObjectDefinitions.set(id, objectDefinitionWithBehaviorBinding(draft, binding, behaviorProp));
      this.switchInstancePrefab(options.instanceId, id, path);
      return this.state();
    });
  }

  updateInstancePrefab(instanceId: string, prefab: string): ScenePlacementViewerState {
    return this.edit("Change Prefab", () => {
      this.switchInstancePrefab(instanceId, prefab, "scenePlacementViewer.updateInstancePrefab");
      return this.state();
    });
  }

  /** Makes an instance use definition `prefab`, dropping its variant, own components and field overrides. */
  private switchInstancePrefab(instanceId: string, prefab: string, path: string): void {
    const ref = this.knownInstanceRef(instanceId, `${path}.instanceId`);
    this.assertUnlocked(ref);
    const next = requiredPlacementInstanceId(prefab, `${path}.prefab`);
    if (this.prefabForId(next) === undefined)
      throw gameplayAuthoringDiagnosticError(`${path}.prefab`, `references unknown object definition '${next}'`);
    if (ref.kind === "added") {
      const { variant: _variant, props, ...instance } = ref.draft.instance;
      const {
        [DATA_SCENE_COMPONENTS_PROP]: _components,
        [DATA_SCENE_COMPONENT_OVERRIDES_PROP]: _overrides,
        ...own
      } = props ?? {};
      ref.draft.instance = { ...instance, prefab: next, ...(Object.keys(own).length === 0 ? {} : { props: own }) };
    } else {
      const id = ref.instance.id;
      if (!this.authoredInstanceIds.has(id))
        throw gameplayAuthoringDiagnosticError(
          `${path}.instanceId`,
          `scene instance '${instanceId}' is not written in fragment '${this.fragment}'; change its prefab where it is written`,
        );
      this.assertFlatInstancePatch(ref.instance, `${path}.instanceId`);
      const raw = this.sourceCompositionSpec.fragments?.[this.fragment]?.instances?.find((candidate) => candidate.id === id);
      this.draftInstancePrefabs.set(id, next);
      // The saved values are dropped through the other drafts, so later edits build on the switch.
      this.draftComponents.delete(id);
      if (raw?.props?.[DATA_SCENE_COMPONENTS_PROP] !== undefined) this.draftClearedComponents.add(id);
      else this.draftClearedComponents.delete(id);
      if (raw?.props?.[DATA_SCENE_COMPONENT_OVERRIDES_PROP] !== undefined) this.draftComponentOverrides.set(id, null);
      else this.draftComponentOverrides.delete(id);
      if (raw?.variant !== undefined) this.draftInstanceVariants.set(id, null);
      else this.draftInstanceVariants.delete(id);
      this.syncComposition();
    }
    this.pickBounds = this.createPickBounds(this.path);
  }

  private addObjectDefinitionDraft(
    id: string,
    definition: SceneCompositionPrefabSpec,
  ): ScenePlacementViewerState {
    const checkedId = requiredPlacementInstanceId(
      id,
      "scenePlacementViewer.addObjectDefinition.id",
    );
    if (this.definitionIdTaken(checkedId)) {
      throw gameplayAuthoringDiagnosticError(
        "scenePlacementViewer.addObjectDefinition.id",
        `object definition '${checkedId}' already exists or is reserved until save`,
      );
    }
    // The viewer resolves a draft definition by itself, so the prefabs its children name are not there yet.
    if (definition.children !== undefined && definition.children.length > 0)
      throw gameplayAuthoringDiagnosticError(
        "scenePlacementViewer.addObjectDefinition.definition.children",
        "a new object definition starts without children: save it, then add them with addObjectDefinitionChild",
      );
    this.draftObjectDefinitions.set(
      checkedId,
      validatedObjectDefinitionPatch(
        definition,
        "scenePlacementViewer.addObjectDefinition.definition",
      ),
    );
    return this.state();
  }

  updateObjectDefinition(
    id: string,
    components: SceneCompositionJsonValue,
  ): ScenePlacementViewerState {
    return this.edit("Edit Definition", () => {
      const path = "scenePlacementViewer.updateObjectDefinition";
      const checkedId = requiredPlacementInstanceId(id, `${path}.id`);
      const patch = validatedComponentsPatch(components, `${path}.components`);
      const missing = () => gameplayAuthoringDiagnosticError(
        `${path}.id`,
        `object definition '${checkedId}' has no props.components to update`,
      );
      const draft = this.draftObjectDefinitions.get(checkedId);
      if (draft !== undefined) {
        if (draft.props?.[DATA_SCENE_COMPONENTS_PROP] === undefined) throw missing();
        this.draftObjectDefinitions.set(checkedId, {
          ...draft,
          props: { ...draft.props, [DATA_SCENE_COMPONENTS_PROP]: patch },
        });
      } else {
        const sourceId = this.knownSourceDefinitionId(checkedId, `${path}.id`);
        const authored = this.sourceCompositionSpec.prefabs[sourceId]?.props?.[DATA_SCENE_COMPONENTS_PROP];
        if (authored === undefined) throw missing();
        if (templateOwnership(this.composition.prefabs[checkedId].props).componentTemplate !== undefined)
          throw new Error("Shared component template is read-only; edit the authored componentTemplates catalog with an agent.");
        if (sameSceneCompositionJsonValue(authored, patch)) this.draftDefinitionComponents.delete(sourceId);
        else this.draftDefinitionComponents.set(sourceId, patch);
        this.syncComposition();
      }
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    });
  }

  renameObjectDefinition(id: string, nextId: string): ScenePlacementViewerState {
    return this.edit("Rename Definition", () => {
      const path = "scenePlacementViewer.renameObjectDefinition";
      const checkedId = requiredPlacementInstanceId(id, `${path}.id`);
      const next = requiredPlacementInstanceId(nextId, `${path}.nextId`);
      const draft = this.draftObjectDefinitions.get(checkedId);
      const sourceId = draft === undefined ? this.knownSourceDefinitionId(checkedId, `${path}.id`) : undefined;
      if (next === checkedId) return this.state();
      if (next !== sourceId && this.definitionIdTaken(next))
        throw gameplayAuthoringDiagnosticError(
          `${path}.nextId`,
          `object definition '${next}' already exists or is reserved until save`,
        );
      if (sourceId === undefined) {
        // Rebuild the map so the definition keeps its place in the catalog order.
        replaceDraftMap(
          this.draftObjectDefinitions,
          Array.from(this.draftObjectDefinitions, ([key, definition]) => [key === checkedId ? next : key, definition] as const),
        );
      } else if (next === sourceId) {
        this.draftDefinitionRenames.delete(sourceId);
      } else {
        this.draftDefinitionRenames.set(sourceId, next);
      }
      for (const added of this.draftAddedInstances)
        if (added.instance.prefab === checkedId) added.instance = { ...added.instance, prefab: next };
      for (const [instanceId, prefab] of this.draftInstancePrefabs)
        if (prefab === checkedId) this.draftInstancePrefabs.set(instanceId, next);
      this.syncComposition();
      return this.state();
    });
  }

  removeObjectDefinition(id: string): ScenePlacementViewerState {
    return this.edit("Remove Definition", () => {
      const path = "scenePlacementViewer.removeObjectDefinition";
      const checkedId = requiredPlacementInstanceId(id, `${path}.id`);
      const sourceId = this.draftObjectDefinitions.has(checkedId)
        ? undefined
        : this.knownSourceDefinitionId(checkedId, `${path}.id`);
      const users = this.definitionUsers(checkedId);
      if (users.length > 0) {
        const shown = users.slice(0, 5).map((user) => `'${user}'`).join(", ");
        throw gameplayAuthoringDiagnosticError(
          `${path}.id`,
          `object definition '${checkedId}' is used by ${users.length} scene instance(s): ${users.length > 5 ? `${shown} and ${users.length - 5} more` : shown}`,
        );
      }
      const parents = this.childUsers(checkedId);
      if (parents.length > 0)
        throw gameplayAuthoringDiagnosticError(
          `${path}.id`,
          `object definition '${checkedId}' is a child of ${[...new Set(parents.map((parent) => `'${parent.definition}'`))].join(", ")}`,
        );
      if (sourceId === undefined) {
        this.draftObjectDefinitions.delete(checkedId);
      } else {
        this.draftRemovedDefinitionIds.add(sourceId);
        // A removal replaces every other pending edit of the definition.
        this.draftDefinitionComponents.delete(sourceId);
        this.draftDefinitionRenames.delete(sourceId);
        this.draftDefinitionLibraries.delete(sourceId);
        this.draftDefinitionVariants.delete(sourceId);
        this.draftVariantRenames.delete(sourceId);
        this.draftDefinitionChildren.delete(sourceId);
        this.draftObjectDefinitionBehaviorBindings.delete(sourceId);
        this.syncComposition();
      }
      return this.state();
    });
  }

  moveObjectDefinition(id: string, library: string | null): ScenePlacementViewerState {
    return this.edit("Move Definition", () => {
      const path = "scenePlacementViewer.moveObjectDefinition";
      const checkedId = requiredPlacementInstanceId(id, `${path}.id`);
      const next = library === null ? null : validateScenePrefabLibraryPath(library, `${path}.library`);
      const draft = this.draftObjectDefinitions.get(checkedId);
      if (draft !== undefined) {
        const { library: _library, ...definition } = draft;
        this.draftObjectDefinitions.set(checkedId, next === null ? definition : { ...definition, library: next });
        return this.state();
      }
      const sourceId = this.knownSourceDefinitionId(checkedId, `${path}.id`);
      if ((this.sourceCompositionSpec.prefabs[sourceId]?.library ?? null) === next) this.draftDefinitionLibraries.delete(sourceId);
      else this.draftDefinitionLibraries.set(sourceId, next);
      this.assertLibraryChildrenStayInTheirFile(`${path}.library`);
      this.syncComposition();
      return this.state();
    });
  }

  resetInstanceComponents(instanceId: string): ScenePlacementViewerState {
    return this.edit("Follow Definition", () => {
      const path = "scenePlacementViewer.resetInstanceComponents.instanceId";
      const ref = this.knownInstanceRef(instanceId, path);
      this.assertUnlocked(ref);
      if (templateOwnership(this.resolvedInstanceForRef(ref).props).componentTemplate !== undefined)
        throw new Error("Shared component template is read-only; edit the authored componentTemplates catalog with an agent.");
      if (!this.refOwnsComponents(ref) && this.refComponentOverrides(ref) === undefined)
        throw gameplayAuthoringDiagnosticError(
          path,
          `scene instance '${instanceId}' has no components of its own to remove`,
        );
      if (ref.kind === "source" && !this.refOwnsComponents(ref)) {
        this.assertFlatInstancePatch(ref.instance, path);
        this.setComponentOverridesDraft(ref.instance.id, undefined);
      } else if (ref.kind === "added") {
        const props = { ...ref.draft.instance.props };
        delete props[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
        delete props[DATA_SCENE_COMPONENTS_PROP];
        const next = { ...ref.draft.instance, props };
        if (Object.keys(props).length === 0) delete (next as { props?: unknown }).props;
        ref.draft.instance = next;
      } else {
        this.assertFlatInstancePatch(ref.instance, path);
        this.draftComponents.delete(ref.instance.id);
        if (this.sourceOwnedComponents.has(ref.instance.id)) this.draftClearedComponents.add(ref.instance.id);
        this.syncComposition();
      }
      const followed = this.resolvedInstanceForRef(this.knownInstanceRef(instanceId, path));
      if (followed.props[DATA_SCENE_COMPONENTS_PROP] === undefined)
        throw gameplayAuthoringDiagnosticError(
          path,
          `object definition '${followed.prefab}' has no components for scene instance '${instanceId}' to follow`,
        );
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    });
  }

  resetInstanceComponentOverride(instanceId: string, overridePath: string): ScenePlacementViewerState {
    return this.edit("Follow Definition", () => {
      const path = "scenePlacementViewer.resetInstanceComponentOverride";
      const ref = this.knownInstanceRef(instanceId, `${path}.instanceId`);
      this.assertUnlocked(ref);
      const overrides = this.refComponentOverrides(ref);
      const inherited = this.overridableComponents(ref);
      if (overrides === undefined || !dataSceneComponentOverridePaths(overrides, inherited).includes(overridePath))
        throw gameplayAuthoringDiagnosticError(
          `${path}.path`,
          `scene instance '${instanceId}' does not override '${overridePath}'`,
        );
      const next = removeDataSceneComponentOverride(overrides, overridePath);
      if (ref.kind === "added") {
        const props: Record<string, SceneCompositionJsonValue> = { ...ref.draft.instance.props };
        if (next === undefined) delete props[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
        else props[DATA_SCENE_COMPONENT_OVERRIDES_PROP] = next;
        const instance = { ...ref.draft.instance, props };
        if (Object.keys(props).length === 0) delete (instance as { props?: unknown }).props;
        ref.draft.instance = instance;
      } else {
        this.assertFlatInstancePatch(ref.instance, `${path}.instanceId`);
        this.setComponentOverridesDraft(ref.instance.id, next);
      }
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    });
  }

  addObjectDefinitionVariant(id: string, variantId: string, variant: { extends?: string } = {}): ScenePlacementViewerState {
    return this.edit("Add Variant", () => {
      const path = "scenePlacementViewer.addObjectDefinitionVariant";
      const checkedId = this.knownDefinitionId(id, path);
      const checkedVariant = requiredPlacementInstanceId(variantId, `${path}.variantId`);
      if (this.variantIdTaken(checkedId, checkedVariant))
        throw gameplayAuthoringDiagnosticError(
          `${path}.variantId`,
          `object definition '${checkedId}' already has variant '${checkedVariant}', or it is reserved until save`,
        );
      const variants = this.variantsOf(checkedId);
      const base = variant.extends;
      if (base !== undefined && !Object.prototype.hasOwnProperty.call(variants, base))
        throw gameplayAuthoringDiagnosticError(`${path}.extends`, `object definition '${checkedId}' has no variant '${base}'`);
      this.setVariants(checkedId, { ...variants, [checkedVariant]: base === undefined ? {} : { extends: base } });
      return this.state();
    });
  }

  updateObjectDefinitionVariant(id: string, variantId: string, components: SceneCompositionJsonValue): ScenePlacementViewerState {
    return this.edit("Edit Variant", () => {
      const path = "scenePlacementViewer.updateObjectDefinitionVariant";
      const checkedId = this.knownDefinitionId(id, path);
      const variants = this.variantsOf(checkedId);
      const checkedVariant = knownVariantId(checkedId, variants, variantId, path);
      const patch = validatedComponentsPatch(components, `${path}.components`) as SceneCompositionProps;
      const variant = variants[checkedVariant];
      const props: Record<string, SceneCompositionJsonValue> = { ...variant.props };
      if (props[DATA_SCENE_COMPONENTS_PROP] !== undefined) {
        props[DATA_SCENE_COMPONENTS_PROP] = patch;
      } else {
        // It builds on what it inherits: keep only the fields that differ, so the rest goes on following.
        const inherited = this.variantInheritedComponents(checkedId, checkedVariant);
        if (!isScenePlacementJsonObject(inherited) || inherited.template !== undefined)
          throw gameplayAuthoringDiagnosticError(
            `${path}.components`,
            `variant '${checkedVariant}' of object definition '${checkedId}' has no inherited components to change`,
          );
        const overrides = diffDataSceneComponents(inherited, patch);
        if (Object.keys(overrides).length === 0) delete props[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
        else props[DATA_SCENE_COMPONENT_OVERRIDES_PROP] = overrides;
      }
      this.setVariants(checkedId, { ...variants, [checkedVariant]: variantWithProps(variant, props) });
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    });
  }

  resetObjectDefinitionVariantOverride(id: string, variantId: string, overridePath?: string): ScenePlacementViewerState {
    return this.edit("Follow Definition", () => {
      const path = "scenePlacementViewer.resetObjectDefinitionVariantOverride";
      const checkedId = this.knownDefinitionId(id, path);
      const variants = this.variantsOf(checkedId);
      const checkedVariant = knownVariantId(checkedId, variants, variantId, path);
      const variant = variants[checkedVariant];
      const props: Record<string, SceneCompositionJsonValue> = { ...variant.props };
      const overrides = props[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
      if (overridePath === undefined && props[DATA_SCENE_COMPONENTS_PROP] !== undefined) {
        delete props[DATA_SCENE_COMPONENTS_PROP];
      } else if (overridePath === undefined && isScenePlacementJsonObject(overrides)) {
        delete props[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
      } else {
        const inherited = this.variantInheritedComponents(checkedId, checkedVariant);
        if (
          overridePath === undefined || !isScenePlacementJsonObject(overrides) ||
          !dataSceneComponentOverridePaths(overrides, isScenePlacementJsonObject(inherited) ? inherited : undefined).includes(overridePath)
        )
          throw gameplayAuthoringDiagnosticError(
            `${path}.path`,
            overridePath === undefined
              ? `variant '${checkedVariant}' of object definition '${checkedId}' sets nothing of its own`
              : `variant '${checkedVariant}' of object definition '${checkedId}' does not override '${overridePath}'`,
          );
        const next = removeDataSceneComponentOverride(overrides, overridePath);
        if (next === undefined) delete props[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
        else props[DATA_SCENE_COMPONENT_OVERRIDES_PROP] = next;
      }
      this.setVariants(checkedId, { ...variants, [checkedVariant]: variantWithProps(variant, props) });
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    });
  }

  renameObjectDefinitionVariant(id: string, variantId: string, nextVariantId: string): ScenePlacementViewerState {
    return this.edit("Rename Variant", () => {
      const path = "scenePlacementViewer.renameObjectDefinitionVariant";
      const checkedId = this.knownDefinitionId(id, path);
      const variants = this.variantsOf(checkedId);
      const from = knownVariantId(checkedId, variants, variantId, path);
      const to = requiredPlacementInstanceId(nextVariantId, `${path}.nextVariantId`);
      if (to === from) return this.state();
      const sourceVariant = this.sourceVariantId(checkedId, from);
      if (to !== sourceVariant && this.variantIdTaken(checkedId, to))
        throw gameplayAuthoringDiagnosticError(
          `${path}.nextVariantId`,
          `object definition '${checkedId}' already has variant '${to}', or it is reserved until save`,
        );
      if (sourceVariant !== undefined) {
        const sourceId = this.sourceDefinitionId(checkedId);
        const renames = { ...this.draftVariantRenames.get(sourceId) };
        if (to === sourceVariant) delete renames[sourceVariant];
        else renames[sourceVariant] = to;
        if (Object.keys(renames).length === 0) this.draftVariantRenames.delete(sourceId);
        else this.draftVariantRenames.set(sourceId, renames);
      }
      // Instances and variants that name it follow the new name, like the patch merge does. The
      // resolved source instances name the definition by the id it has now.
      if (!this.draftObjectDefinitions.has(checkedId))
        for (const [instanceId, variant] of this.draftInstanceVariants)
          if (variant === from && this.instancesById.get(instanceId)?.prefab === checkedId)
            this.draftInstanceVariants.set(instanceId, to);
      for (const added of this.draftAddedInstances)
        if (added.instance.prefab === checkedId && added.instance.variant === from) added.instance = { ...added.instance, variant: to };
      // Children keep a saved variant under its saved name; one added in this draft is kept by its name.
      if (sourceVariant === undefined) {
        const prefab = this.sourceDefinitionId(checkedId);
        const named = (child: SceneCompositionPrefabChildSpec) => child.prefab === prefab && child.variant === from;
        for (const [definition, children] of this.draftDefinitionChildren)
          if (children.some(named))
            this.draftDefinitionChildren.set(definition, children.map((child) => (named(child) ? { ...child, variant: to } : child)));
      }
      this.setVariants(checkedId, Object.fromEntries(Object.entries(variants).map(([key, variant]) => [
        key === from ? to : key,
        variant.extends === from ? { ...variant, extends: to } : variant,
      ])));
      return this.state();
    });
  }

  removeObjectDefinitionVariant(id: string, variantId: string): ScenePlacementViewerState {
    return this.edit("Remove Variant", () => {
      const path = "scenePlacementViewer.removeObjectDefinitionVariant";
      const checkedId = this.knownDefinitionId(id, path);
      const variants = this.variantsOf(checkedId);
      const checkedVariant = knownVariantId(checkedId, variants, variantId, path);
      const users = this.variantUsers(checkedId, checkedVariant);
      if (users.length > 0) {
        const shown = users.slice(0, 5).map((user) => `'${user}'`).join(", ");
        throw gameplayAuthoringDiagnosticError(
          `${path}.variantId`,
          `variant '${checkedVariant}' of object definition '${checkedId}' is used by ${users.length} scene instance(s): ${users.length > 5 ? `${shown} and ${users.length - 5} more` : shown}`,
        );
      }
      const parents = this.childUsers(checkedId).filter((parent) => parent.variant === checkedVariant);
      if (parents.length > 0)
        throw gameplayAuthoringDiagnosticError(
          `${path}.variantId`,
          `variant '${checkedVariant}' of object definition '${checkedId}' is used by children of ${[...new Set(parents.map((parent) => `'${parent.definition}'`))].join(", ")}`,
        );
      const heirs = Object.entries(variants).filter(([, variant]) => variant.extends === checkedVariant).map(([key]) => `'${key}'`);
      if (heirs.length > 0)
        throw gameplayAuthoringDiagnosticError(
          `${path}.variantId`,
          `variant '${checkedVariant}' of object definition '${checkedId}' is extended by ${heirs.join(", ")}`,
        );
      const sourceVariant = this.sourceVariantId(checkedId, checkedVariant);
      if (sourceVariant !== undefined) {
        // Removed under its saved name, which stays reserved until save.
        const sourceId = this.sourceDefinitionId(checkedId);
        const { [sourceVariant]: _renamed, ...renames } = this.draftVariantRenames.get(sourceId) ?? {};
        if (Object.keys(renames).length === 0) this.draftVariantRenames.delete(sourceId);
        else this.draftVariantRenames.set(sourceId, renames);
      }
      const { [checkedVariant]: _removed, ...rest } = variants;
      this.setVariants(checkedId, rest);
      return this.state();
    });
  }

  updateInstanceVariant(instanceId: string, variant: string | null): ScenePlacementViewerState {
    return this.edit("Change Variant", () => {
      const path = "scenePlacementViewer.updateInstanceVariant";
      const ref = this.knownInstanceRef(instanceId, `${path}.instanceId`);
      this.assertUnlocked(ref);
      const prefab = this.resolvedInstanceForRef(ref).prefab;
      const next = variant === null ? null : requiredPlacementInstanceId(variant, `${path}.variant`);
      if (next !== null && !Object.prototype.hasOwnProperty.call(this.variantsOf(prefab), next))
        throw gameplayAuthoringDiagnosticError(`${path}.variant`, `object definition '${prefab}' has no variant '${next}'`);
      if (ref.kind === "added") {
        const { variant: _variant, ...rest } = ref.draft.instance;
        ref.draft.instance = next === null ? rest : { ...rest, variant: next };
      } else {
        if (!this.authoredInstanceIds.has(ref.instance.id))
          throw gameplayAuthoringDiagnosticError(
            `${path}.instanceId`,
            `scene instance '${instanceId}' is not written in fragment '${this.fragment}'; change its variant where it is written`,
          );
        this.assertFlatInstancePatch(ref.instance, `${path}.instanceId`);
        const raw = this.sourceCompositionSpec.fragments?.[this.fragment]?.instances?.find((candidate) => candidate.id === ref.instance.id);
        const saved = raw?.variant === undefined ? null : (this.draftVariantRenames.get(raw.prefab)?.[raw.variant] ?? raw.variant);
        if (next === saved) this.draftInstanceVariants.delete(ref.instance.id);
        else this.draftInstanceVariants.set(ref.instance.id, next);
        this.syncComposition();
      }
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    });
  }

  /** A definition that exists now, drafted or saved. */
  addObjectDefinitionChild(id: string, child: SceneCompositionPrefabChildSpec): ScenePlacementViewerState {
    return this.edit("Add Child", () => {
      const path = "scenePlacementViewer.addObjectDefinitionChild";
      const definitionId = this.savedDefinitionForChildren(id, path);
      const children = this.childrenOf(definitionId);
      const checked = this.checkedChild(child, `${path}.child`);
      if (children.some((candidate) => candidate.id === checked.id))
        throw gameplayAuthoringDiagnosticError(`${path}.child.id`, `object definition '${definitionId}' already has child '${checked.id}'`);
      this.setChildren(definitionId, [...children, checked]);
      this.assertLibraryChildrenStayInTheirFile("scenePlacementViewer.addObjectDefinitionChild.child.prefab");
      return this.state();
    });
  }

  updateObjectDefinitionChild(id: string, childId: string, changes: ScenePlacementObjectDefinitionChildChanges): ScenePlacementViewerState {
    return this.edit("Edit Child", () => {
      const path = "scenePlacementViewer.updateObjectDefinitionChild";
      const definitionId = this.savedDefinitionForChildren(id, path);
      const children = this.childrenOf(definitionId);
      const index = children.findIndex((candidate) => candidate.id === childId);
      if (index < 0) throw gameplayAuthoringDiagnosticError(`${path}.childId`, `object definition '${definitionId}' has no child '${childId}'`);
      if (typeof changes !== "object" || changes === null || Object.keys(changes).length === 0)
        throw gameplayAuthoringDiagnosticError(`${path}.changes`, "must change something");
      const current = this.currentChild(children[index]);
      const { variant, ...transform } = changes;
      const next: SceneCompositionPrefabChildSpec = { ...current, ...transform };
      if (variant === null) delete next.variant;
      else if (variant !== undefined) next.variant = variant;
      children[index] = this.checkedChild(next, `${path}.changes`);
      this.setChildren(definitionId, children);
      return this.state();
    });
  }

  removeObjectDefinitionChild(id: string, childId: string): ScenePlacementViewerState {
    return this.edit("Remove Child", () => {
      const path = "scenePlacementViewer.removeObjectDefinitionChild";
      const definitionId = this.savedDefinitionForChildren(id, path);
      const children = this.childrenOf(definitionId);
      const index = children.findIndex((candidate) => candidate.id === childId);
      if (index < 0) throw gameplayAuthoringDiagnosticError(`${path}.childId`, `object definition '${definitionId}' has no child '${childId}'`);
      children.splice(index, 1);
      this.setChildren(definitionId, children);
      return this.state();
    });
  }

  /** Children go on definitions the scene has saved, and name only saved ones, so both resolve with the scene. */
  private savedDefinitionForChildren(id: string, path: string): string {
    const checkedId = requiredPlacementInstanceId(id, `${path}.id`);
    if (this.draftObjectDefinitions.has(checkedId))
      throw gameplayAuthoringDiagnosticError(`${path}.id`, `object definition '${checkedId}' is not saved yet; save the scene before giving it children`);
    this.knownSourceDefinitionId(checkedId, `${path}.id`);
    return checkedId;
  }

  /** A child as given, with its definition and variant named by the ids they have now; checked. */
  private checkedChild(child: SceneCompositionPrefabChildSpec, path: string): SceneCompositionPrefabChildSpec {
    if (typeof child !== "object" || child === null) throw gameplayAuthoringDiagnosticError(path, "must be an object");
    const id = requiredPlacementInstanceId(child.id, `${path}.id`);
    if (id.includes("/"))
      throw gameplayAuthoringDiagnosticError(`${path}.id`, "must not contain '/', which separates a child from the instance that places it");
    const prefab = requiredPlacementInstanceId(child.prefab, `${path}.prefab`);
    if (this.draftObjectDefinitions.has(prefab))
      throw gameplayAuthoringDiagnosticError(`${path}.prefab`, `object definition '${prefab}' is not saved yet; save the scene before placing it as a child`);
    this.knownSourceDefinitionId(prefab, `${path}.prefab`);
    if (child.variant !== undefined && !Object.prototype.hasOwnProperty.call(this.variantsOf(prefab), child.variant))
      throw gameplayAuthoringDiagnosticError(`${path}.variant`, `object definition '${prefab}' has no variant '${child.variant}'`);
    for (const key of ["x", "y", "rotationRadians", "layer"] as const)
      if (child[key] !== undefined && (typeof child[key] !== "number" || !Number.isFinite(child[key])))
        throw gameplayAuthoringDiagnosticError(`${path}.${key}`, "must be a finite number");
    if (child.scale !== undefined && (typeof child.scale !== "number" || !Number.isFinite(child.scale) || child.scale <= 0))
      throw gameplayAuthoringDiagnosticError(`${path}.scale`, "must be a positive finite number");
    if (child.props !== undefined) validatePlacementInstanceProps(child.props, `${path}.props`);
    return copySceneCompositionPrefabChild({ ...child, id, prefab });
  }

  /** The children a saved definition has now, naming definitions and variants by the ids they have now. */
  private childrenOf(id: string): SceneCompositionPrefabChildSpec[] {
    const sourceId = this.sourceDefinitionId(id);
    return (this.draftDefinitionChildren.get(sourceId) ?? this.sourceCompositionSpec.prefabs[sourceId]?.children ?? [])
      .map((child) => this.currentChild(child));
  }

  private currentChild(child: SceneCompositionPrefabChildSpec): SceneCompositionPrefabChildSpec {
    const prefab = this.draftDefinitionRenames.get(child.prefab) ?? child.prefab;
    const variant = child.variant === undefined ? undefined : this.draftVariantRenames.get(child.prefab)?.[child.variant] ?? child.variant;
    return { ...copySceneCompositionPrefabChild(child), prefab, ...(variant === undefined ? {} : { variant }) };
  }

  /**
   * A child of a definition kept in a prefab library names a definition of the same file, so the
   * other scenes that list the file can place it. Checked in saved ids, reported in current ones.
   */
  private assertLibraryChildrenStayInTheirFile(path: string): void {
    const source = this.sourceCompositionSpec.prefabs;
    const libraryOf = (sourceId: string) => this.draftDefinitionLibraries.has(sourceId)
      ? this.draftDefinitionLibraries.get(sourceId) ?? undefined
      : source[sourceId]?.library;
    const current = (sourceId: string) => this.draftDefinitionRenames.get(sourceId) ?? sourceId;
    const prefabs = Object.fromEntries(Object.keys(source).map((sourceId) => [
      sourceId,
      { children: this.draftDefinitionChildren.get(sourceId) ?? source[sourceId]?.children ?? [] },
    ]));
    const outside = prefabLibraryChildOutsideItsFile(prefabs, libraryOf);
    if (outside === undefined) return;
    const where = outside.childLibrary === undefined ? "this scene's file" : `prefab library '${outside.childLibrary}'`;
    throw gameplayAuthoringDiagnosticError(
      path,
      `object definition '${current(outside.id)}' is kept in prefab library '${outside.library}', but its child '${outside.childId}' names '${current(outside.prefab)}' kept in ${where}; keep both in the same file so the other scenes that list it can place the child`,
    );
  }

  /** Stores the children a saved definition ends up with, under the saved ids, and re-resolves. */
  private setChildren(id: string, children: readonly SceneCompositionPrefabChildSpec[]): void {
    const sourceId = this.sourceDefinitionId(id);
    const saved = children.map((child) => {
      const prefab = this.sourceDefinitionId(child.prefab);
      const variant = child.variant === undefined ? undefined : this.sourceVariantId(child.prefab, child.variant) ?? child.variant;
      return { ...child, prefab, ...(variant === undefined ? {} : { variant }) };
    });
    const source = this.sourceCompositionSpec.prefabs[sourceId]?.children ?? [];
    if (sameSceneCompositionJsonValue(saved as unknown as SceneCompositionJsonValue, source as unknown as SceneCompositionJsonValue))
      this.draftDefinitionChildren.delete(sourceId);
    else this.draftDefinitionChildren.set(sourceId, saved);
    this.syncComposition();
  }

  /** Children of definitions, the draft applied, that name `id`: which definition, and with which variant. */
  private childUsers(id: string): { definition: string; child: string; variant?: string }[] {
    const users: { definition: string; child: string; variant?: string }[] = [];
    if (this.draftObjectDefinitions.has(id)) return users;
    for (const definition of Object.values(this.composition.prefabs)) {
      if (!this.isSourceDefinition(definition.id)) continue;
      for (const child of definition.children ?? [])
        if (child.prefab === id)
          users.push({ definition: definition.id, child: child.id, ...(child.variant === undefined ? {} : { variant: child.variant }) });
    }
    return users;
  }

  private knownDefinitionId(id: string, path: string): string {
    const checkedId = requiredPlacementInstanceId(id, `${path}.id`);
    if (!this.draftObjectDefinitions.has(checkedId)) this.knownSourceDefinitionId(checkedId, `${path}.id`);
    return checkedId;
  }

  /** The variants a definition has now, keyed by the ids they have now. A shallow copy. */
  private variantsOf(id: string): Record<string, SceneCompositionPrefabVariantSpec> {
    const draft = this.draftObjectDefinitions.get(id);
    if (draft !== undefined) return { ...draft.variants };
    const sourceId = this.sourceDefinitionId(id);
    return { ...(this.draftDefinitionVariants.get(sourceId) ?? this.sourceCompositionSpec.prefabs[sourceId]?.variants) };
  }

  /** Stores the variants a definition ends up with. */
  private setVariants(id: string, variants: Record<string, SceneCompositionPrefabVariantSpec>): void {
    const draft = this.draftObjectDefinitions.get(id);
    if (draft !== undefined) {
      const { variants: _variants, ...definition } = draft;
      this.draftObjectDefinitions.set(id, Object.keys(variants).length === 0 ? definition : { ...definition, variants });
      return;
    }
    const sourceId = this.sourceDefinitionId(id);
    const source = this.sourceCompositionSpec.prefabs[sourceId]?.variants ?? {};
    if (!this.draftVariantRenames.has(sourceId) && sameSceneCompositionJsonValue(
      variants as unknown as SceneCompositionJsonValue,
      source as unknown as SceneCompositionJsonValue,
    ))
      this.draftDefinitionVariants.delete(sourceId);
    else this.draftDefinitionVariants.set(sourceId, variants);
    this.syncComposition();
  }

  /**
   * Taken by a variant the definition has now, or reserved: a variant id the saved definition has
   * stays reserved until save, and names read through the prototype are refused like definition ids.
   */
  private variantIdTaken(id: string, variantId: string): boolean {
    if ((this.variantsOf(id) as Record<string, unknown>)[variantId] !== undefined) return true;
    if (this.draftObjectDefinitions.has(id)) return false;
    const source = this.sourceCompositionSpec.prefabs[this.sourceDefinitionId(id)]?.variants;
    return source !== undefined && Object.prototype.hasOwnProperty.call(source, variantId);
  }

  /** The saved id of a variant the definition has now; undefined for one added in the draft. */
  private sourceVariantId(id: string, variantId: string): string | undefined {
    if (this.draftObjectDefinitions.has(id)) return undefined;
    const sourceId = this.sourceDefinitionId(id);
    const renames = this.draftVariantRenames.get(sourceId) ?? {};
    return Object.keys(this.sourceCompositionSpec.prefabs[sourceId]?.variants ?? {})
      .find((key) => (renames[key] ?? key) === variantId);
  }

  /** What a variant builds on: the components of the variant it extends, or of the definition. */
  private variantInheritedComponents(id: string, variantId: string): SceneCompositionJsonValue | undefined {
    const prefab = this.prefabForId(id);
    const base = this.variantsOf(id)[variantId]?.extends;
    return (base === undefined ? prefab?.props : prefab?.variants[base]?.props)?.[DATA_SCENE_COMPONENTS_PROP];
  }

  /** Current ids of the instances that use a variant; unnamed ones are counted by position. */
  private variantUsers(id: string, variantId: string): string[] {
    const users: string[] = [];
    // The composition holds a drafted definition too once an instance is switched to it.
    for (const [fragmentId, fragment] of Object.entries(this.composition.fragments))
        fragment.instances.forEach((instance, index) => {
          if (instance.prefab !== id || instance.variant !== variantId) return;
          if (instance.id === undefined) { users.push(`${fragmentId}#${index}`); return; }
          if (fragmentId !== this.fragment) { users.push(instance.id); return; }
          if (!this.draftRemovedInstanceIds.has(instance.id)) users.push(this.currentInstanceId(instance.id));
        });
    for (const draft of this.draftAddedInstances)
      if (draft.instance.prefab === id && draft.instance.variant === variantId) users.push(String(draft.instance.id));
    return users;
  }

  private variantSummary(
    prefab: ResolvedSceneCompositionPrefab,
    variantId: string,
    raw: SceneCompositionPrefabVariantSpec | undefined,
  ): ScenePlacementObjectDefinitionVariantSummary {
    const variant = prefab.variants[variantId];
    const components = this.inlineComponentsForProps(
      variant.props,
      `scenePlacementViewer.objectDefinitions.${prefab.id}.variants.${variantId}`,
    );
    const overrides = raw?.props?.[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
    const inherited = (variant.extends === undefined ? prefab.props : prefab.variants[variant.extends]?.props)?.[DATA_SCENE_COMPONENTS_PROP];
    return {
      id: variantId,
      ...(variant.extends === undefined ? {} : { extends: variant.extends }),
      instanceCount: this.variantUsers(prefab.id, variantId).length,
      ownsComponents: raw?.props?.[DATA_SCENE_COMPONENTS_PROP] !== undefined,
      ...(isScenePlacementJsonObject(overrides)
        ? { overriddenComponentPaths: dataSceneComponentOverridePaths(overrides, isScenePlacementJsonObject(inherited) ? inherited : undefined) }
        : {}),
      hasDataSceneComponents: components !== undefined,
      ...(components === undefined
        ? {}
        : {
            visual: copyResolvedDataSceneObjectVisual(components.visual),
            collider: copyResolvedDataSceneCollider(components.collider),
            componentLayer: { ...components.layer },
            ...copyDataSceneBody(components.body),
          }),
    };
  }

  /** The source id of a definition that is in the document and not removed in the draft. */
  private knownSourceDefinitionId(id: string, path: string): string {
    if (!this.isSourceDefinition(id))
      throw gameplayAuthoringDiagnosticError(
        path,
        `references unknown object definition '${id}'`,
      );
    return this.sourceDefinitionId(id);
  }

  removeInstance(instanceId: string): ScenePlacementViewerState {
    return this.removeInstances([instanceId]);
  }

  duplicateInstances(
    instanceIds: readonly string[],
    offset: ScenePlacementPoint = { x: 16, y: 16 },
  ): ScenePlacementViewerState {
    return this.edit("Duplicate", () => {
      if (!Number.isFinite(offset.x) || !Number.isFinite(offset.y))
        throw new Error("Duplicate offset must be finite");
      const refs = this.checkedRefs(
        instanceIds,
        "scenePlacementViewer.duplicateInstances",
      );
      const selected: string[] = [];
      for (const ref of refs) {
        const source = this.resolvedInstanceForRef(ref);
        const prefab = this.prefabForId(source.prefab)!;
        const defaults = source.variant
          ? prefab.variants[source.variant].props
          : prefab.props;
        for (const [key, value] of Object.entries(source.props))
          if (
            key !== DATA_SCENE_COMPONENTS_PROP &&
            key !== this.behaviorBindingProp() &&
            JSON.stringify(value) !== JSON.stringify(defaults[key])
          )
            throw new Error(
              "Custom instance props require explicit agent-owned duplication",
            );
        this.assertSpatialReferenceEditable(source.id);
        if (ref.kind === "source")
          this.assertFlatInstancePatch(
            ref.instance,
            "scenePlacementViewer.duplicateInstances",
          );
        let id = "";
        for (let index = 1; index <= 16384; index++)
          if (
            !this.instanceRefForId(source.id + "_copy_" + index) &&
            !this.instancesById.has(source.id + "_copy_" + index)
          ) {
            id = source.id + "_copy_" + index;
            break;
          }
        if (!id) throw new Error("No available duplicate ID");
        this.addInstanceDraft(this.fragment, {
          id,
          prefab: source.prefab,
          ...(source.variant ? { variant: source.variant } : {}),
          ...sourceTransform(source),
          x: source.x + offset.x,
          y: source.y + offset.y,
          // A copy of an instance that follows its definition follows it too, with the same fields of its own.
          ...(source.props.components !== undefined && this.refOwnsComponents(ref)
            ? { props: { components: structuredClone(source.props.components) } }
            : this.refComponentOverrides(ref) !== undefined
              ? { props: { [DATA_SCENE_COMPONENT_OVERRIDES_PROP]: structuredClone(this.refComponentOverrides(ref)) as SceneCompositionProps } }
              : {}),
        });
        const binding = behaviorBindingPatchFromProps(
          source.props,
          this.behaviorBindingProp(),
        );
        if (binding !== undefined)
          this.updateBehaviorBindingDraft(
            { kind: "instance", instanceId: id },
            binding,
          );
        if (this.spatial)
          for (const target of ["billboard", "model"] as const) {
            const map =
              target === "billboard"
                ? this.spatial.billboards
                : this.spatial.models;
            if (map && Object.prototype.hasOwnProperty.call(map, source.id))
              this.spatial = applySceneSpatialPatch(this.spatial, {
                format: "ferrum2d.scene-spatial.patch",
                version: 3,
                operations: [
                  {
                    kind: "copyReference",
                    id,
                    changes: { target, sourceId: source.id },
                  },
                ],
              });
          }
        const origin =
          ref.kind === "source"
            ? ref.instance.id
            : this.spatialCopySources.get(source.id);
        if (origin) this.spatialCopySources.set(id, origin);
        selected.push(id);
      }
      this.selectedInstanceIds = selected;
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    });
  }

  removeInstances(instanceIds: readonly string[]): ScenePlacementViewerState {
    return this.edit("Remove Instance", () => {
      const refs = this.checkedRefs(
        instanceIds,
        "scenePlacementViewer.removeInstance.instanceId",
      );
      for (const id of instanceIds) this.assertSpatialReferenceEditable(id);
      for (const ref of refs)
        if (ref.kind === "source")
          this.assertFlatInstancePatch(
            ref.instance,
            "scenePlacementViewer.removeInstance.instanceId",
          );
      if (this.spatial)
        for (const id of instanceIds)
          for (const target of ["billboard", "model"] as const) {
            const map =
              target === "billboard"
                ? this.spatial.billboards
                : this.spatial.models;
            if (map && Object.prototype.hasOwnProperty.call(map, id))
              this.spatial = applySceneSpatialPatch(this.spatial, {
                format: "ferrum2d.scene-spatial.patch",
                version: 3,
                operations: [
                  { kind: "removeReference", id, changes: { target } },
                ],
              });
          }
      const added = new Set(
        refs
          .filter((ref) => ref.kind === "added")
          .map((ref) => this.refKey(ref)),
      );
      for (
        let index = this.draftAddedInstances.length - 1;
        index >= 0;
        index--
      ) {
        if (added.has(`added:${this.draftAddedInstances[index].key}`))
          this.draftAddedInstances.splice(index, 1);
      }
      for (const ref of refs) {
        this.clearSelectedAndHovered(this.refId(ref));
        if (ref.kind === "added") {
          this.spatialCopySources.delete(this.refId(ref));
          continue;
        }
        this.draftRemovedInstanceIds.add(ref.instance.id);
        this.draftTransforms.delete(ref.instance.id);
        this.draftComponents.delete(ref.instance.id);
        this.draftInstanceBehaviorBindings.delete(ref.instance.id);
        this.draftRenames.delete(ref.instance.id);
        this.draftInstanceVariants.delete(ref.instance.id);
        this.draftInstancePrefabs.delete(ref.instance.id);
      }
      this.pruneSelectionAndLocks();
      this.pickBounds = this.createPickBounds(this.path);
      return this.state();
    });
  }

  clearDraftPatch(): ScenePlacementViewerState {
    return this.edit("Revert", () => this.clearDraftPatchDraft());
  }

  private clearDraftPatchDraft(): ScenePlacementViewerState {
    this.spatial = structuredClone(this.sourceSpatial);
    this.lighting = structuredClone(this.sourceLighting);
    this.draftTransforms.clear();
    this.draftComponents.clear();
    this.draftInstanceBehaviorBindings.clear();
    this.draftObjectDefinitionBehaviorBindings.clear();
    this.draftRenames.clear();
    this.spatialCopySources.clear();
    this.draftRemovedInstanceIds.clear();
    this.draftObjectDefinitions.clear();
    this.draftDefinitionComponents.clear();
    this.draftDefinitionRenames.clear();
    this.draftDefinitionLibraries.clear();
    this.draftRemovedDefinitionIds.clear();
    this.draftClearedComponents.clear();
    this.draftComponentOverrides.clear();
    this.draftDefinitionVariants.clear();
    this.draftVariantRenames.clear();
    this.draftInstanceVariants.clear();
    this.draftInstancePrefabs.clear();
    this.draftDefinitionChildren.clear();
    this.syncComposition();
    this.draftAddedInstances.splice(0);
    this.pruneSelectionAndLocks();
    this.hoveredInstanceId = this.retainedKnownInstanceId(
      this.hoveredInstanceId,
    );
    this.pickBounds = this.createPickBounds(this.path);
    return this.state();
  }

  updateViewport(
    viewport: ScenePlacementViewport | ScenePlacementViewportOptions,
  ): ScenePlacementViewerState {
    this.viewport = scenePlacementViewport(
      viewport,
      "scenePlacementViewer.viewport",
    );
    return this.state();
  }

  exportPatch(): ScenePlacementPatch | undefined {
    const operations: ScenePlacementPatchOperation[] = [];
    let definitionEdits = false;
    let prefabEdits = false;
    for (const instance of this.sourceInstances) {
      // A prefab child is written by its prefab, not by the scene: it follows its instance's edits.
      if (this.childPlacement(instance.id) !== undefined) continue;
      if (this.draftRemovedInstanceIds.has(instance.id)) {
        operations.push({
          kind: "removeInstance",
          instanceId: instance.id,
        });
        continue;
      }
      const currentId = this.currentInstanceId(instance.id);
      if (currentId !== instance.id) {
        operations.push({
          kind: "renameInstance",
          instanceId: instance.id,
          nextInstanceId: currentId,
        });
      }
      const draft = this.draftTransforms.get(instance.id);
      if (draft !== undefined) {
        const transform = transformDiff(sourceTransform(instance), draft);
        if (hasTransformPatch(transform)) {
          const placement = this.placementsById.get(instance.id);
          if (placement === undefined || isFlatPlacement(instance, placement)) {
            operations.push({
              kind: "updateTransform",
              instanceId: currentId,
              transform,
            });
          } else {
            operations.push({
              kind: "updateResolvedTransform",
              instanceId: currentId,
              target: placementTransformTarget(placement),
              transform: inversePlacementTransform(
                placement.parentTransform,
                draft,
              ),
            });
          }
        }
      }
      // A switched instance writes what it has of its own after the switch, further down.
      const switched = this.draftInstancePrefabs.has(instance.id);
      const components = switched ? undefined : this.draftComponents.get(instance.id);
      if (components !== undefined) {
        operations.push({
          kind: "updateComponents",
          instanceId: currentId,
          components: copySceneCompositionJsonValue(components),
        });
      } else if (!switched && this.draftClearedComponents.has(instance.id)) {
        definitionEdits = true;
        operations.push({ kind: "updateComponents", instanceId: currentId, components: null });
      }
      const overrides = switched ? undefined : this.draftComponentOverrides.get(instance.id);
      if (overrides !== undefined && components === undefined) {
        prefabEdits = true;
        operations.push({
          kind: "updateComponentOverrides",
          instanceId: currentId,
          overrides: overrides === null ? null : (copySceneCompositionJsonValue(overrides) as SceneCompositionProps),
        });
      }
      if (this.draftInstanceBehaviorBindings.has(instance.id)) {
        operations.push({
          kind: "updateBehaviorBinding",
          target: {
            kind: "instance",
            instanceId: currentId,
          },
          behaviorRecipes: copyBehaviorBindingPatch(
            this.draftInstanceBehaviorBindings.get(
              instance.id,
            ) as ScenePlacementBehaviorBindingPatch,
          ),
        });
      }
    }
    for (const [id, behaviorRecipes] of this
      .draftObjectDefinitionBehaviorBindings) {
      operations.push({
        kind: "updateBehaviorBinding",
        target: {
          kind: "objectDefinition",
          id,
        },
        behaviorRecipes: copyBehaviorBindingPatch(behaviorRecipes),
      });
    }
    // Source definitions are edited under their source ids, then renamed, before anything names the new id.
    for (const [id, components] of this.draftDefinitionComponents) {
      definitionEdits = true;
      operations.push({
        kind: "updateObjectDefinition",
        id,
        components: copySceneCompositionJsonValue(components),
      });
    }
    for (const [id, library] of this.draftDefinitionLibraries) {
      prefabEdits = true;
      operations.push({ kind: "moveObjectDefinition", id, library });
    }
    // Variants change under the saved definition id; an instance takes a variant once it exists, and a
    // variant goes once no instance uses it.
    const variantRemovals: ScenePlacementPatchOperation[] = [];
    for (const [id, variants] of this.draftDefinitionVariants) {
      const source = this.sourceCompositionSpec.prefabs[id]?.variants ?? {};
      const renames = this.draftVariantRenames.get(id) ?? {};
      const fromSource = new Set<string>();
      for (const [sourceVariant, saved] of Object.entries(source)) {
        const current = renames[sourceVariant] ?? sourceVariant;
        const next = variants[current];
        if (next === undefined) {
          variantRemovals.push({ kind: "removeObjectDefinitionVariant", id, variantId: sourceVariant });
          continue;
        }
        fromSource.add(current);
        if (current !== sourceVariant)
          operations.push({ kind: "renameObjectDefinitionVariant", id, variantId: sourceVariant, nextVariantId: current });
        const change = variantPropsChange(saved.props, next.props);
        if (change !== undefined) operations.push({ kind: "updateObjectDefinitionVariant", id, variantId: current, ...change });
      }
      for (const [current, variant] of Object.entries(variants))
        if (!fromSource.has(current))
          operations.push({ kind: "addObjectDefinitionVariant", id, variantId: current, variant: copySceneCompositionPrefabVariant(variant) });
      prefabEdits = true;
    }
    // Children are written under the saved definition ids too, after the variants they may name exist.
    for (const [id, children] of this.draftDefinitionChildren) {
      prefabEdits = true;
      const source = this.sourceCompositionSpec.prefabs[id]?.children ?? [];
      const renamedVariant = (child: SceneCompositionPrefabChildSpec) =>
        child.variant === undefined ? undefined : this.draftVariantRenames.get(child.prefab)?.[child.variant] ?? child.variant;
      for (const saved of source)
        if (!children.some((child) => child.id === saved.id))
          operations.push({ kind: "removeObjectDefinitionChild", id, childId: saved.id });
      for (const child of children) {
        const saved = source.find((candidate) => candidate.id === child.id);
        const variant = renamedVariant(child);
        if (saved === undefined || saved.prefab !== child.prefab) {
          if (saved !== undefined) operations.push({ kind: "removeObjectDefinitionChild", id, childId: saved.id });
          operations.push({
            kind: "addObjectDefinitionChild",
            id,
            child: copySceneCompositionPrefabChild({ ...child, ...(variant === undefined ? {} : { variant }) }),
          });
          continue;
        }
        const changes: ScenePlacementObjectDefinitionChildChanges = {};
        for (const key of ["x", "y", "rotationRadians", "layer"] as const)
          if ((child[key] ?? 0) !== (saved[key] ?? 0)) changes[key] = child[key] ?? 0;
        if ((child.scale ?? 1) !== (saved.scale ?? 1)) changes.scale = child.scale ?? 1;
        if (child.variant !== saved.variant) changes.variant = variant ?? null;
        if (Object.keys(changes).length > 0)
          operations.push({ kind: "updateObjectDefinitionChild", id, childId: child.id, changes });
      }
    }
    for (const [instanceId, variant] of this.draftInstanceVariants) {
      if (this.draftRemovedInstanceIds.has(instanceId) || this.draftInstancePrefabs.has(instanceId)) continue;
      prefabEdits = true;
      operations.push({ kind: "updateInstanceVariant", instanceId: this.currentInstanceId(instanceId), variant });
    }
    operations.push(...variantRemovals);
    for (const [id, nextId] of this.draftDefinitionRenames) {
      definitionEdits = true;
      operations.push({ kind: "renameObjectDefinition", id, nextId });
    }
    for (const [id, definition] of this.draftObjectDefinitions) {
      if (definition.library !== undefined) prefabEdits = true;
      if (Object.values(definition.variants ?? {}).some((variant) => variant.props?.[DATA_SCENE_COMPONENT_OVERRIDES_PROP] !== undefined))
        prefabEdits = true;
      const behaviorRecipes = behaviorBindingPatchFromProps(
        definition.props,
        this.behaviorBindingProp(),
      );
      operations.push({
        kind: "addObjectDefinition",
        id,
        definition: copyObjectDefinitionWithoutBehaviorBinding(
          definition,
          this.behaviorBindingProp(),
        ),
      });
      if (behaviorRecipes !== undefined) {
        operations.push({
          kind: "updateBehaviorBinding",
          target: {
            kind: "objectDefinition",
            id,
          },
          behaviorRecipes,
        });
      }
    }
    // An instance switches once its new definition exists, renamed or added above; the switch drops
    // its variant and its own values, so what it has of its own afterwards is written after it.
    for (const [instanceId, prefab] of this.draftInstancePrefabs) {
      if (this.draftRemovedInstanceIds.has(instanceId)) continue;
      prefabEdits = true;
      const currentId = this.currentInstanceId(instanceId);
      const own = this.switchedInstanceOwnValues(instanceId);
      operations.push({ kind: "updateInstancePrefab", instanceId: currentId, prefab });
      if (own.variant !== undefined) operations.push({ kind: "updateInstanceVariant", instanceId: currentId, variant: own.variant });
      if (own.components !== undefined)
        operations.push({ kind: "updateComponents", instanceId: currentId, components: copySceneCompositionJsonValue(own.components) });
      else if (own.overrides !== undefined)
        operations.push({
          kind: "updateComponentOverrides",
          instanceId: currentId,
          overrides: copySceneCompositionJsonValue(own.overrides) as SceneCompositionProps,
        });
    }
    for (const draft of this.draftAddedInstances) {
      if (draft.instance.props?.[DATA_SCENE_COMPONENT_OVERRIDES_PROP] !== undefined) prefabEdits = true;
      const behaviorRecipes = behaviorBindingPatchFromProps(
        draft.instance.props,
        this.behaviorBindingProp(),
      );
      operations.push({
        kind: "addInstance",
        fragment: draft.fragment,
        instance: copyInstanceWithoutBehaviorBinding(
          draft.instance,
          this.behaviorBindingProp(),
        ),
      });
      if (behaviorRecipes !== undefined) {
        operations.push({
          kind: "updateBehaviorBinding",
          target: {
            kind: "instance",
            instanceId: requiredPlacementInstanceId(
              draft.instance.id,
              "scenePlacementViewer.draftAddedInstances.id",
            ),
          },
          behaviorRecipes,
        });
      }
    }
    // Last, once the removals above have released every instance that named them.
    for (const id of this.draftRemovedDefinitionIds) {
      definitionEdits = true;
      operations.push({ kind: "removeObjectDefinition", id });
    }
    const spatial = diffSceneSpatialPatch(
      this.sourceSpatial,
      this.spatial,
      this.draftRenames,
      this.spatialCopySources,
    );
    const lightingChanged = JSON.stringify(this.sourceLighting) !== JSON.stringify(this.lighting);
    if (operations.length === 0 && !spatial && !lightingChanged) {
      return undefined;
    }
    return {
      format: SCENE_PLACEMENT_PATCH_FORMAT,
      version: prefabEdits ? SCENE_PLACEMENT_PATCH_PREFAB_VERSION
        : definitionEdits ? SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION
        : lightingChanged ? 4 : spatial ? 3 : SCENE_PLACEMENT_PATCH_VERSION,
      ...(spatial ? { spatial } : {}),
      ...(lightingChanged ? { lighting: structuredClone(this.lighting ?? null) } : {}),
      operations,
    };
  }

  /**
   * What a switched source instance has of its own now: the saved values the drafts have not
   * replaced or dropped. A draft can go back to equal the saved value and so be gone itself.
   */
  private switchedInstanceOwnValues(instanceId: string): {
    variant?: string;
    components?: SceneCompositionJsonValue;
    overrides?: SceneCompositionJsonValue;
  } {
    const raw = this.sourceCompositionSpec.fragments?.[this.fragment]?.instances?.find((candidate) => candidate.id === instanceId);
    const components = this.draftComponents.get(instanceId) ??
      (this.draftClearedComponents.has(instanceId) ? undefined : raw?.props?.[DATA_SCENE_COMPONENTS_PROP]);
    const overrides = components !== undefined
      ? undefined
      : this.draftComponentOverrides.has(instanceId)
        ? (this.draftComponentOverrides.get(instanceId) ?? undefined)
        : raw?.props?.[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
    const variant = this.draftInstanceVariants.has(instanceId)
      ? (this.draftInstanceVariants.get(instanceId) ?? undefined)
      : raw?.variant === undefined ? undefined : (this.draftVariantRenames.get(raw.prefab)?.[raw.variant] ?? raw.variant);
    return {
      ...(variant === undefined ? {} : { variant }),
      ...(components === undefined ? {} : { components }),
      ...(overrides === undefined ? {} : { overrides }),
    };
  }

  private overriddenComponentPaths(ref: ScenePlacementInstanceRef): { overriddenComponentPaths?: string[] } {
    const overrides = this.refComponentOverrides(ref);
    return overrides === undefined
      ? {}
      : { overriddenComponentPaths: dataSceneComponentOverridePaths(overrides, this.overridableComponents(ref)) };
  }

  private viewerInstance(
    ref: ScenePlacementInstanceRef,
  ): ScenePlacementViewerInstance {
    const instance = this.resolvedInstanceForRef(ref);
    return this.summarizedInstance(instance, ref.kind === "source" ? ref.instance.id : instance.id, {
      ownsComponents: this.refOwnsComponents(ref),
      ...this.overriddenComponentPaths(ref),
      ...this.prefabChildSummary(ref),
    });
  }

  /** The prefab children of an instance added in the draft, as the composition would place them. */
  private addedChildPlacements(ref: Extract<ScenePlacementInstanceRef, { kind: "added" }>): ResolvedSceneCompositionPlacementInstance[] {
    const parent = this.resolvedInstanceForRef(ref);
    if (this.prefabForId(parent.prefab)?.children === undefined) return [];
    return instantiatePrefabChildren(this.composition, parent, ref.draft.fragment, "scenePlacementViewer.addedInstances");
  }

  private addedChildViewerInstances(ref: Extract<ScenePlacementInstanceRef, { kind: "added" }>): ScenePlacementViewerInstance[] {
    return this.addedChildPlacements(ref).flatMap(({ instance, placement }) =>
      placement.kind === "prefabChildInstance"
        ? [this.summarizedInstance(instance, instance.id, {
            ownsComponents: false,
            prefabChild: { instanceId: placement.rootInstanceId, prefab: placement.prefab, childId: placement.childId },
          })]
        : []);
  }

  /** An added instance's child named `instanceId`, with the added instance that placed it. */
  private addedChild(instanceId: string): { rootInstanceId: string; prefab: string; childId: string } | undefined {
    for (const ref of this.visibleInstanceRefs()) {
      if (ref.kind !== "added" || !instanceId.startsWith(`${String(ref.draft.instance.id)}/`)) continue;
      for (const { instance, placement } of this.addedChildPlacements(ref))
        if (instance.id === instanceId && placement.kind === "prefabChildInstance")
          return { rootInstanceId: placement.rootInstanceId, prefab: placement.prefab, childId: placement.childId };
    }
    return undefined;
  }

  /** An edit that names a child of an added instance says what to edit instead. */
  private assertNotAddedChild(instanceId: string): void {
    const child = this.addedChild(instanceId);
    if (child !== undefined)
      throw new Error(
        `Scene instance '${instanceId}' is child '${child.childId}' of prefab '${child.prefab}'. ` +
          `Move '${child.rootInstanceId}' or edit the prefab's children instead.`,
      );
  }

  private summarizedInstance(
    instance: ResolvedSceneCompositionInstance,
    entityInstanceId: string,
    own: Pick<ScenePlacementViewerInstance, "ownsComponents" | "overriddenComponentPaths" | "prefabChild">,
  ): ScenePlacementViewerInstance {
    const classification = classifySceneInstance(instance, {
      behaviorProp: this.behaviorProp,
      path: `scenePlacementViewer.instances.${instance.id}`,
    });
    const entity = this.instanceHandleRegistry?.get(entityInstanceId, {
      validateLive: this.validateLiveHandles,
      path: `scenePlacementViewer.instances.${instance.id}.entity`,
    });
    const transform = this.transformFor(instance);
    const components = this.inlineComponentsForInstance(
      instance,
      `scenePlacementViewer.instances.${instance.id}`,
    );
    return {
      instanceId: instance.id,
      sourceId: instance.sourceId,
      prefab: instance.prefab,
      ...(instance.variant === undefined ? {} : { variant: instance.variant }),
      role: classification.kind,
      hasDataSceneComponents: classification.hasDataSceneComponents,
      ownsComponents: own.ownsComponents,
      ...(own.overriddenComponentPaths === undefined ? {} : { overriddenComponentPaths: own.overriddenComponentPaths }),
      ...templateOwnership(instance.props),
      ...(components === undefined
        ? {}
        : {
            visual: copyResolvedDataSceneObjectVisual(components.visual),
            collider: copyResolvedDataSceneCollider(components.collider),
            componentLayer: { ...components.layer },
            ...copyDataSceneBody(components.body),
          }),
      behaviorProfiles: [...classification.behaviorProfiles],
      ...(entity === undefined
        ? {}
        : { entity: copyGameplayEntityHandle(entity) }),
      ...(own.prefabChild === undefined ? {} : { prefabChild: own.prefabChild }),
      transform: {
        x: transform.x,
        y: transform.y,
        rotationRadians: transform.rotationRadians,
        scale: transform.scale,
        layer: transform.layer,
      },
    };
  }

  private objectDefinitions(): readonly ScenePlacementObjectDefinitionSummary[] {
    const prefabs = [
      ...Object.values(this.composition.prefabs)
        .filter((prefab) => this.isSourceDefinition(prefab.id))
        .map((prefab) =>
          prefabWithBehaviorBindingDraft(
            prefab,
            this.draftObjectDefinitionBehaviorBindings.get(this.sourceDefinitionId(prefab.id)),
            this.behaviorBindingProp(),
          ),
        ),
      ...Array.from(this.draftObjectDefinitions, ([id, definition]) =>
        resolvedDraftObjectDefinition(
          id,
          definition,
          "scenePlacementViewer.draftObjectDefinitions",
        ),
      ),
    ];
    return prefabs.map((prefab) => {
      const components = this.inlineComponentsForProps(
        prefab.props,
        `scenePlacementViewer.objectDefinitions.${prefab.id}`,
      );
      return {
        id: prefab.id,
        ...(prefab.library === undefined ? {} : { library: prefab.library }),
        variants: Object.keys(prefab.variants),
        variantDetails: Object.keys(prefab.variants).map((variantId) =>
          this.variantSummary(prefab, variantId, this.variantsOf(prefab.id)[variantId])),
        children: (prefab.children ?? []).map((child) => ({
          id: child.id,
          prefab: child.prefab,
          ...(child.variant === undefined ? {} : { variant: child.variant }),
          transform: { x: child.x, y: child.y, rotationRadians: child.rotationRadians, scale: child.scale, layer: child.layer },
        })),
        childUseCount: this.childUsers(prefab.id).length,
        instanceCount: this.definitionUsers(prefab.id).length,
        ownComponentsCount: this.definitionOwnComponentsCount(prefab.id),
        overriddenComponentsCount: this.definitionOverriddenComponentsCount(prefab.id),
        ...templateOwnership(prefab.props),
        hasDataSceneComponents: components !== undefined,
        ...(components === undefined
          ? {}
          : {
              visual: copyResolvedDataSceneObjectVisual(components.visual),
              collider: copyResolvedDataSceneCollider(components.collider),
              componentLayer: { ...components.layer },
              ...copyDataSceneBody(components.body),
            }),
        behaviorProfiles: behaviorProfilesForProps(
          prefab.props,
          this.behaviorBindingProp(),
          `scenePlacementViewer.objectDefinitions.${prefab.id}.props`,
        ),
      };
    });
  }

  private transformFor(
    instance: ResolvedSceneCompositionInstance,
  ): ScenePlacementTransform {
    const source =
      this.instancesById.get(instance.sourceId) ??
      this.instancesById.get(instance.id);
    if (source !== undefined) {
      return this.draftTransforms.get(source.id) ?? sourceTransform(instance);
    }
    return sourceTransform(instance);
  }

  private createPickBounds(path: string): readonly ScenePlacementPickBounds[] {
    const bounds: ScenePlacementPickBounds[] = [];
    for (const ref of this.visibleInstanceRefs()) {
      const instance = this.resolvedInstanceForRef(ref);
      const components = this.inlineComponentsForInstance(
        instance,
        `${path}.instances.${instance.id}`,
      );
      if (components === undefined) {
        continue;
      }
      const transform = this.transformFor(instance);
      const geometry = scenePlacementVisualGeometry(
        components.visual,
        transform,
      );
      const depthSorted = components.visual.kind === "sprite" && components.visual.depthSort === "hd2d";
      bounds.push({
        lockKey: this.refKey(ref),
        instanceId: instance.id,
        renderLayer: components.visual.kind === "sprite" ? components.visual.layer ?? transform.layer : transform.layer,
        floorId: depthSorted ? components.body?.heightSpan?.floorId ?? 0 : 0,
        elevation: depthSorted ? Math.fround((components.body?.type === undefined ? components.body?.elevation : components.body.heightSpan?.elevation) ?? 0) : 0,
        // Match the f32 values sent at spawn and each native arithmetic step.
        footY: depthSorted && components.visual.kind === "sprite" ? Math.fround(Math.fround(transform.y) + Math.fround(Math.fround(components.visual.height * transform.scale) * Math.fround(1 - Math.fround(components.visual.originY ?? 0.5)))) : 0,
        sortOrder: components.visual.kind === "sprite" ? Math.fround(components.visual.sortOrder ?? 0) : 0,
        ...geometry,
        cos: Math.cos(geometry.rotationRadians),
        sin: Math.sin(geometry.rotationRadians),
      });
    }
    return bounds.sort((a, b) => a.renderLayer - b.renderLayer || a.floorId - b.floorId || compareDrawFloat(a.elevation, b.elevation) || compareDrawFloat(a.footY, b.footY) || compareDrawFloat(a.sortOrder, b.sortOrder));
  }

  private inlineComponentsForInstance(
    instance: ResolvedSceneCompositionInstance,
    path: string,
  ): Extract<ResolvedDataSceneComponents, { mode: "inline" }> | undefined {
    if (instance.props[DATA_SCENE_COMPONENTS_PROP] === undefined) {
      return undefined;
    }
    const components = resolveDataSceneInstanceComponents(instance, {
      allowTemplate: this.componentTemplates !== undefined,
      componentTemplates: this.componentTemplates,
      path,
    });
    return components.mode === "inline" ? components : undefined;
  }

  private inlineComponentsForProps(
    props: SceneCompositionProps,
    path: string,
  ): Extract<ResolvedDataSceneComponents, { mode: "inline" }> | undefined {
    if (props[DATA_SCENE_COMPONENTS_PROP] === undefined) {
      return undefined;
    }
    const components = resolveDataSceneComponentsSpec(
      props[DATA_SCENE_COMPONENTS_PROP],
      {
        allowTemplate: this.componentTemplates !== undefined,
        componentTemplates: this.componentTemplates,
        path: `${path}.props.${DATA_SCENE_COMPONENTS_PROP}`,
      },
    );
    return components.mode === "inline" ? components : undefined;
  }

  private prefabForId(id: string): ResolvedSceneCompositionPrefab | undefined {
    if (this.isSourceDefinition(id)) {
      return prefabWithBehaviorBindingDraft(
        this.composition.prefabs[id],
        this.draftObjectDefinitionBehaviorBindings.get(this.sourceDefinitionId(id)),
        this.behaviorBindingProp(),
      );
    }
    const draft = this.draftObjectDefinitions.get(id);
    return draft === undefined
      ? undefined
      : resolvedDraftObjectDefinition(
          id,
          draft,
          "scenePlacementViewer.draftObjectDefinitions",
        );
  }

  private pickInstanceIdAtWorld(
    point: ScenePlacementPoint,
  ): string | undefined {
    for (let index = this.pickBounds.length - 1; index >= 0; index -= 1) {
      const bounds = this.pickBounds[index];
      if (bounds === undefined || this.lockedKeys.has(bounds.lockKey) || this.lockedLayers.has(bounds.renderLayer) || this.hiddenLayers.has(bounds.renderLayer)) {
        continue;
      }
      const dx = point.x - bounds.x;
      const dy = point.y - bounds.y;
      const localX = dx * bounds.cos + dy * bounds.sin;
      const localY = -dx * bounds.sin + dy * bounds.cos;
      if (
        Math.abs(localX) <= bounds.width * 0.5 &&
        Math.abs(localY) <= bounds.height * 0.5
      ) {
        return bounds.instanceId;
      }
    }
    return undefined;
  }

  private optionalKnownInstanceId(
    instanceId: string | undefined,
    path: string,
  ): string | undefined {
    if (instanceId === undefined) {
      return undefined;
    }
    if (this.instanceRefForId(instanceId) === undefined) {
      throw gameplayAuthoringDiagnosticError(
        path,
        `references unknown scene instance '${instanceId}'`,
      );
    }
    return instanceId;
  }

  private knownInstanceRef(
    instanceId: string,
    path: string,
  ): ScenePlacementInstanceRef {
    const ref = this.instanceRefForId(instanceId);
    if (ref === undefined) {
      this.assertNotAddedChild(instanceId);
      throw gameplayAuthoringDiagnosticError(
        path,
        `references unknown scene instance '${instanceId}'`,
      );
    }
    return ref;
  }

  private visibleInstanceRefs(): ScenePlacementInstanceRef[] {
    const refs: ScenePlacementInstanceRef[] = [];
    for (const instance of this.sourceInstances) {
      const child = this.childPlacement(instance.id);
      if (!this.draftRemovedInstanceIds.has(child?.rootInstanceId ?? instance.id)) {
        refs.push({ kind: "source", instance });
      }
    }
    this.draftAddedInstances.forEach((draft, index) =>
      refs.push({ kind: "added", draft, index }),
    );
    return refs;
  }

  private instanceRefForId(
    instanceId: string,
    ignore?: ScenePlacementInstanceRef,
  ): ScenePlacementInstanceRef | undefined {
    for (const ref of this.visibleInstanceRefs()) {
      if (sameInstanceRef(ref, ignore)) {
        continue;
      }
      if (this.resolvedInstanceForRef(ref).id === instanceId) {
        return ref;
      }
    }
    return undefined;
  }

  private resolvedInstanceForRef(
    ref: ScenePlacementInstanceRef,
  ): ResolvedSceneCompositionInstance {
    if (ref.kind === "source") {
      const currentId = this.currentInstanceId(ref.instance.id);
      const transform =
        this.draftTransforms.get(ref.instance.id) ??
        this.prefabChildTransform(ref.instance) ??
        sourceTransform(ref.instance);
      const props: Record<string, SceneCompositionJsonValue> = {
        ...ref.instance.props,
      };
      if (this.draftComponents.has(ref.instance.id)) {
        props[DATA_SCENE_COMPONENTS_PROP] = this.draftComponents.get(
          ref.instance.id,
        ) as SceneCompositionJsonValue;
      }
      if (this.draftInstanceBehaviorBindings.has(ref.instance.id)) {
        props[this.behaviorBindingProp()] = behaviorBindingPropsValue(
          this.draftInstanceBehaviorBindings.get(
            ref.instance.id,
          ) as ScenePlacementBehaviorBindingPatch,
        );
      }
      return {
        ...ref.instance,
        id: currentId,
        ...transform,
        props,
      };
    }
    return resolveDraftAddedInstance(
      (prefabId) => this.prefabForId(prefabId),
      ref.draft.instance,
      "scenePlacementViewer.addedInstances",
    );
  }

  private currentInstanceId(sourceInstanceId: string): string {
    const renamed = this.draftRenames.get(sourceInstanceId);
    if (renamed !== undefined) return renamed;
    // A prefab child is named after the instance that placed it, so it follows that instance's rename.
    const child = this.childPlacement(sourceInstanceId);
    return child === undefined
      ? sourceInstanceId
      : this.currentInstanceId(child.rootInstanceId) + sourceInstanceId.slice(child.rootInstanceId.length);
  }

  /** The placement of a source instance a prefab child became; undefined for any other instance. */
  private childPlacement(sourceInstanceId: string): SceneCompositionPrefabChildPlacement | undefined {
    const placement = this.placementsById.get(sourceInstanceId);
    return placement?.kind === "prefabChildInstance" ? placement : undefined;
  }

  /** Where a prefab child is now: the same place relative to its root as when it was resolved. */
  private prefabChildTransform(instance: ResolvedSceneCompositionInstance): ScenePlacementTransform | undefined {
    const child = this.childPlacement(instance.id);
    if (child === undefined) return undefined;
    const moved = this.draftTransforms.get(child.rootInstanceId);
    const root = this.instancesById.get(child.rootInstanceId);
    if (moved === undefined || root === undefined) return undefined;
    return composePlacementTransform(moved, inversePlacementTransform(sourceTransform(root), sourceTransform(instance)));
  }

  private prefabChildSummary(ref: ScenePlacementInstanceRef): Pick<ScenePlacementViewerInstance, "prefabChild"> {
    const child = ref.kind === "source" ? this.childPlacement(ref.instance.id) : undefined;
    return child === undefined
      ? {}
      : { prefabChild: { instanceId: this.currentInstanceId(child.rootInstanceId), prefab: child.prefab, childId: child.childId } };
  }

  /** Selecting a prefab child selects the instance that placed it; the child moves only with it. */
  private selectableInstanceId(instanceId: string): string {
    const ref = this.instanceRefForId(instanceId);
    if (ref === undefined) return this.addedChild(instanceId)?.rootInstanceId ?? instanceId;
    const child = ref.kind === "source" ? this.childPlacement(ref.instance.id) : undefined;
    return child === undefined ? instanceId : this.currentInstanceId(child.rootInstanceId);
  }

  private refId(ref: ScenePlacementInstanceRef): string {
    return ref.kind === "source"
      ? this.currentInstanceId(ref.instance.id)
      : String(ref.draft.instance.id);
  }

  private refKey(ref: ScenePlacementInstanceRef): string {
    return ref.kind === "source"
      ? `source:${ref.instance.id}`
      : `added:${ref.draft.key}`;
  }

  private assertUnlocked(ref: ScenePlacementInstanceRef): void {
    const child = ref.kind === "source" ? this.childPlacement(ref.instance.id) : undefined;
    if (child !== undefined)
      throw new Error(
        `Scene instance '${this.refId(ref)}' is child '${child.childId}' of prefab '${child.prefab}'. ` +
          `Move '${this.currentInstanceId(child.rootInstanceId)}' or edit the prefab's children instead.`,
      );
    if (this.isRefLocked(ref) || this.hiddenLayers.has(this.renderLayer(ref)))
      throw new Error(
        `Scene instance '${this.refId(ref)}' is locked. Unlock it before editing.`,
      );
  }

  private renderLayer(ref: ScenePlacementInstanceRef): number {
    const instance = this.viewerInstance(ref);
    return instance.visual?.kind === "sprite" ? instance.visual.layer ?? instance.transform.layer : instance.transform.layer;
  }

  private isRefLocked(ref: ScenePlacementInstanceRef): boolean {
    return this.lockedKeys.has(this.refKey(ref)) || (this.lockedLayers.size > 0 && this.lockedLayers.has(this.renderLayer(ref)));
  }

  private checkedRefs(
    ids: readonly string[],
    path: string,
    unlocked = true,
  ): ScenePlacementInstanceRef[] {
    const byId = new Map(
      this.visibleInstanceRefs().map((ref) => [this.refId(ref), ref]),
    );
    const seen = new Set<string>();
    return ids.map((id) => {
      const ref = byId.get(id);
      if (!ref) {
        this.assertNotAddedChild(id);
        throw gameplayAuthoringDiagnosticError(
          path,
          `references unknown scene instance '${id}'`,
        );
      }
      if (seen.has(id))
        throw gameplayAuthoringDiagnosticError(
          path,
          `duplicate scene instance '${id}'`,
        );
      seen.add(id);
      if (unlocked) this.assertUnlocked(ref);
      return ref;
    });
  }

  private pruneSelectionAndLocks(): void {
    const refs = this.visibleInstanceRefs();
    const ids = new Set(refs.filter(ref => !this.hiddenLayers.size || !this.hiddenLayers.has(this.renderLayer(ref))).map((ref) => this.refId(ref)));
    const keys = new Set(refs.map((ref) => this.refKey(ref)));
    this.selectedInstanceIds = this.selectedInstanceIds.filter((id) =>
      ids.has(id),
    );
    // Locks are UI state, outside history. Retain hidden identities until a draft
    // edit/gesture succeeds so cancel and failed validation cannot unlock objects.
    if (
      !this.editingDraft &&
      this.history.state().transactionLabel === undefined
    )
      for (const key of this.lockedKeys)
        if (!keys.has(key)) this.lockedKeys.delete(key);
  }

  private retargetSelectedAndHovered(previous: string, next: string): void {
    this.selectedInstanceIds = this.selectedInstanceIds.map((id) =>
      id === previous ? next : id,
    );
    if (this.hoveredInstanceId === previous) {
      this.hoveredInstanceId = next;
    }
  }

  private clearSelectedAndHovered(instanceId: string): void {
    this.selectedInstanceIds = this.selectedInstanceIds.filter(
      (id) => id !== instanceId,
    );
    if (this.hoveredInstanceId === instanceId) {
      this.hoveredInstanceId = undefined;
    }
  }

  private retainedKnownInstanceId(
    instanceId: string | undefined,
  ): string | undefined {
    return instanceId === undefined ||
      this.instanceRefForId(instanceId) === undefined
      ? undefined
      : instanceId;
  }

  private behaviorBindingProp(): string {
    return this.behaviorProp ?? GAMEPLAY_BEHAVIOR_BINDING_PROP;
  }

  private assertFlatInstancePatch(
    instance: ResolvedSceneCompositionInstance,
    path: string,
  ): void {
    const placement = this.placementsById.get(instance.id);
    if (placement !== undefined && !isFlatPlacement(instance, placement)) {
      throw gameplayAuthoringDiagnosticError(
        path,
        "included scene instances currently support transform patches only",
      );
    }
  }
}

interface ScenePlacementDraftAddedInstance {
  key: number;
  fragment: string;
  instance: SceneCompositionFragmentInstanceSpec;
}

type ScenePlacementInstanceRef =
  | { kind: "source"; instance: ResolvedSceneCompositionInstance }
  | { kind: "added"; draft: ScenePlacementDraftAddedInstance; index: number };

function sameInstanceRef(
  left: ScenePlacementInstanceRef,
  right: ScenePlacementInstanceRef | undefined,
): boolean {
  if (right === undefined || left.kind !== right.kind) {
    return false;
  }
  if (left.kind === "source" && right.kind === "source") {
    return left.instance.id === right.instance.id;
  }
  if (left.kind === "added" && right.kind === "added") {
    return left.index === right.index;
  }
  return false;
}

function resolveDraftAddedInstance(
  prefabForId: (prefabId: string) => ResolvedSceneCompositionPrefab | undefined,
  instance: SceneCompositionFragmentInstanceSpec,
  path: string,
): ResolvedSceneCompositionInstance {
  const id = requiredPlacementInstanceId(instance.id, `${path}.id`);
  const prefabId = requiredPlacementInstanceId(
    instance.prefab,
    `${path}.prefab`,
  );
  const prefab = prefabForId(prefabId);
  if (prefab === undefined) {
    throw gameplayAuthoringDiagnosticError(
      `${path}.prefab`,
      `references unknown prefab '${prefabId}'`,
    );
  }
  const variantId =
    instance.variant === undefined
      ? undefined
      : requiredPlacementInstanceId(instance.variant, `${path}.variant`);
  const variant =
    variantId === undefined ? undefined : prefab.variants[variantId];
  if (variantId !== undefined && variant === undefined) {
    throw gameplayAuthoringDiagnosticError(
      `${path}.variant`,
      `references unknown variant '${variantId}' for prefab '${prefabId}'`,
    );
  }
  const inheritedProps = variant?.props ?? prefab.props;
  const ownProps = instance.props ?? {};
  // Field overrides are applied by the resolver's own rule, so an added instance reads like a saved one.
  const layered = ownProps[DATA_SCENE_COMPONENT_OVERRIDES_PROP] === undefined
    ? undefined
    : mergePropsLayer(inheritedProps, ownProps, `${path}.props`);
  return {
    id,
    sourceId: id,
    prefab: prefabId,
    ...(variantId === undefined ? {} : { variant: variantId }),
    ...resolvedDraftTransform(instance, path),
    props: layered?.props ?? mergeScenePlacementProps(inheritedProps, ownProps),
    ...(layered?.overrides === undefined ? {} : { componentOverrides: layered.overrides, inheritedComponents: layered.inherited }),
  };
}

function validateDraftInstancePrefab(
  prefabForId: (prefabId: string) => ResolvedSceneCompositionPrefab | undefined,
  instance: SceneCompositionFragmentInstanceSpec,
  path: string,
): void {
  validatePlacementInstanceProps(instance.props, `${path}.props`);
  resolveDraftAddedInstance(prefabForId, instance, path);
}

function resolvedDraftTransform(
  instance: SceneCompositionFragmentInstanceSpec,
  path: string,
): ScenePlacementTransform {
  return {
    x: finiteTransformNumber(instance.x ?? 0, `${path}.x`),
    y: finiteTransformNumber(instance.y ?? 0, `${path}.y`),
    rotationRadians: finiteTransformNumber(
      instance.rotationRadians ?? 0,
      `${path}.rotationRadians`,
    ),
    scale: positiveTransformNumber(instance.scale ?? 1, `${path}.scale`),
    layer: finiteTransformNumber(instance.layer ?? 0, `${path}.layer`),
  };
}

function requiredPlacementInstanceId(value: unknown, path: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw gameplayAuthoringDiagnosticError(path, "must be a non-empty string");
  }
  return value;
}

function validatePlacementInstanceProps(
  props: SceneCompositionProps | undefined,
  path: string,
): void {
  if (props === undefined) {
    return;
  }
  for (const key of Object.keys(props)) {
    if (key === "tileMapImport") { validateTileMapImportMetadata(props[key], `${path}.${key}`); continue; }
    if (key === DATA_SCENE_COMPONENT_OVERRIDES_PROP) {
      if (!isScenePlacementJsonObject(props[key]) || props[DATA_SCENE_COMPONENTS_PROP] !== undefined)
        throw gameplayAuthoringDiagnosticError(
          `${path}.${key}`,
          "must be an object of changed fields, on an instance without props.components of its own",
        );
      continue;
    }
    if (key !== DATA_SCENE_COMPONENTS_PROP) {
      throw gameplayAuthoringDiagnosticError(
        `${path}.${key}`,
        "placement patches may only write UI-owned props.components",
      );
    }
  }
}

function mergeScenePlacementProps(
  base: SceneCompositionProps,
  override: SceneCompositionProps,
): SceneCompositionProps {
  const result: Record<string, SceneCompositionJsonValue> = {};
  for (const [key, value] of Object.entries(base)) {
    result[key] = copySceneCompositionJsonValue(value);
  }
  for (const [key, value] of Object.entries(override)) {
    const previous = result[key];
    result[key] =
      key !== DATA_SCENE_COMPONENTS_PROP &&
      isScenePlacementJsonObject(previous) &&
      isScenePlacementJsonObject(value)
        ? mergeScenePlacementProps(previous, value)
        : copySceneCompositionJsonValue(value);
  }
  return result;
}

function isScenePlacementJsonObject(
  value: SceneCompositionJsonValue | undefined,
): value is Readonly<Record<string, SceneCompositionJsonValue>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

class ScenePlacementPatchStoreController implements ScenePlacementPatchStore {
  private patch?: ScenePlacementPatch;

  constructor(options: CreateScenePlacementPatchStoreOptions) {
    this.patch = copyScenePlacementPatch(options.patch);
  }

  state(): ScenePlacementPatchStoreState {
    const patch = this.exportPatch();
    return {
      dirty: patch !== undefined,
      operationCount:
        (patch?.operations.length ?? 0) +
        (patch?.spatial?.operations.length ?? 0) + (patch?.lighting !== undefined ? 1 : 0),
      ...(patch === undefined ? {} : { patch }),
    };
  }

  replacePatch(patch?: ScenePlacementPatch): ScenePlacementPatchStoreState {
    this.patch = copyScenePlacementPatch(patch);
    return this.state();
  }

  exportPatch(): ScenePlacementPatch | undefined {
    return copyScenePlacementPatch(this.patch);
  }

  clear(): ScenePlacementPatchStoreState {
    this.patch = undefined;
    return this.state();
  }
}

interface ScenePlacementPickBounds extends ScenePlacementVisualGeometry {
  renderLayer: number;
  floorId: number;
  elevation: number;
  footY: number;
  sortOrder: number;
  lockKey: string;
  instanceId: string;
  cos: number;
  sin: number;
}

/** Finite native total_cmp order also places -0 before +0. */
function compareDrawFloat(left: number, right: number): number {
  return left - right || Number(Object.is(right, -0)) - Number(Object.is(left, -0));
}

function viewerComposition(
  options: CreateScenePlacementViewerOptions,
  path: string,
): ResolvedSceneCompositionSpec {
  if (
    options.document !== undefined &&
    options.sceneComposition !== undefined
  ) {
    throw gameplayAuthoringDiagnosticError(
      path,
      "must provide either document or sceneComposition, not both",
    );
  }
  if (options.document !== undefined) {
    return resolveSceneAuthoringDocument(options.document, {
      path: `${path}.document`,
      componentTemplates: options.componentTemplates,
    }).sceneComposition;
  }
  if (options.sceneComposition !== undefined) {
    return resolveSceneCompositionSpec(options.sceneComposition, {
      path: `${path}.sceneComposition`,
    });
  }
  throw gameplayAuthoringDiagnosticError(
    path,
    "must provide document or sceneComposition",
  );
}

function scenePlacementViewport(
  viewport: ScenePlacementViewport | ScenePlacementViewportOptions,
  path: string,
): ScenePlacementViewport {
  if (isScenePlacementViewport(viewport)) {
    return { ...viewport };
  }
  try {
    return createScenePlacementViewport(viewport);
  } catch (error) {
    throw gameplayAuthoringDiagnosticError(
      path,
      error instanceof Error ? error.message : String(error),
    );
  }
}

function isScenePlacementViewport(
  viewport: ScenePlacementViewport | ScenePlacementViewportOptions,
): viewport is ScenePlacementViewport {
  return (
    typeof (viewport as Partial<ScenePlacementViewport>).worldMinX ===
      "number" &&
    typeof (viewport as Partial<ScenePlacementViewport>).worldMaxX ===
      "number" &&
    typeof (viewport as Partial<ScenePlacementViewport>).worldWidth ===
      "number" &&
    typeof (viewport as Partial<ScenePlacementViewport>).worldHeight ===
      "number"
  );
}

function copyGameplayEntityHandle(
  handle: GameplayEntityHandle,
): GameplayEntityHandle {
  return {
    entityId: handle.entityId,
    entityGeneration: handle.entityGeneration,
  };
}

function copyResolvedDataSceneObjectVisual(
  visual: ResolvedDataSceneObjectVisual,
): ResolvedDataSceneObjectVisual {
  if (visual.kind === "primitive") {
    return {
      kind: "primitive",
      shape: visual.shape,
      ...(visual.color === undefined ? {} : { color: visual.color }),
      width: visual.width,
      height: visual.height,
      ...(visual.radius === undefined ? {} : { radius: visual.radius }),
      bounds: { ...visual.bounds },
    };
  }
  return {
    kind: "sprite",
    texture: { ...visual.texture },
    ...(visual.nineSlice === undefined ? {} : { nineSlice: { ...visual.nineSlice } }),
    width: visual.width,
    height: visual.height,
    frame: { ...visual.frame },
    ...(visual.animation === undefined
      ? {}
      : { animation: { ...visual.animation } }),
    originX: visual.originX,
    originY: visual.originY,
    ...(visual.layer === undefined ? {} : { layer: visual.layer }),
    ...(visual.sortOrder === undefined ? {} : { sortOrder: visual.sortOrder }),
    ...(visual.depthSort === undefined ? {} : { depthSort: visual.depthSort }),
    ...(visual.tint === undefined ? {} : { tint: visual.tint }),
    ...(visual.color === undefined ? {} : { color: visual.color }),
    bounds: { ...visual.bounds },
  };
}

function copyDataSceneBody(body: DataSceneBodySpec | undefined): {
  body?: DataSceneBodySpec;
} {
  return body === undefined ? {} : { body: structuredClone(body) };
}

function copyResolvedDataSceneCollider(
  collider: ResolvedDataSceneColliderComponent,
): ResolvedDataSceneColliderComponent {
  switch (collider.type) {
    case "none":
      return { type: "none" };
    case "aabb":
    case "circle":
    case "capsule":
    case "orientedBox":
      return { ...collider };
    case "convexPolygon":
      return {
        ...collider,
        vertices: collider.vertices.map((vertex) => ({ ...vertex })),
      };
  }
}

function sourceTransform(
  instance: ResolvedSceneCompositionInstance,
): ScenePlacementTransform {
  return {
    x: instance.x,
    y: instance.y,
    rotationRadians: instance.rotationRadians,
    scale: instance.scale,
    layer: instance.layer,
  };
}

function isFlatPlacement(
  instance: ResolvedSceneCompositionInstance,
  placement: SceneCompositionInstancePlacement,
): boolean {
  return (
    placement.kind === "fragmentInstance" &&
    placement.instanceId === instance.id &&
    placement.parentTransform.x === 0 &&
    placement.parentTransform.y === 0 &&
    placement.parentTransform.rotationRadians === 0 &&
    placement.parentTransform.scale === 1 &&
    placement.parentTransform.layer === 0
  );
}

function placementTransformTarget(
  placement: SceneCompositionInstancePlacement,
): ScenePlacementResolvedTransformTarget {
  if (placement.kind === "prefabChildInstance")
    throw new Error(`A prefab child moves with scene instance '${placement.rootInstanceId}'.`);
  if (placement.kind === "fragmentInstance") {
    return {
      kind: placement.kind,
      fragment: placement.fragment,
      instanceId: placement.instanceId,
    };
  }
  return {
    kind: placement.kind,
    fragment: placement.fragment,
    includeIndex: placement.includeIndex,
    includedFragment: placement.includedFragment,
    instanceId: placement.instanceId,
  };
}

/** A new scene instance id cannot contain '/', which names a prefab child as `<instance id>/<child id>`. */
function assertNoPrefabChildSeparator(instanceId: string, path: string): void {
  if (instanceId.includes("/"))
    throw gameplayAuthoringDiagnosticError(path, "must not contain '/', which names a prefab child as <instance id>/<child id>");
}

function composePlacementTransform(
  parent: ScenePlacementTransform,
  local: ScenePlacementTransform,
): ScenePlacementTransform {
  const cos = Math.cos(parent.rotationRadians);
  const sin = Math.sin(parent.rotationRadians);
  const x = local.x * parent.scale;
  const y = local.y * parent.scale;
  return {
    x: parent.x + x * cos - y * sin,
    y: parent.y + x * sin + y * cos,
    rotationRadians: parent.rotationRadians + local.rotationRadians,
    scale: parent.scale * local.scale,
    layer: parent.layer + local.layer,
  };
}

function inversePlacementTransform(
  parent: ScenePlacementTransform,
  world: ScenePlacementTransform,
): ScenePlacementTransform {
  const deltaX = world.x - parent.x;
  const deltaY = world.y - parent.y;
  const cos = Math.cos(parent.rotationRadians);
  const sin = Math.sin(parent.rotationRadians);
  return {
    x: (deltaX * cos + deltaY * sin) / parent.scale,
    y: (-deltaX * sin + deltaY * cos) / parent.scale,
    rotationRadians: world.rotationRadians - parent.rotationRadians,
    scale: world.scale / parent.scale,
    layer: world.layer - parent.layer,
  };
}

function validatedTransformPatch(
  transform: Partial<ScenePlacementTransform>,
  path: string,
): Partial<ScenePlacementTransform> {
  const patch: Partial<ScenePlacementTransform> = {};
  if (transform.x !== undefined) {
    patch.x = finiteTransformNumber(transform.x, `${path}.x`);
  }
  if (transform.y !== undefined) {
    patch.y = finiteTransformNumber(transform.y, `${path}.y`);
  }
  if (transform.rotationRadians !== undefined) {
    patch.rotationRadians = finiteTransformNumber(
      transform.rotationRadians,
      `${path}.rotationRadians`,
    );
  }
  if (transform.scale !== undefined) {
    patch.scale = positiveTransformNumber(transform.scale, `${path}.scale`);
  }
  if (transform.layer !== undefined) {
    patch.layer = finiteTransformNumber(transform.layer, `${path}.layer`);
  }
  return patch;
}

function finiteTransformNumber(value: number, path: string): number {
  if (!Number.isFinite(value)) {
    throw gameplayAuthoringDiagnosticError(path, "must be a finite number");
  }
  return value;
}

function positiveTransformNumber(value: number, path: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw gameplayAuthoringDiagnosticError(
      path,
      "must be a positive finite number",
    );
  }
  return value;
}

function validatedComponentsPatch(
  components: SceneCompositionJsonValue,
  path: string,
): SceneCompositionJsonValue {
  const copy = copySceneCompositionJsonValue(components);
  rejectPartialComponents(copy, path);
  try {
    resolveDataSceneComponentsSpec(copy, {
      allowTemplate: false,
      path,
    });
  } catch (error) {
    throw gameplayAuthoringDiagnosticError(
      path,
      error instanceof Error ? error.message : String(error),
    );
  }
  return copy;
}

function sameTransform(
  left: ScenePlacementTransform,
  right: ScenePlacementTransform,
): boolean {
  return (
    left.x === right.x &&
    left.y === right.y &&
    left.rotationRadians === right.rotationRadians &&
    left.scale === right.scale &&
    left.layer === right.layer
  );
}

function transformDiff(
  source: ScenePlacementTransform,
  next: ScenePlacementTransform,
): Partial<ScenePlacementTransform> {
  const patch: Partial<ScenePlacementTransform> = {};
  if (source.x !== next.x) patch.x = next.x;
  if (source.y !== next.y) patch.y = next.y;
  if (source.rotationRadians !== next.rotationRadians)
    patch.rotationRadians = next.rotationRadians;
  if (source.scale !== next.scale) patch.scale = next.scale;
  if (source.layer !== next.layer) patch.layer = next.layer;
  return patch;
}

function hasTransformPatch(
  transform: Partial<ScenePlacementTransform>,
): boolean {
  return (
    transform.x !== undefined ||
    transform.y !== undefined ||
    transform.rotationRadians !== undefined ||
    transform.scale !== undefined ||
    transform.layer !== undefined
  );
}

function copyScenePlacementPatch(
  patch: ScenePlacementPatch | undefined,
): ScenePlacementPatch | undefined {
  if (patch === undefined) {
    return undefined;
  }
  return {
    format: patch.format,
    version: patch.version,
    operations: patch.operations.map(copyScenePlacementPatchOperation),
    ...(patch.spatial ? { spatial: structuredClone(patch.spatial) } : {}),
    ...(patch.lighting !== undefined ? { lighting: structuredClone(patch.lighting) } : {}),
  };
}

function copyScenePlacementPatchOperation(
  operation: ScenePlacementPatchOperation,
): ScenePlacementPatchOperation {
  switch (operation.kind) {
    case "updateTransform":
      return {
        kind: "updateTransform",
        instanceId: operation.instanceId,
        transform: copyTransformPatch(operation.transform),
      };
    case "updateResolvedTransform":
      return {
        kind: "updateResolvedTransform",
        instanceId: operation.instanceId,
        target: { ...operation.target },
        transform: { ...operation.transform },
      };
    case "updateComponents":
      return {
        kind: "updateComponents",
        instanceId: operation.instanceId,
        components: copySceneCompositionJsonValue(operation.components),
      };
    case "updateComponentOverrides":
      return {
        kind: "updateComponentOverrides",
        instanceId: operation.instanceId,
        overrides: operation.overrides === null ? null : copySceneCompositionProps(operation.overrides),
      };
    case "updateBehaviorBinding":
      return {
        kind: "updateBehaviorBinding",
        target: copyBehaviorBindingTarget(operation.target),
        behaviorRecipes: copyBehaviorBindingPatch(operation.behaviorRecipes),
      };
    case "renameInstance":
      return {
        kind: "renameInstance",
        instanceId: operation.instanceId,
        nextInstanceId: operation.nextInstanceId,
      };
    case "addObjectDefinition":
      return {
        kind: "addObjectDefinition",
        id: operation.id,
        definition: copySceneCompositionPrefabSpec(operation.definition),
      };
    case "updateObjectDefinition":
      return {
        kind: "updateObjectDefinition",
        id: operation.id,
        components: copySceneCompositionJsonValue(operation.components),
      };
    case "renameObjectDefinition":
      return { kind: "renameObjectDefinition", id: operation.id, nextId: operation.nextId };
    case "removeObjectDefinition":
      return { kind: "removeObjectDefinition", id: operation.id };
    case "moveObjectDefinition":
      return { kind: "moveObjectDefinition", id: operation.id, library: operation.library };
    case "addObjectDefinitionVariant":
      return {
        kind: "addObjectDefinitionVariant",
        id: operation.id,
        variantId: operation.variantId,
        variant: {
          ...(operation.variant.extends === undefined ? {} : { extends: operation.variant.extends }),
          ...(operation.variant.props === undefined ? {} : { props: copySceneCompositionProps(operation.variant.props) }),
        },
      };
    case "updateObjectDefinitionVariant":
      return {
        kind: "updateObjectDefinitionVariant",
        id: operation.id,
        variantId: operation.variantId,
        ...(operation.components === undefined ? {} : {
          components: operation.components === null ? null : copySceneCompositionProps(operation.components),
        }),
        ...(operation.componentOverrides === undefined ? {} : {
          componentOverrides: operation.componentOverrides === null ? null : copySceneCompositionProps(operation.componentOverrides),
        }),
      };
    case "renameObjectDefinitionVariant":
      return { kind: "renameObjectDefinitionVariant", id: operation.id, variantId: operation.variantId, nextVariantId: operation.nextVariantId };
    case "removeObjectDefinitionVariant":
      return { kind: "removeObjectDefinitionVariant", id: operation.id, variantId: operation.variantId };
    case "updateInstanceVariant":
      return { kind: "updateInstanceVariant", instanceId: operation.instanceId, variant: operation.variant };
    case "updateInstancePrefab":
      return { kind: "updateInstancePrefab", instanceId: operation.instanceId, prefab: operation.prefab };
    case "addObjectDefinitionChild":
      return { kind: "addObjectDefinitionChild", id: operation.id, child: copySceneCompositionPrefabChild(operation.child) };
    case "updateObjectDefinitionChild":
      return { kind: "updateObjectDefinitionChild", id: operation.id, childId: operation.childId, changes: { ...operation.changes } };
    case "removeObjectDefinitionChild":
      return { kind: "removeObjectDefinitionChild", id: operation.id, childId: operation.childId };
    case "addPrefabLibrary":
      return { kind: "addPrefabLibrary", path: operation.path };
    case "removePrefabLibrary":
      return { kind: "removePrefabLibrary", path: operation.path };
    case "addInstance":
      return {
        kind: "addInstance",
        fragment: operation.fragment,
        instance: copySceneCompositionFragmentInstance(operation.instance),
      };
    case "removeInstance":
      return {
        kind: "removeInstance",
        instanceId: operation.instanceId,
      };
  }
}

function copySceneCompositionPrefabSpec(
  definition: SceneCompositionPrefabSpec,
): SceneCompositionPrefabSpec {
  const variants = definition.variants ?? {};
  const copiedVariants: Record<string, SceneCompositionPrefabVariantSpec> = {};
  for (const [variantId, variant] of Object.entries(variants)) {
    copiedVariants[variantId] = {
      ...(variant.extends === undefined ? {} : { extends: variant.extends }),
      ...(variant.props === undefined
        ? {}
        : { props: copySceneCompositionProps(variant.props) }),
    };
  }
  return {
    ...(definition.library === undefined ? {} : { library: definition.library }),
    ...(definition.props === undefined
      ? {}
      : { props: copySceneCompositionProps(definition.props) }),
    ...(Object.keys(copiedVariants).length === 0
      ? {}
      : { variants: copiedVariants }),
    ...(definition.children === undefined || definition.children.length === 0
      ? {}
      : { children: definition.children.map(copySceneCompositionPrefabChild) }),
  };
}

function copySceneCompositionPrefabChild(child: SceneCompositionPrefabChildSpec): SceneCompositionPrefabChildSpec {
  return {
    id: child.id,
    prefab: child.prefab,
    ...(child.variant === undefined ? {} : { variant: child.variant }),
    ...(child.x === undefined ? {} : { x: child.x }),
    ...(child.y === undefined ? {} : { y: child.y }),
    ...(child.rotationRadians === undefined ? {} : { rotationRadians: child.rotationRadians }),
    ...(child.scale === undefined ? {} : { scale: child.scale }),
    ...(child.layer === undefined ? {} : { layer: child.layer }),
    ...(child.props === undefined ? {} : { props: copySceneCompositionProps(child.props) }),
  };
}

function copySceneCompositionFragmentInstance(
  instance: SceneCompositionFragmentInstanceSpec,
): SceneCompositionFragmentInstanceSpec {
  return {
    ...(instance.id === undefined ? {} : { id: instance.id }),
    prefab: instance.prefab,
    ...(instance.variant === undefined ? {} : { variant: instance.variant }),
    ...(instance.x === undefined ? {} : { x: instance.x }),
    ...(instance.y === undefined ? {} : { y: instance.y }),
    ...(instance.rotationRadians === undefined
      ? {}
      : { rotationRadians: instance.rotationRadians }),
    ...(instance.scale === undefined ? {} : { scale: instance.scale }),
    ...(instance.layer === undefined ? {} : { layer: instance.layer }),
    ...(instance.props === undefined
      ? {}
      : { props: copySceneCompositionProps(instance.props) }),
  };
}

function copySceneCompositionProps(
  props: Readonly<Record<string, SceneCompositionJsonValue>>,
): Readonly<Record<string, SceneCompositionJsonValue>> {
  const copy: Record<string, SceneCompositionJsonValue> = {};
  for (const [key, value] of Object.entries(props)) {
    copy[key] = copySceneCompositionJsonValue(value);
  }
  return copy;
}

function copySceneCompositionJsonValue(
  value: SceneCompositionJsonValue,
): SceneCompositionJsonValue {
  if (
    value === null ||
    typeof value === "boolean" ||
    typeof value === "number" ||
    typeof value === "string"
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return (value as readonly SceneCompositionJsonValue[]).map(
      copySceneCompositionJsonValue,
    );
  }
  return copySceneCompositionProps(
    value as Readonly<Record<string, SceneCompositionJsonValue>>,
  );
}

function validatedBehaviorBindingPatch(
  behaviorRecipes: ScenePlacementBehaviorBindingPatch,
  path: string,
): ScenePlacementBehaviorBindingPatch {
  if (behaviorRecipes === null) {
    return null;
  }
  if (typeof behaviorRecipes === "string") {
    if (behaviorRecipes.length === 0) {
      throw gameplayAuthoringDiagnosticError(
        path,
        "must be a non-empty behavior profile string",
      );
    }
    return behaviorRecipes;
  }
  if (Array.isArray(behaviorRecipes)) {
    return behaviorRecipes.map((entry, index) => {
      if (typeof entry !== "string" || entry.length === 0) {
        throw gameplayAuthoringDiagnosticError(
          `${path}.${index}`,
          "must be a non-empty behavior profile string",
        );
      }
      return entry;
    });
  }
  throw gameplayAuthoringDiagnosticError(
    path,
    "must be null, a behavior profile string, or a string array",
  );
}

function behaviorBindingPropsValue(
  behaviorRecipes: ScenePlacementBehaviorBindingPatch,
): SceneCompositionJsonValue {
  if (behaviorRecipes === null) {
    return [];
  }
  return copyBehaviorBindingPatch(behaviorRecipes) as SceneCompositionJsonValue;
}

function behaviorProfilesForProps(
  props: SceneCompositionProps,
  behaviorProp: string,
  path: string,
): readonly string[] {
  const value = props[behaviorProp];
  if (value === undefined) {
    return [];
  }
  const binding = validatedBehaviorBindingPatch(
    value as ScenePlacementBehaviorBindingPatch,
    `${path}.${behaviorProp}`,
  );
  if (binding === null) {
    return [];
  }
  return typeof binding === "string" ? [binding] : [...binding];
}

function behaviorBindingPatchFromProps(
  props: SceneCompositionProps | undefined,
  behaviorProp: string,
): ScenePlacementBehaviorBindingPatch | undefined {
  const value = props?.[behaviorProp];
  if (value === undefined) {
    return undefined;
  }
  return validatedBehaviorBindingPatch(
    value as ScenePlacementBehaviorBindingPatch,
    `scenePlacementViewer.behaviorBindingPatch.${behaviorProp}`,
  );
}

function sameBehaviorBindingPatch(
  source: SceneCompositionJsonValue | undefined,
  patch: ScenePlacementBehaviorBindingPatch,
): boolean {
  if (source === undefined && patch === null) {
    return true;
  }
  if (source === undefined) {
    return false;
  }
  const sourceBinding = validatedBehaviorBindingPatch(
    source as ScenePlacementBehaviorBindingPatch,
    "scenePlacementViewer.behaviorBinding",
  );
  if (sourceBinding === null || patch === null) {
    return sourceBinding === patch;
  }
  return JSON.stringify(sourceBinding) === JSON.stringify(patch);
}

function copyBehaviorBindingPatch(
  behaviorRecipes: ScenePlacementBehaviorBindingPatch,
): ScenePlacementBehaviorBindingPatch {
  if (behaviorRecipes === null || typeof behaviorRecipes === "string") {
    return behaviorRecipes;
  }
  return [...behaviorRecipes];
}

function copyBehaviorBindingTarget(
  target: ScenePlacementBehaviorBindingTarget,
): ScenePlacementBehaviorBindingTarget {
  return target.kind === "instance"
    ? { kind: "instance", instanceId: target.instanceId }
    : { kind: "objectDefinition", id: target.id };
}

function validatedObjectDefinitionPatch(
  definition: SceneCompositionPrefabSpec,
  path: string,
): SceneCompositionPrefabSpec {
  const copy = copySceneCompositionPrefabSpec(definition);
  if (copy.library !== undefined) validateScenePrefabLibraryPath(copy.library, `${path}.library`);
  validatePlacementDefinitionProps(copy.props, `${path}.props`);
  const variants = copy.variants ?? {};
  for (const [variantId, variant] of Object.entries(variants)) {
    requiredPlacementInstanceId(variantId, `${path}.variants.${variantId}`);
    if (variant.extends !== undefined) {
      requiredPlacementInstanceId(
        variant.extends,
        `${path}.variants.${variantId}.extends`,
      );
    }
    validatePlacementVariantProps(
      variant.props,
      `${path}.variants.${variantId}.props`,
    );
  }
  return copy;
}

/** A variant carries a whole components set, or the fields it changes on what it inherits, never both. */
function validatePlacementVariantProps(props: SceneCompositionProps | undefined, path: string): void {
  if (props === undefined) return;
  const { [DATA_SCENE_COMPONENT_OVERRIDES_PROP]: overrides, ...rest } = props;
  validatePlacementDefinitionProps(rest, path);
  if (overrides === undefined) return;
  if (!isScenePlacementJsonObject(overrides) || Object.keys(overrides).length === 0 || rest[DATA_SCENE_COMPONENTS_PROP] !== undefined)
    throw gameplayAuthoringDiagnosticError(
      `${path}.${DATA_SCENE_COMPONENT_OVERRIDES_PROP}`,
      "must be a non-empty object of changed fields, on a variant without props.components of its own",
    );
}

function validatePlacementDefinitionProps(
  props: SceneCompositionProps | undefined,
  path: string,
): void {
  if (props === undefined) {
    return;
  }
  validatePlacementInstanceProps(props, path);
  if (props[DATA_SCENE_COMPONENT_OVERRIDES_PROP] !== undefined)
    throw gameplayAuthoringDiagnosticError(
      `${path}.${DATA_SCENE_COMPONENT_OVERRIDES_PROP}`,
      "an object definition has nothing to override; put its values in props.components",
    );
  const components = props[DATA_SCENE_COMPONENTS_PROP];
  if (components !== undefined) {
    validatedComponentsPatch(
      components,
      `${path}.${DATA_SCENE_COMPONENTS_PROP}`,
    );
  }
}

/** Resolved the way the composition resolver resolves a saved one, variants built on what they extend. */
function resolvedDraftObjectDefinition(
  id: string,
  definition: SceneCompositionPrefabSpec,
  path: string,
): ResolvedSceneCompositionPrefab {
  const spec = {
    ...(definition.library === undefined ? {} : { prefabLibraries: [definition.library] }),
    prefabs: { [id]: definition },
  } as SceneCompositionSpec;
  return resolveSceneCompositionSpec(spec, { path }).prefabs[id];
}

function knownVariantId(
  id: string,
  variants: Readonly<Record<string, SceneCompositionPrefabVariantSpec>>,
  variantId: string,
  path: string,
): string {
  const checked = requiredPlacementInstanceId(variantId, `${path}.variantId`);
  if (!Object.prototype.hasOwnProperty.call(variants, checked))
    throw gameplayAuthoringDiagnosticError(`${path}.variantId`, `object definition '${id}' has no variant '${checked}'`);
  return checked;
}

function variantWithProps(
  variant: SceneCompositionPrefabVariantSpec,
  props: SceneCompositionProps,
): SceneCompositionPrefabVariantSpec {
  return {
    ...(variant.extends === undefined ? {} : { extends: variant.extends }),
    ...(Object.keys(props).length === 0 ? {} : { props }),
  };
}

function copySceneCompositionPrefabVariant(variant: SceneCompositionPrefabVariantSpec): SceneCompositionPrefabVariantSpec {
  return {
    ...(variant.extends === undefined ? {} : { extends: variant.extends }),
    ...(variant.props === undefined ? {} : { props: copySceneCompositionProps(variant.props) }),
  };
}

/** What a variant's UI-owned props changed from saved to now, as updateObjectDefinitionVariant fields. */
function variantPropsChange(
  saved: SceneCompositionProps | undefined,
  next: SceneCompositionProps | undefined,
): Pick<ScenePlacementUpdateObjectDefinitionVariantOperation, "components" | "componentOverrides"> | undefined {
  const change: Pick<ScenePlacementUpdateObjectDefinitionVariantOperation, "components" | "componentOverrides"> = {};
  for (const key of [DATA_SCENE_COMPONENTS_PROP, DATA_SCENE_COMPONENT_OVERRIDES_PROP] as const) {
    const before = saved?.[key], after = next?.[key];
    if (sameSceneCompositionJsonValue(before ?? null, after ?? null)) continue;
    change[key] = after === undefined ? null : copySceneCompositionProps(after as SceneCompositionProps);
  }
  return Object.keys(change).length === 0 ? undefined : change;
}

function instanceWithBehaviorBinding(
  instance: SceneCompositionFragmentInstanceSpec,
  behaviorRecipes: ScenePlacementBehaviorBindingPatch,
  behaviorProp: string,
): SceneCompositionFragmentInstanceSpec {
  return {
    ...instance,
    props: {
      ...(instance.props ?? {}),
      [behaviorProp]: behaviorBindingPropsValue(behaviorRecipes),
    },
  };
}

function objectDefinitionWithBehaviorBinding(
  definition: SceneCompositionPrefabSpec,
  behaviorRecipes: ScenePlacementBehaviorBindingPatch,
  behaviorProp: string,
): SceneCompositionPrefabSpec {
  const props = { ...(definition.props ?? {}) };
  if (behaviorRecipes === null) {
    delete props[behaviorProp];
  } else {
    props[behaviorProp] = behaviorBindingPropsValue(behaviorRecipes);
  }
  return {
    ...definition,
    props,
  };
}

function prefabWithBehaviorBindingDraft(
  prefab: ResolvedSceneCompositionPrefab,
  behaviorRecipes: ScenePlacementBehaviorBindingPatch | undefined,
  behaviorProp: string,
): ResolvedSceneCompositionPrefab {
  if (behaviorRecipes === undefined) {
    return prefab;
  }
  const props = { ...prefab.props };
  if (behaviorRecipes === null) {
    delete props[behaviorProp];
  } else {
    props[behaviorProp] = behaviorBindingPropsValue(behaviorRecipes);
  }
  return {
    ...prefab,
    props,
  };
}

function copyObjectDefinitionWithoutBehaviorBinding(
  definition: SceneCompositionPrefabSpec,
  behaviorProp: string,
): SceneCompositionPrefabSpec {
  const copy = copySceneCompositionPrefabSpec(definition);
  if (copy.props !== undefined) {
    const props = { ...copy.props };
    delete props[behaviorProp];
    if (Object.keys(props).length === 0) {
      delete copy.props;
    } else {
      copy.props = props;
    }
  }
  return copy;
}

function copyInstanceWithoutBehaviorBinding(
  instance: SceneCompositionFragmentInstanceSpec,
  behaviorProp: string,
): SceneCompositionFragmentInstanceSpec {
  const copy = copySceneCompositionFragmentInstance(instance);
  if (copy.props !== undefined) {
    const props = { ...copy.props };
    delete props[behaviorProp];
    if (Object.keys(props).length === 0) {
      delete copy.props;
    } else {
      copy.props = props;
    }
  }
  return copy;
}

function sameSceneCompositionJsonValue(
  left: SceneCompositionJsonValue | undefined,
  right: SceneCompositionJsonValue,
): boolean {
  return left !== undefined && JSON.stringify(left) === JSON.stringify(right);
}

function copyTransformPatch(
  transform: Partial<ScenePlacementTransform>,
): Partial<ScenePlacementTransform> {
  const copy: Partial<ScenePlacementTransform> = {};
  if (transform.x !== undefined) copy.x = transform.x;
  if (transform.y !== undefined) copy.y = transform.y;
  if (transform.rotationRadians !== undefined)
    copy.rotationRadians = transform.rotationRadians;
  if (transform.scale !== undefined) copy.scale = transform.scale;
  if (transform.layer !== undefined) copy.layer = transform.layer;
  return copy;
}

function replaceDraftMap<T>(
  target: Map<string, T>,
  entries: readonly (readonly [string, T])[],
): void {
  target.clear();
  for (const [key, value] of entries) target.set(key, value);
}

function templateOwnership(props: SceneCompositionProps): { componentTemplate?: string } {
  const raw = props[DATA_SCENE_COMPONENTS_PROP];
  return raw && typeof raw === "object" && !Array.isArray(raw) && "template" in raw && typeof raw.template === "string"
    ? { componentTemplate: raw.template } : {};
}
