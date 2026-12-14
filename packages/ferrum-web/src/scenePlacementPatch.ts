import { newerFormatVersionHint } from "./formatVersion.js";
import { validateTileMapImportMetadata, sameTileMapImportIdentity } from "./scenePlacementTileMapMetadata.js";
import { gameplayAuthoringDiagnosticError } from "./diagnostics.js";
import { applySceneSpatialPatch } from "./sceneSpatialPatch.js";
import { resolveDataSceneComponentsSpec } from "./dataSceneComponents.js";
import { GAMEPLAY_BEHAVIOR_BINDING_PROP } from "./gameplayAuthoring.js";
import { resolveSceneLighting } from "./sceneLighting.js";
import {
  SCENE_AUTHORING_DOCUMENT_FORMAT,
  SCENE_AUTHORING_DOCUMENT_VERSION,
  resolveSceneAuthoringDocument,
  type SceneAuthoringDocumentSpec,
} from "./sceneAuthoringDocument.js";
import type {
  SceneCompositionFragmentIncludeSpec,
  SceneCompositionFragmentInstanceSpec,
  SceneCompositionFragmentSpec,
  SceneCompositionInstancePlacement,
  SceneCompositionJsonValue,
  SceneCompositionPrefabSpec,
  SceneCompositionPrefabVariantSpec,
  SceneCompositionPrefabChildSpec,
  SceneCompositionProps,
  SceneCompositionSpec,
  SceneCompositionTransformSpec,
} from "./sceneComposition.js";
import { instantiateSceneFragmentPlacements, resolveSceneCompositionSpec } from "./sceneComposition.js";
import { mergeScenePrefabLibraries, prefabLibraryChildOutsideItsFile, validateScenePrefabLibraryPath } from "./scenePrefabLibrary.js";
import { applyDataSceneComponentOverrides } from "./sceneComponentOverrides.js";
import {
  SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION,
  SCENE_PLACEMENT_PATCH_PREFAB_VERSION,
  SCENE_PLACEMENT_PATCH_FORMAT,
  SCENE_PLACEMENT_PATCH_LEGACY_VERSION,
  SCENE_PLACEMENT_PATCH_VERSION,
  type ScenePlacementPatch,
  type ScenePlacementPatchOperation,
  type ScenePlacementBehaviorBindingPatch,
  type ScenePlacementBehaviorBindingTarget,
  type ScenePlacementTransform,
  type ScenePlacementResolvedTransformTarget,
} from "./scenePlacementViewer.js";

export interface MergeScenePlacementPatchOptions {
  path?: string;
  allowedFragments?: readonly string[];
  componentTemplates?: import("./dataSceneRuntimeTarget.js").DataSceneRuntimeComponentTemplates;
  /**
   * Prefab library files the patch may attach, keyed by the path an operation names. A path the
   * scene does not list yet is attached from here; without an entry it starts as a new, empty library.
   */
  prefabLibraries?: Readonly<Record<string, unknown>>;
}

/** Typed so a new operation kind cannot be left out of the unsupported-operation message. */
const SCENE_PLACEMENT_PATCH_OPERATION_KINDS = Object.keys({
  updateTransform: true,
  updateResolvedTransform: true,
  updateComponents: true,
  updateComponentOverrides: true,
  updateBehaviorBinding: true,
  renameInstance: true,
  addObjectDefinition: true,
  updateObjectDefinition: true,
  renameObjectDefinition: true,
  removeObjectDefinition: true,
  moveObjectDefinition: true,
  addObjectDefinitionVariant: true,
  updateObjectDefinitionVariant: true,
  renameObjectDefinitionVariant: true,
  removeObjectDefinitionVariant: true,
  updateInstanceVariant: true,
  updateInstancePrefab: true,
  addObjectDefinitionChild: true,
  updateObjectDefinitionChild: true,
  removeObjectDefinitionChild: true,
  addPrefabLibrary: true,
  removePrefabLibrary: true,
  addInstance: true,
  removeInstance: true,
} satisfies Record<ScenePlacementPatchOperation["kind"], true>);

export const SCENE_PLACEMENT_BINDING_MIGRATION_PREVIEW_FORMAT =
  "ferrum2d.scene-placement.binding-migration-preview" as const;
export const SCENE_PLACEMENT_BINDING_MIGRATION_PREVIEW_VERSION = 1 as const;

export interface ScenePlacementPatchMergeResult {
  document: SceneAuthoringDocumentSpec;
  operationCount: number;
  changedInstanceIds: readonly string[];
}

export type ScenePlacementBindingMigrationOperationKind =
  | "renameInstance"
  | "removeInstance";
export type ScenePlacementBindingMigrationReferenceKind =
  | "stringValue"
  | "objectKey";

export interface ScenePlacementBindingMigrationReference {
  operationIndex: number;
  operationKind: ScenePlacementBindingMigrationOperationKind;
  instanceId: string;
  nextInstanceId?: string;
  owner: "agent";
  path: string;
  referenceKind: ScenePlacementBindingMigrationReferenceKind;
  value: string;
  suggestedValue?: string;
}

export interface ScenePlacementBindingMigrationRename {
  operationIndex: number;
  instanceId: string;
  nextInstanceId: string;
}

export interface ScenePlacementBindingMigrationPreview {
  format: typeof SCENE_PLACEMENT_BINDING_MIGRATION_PREVIEW_FORMAT;
  version: typeof SCENE_PLACEMENT_BINDING_MIGRATION_PREVIEW_VERSION;
  renamedInstanceIds: readonly ScenePlacementBindingMigrationRename[];
  removedInstanceIds: readonly string[];
  references: readonly ScenePlacementBindingMigrationReference[];
}

export interface ScenePlacementSaveAdapter {
  readonly id: string;
  saveScenePlacementPatch(
    request: ScenePlacementSaveAdapterRequest,
  ): ScenePlacementSaveAdapterResult | Promise<ScenePlacementSaveAdapterResult>;
}

export interface ScenePlacementSaveAdapterRequest {
  sourceDocument: SceneAuthoringDocumentSpec;
  patch: ScenePlacementPatch;
  mergedDocument: SceneAuthoringDocumentSpec;
  operationCount: number;
  changedInstanceIds: readonly string[];
  path: string;
}

export interface ScenePlacementSaveAdapterResult {
  saved: boolean;
  document?: SceneAuthoringDocumentSpec;
}

export interface SaveScenePlacementPatchOptions
  extends MergeScenePlacementPatchOptions {
  allowSave?: boolean;
  adapter?: ScenePlacementSaveAdapter;
  allowedAdapterIds?: readonly string[];
}

export interface ScenePlacementPatchSaveResult
  extends ScenePlacementPatchMergeResult {
  saved: boolean;
  adapterId: string;
}

type MutableSceneCompositionFragmentIncludeSpec = Omit<
  SceneCompositionFragmentIncludeSpec,
  "instanceTransforms"
> & {
  instanceTransforms?: Record<string, SceneCompositionTransformSpec>;
};

type MutableSceneCompositionFragmentSpec = Omit<
  SceneCompositionFragmentSpec,
  "include" | "instances"
> & {
  include?: MutableSceneCompositionFragmentIncludeSpec[];
  instances?: SceneCompositionFragmentInstanceSpec[];
};

type MutableSceneCompositionSpec = Omit<
  SceneCompositionSpec,
  "fragments" | "prefabs" | "prefabLibraries"
> & {
  prefabLibraries?: string[];
  prefabs: Record<string, SceneCompositionPrefabSpec>;
  fragments?: Record<string, MutableSceneCompositionFragmentSpec>;
};

interface MutableInstanceRef {
  fragmentId: string;
  instances: SceneCompositionFragmentInstanceSpec[];
  index: number;
  instance: SceneCompositionFragmentInstanceSpec;
}

export function mergeScenePlacementPatch(
  document: SceneAuthoringDocumentSpec,
  patch: ScenePlacementPatch,
  options: MergeScenePlacementPatchOptions = {},
): ScenePlacementPatchMergeResult {
  const path = options.path ?? "scenePlacementPatch";
  validateSceneAuthoringDocumentEnvelope(document, `${path}.document`);
  validateScenePlacementPatchEnvelope(patch, `${path}.patch`);
  if (patch.spatial) {
    for (const operation of patch.spatial.operations) {
      if (
        operation.kind === "renameReference" ||
        operation.kind === "removeReference"
      ) {
        const matches = patch.operations.filter((outer) =>
          operation.kind === "renameReference"
            ? outer.kind === "renameInstance" &&
              outer.instanceId === operation.id &&
              outer.nextInstanceId === operation.changes.nextId
            : outer.kind === "removeInstance" &&
              outer.instanceId === operation.id,
        );
        if (matches.length !== 1)
          throw new Error(
            "Spatial migration requires exactly one matching composition operation",
          );
        assertSceneSpatialMigrationAllowed(document, operation.id);
      } else if (operation.kind === "copyReference") {
        if (
          patch.operations.filter(
            (outer) =>
              outer.kind === "addInstance" &&
              outer.instance.id === operation.id,
          ).length !== 1
        )
          throw new Error(
            "Spatial copy requires exactly one matching composition addition",
          );
        assertSceneSpatialMigrationAllowed(
          document,
          operation.changes.sourceId,
        );
      }
    }
  }
  // Identity guards apply even when a caller omits the spatial envelope.
  for (const outer of patch.operations) {
    if (outer.kind !== "renameInstance" && outer.kind !== "removeInstance")
      continue;
    assertSceneSpatialMigrationAllowed(document, outer.instanceId, false);
    for (const target of ["billboard", "model"] as const) {
      const map =
        target === "billboard"
          ? document.spatial?.billboards
          : document.spatial?.models;
      if (!map || !Object.prototype.hasOwnProperty.call(map, outer.instanceId))
        continue;
      const paired = patch.spatial?.operations.filter(
        (op) =>
          "id" in op && op.id === outer.instanceId &&
          (outer.kind === "renameInstance"
            ? op.kind === "renameReference" &&
              op.changes.nextId === outer.nextInstanceId
            : op.kind === "removeReference") &&
          "target" in op.changes &&
          op.changes.target === target,
      );
      if (paired?.length !== 1)
        throw new Error(
          "Composition migration requires its matching spatial reference migration",
        );
    }
  }
  const nextDocument = cloneValue(document);
  const composition =
    nextDocument.sceneComposition as MutableSceneCompositionSpec;
  const fragments = mutableFragments(composition);
  const changedInstanceIds: string[] = [];

  patch.operations.forEach((operation, index) => {
    const operationPath = `${path}.patch.operations.${index}`;
    switch (operation.kind) {
      case "updateTransform": {
        const ref = findUniqueInstanceRef(
          fragments,
          operation.instanceId,
          operationPath,
        );
        assertAllowedFragment(
          ref.fragmentId,
          options.allowedFragments,
          `${operationPath}.fragment`,
        );
        const transform = validatedTransformPatch(
          operation.transform,
          `${operationPath}.transform`,
        );
        ref.instances[ref.index] = {
          ...ref.instance,
          ...transform,
        };
        pushUnique(changedInstanceIds, operation.instanceId);
        break;
      }
      case "updateResolvedTransform": {
        if (patch.version === SCENE_PLACEMENT_PATCH_LEGACY_VERSION) {
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.kind`,
            `requires scene placement patch version ${SCENE_PLACEMENT_PATCH_VERSION}`,
          );
        }
        const target = validatedResolvedTransformTarget(
          operation.target,
          `${operationPath}.target`,
        );
        const transform = validatedResolvedTransform(
          operation.transform,
          `${operationPath}.transform`,
        );
        applyResolvedTransformPatch(
          composition,
          fragments,
          operation.instanceId,
          target,
          transform,
          options.allowedFragments,
          operationPath,
        );
        pushUnique(changedInstanceIds, operation.instanceId);
        break;
      }
      case "updateComponents": {
        const ref = findUniqueInstanceRef(
          fragments,
          operation.instanceId,
          operationPath,
        );
        assertAllowedFragment(
          ref.fragmentId,
          options.allowedFragments,
          `${operationPath}.fragment`,
        );
        const resolvedInstance = instantiateSceneFragmentPlacements(composition, { fragment: ref.fragmentId })
          .find(({ placement }) => placement.kind === "fragmentInstance" && placement.fragment === ref.fragmentId && placement.instanceId === ref.instance.id)?.instance;
        const owned = resolvedInstance?.props.components;
        if (owned && typeof owned === "object" && !Array.isArray(owned) && "template" in owned)
          throw gameplayAuthoringDiagnosticError(operationPath, "shared component template is read-only; edit componentTemplates with an agent");
        if (operation.components === null) {
          // The instance gives up its own components and follows its ObjectDefinition again.
          requireDefinitionEditVersion(patch, operationPath);
          if (ref.instance.props?.components === undefined)
            throw gameplayAuthoringDiagnosticError(
              `${operationPath}.components`,
              `scene instance '${operation.instanceId}' has no components of its own to remove`,
            );
          const props = { ...ref.instance.props };
          delete props.components;
          const reverted = { ...ref.instance, props };
          if (Object.keys(props).length === 0) delete (reverted as { props?: unknown }).props;
          ref.instances[ref.index] = reverted;
          const followed = instantiateSceneFragmentPlacements(composition, { fragment: ref.fragmentId })
            .find(({ placement }) => placement.kind === "fragmentInstance" && placement.fragment === ref.fragmentId && placement.instanceId === ref.instance.id)?.instance;
          if (followed?.props.components === undefined)
            throw gameplayAuthoringDiagnosticError(
              `${operationPath}.components`,
              `object definition '${ref.instance.prefab}' has no components for scene instance '${operation.instanceId}' to follow`,
            );
          pushUnique(changedInstanceIds, operation.instanceId);
          break;
        }
        const components = validatedComponentsPatch(
          operation.components,
          `${operationPath}.components`,
        );
        // Its own whole set replaces what it inherits, so fields changed on top of that have nothing left to change.
        const { componentOverrides: _overrides, ...kept } = ref.instance.props ?? {};
        ref.instances[ref.index] = {
          ...ref.instance,
          props: {
            ...kept,
            components,
          },
        };
        pushUnique(changedInstanceIds, operation.instanceId);
        break;
      }
      case "updateComponentOverrides": {
        requirePrefabVersion(patch, `${operationPath}.kind`);
        const ref = findUniqueInstanceRef(fragments, operation.instanceId, operationPath);
        assertAllowedFragment(ref.fragmentId, options.allowedFragments, `${operationPath}.fragment`);
        if (ref.instance.props?.components !== undefined)
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.overrides`,
            `scene instance '${operation.instanceId}' has its own components, which replace everything it inherits; send updateComponents with components null first`,
          );
        const props: Record<string, SceneCompositionJsonValue> = { ...ref.instance.props };
        if (operation.overrides === null) {
          if (props.componentOverrides === undefined)
            throw gameplayAuthoringDiagnosticError(
              `${operationPath}.overrides`,
              `scene instance '${operation.instanceId}' has no component overrides to remove`,
            );
          delete props.componentOverrides;
        } else {
          if (typeof operation.overrides !== "object" || Array.isArray(operation.overrides) || Object.keys(operation.overrides).length === 0)
            throw gameplayAuthoringDiagnosticError(
              `${operationPath}.overrides`,
              "must be an object with the changed fields, such as { visual: { color } }, or null to follow the object definition in full",
            );
          props.componentOverrides = cloneValue(operation.overrides);
        }
        const next = { ...ref.instance, props };
        if (Object.keys(props).length === 0) delete (next as { props?: unknown }).props;
        ref.instances[ref.index] = next;
        pushUnique(changedInstanceIds, operation.instanceId);
        break;
      }
      case "updateBehaviorBinding": {
        const target = validatedBehaviorBindingTarget(
          operation.target,
          `${operationPath}.target`,
        );
        const behaviorRecipes = validatedBehaviorBindingPatch(
          operation.behaviorRecipes,
          `${operationPath}.behaviorRecipes`,
        );
        if (target.kind === "instance") {
          const ref = findUniqueInstanceRef(
            fragments,
            target.instanceId,
            `${operationPath}.target.instanceId`,
          );
          assertAllowedFragment(
            ref.fragmentId,
            options.allowedFragments,
            `${operationPath}.fragment`,
          );
          ref.instances[ref.index] = instanceWithBehaviorBinding(
            ref.instance,
            behaviorRecipes,
          );
          pushUnique(changedInstanceIds, target.instanceId);
          break;
        }
        const definition = composition.prefabs[target.id];
        if (definition === undefined) {
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.target.id`,
            `references unknown object definition '${target.id}'`,
          );
        }
        composition.prefabs[target.id] = objectDefinitionWithBehaviorBinding(
          definition,
          behaviorRecipes,
        );
        break;
      }
      case "renameInstance": {
        const ref = findUniqueInstanceRef(
          fragments,
          operation.instanceId,
          operationPath,
        );
        assertAllowedFragment(
          ref.fragmentId,
          options.allowedFragments,
          `${operationPath}.fragment`,
        );
        const nextInstanceId = requiredPlacementId(
          operation.nextInstanceId,
          `${operationPath}.nextInstanceId`,
        );
        if (nextInstanceId !== operation.instanceId) {
          assertUniqueNextInstanceId(
            fragments,
            nextInstanceId,
            ref,
            `${operationPath}.nextInstanceId`,
          );
          ref.instances[ref.index] = {
            ...ref.instance,
            id: nextInstanceId,
          };
          pushUnique(changedInstanceIds, operation.instanceId);
          pushUnique(changedInstanceIds, nextInstanceId);
        }
        break;
      }
      case "addObjectDefinition": {
        const id = requiredPlacementId(operation.id, `${operationPath}.id`);
        if (composition.prefabs[id] !== undefined) {
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.id`,
            `object definition '${id}' already exists`,
          );
        }
        const definition = validateAddObjectDefinition(
          operation.definition,
          `${operationPath}.definition`,
        );
        if (definition.library !== undefined) {
          requirePrefabVersion(patch, `${operationPath}.definition.library`);
          ensurePrefabLibrary(composition, definition.library, options, `${operationPath}.definition.library`);
        }
        for (const [variantId, variant] of Object.entries(definition.variants ?? {}))
          if (variant.props?.componentOverrides !== undefined)
            requirePrefabVersion(patch, `${operationPath}.definition.variants.${variantId}.props.componentOverrides`);
        if (definition.children !== undefined) requirePrefabVersion(patch, `${operationPath}.definition.children`);
        composition.prefabs[id] = definition;
        break;
      }
      case "addInstance": {
        const fragmentId = requiredPlacementId(
          operation.fragment,
          `${operationPath}.fragment`,
        );
        assertAllowedFragment(
          fragmentId,
          options.allowedFragments,
          `${operationPath}.fragment`,
        );
        const fragment = fragments[fragmentId];
        if (fragment === undefined) {
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.fragment`,
            `references unknown fragment '${fragmentId}'`,
          );
        }
        const instance = validateAddInstance(
          composition,
          operation.instance,
          `${operationPath}.instance`,
        );
        if (instance.props?.componentOverrides !== undefined)
          requirePrefabVersion(patch, `${operationPath}.instance.props.componentOverrides`);
        assertUniqueNextInstanceId(
          fragments,
          instance.id,
          undefined,
          `${operationPath}.instance.id`,
        );
        if (fragment.instances === undefined) {
          fragment.instances = [];
        }
        fragment.instances.push(instance);
        pushUnique(changedInstanceIds, instance.id);
        break;
      }
      case "removeInstance": {
        const ref = findUniqueInstanceRef(
          fragments,
          operation.instanceId,
          operationPath,
        );
        assertAllowedFragment(
          ref.fragmentId,
          options.allowedFragments,
          `${operationPath}.fragment`,
        );
        ref.instances.splice(ref.index, 1);
        pushUnique(changedInstanceIds, operation.instanceId);
        break;
      }
      case "updateObjectDefinition": {
        const id = editableObjectDefinitionId(composition, patch, operation.id, options.allowedFragments, operationPath);
        const definition = composition.prefabs[id] as SceneCompositionPrefabSpec;
        const current = definition.props?.components;
        if (current === undefined)
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.id`,
            `object definition '${id}' has no props.components to update`,
          );
        if (typeof current === "object" && current !== null && !Array.isArray(current) && "template" in current)
          throw gameplayAuthoringDiagnosticError(operationPath, "shared component template is read-only; edit componentTemplates with an agent");
        composition.prefabs[id] = {
          ...definition,
          props: {
            ...definition.props,
            components: validatedComponentsPatch(operation.components, `${operationPath}.components`),
          },
        };
        // Unnamed users have only a display label, which is not an instance id.
        for (const user of objectDefinitionUsers(fragments, id)) if (user.named) pushUnique(changedInstanceIds, user.instanceId);
        break;
      }
      case "renameObjectDefinition": {
        const id = editableObjectDefinitionId(composition, patch, operation.id, options.allowedFragments, operationPath);
        const nextId = requiredPlacementId(operation.nextId, `${operationPath}.nextId`);
        if (nextId === id) break;
        if (composition.prefabs[nextId] !== undefined)
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.nextId`,
            `object definition '${nextId}' already exists`,
          );
        // Rebuild the map so the definition keeps its place in the catalog order.
        composition.prefabs = Object.fromEntries(Object.entries(composition.prefabs)
          .map(([key, definition]) => [key === id ? nextId : key, definition]));
        for (const fragment of Object.values(fragments))
          fragment.instances?.forEach((instance, instanceIndex, instances) => {
            if (instance.prefab !== id) return;
            instances[instanceIndex] = { ...instance, prefab: nextId };
            if (instance.id !== undefined) pushUnique(changedInstanceIds, instance.id);
          });
        // Children that place it name the new id; a shared prefab's children live in its library.
        for (const [key, definition] of Object.entries(composition.prefabs))
          if (definition.children?.some((child) => child.prefab === id))
            composition.prefabs[key] = {
              ...definition,
              children: definition.children.map((child) => child.prefab === id ? { ...child, prefab: nextId } : child),
            };
        break;
      }
      case "removeObjectDefinition": {
        const id = editableObjectDefinitionId(composition, patch, operation.id, options.allowedFragments, operationPath);
        const users = objectDefinitionUsers(fragments, id);
        if (users.length > 0)
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.id`,
            `object definition '${id}' is used by ${users.length} scene instance(s): ${describeObjectDefinitionUsers(users)}`,
          );
        const parents = objectDefinitionChildUsers(composition, id);
        if (parents.length > 0)
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.id`,
            `object definition '${id}' is a child of ${parents.map((parent) => `'${parent}'`).join(", ")}`,
          );
        delete composition.prefabs[id];
        break;
      }
      case "moveObjectDefinition": {
        requirePrefabVersion(patch, `${operationPath}.kind`);
        const id = editableObjectDefinitionId(composition, patch, operation.id, options.allowedFragments, operationPath);
        const { library: _library, ...definition } = composition.prefabs[id] as SceneCompositionPrefabSpec;
        if (operation.library === null) {
          composition.prefabs[id] = definition;
          break;
        }
        const library = validateScenePrefabLibraryPath(operation.library, `${operationPath}.library`);
        ensurePrefabLibrary(composition, library, options, `${operationPath}.library`);
        composition.prefabs[id] = { ...definition, library };
        break;
      }
      case "addObjectDefinitionVariant": {
        requirePrefabVersion(patch, `${operationPath}.kind`);
        const id = editableObjectDefinitionId(composition, patch, operation.id, options.allowedFragments, operationPath);
        const definition = composition.prefabs[id] as SceneCompositionPrefabSpec;
        const variantId = requiredPlacementId(operation.variantId, `${operationPath}.variantId`);
        if (definition.variants !== undefined && Object.prototype.hasOwnProperty.call(definition.variants, variantId))
          throw gameplayAuthoringDiagnosticError(`${operationPath}.variantId`, `object definition '${id}' already has variant '${variantId}'`);
        const variant = validateVariantSpec(operation.variant, `${operationPath}.variant`);
        if (variant.extends !== undefined && !hasVariant(definition, variant.extends))
          throw gameplayAuthoringDiagnosticError(`${operationPath}.variant.extends`, `object definition '${id}' has no variant '${variant.extends}'`);
        composition.prefabs[id] = { ...definition, variants: { ...definition.variants, [variantId]: variant } };
        break;
      }
      case "updateObjectDefinitionVariant": {
        requirePrefabVersion(patch, `${operationPath}.kind`);
        const id = editableObjectDefinitionId(composition, patch, operation.id, options.allowedFragments, operationPath);
        const definition = composition.prefabs[id] as SceneCompositionPrefabSpec;
        const variantId = existingVariantId(definition, id, operation.variantId, operationPath);
        if (operation.components === undefined && operation.componentOverrides === undefined)
          throw gameplayAuthoringDiagnosticError(operationPath, "must set components or componentOverrides");
        const props: Record<string, SceneCompositionJsonValue> = { ...definition.variants?.[variantId]?.props };
        if (operation.components !== undefined) {
          if (operation.components === null) delete props.components;
          else {
            props.components = validatedComponentsPatch(operation.components, `${operationPath}.components`);
            delete props.componentOverrides;
          }
        }
        if (operation.componentOverrides !== undefined) {
          if (operation.componentOverrides === null) delete props.componentOverrides;
          else props.componentOverrides = changedFields(operation.componentOverrides, `${operationPath}.componentOverrides`);
        }
        // Only what this operation writes is checked: the variant's other props are not the editor's.
        if (props.components !== undefined && props.componentOverrides !== undefined)
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.componentOverrides`,
            "cannot be combined with the variant's components: components replaces the whole set, componentOverrides changes fields of the inherited one",
          );
        const { props: _props, ...rest } = definition.variants?.[variantId] ?? {};
        const variant = Object.keys(props).length === 0 ? rest : { ...rest, props };
        composition.prefabs[id] = { ...definition, variants: { ...definition.variants, [variantId]: variant } };
        for (const user of variantUsers(fragments, id, variantsExtending(definition, variantId)))
          if (user.named) pushUnique(changedInstanceIds, user.instanceId);
        break;
      }
      case "renameObjectDefinitionVariant": {
        requirePrefabVersion(patch, `${operationPath}.kind`);
        const id = editableObjectDefinitionId(composition, patch, operation.id, options.allowedFragments, operationPath);
        const definition = composition.prefabs[id] as SceneCompositionPrefabSpec;
        const variantId = existingVariantId(definition, id, operation.variantId, operationPath);
        const nextVariantId = requiredPlacementId(operation.nextVariantId, `${operationPath}.nextVariantId`);
        if (nextVariantId === variantId) break;
        if (hasVariant(definition, nextVariantId))
          throw gameplayAuthoringDiagnosticError(`${operationPath}.nextVariantId`, `object definition '${id}' already has variant '${nextVariantId}'`);
        // Rebuilt in order, so the variant keeps its place; variants that extend it follow the new name.
        composition.prefabs[id] = {
          ...definition,
          variants: Object.fromEntries(Object.entries(definition.variants ?? {}).map(([key, variant]) => [
            key === variantId ? nextVariantId : key,
            variant.extends === variantId ? { ...variant, extends: nextVariantId } : variant,
          ])),
        };
        for (const fragment of Object.values(fragments))
          fragment.instances?.forEach((instance, instanceIndex, instances) => {
            if (instance.prefab !== id || instance.variant !== variantId) return;
            instances[instanceIndex] = { ...instance, variant: nextVariantId };
            if (instance.id !== undefined) pushUnique(changedInstanceIds, instance.id);
          });
        for (const [key, parent] of Object.entries(composition.prefabs))
          if (parent.children?.some((child) => child.prefab === id && child.variant === variantId))
            composition.prefabs[key] = {
              ...parent,
              children: parent.children.map((child) => child.prefab === id && child.variant === variantId ? { ...child, variant: nextVariantId } : child),
            };
        break;
      }
      case "removeObjectDefinitionVariant": {
        requirePrefabVersion(patch, `${operationPath}.kind`);
        const id = editableObjectDefinitionId(composition, patch, operation.id, options.allowedFragments, operationPath);
        const definition = composition.prefabs[id] as SceneCompositionPrefabSpec;
        const variantId = existingVariantId(definition, id, operation.variantId, operationPath);
        const users = variantUsers(fragments, id, [variantId]);
        if (users.length > 0)
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.variantId`,
            `variant '${variantId}' of object definition '${id}' is used by ${users.length} scene instance(s): ${describeObjectDefinitionUsers(users)}`,
          );
        const parents = objectDefinitionChildUsers(composition, id, variantId);
        if (parents.length > 0)
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.variantId`,
            `variant '${variantId}' of object definition '${id}' is used by children of ${parents.map((parent) => `'${parent}'`).join(", ")}`,
          );
        const heirs = Object.entries(definition.variants ?? {}).filter(([, variant]) => variant.extends === variantId).map(([key]) => key);
        if (heirs.length > 0)
          throw gameplayAuthoringDiagnosticError(
            `${operationPath}.variantId`,
            `variant '${variantId}' of object definition '${id}' is extended by ${heirs.map((key) => `'${key}'`).join(", ")}`,
          );
        const { [variantId]: _removed, ...variants } = definition.variants ?? {};
        const { variants: _variants, ...rest } = definition;
        composition.prefabs[id] = Object.keys(variants).length === 0 ? rest : { ...rest, variants };
        break;
      }
      case "updateInstanceVariant": {
        requirePrefabVersion(patch, `${operationPath}.kind`);
        const ref = findUniqueInstanceRef(fragments, operation.instanceId, operationPath);
        assertAllowedFragment(ref.fragmentId, options.allowedFragments, `${operationPath}.fragment`);
        const { variant: _variant, ...instance } = ref.instance;
        if (operation.variant === null) {
          ref.instances[ref.index] = instance;
        } else {
          const variant = requiredPlacementId(operation.variant, `${operationPath}.variant`);
          const definition = composition.prefabs[ref.instance.prefab];
          if (definition === undefined || !hasVariant(definition, variant))
            throw gameplayAuthoringDiagnosticError(
              `${operationPath}.variant`,
              `object definition '${ref.instance.prefab}' has no variant '${variant}'`,
            );
          ref.instances[ref.index] = { ...instance, variant };
        }
        pushUnique(changedInstanceIds, operation.instanceId);
        break;
      }
      case "updateInstancePrefab": {
        requirePrefabVersion(patch, `${operationPath}.kind`);
        const ref = findUniqueInstanceRef(fragments, operation.instanceId, operationPath);
        assertAllowedFragment(ref.fragmentId, options.allowedFragments, `${operationPath}.fragment`);
        const prefab = requiredPlacementId(operation.prefab, `${operationPath}.prefab`);
        if (!Object.prototype.hasOwnProperty.call(composition.prefabs, prefab))
          throw gameplayAuthoringDiagnosticError(`${operationPath}.prefab`, `references unknown object definition '${prefab}'`);
        // The variant, components and field overrides belonged to the old definition; the rest stays.
        const { variant: _variant, props, ...instance } = ref.instance;
        const { components: _components, componentOverrides: _overrides, ...own } = props ?? {};
        ref.instances[ref.index] = { ...instance, prefab, ...(Object.keys(own).length === 0 ? {} : { props: own }) };
        pushUnique(changedInstanceIds, operation.instanceId);
        break;
      }
      case "addObjectDefinitionChild":
      case "updateObjectDefinitionChild":
      case "removeObjectDefinitionChild": {
        requirePrefabVersion(patch, `${operationPath}.kind`);
        const id = editableObjectDefinitionId(composition, patch, operation.id, options.allowedFragments, operationPath);
        const definition = composition.prefabs[id] as SceneCompositionPrefabSpec;
        const children = [...(definition.children ?? [])];
        if (operation.kind === "addObjectDefinitionChild") {
          const child = validatePrefabChildSpec(operation.child, `${operationPath}.child`);
          if (children.some((candidate) => candidate.id === child.id))
            throw gameplayAuthoringDiagnosticError(`${operationPath}.child.id`, `object definition '${id}' already has child '${child.id}'`);
          children.push(child);
        } else {
          const childId = requiredPlacementId(operation.childId, `${operationPath}.childId`);
          const index = children.findIndex((candidate) => candidate.id === childId);
          if (index < 0)
            throw gameplayAuthoringDiagnosticError(`${operationPath}.childId`, `object definition '${id}' has no child '${childId}'`);
          if (operation.kind === "removeObjectDefinitionChild") children.splice(index, 1);
          else children[index] = changedPrefabChild(children[index], operation.changes, `${operationPath}.changes`);
        }
        const { children: _children, ...rest } = definition;
        composition.prefabs[id] = children.length === 0 ? rest : { ...rest, children };
        // Whether the child's prefab and variant exist, and the prefabs do not nest in a loop, is
        // checked once the whole patch is applied, when the document resolves.
        for (const parent of [id, ...objectDefinitionAncestors(composition, id)])
          for (const user of objectDefinitionUsers(fragments, parent)) if (user.named) pushUnique(changedInstanceIds, user.instanceId);
        break;
      }
      case "addPrefabLibrary": {
        requirePrefabVersion(patch, `${operationPath}.kind`);
        requireDocumentWideScope(options.allowedFragments, operationPath);
        const library = validateScenePrefabLibraryPath(operation.path, `${operationPath}.path`);
        if (composition.prefabLibraries?.includes(library))
          throw gameplayAuthoringDiagnosticError(`${operationPath}.path`, `prefab library '${library}' is already listed`);
        ensurePrefabLibrary(composition, library, options, `${operationPath}.path`);
        break;
      }
      case "removePrefabLibrary": {
        requirePrefabVersion(patch, `${operationPath}.kind`);
        requireDocumentWideScope(options.allowedFragments, operationPath);
        const library = validateScenePrefabLibraryPath(operation.path, `${operationPath}.path`);
        if (!composition.prefabLibraries?.includes(library))
          throw gameplayAuthoringDiagnosticError(`${operationPath}.path`, `prefab library '${library}' is not listed`);
        for (const [id, definition] of Object.entries(composition.prefabs)) {
          if (definition.library !== library) continue;
          const users = objectDefinitionUsers(fragments, id);
          if (users.length > 0)
            throw gameplayAuthoringDiagnosticError(
              `${operationPath}.path`,
              `prefab library '${library}' is in use: object definition '${id}' is used by ${users.length} scene instance(s): ${describeObjectDefinitionUsers(users)}`,
            );
          delete composition.prefabs[id];
        }
        const remaining = composition.prefabLibraries.filter((entry) => entry !== library);
        if (remaining.length === 0) delete composition.prefabLibraries;
        else composition.prefabLibraries = remaining;
        break;
      }
      default:
        throw gameplayAuthoringDiagnosticError(
          `${operationPath}.kind`,
          `unsupported operation '${String((operation as { kind?: unknown }).kind)}'; supported: ${SCENE_PLACEMENT_PATCH_OPERATION_KINDS.join(", ")}`,
        );
    }
  });

  // Checked once every operation is in: an override is measured against the definition the patch leaves behind.
  assertPrefabChildrenResolve(composition, `${path}.mergedDocument.sceneComposition`);
  // Another scene that lists a prefab library must still find every prefab its children name.
  const outside = prefabLibraryChildOutsideItsFile(composition.prefabs, (id) => composition.prefabs[id]?.library);
  if (outside !== undefined)
    throw gameplayAuthoringDiagnosticError(
      `${path}.mergedDocument.sceneComposition.prefabs.${outside.id}.children.${outside.index}.prefab`,
      outside.message,
    );
  assertComponentOverridesResolve(composition, `${path}.mergedDocument.sceneComposition`);

  if (patch.spatial !== undefined) {
    if (options.allowedFragments)
      throw new Error("Spatial edits require document-wide write scope");
    nextDocument.spatial = applySceneSpatialPatch(
      nextDocument.spatial,
      patch.spatial,
    );
    for (const operation of patch.spatial.operations)
      if (operation.kind !== "updateTerrainSurface" && operation.kind !== "setCamera" && operation.kind !== "setEnvironment")
        pushUnique(changedInstanceIds, operation.id);
  }
  if (patch.lighting !== undefined) {
    if (options.allowedFragments) throw new Error("Scene lighting edits require document-wide write scope");
    if (patch.lighting === null) delete nextDocument.lighting;
    else nextDocument.lighting = resolveSceneLighting(patch.lighting, `${path}.lighting`);
  }
  const componentDocument = Boolean(nextDocument.spatial || nextDocument.physics ||
    nextDocument.componentTemplates !== undefined || options.componentTemplates !== undefined);
  if (componentDocument || patch.lighting !== undefined)
    resolveSceneAuthoringDocument(nextDocument, {
      componentTemplates: options.componentTemplates,
      validateBindings: true,
      validateComponents: true,
      // A flat lighting edit rechecks lighting-dependent components; position-only instances have none.
      allowInstancesWithoutComponents: !componentDocument,
      missingBehavior: "ignore",
      path: `${path}.mergedDocument`,
    });
  return {
    document: nextDocument,
    operationCount:
      patch.operations.length + (patch.spatial?.operations.length ?? 0) + (patch.lighting !== undefined ? 1 : 0),
    changedInstanceIds,
  };
}

export function previewScenePlacementBindingMigration(
  document: SceneAuthoringDocumentSpec,
  patch: ScenePlacementPatch,
  options: Pick<MergeScenePlacementPatchOptions, "path"> = {},
): ScenePlacementBindingMigrationPreview {
  const path = options.path ?? "scenePlacementBindingMigration";
  validateSceneAuthoringDocumentEnvelope(document, `${path}.document`);
  validateScenePlacementPatchEnvelope(patch, `${path}.patch`);
  const renamedInstanceIds: ScenePlacementBindingMigrationRename[] = [];
  const removedInstanceIds: string[] = [];
  const references: ScenePlacementBindingMigrationReference[] = [];
  const sourceInstances = new Map(Object.values(document.sceneComposition.fragments ?? {}).flatMap(fragment =>
    (fragment.instances ?? []).map(instance => [instance.id, instance] as const)));
  const replacedMapIds = new Set(patch.operations.flatMap(operation =>
    operation.kind === 'addInstance' && sameTileMapImportIdentity(
      sourceInstances.get(operation.instance.id)?.props?.tileMapImport, operation.instance.props?.tileMapImport,
    ) ? [operation.instance.id] : []));

  patch.operations.forEach((operation, operationIndex) => {
    if (operation.kind === "renameInstance") {
      const instanceId = requiredPlacementId(
        operation.instanceId,
        `${path}.patch.operations.${operationIndex}.instanceId`,
      );
      const nextInstanceId = requiredPlacementId(
        operation.nextInstanceId,
        `${path}.patch.operations.${operationIndex}.nextInstanceId`,
      );
      renamedInstanceIds.push({ operationIndex, instanceId, nextInstanceId });
      references.push(
        ...findAgentOwnedReferences(document.behaviorRecipes, {
          operationIndex,
          operationKind: "renameInstance",
          instanceId,
          nextInstanceId,
          path: `${path}.document.behaviorRecipes`,
        }),
      );
      return;
    }
    if (operation.kind === "removeInstance") {
      const instanceId = requiredPlacementId(
        operation.instanceId,
        `${path}.patch.operations.${operationIndex}.instanceId`,
      );
      if (replacedMapIds.has(instanceId)) return;
      removedInstanceIds.push(instanceId);
      references.push(
        ...findAgentOwnedReferences(document.behaviorRecipes, {
          operationIndex,
          operationKind: "removeInstance",
          instanceId,
          path: `${path}.document.behaviorRecipes`,
        }),
      );
    }
  });

  return {
    format: SCENE_PLACEMENT_BINDING_MIGRATION_PREVIEW_FORMAT,
    version: SCENE_PLACEMENT_BINDING_MIGRATION_PREVIEW_VERSION,
    renamedInstanceIds,
    removedInstanceIds,
    references,
  };
}

export async function saveScenePlacementPatch(
  document: SceneAuthoringDocumentSpec,
  patch: ScenePlacementPatch,
  options: SaveScenePlacementPatchOptions = {},
): Promise<ScenePlacementPatchSaveResult> {
  const path = options.path ?? "scenePlacementSave";
  if (options.allowSave !== true) {
    throw gameplayAuthoringDiagnosticError(
      `${path}.allowSave`,
      "must be true to save a scene placement patch",
    );
  }
  const adapter = options.adapter;
  if (adapter === undefined) {
    throw gameplayAuthoringDiagnosticError(
      `${path}.adapter`,
      "must provide a host-owned save adapter",
    );
  }
  if (
    options.allowedAdapterIds !== undefined &&
    !options.allowedAdapterIds.includes(adapter.id)
  ) {
    throw gameplayAuthoringDiagnosticError(
      `${path}.adapter.id`,
      `adapter '${adapter.id}' is not allowed`,
    );
  }

  const merge = mergeScenePlacementPatch(document, patch, options);
  const result = await adapter.saveScenePlacementPatch({
    sourceDocument: document,
    patch,
    mergedDocument: merge.document,
    operationCount: merge.operationCount,
    changedInstanceIds: merge.changedInstanceIds,
    path,
  });
  return {
    ...merge,
    document: result.document ?? merge.document,
    saved: result.saved,
    adapterId: adapter.id,
  };
}

function validateSceneAuthoringDocumentEnvelope(
  document: SceneAuthoringDocumentSpec,
  path: string,
): void {
  if (document.format !== SCENE_AUTHORING_DOCUMENT_FORMAT) {
    throw gameplayAuthoringDiagnosticError(
      path,
      `format must be ${SCENE_AUTHORING_DOCUMENT_FORMAT}`,
    );
  }
  if (document.version !== SCENE_AUTHORING_DOCUMENT_VERSION) {
    throw gameplayAuthoringDiagnosticError(
      path,
      `version must be ${SCENE_AUTHORING_DOCUMENT_VERSION}${newerFormatVersionHint(document.version, SCENE_AUTHORING_DOCUMENT_VERSION)}`,
    );
  }
}

function validateScenePlacementPatchEnvelope(
  patch: ScenePlacementPatch,
  path: string,
): void {
  if (patch.format !== SCENE_PLACEMENT_PATCH_FORMAT) {
    throw gameplayAuthoringDiagnosticError(
      path,
      `format must be ${SCENE_PLACEMENT_PATCH_FORMAT}`,
    );
  }
  if (
    patch.version !== SCENE_PLACEMENT_PATCH_LEGACY_VERSION &&
    patch.version !== SCENE_PLACEMENT_PATCH_VERSION &&
    patch.version !== 3 &&
    patch.version !== 4 &&
    patch.version !== SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION &&
    patch.version !== SCENE_PLACEMENT_PATCH_PREFAB_VERSION
  ) {
    throw gameplayAuthoringDiagnosticError(path, `version must be 1, 2, 3, 4, 5 or 6${newerFormatVersionHint(patch.version, SCENE_PLACEMENT_PATCH_PREFAB_VERSION)}`);
  }
  if (!Array.isArray(patch.operations))
    throw new Error("placement patch operations must be an array");
  if (
    patch.version === SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION ||
    patch.version === SCENE_PLACEMENT_PATCH_PREFAB_VERSION
  ) {
    // ObjectDefinition edits may travel with either envelope, as each has always excluded the other.
    if (patch.lighting !== undefined && patch.spatial !== undefined)
      throw new Error("A placement patch cannot carry both a lighting and a spatial envelope");
    return;
  }
  if (patch.version === 4) {
    if (patch.lighting === undefined || patch.spatial !== undefined)
      throw new Error("Lighting placement requires patch version 4, a lighting envelope and no spatial envelope");
  } else if (patch.lighting !== undefined) {
    throw new Error("Lighting placement requires patch version 4");
  }
  if (patch.version !== 4 && (patch.version === 3) !== (patch.spatial !== undefined))
    throw new Error(
      "Spatial placement requires patch version 3 and a spatial envelope",
    );
}

function mutableFragments(
  composition: MutableSceneCompositionSpec,
): Record<string, MutableSceneCompositionFragmentSpec> {
  if (composition.fragments === undefined) {
    composition.fragments = { [composition.initialFragment ?? "main"]: {} };
  }
  return composition.fragments;
}

function findUniqueInstanceRef(
  fragments: Record<string, MutableSceneCompositionFragmentSpec>,
  instanceId: string,
  path: string,
): MutableInstanceRef {
  const matches: MutableInstanceRef[] = [];
  for (const [fragmentId, fragment] of Object.entries(fragments)) {
    const instances = fragment.instances ?? [];
    for (let index = 0; index < instances.length; index += 1) {
      const instance = instances[index];
      if (instance?.id === instanceId) {
        matches.push({
          fragmentId,
          instances,
          index,
          instance,
        });
      }
    }
  }
  if (matches.length === 0) {
    throw gameplayAuthoringDiagnosticError(
      path,
      `references unknown scene instance '${instanceId}'`,
    );
  }
  if (matches.length > 1) {
    throw gameplayAuthoringDiagnosticError(
      path,
      `references ambiguous scene instance '${instanceId}'`,
    );
  }
  return matches[0] as MutableInstanceRef;
}

function findInstanceRefInFragment(
  fragments: Record<string, MutableSceneCompositionFragmentSpec>,
  fragmentId: string,
  instanceId: string,
  path: string,
): MutableInstanceRef {
  const fragment = fragments[fragmentId];
  if (fragment === undefined) {
    throw gameplayAuthoringDiagnosticError(
      path,
      `references unknown fragment '${fragmentId}'`,
    );
  }
  const instances = fragment.instances ?? [];
  const matches = instances.flatMap((instance, index) =>
    instance.id === instanceId
      ? [{ fragmentId, instances, index, instance }]
      : [],
  );
  if (matches.length === 0) {
    throw gameplayAuthoringDiagnosticError(
      path,
      `references unknown scene instance '${instanceId}'`,
    );
  }
  if (matches.length > 1) {
    throw gameplayAuthoringDiagnosticError(
      path,
      `references ambiguous scene instance '${instanceId}'`,
    );
  }
  return matches[0] as MutableInstanceRef;
}

function applyResolvedTransformPatch(
  composition: MutableSceneCompositionSpec,
  fragments: Record<string, MutableSceneCompositionFragmentSpec>,
  resolvedInstanceId: string,
  target: ScenePlacementResolvedTransformTarget,
  transform: ScenePlacementTransform,
  allowedFragments: readonly string[] | undefined,
  path: string,
): void {
  assertAllowedFragment(
    target.fragment,
    allowedFragments,
    `${path}.target.fragment`,
  );
  const matchedPlacement = instantiateSceneFragmentPlacements(composition, {
    fragment: target.fragment,
    path: `${path}.target`,
  }).find(({ placement }) => sameResolvedTransformTarget(placement, target));
  if (matchedPlacement === undefined) {
    throw gameplayAuthoringDiagnosticError(
      `${path}.target`,
      `does not resolve a scene instance in fragment '${target.fragment}'`,
    );
  }
  if (matchedPlacement.instance.id !== resolvedInstanceId) {
    throw gameplayAuthoringDiagnosticError(
      `${path}.instanceId`,
      `must match resolved target instance '${matchedPlacement.instance.id}'`,
    );
  }
  if (target.kind === "fragmentInstance") {
    const ref = findInstanceRefInFragment(
      fragments,
      target.fragment,
      target.instanceId,
      `${path}.target.instanceId`,
    );
    ref.instances[ref.index] = {
      ...ref.instance,
      ...transform,
    };
    return;
  }

  const fragment = fragments[target.fragment];
  if (fragment === undefined) {
    throw gameplayAuthoringDiagnosticError(
      `${path}.target.fragment`,
      `references unknown fragment '${target.fragment}'`,
    );
  }
  const include = fragment.include?.[target.includeIndex];
  if (include === undefined) {
    throw gameplayAuthoringDiagnosticError(
      `${path}.target.includeIndex`,
      `references unknown include index ${target.includeIndex}`,
    );
  }
  if (include.fragment !== target.includedFragment) {
    throw gameplayAuthoringDiagnosticError(
      `${path}.target.includedFragment`,
      `expected include '${target.includedFragment}' at index ${target.includeIndex}, found '${include.fragment}'`,
    );
  }
  include.instanceTransforms = {
    ...(include.instanceTransforms ?? {}),
    [target.instanceId]: { ...transform },
  };
}

function sameResolvedTransformTarget(
  placement: SceneCompositionInstancePlacement,
  target: ScenePlacementResolvedTransformTarget,
): boolean {
  if (
    placement.kind !== target.kind ||
    placement.fragment !== target.fragment
  ) {
    return false;
  }
  if (
    placement.kind === "fragmentInstance" &&
    target.kind === "fragmentInstance"
  ) {
    return placement.instanceId === target.instanceId;
  }
  return (
    placement.kind === "fragmentIncludeInstance" &&
    target.kind === "fragmentIncludeInstance" &&
    placement.includeIndex === target.includeIndex &&
    placement.includedFragment === target.includedFragment &&
    placement.instanceId === target.instanceId
  );
}

function assertAllowedFragment(
  fragmentId: string,
  allowedFragments: readonly string[] | undefined,
  path: string,
): void {
  if (
    allowedFragments !== undefined &&
    !allowedFragments.includes(fragmentId)
  ) {
    throw gameplayAuthoringDiagnosticError(
      path,
      `fragment '${fragmentId}' is not allowed`,
    );
  }
}

function assertUniqueNextInstanceId(
  fragments: Record<string, MutableSceneCompositionFragmentSpec>,
  instanceId: string,
  current: MutableInstanceRef | undefined,
  path: string,
): void {
  // A prefab child is named `<instance id>/<child id>`, so a new scene instance id cannot use '/'.
  if (instanceId.includes("/") && (current === undefined || current.instance.id !== instanceId))
    throw gameplayAuthoringDiagnosticError(path, "must not contain '/', which names a prefab child as <instance id>/<child id>");
  for (const [fragmentId, fragment] of Object.entries(fragments)) {
    const instances = fragment.instances ?? [];
    for (let index = 0; index < instances.length; index += 1) {
      if (
        current !== undefined &&
        current.fragmentId === fragmentId &&
        current.index === index
      ) {
        continue;
      }
      if (instances[index]?.id === instanceId) {
        throw gameplayAuthoringDiagnosticError(
          path,
          `scene instance '${instanceId}' already exists`,
        );
      }
    }
  }
}

function validateAddInstance(
  composition: MutableSceneCompositionSpec,
  instance: SceneCompositionFragmentInstanceSpec,
  path: string,
): SceneCompositionFragmentInstanceSpec & { id: string } {
  const copy = copySceneCompositionFragmentInstance(instance);
  const instanceId = requiredPlacementId(copy.id, `${path}.id`);
  const prefabId = requiredPlacementId(copy.prefab, `${path}.prefab`);
  validatePlacementInstanceProps(copy.props, `${path}.props`);
  const prefab = composition.prefabs[prefabId];
  if (prefab === undefined) {
    throw gameplayAuthoringDiagnosticError(
      `${path}.prefab`,
      `references unknown prefab '${prefabId}'`,
    );
  }
  if (copy.variant !== undefined) {
    if (!hasVariant(prefab, copy.variant)) {
      throw gameplayAuthoringDiagnosticError(
        `${path}.variant`,
        `references unknown variant '${copy.variant}' for prefab '${prefabId}'`,
      );
    }
  }
  const transform = validatedTransformPatch(copy, path);
  return {
    ...copy,
    id: instanceId,
    prefab: prefabId,
    ...transform,
  };
}

function requireDefinitionEditVersion(patch: ScenePlacementPatch, operationPath: string): void {
  if (
    patch.version !== SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION &&
    patch.version !== SCENE_PLACEMENT_PATCH_PREFAB_VERSION
  )
    throw gameplayAuthoringDiagnosticError(
      `${operationPath}.kind`,
      `requires scene placement patch version ${SCENE_PLACEMENT_PATCH_DEFINITION_EDIT_VERSION}`,
    );
}

/** Prefab libraries, and what later joined them in version 6. `path` names the field that needs it. */
function requirePrefabVersion(patch: ScenePlacementPatch, path: string): void {
  if (patch.version !== SCENE_PLACEMENT_PATCH_PREFAB_VERSION)
    throw gameplayAuthoringDiagnosticError(
      path,
      `requires scene placement patch version ${SCENE_PLACEMENT_PATCH_PREFAB_VERSION}`,
    );
}

function requireDocumentWideScope(allowedFragments: readonly string[] | undefined, operationPath: string): void {
  if (allowedFragments !== undefined)
    throw gameplayAuthoringDiagnosticError(operationPath, "prefab library edits require document-wide write scope");
}

/**
 * Lists a prefab library the scene does not list yet. With the file's content in
 * options.prefabLibraries its prefabs join the scene; without it the library starts empty.
 */
function ensurePrefabLibrary(
  composition: MutableSceneCompositionSpec,
  library: string,
  options: MergeScenePlacementPatchOptions,
  path: string,
): void {
  validateScenePrefabLibraryPath(library, path);
  if (composition.prefabLibraries?.includes(library)) return;
  if (options.prefabLibraries && Object.prototype.hasOwnProperty.call(options.prefabLibraries, library)) {
    let attached: Record<string, SceneCompositionPrefabSpec>;
    try {
      attached = mergeScenePrefabLibraries(
        { sceneComposition: { prefabLibraries: [library], prefabs: {} } },
        { [library]: options.prefabLibraries[library] },
      ).sceneComposition.prefabs as Record<string, SceneCompositionPrefabSpec>;
    } catch (error) {
      throw gameplayAuthoringDiagnosticError(path, error instanceof Error ? error.message : String(error));
    }
    for (const [id, definition] of Object.entries(attached)) {
      if (composition.prefabs[id] !== undefined)
        throw gameplayAuthoringDiagnosticError(
          path,
          `prefab library '${library}' defines object definition '${id}', which this scene already has`,
        );
      composition.prefabs[id] = definition;
    }
  }
  composition.prefabLibraries = [...(composition.prefabLibraries ?? []), library];
}

/** An ObjectDefinition edit reaches every fragment that uses it, so a fragment-scoped merge cannot carry one. */
function editableObjectDefinitionId(
  composition: MutableSceneCompositionSpec,
  patch: ScenePlacementPatch,
  value: unknown,
  allowedFragments: readonly string[] | undefined,
  operationPath: string,
): string {
  requireDefinitionEditVersion(patch, operationPath);
  if (allowedFragments !== undefined)
    throw gameplayAuthoringDiagnosticError(operationPath, "ObjectDefinition edits require document-wide write scope");
  const id = requiredPlacementId(value, `${operationPath}.id`);
  if (!Object.prototype.hasOwnProperty.call(composition.prefabs, id))
    throw gameplayAuthoringDiagnosticError(
      `${operationPath}.id`,
      `references unknown object definition '${id}'`,
    );
  return id;
}

interface ObjectDefinitionUser {
  fragment: string;
  /** The authored id, or a `fragment#index` label for an unnamed instance. */
  instanceId: string;
  named: boolean;
}

function objectDefinitionUsers(
  fragments: Record<string, MutableSceneCompositionFragmentSpec>,
  id: string,
): ObjectDefinitionUser[] {
  return Object.entries(fragments).flatMap(([fragment, spec]) =>
    (spec.instances ?? []).flatMap((instance, index) =>
      instance.prefab === id
        ? [{ fragment, instanceId: instance.id ?? `${fragment}#${index}`, named: instance.id !== undefined }]
        : []));
}

function hasVariant(definition: SceneCompositionPrefabSpec, variantId: string): boolean {
  return definition.variants !== undefined && Object.prototype.hasOwnProperty.call(definition.variants, variantId);
}

function existingVariantId(definition: SceneCompositionPrefabSpec, id: string, value: unknown, operationPath: string): string {
  const variantId = requiredPlacementId(value, `${operationPath}.variantId`);
  if (!hasVariant(definition, variantId))
    throw gameplayAuthoringDiagnosticError(`${operationPath}.variantId`, `object definition '${id}' has no variant '${variantId}'`);
  return variantId;
}

/** The variant and every variant that extends it, directly or through another. */
function variantsExtending(definition: SceneCompositionPrefabSpec, variantId: string): string[] {
  const found = [variantId];
  for (let index = 0; index < found.length; index++)
    for (const [key, variant] of Object.entries(definition.variants ?? {}))
      if (variant.extends === found[index] && !found.includes(key)) found.push(key);
  return found;
}

function variantUsers(
  fragments: Record<string, MutableSceneCompositionFragmentSpec>,
  id: string,
  variantIds: readonly string[],
): ObjectDefinitionUser[] {
  return Object.entries(fragments).flatMap(([fragment, spec]) =>
    (spec.instances ?? []).flatMap((instance, index) =>
      instance.prefab === id && instance.variant !== undefined && variantIds.includes(instance.variant)
        ? [{ fragment, instanceId: instance.id ?? `${fragment}#${index}`, named: instance.id !== undefined }]
        : []));
}

function validateVariantSpec(value: unknown, path: string): SceneCompositionPrefabVariantSpec {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw gameplayAuthoringDiagnosticError(path, "must be an object with optional extends and props");
  const { extends: base, props, ...rest } = value as Record<string, unknown>;
  const extra = Object.keys(rest);
  if (extra.length > 0) throw gameplayAuthoringDiagnosticError(`${path}.${extra[0]}`, "is not a variant field; use extends and props");
  const variant: SceneCompositionPrefabVariantSpec = {
    ...(base === undefined ? {} : { extends: requiredPlacementId(base, `${path}.extends`) }),
    ...(props === undefined ? {} : { props: cloneValue(props) as SceneCompositionProps }),
  };
  validatePlacementVariantProps(variant.props, `${path}.props`);
  return variant;
}

/** A non-empty object of changed fields. */
function changedFields(value: unknown, path: string): SceneCompositionProps {
  if (typeof value !== "object" || value === null || Array.isArray(value) || Object.keys(value).length === 0)
    throw gameplayAuthoringDiagnosticError(
      path,
      "must be an object with the changed fields, such as { visual: { color } }, or null to drop them",
    );
  return cloneValue(value) as SceneCompositionProps;
}

function describeObjectDefinitionUsers(users: readonly ObjectDefinitionUser[]): string {
  const shown = users.slice(0, 5).map((user) => `'${user.instanceId}'`).join(", ");
  return users.length > 5 ? `${shown} and ${users.length - 5} more` : shown;
}

/** The definitions that list `id` as a child, with `variantId` when given. */
function objectDefinitionChildUsers(
  composition: { prefabs: Record<string, SceneCompositionPrefabSpec> },
  id: string,
  variantId?: string,
): string[] {
  return Object.entries(composition.prefabs)
    .filter(([, definition]) => definition.children?.some((child) =>
      child.prefab === id && (variantId === undefined || child.variant === variantId)))
    .map(([key]) => key);
}

/** Every definition that holds `id` as a child, directly or inside another child. */
function objectDefinitionAncestors(
  composition: { prefabs: Record<string, SceneCompositionPrefabSpec> },
  id: string,
): string[] {
  const found: string[] = [];
  const pending = [id];
  while (pending.length > 0) {
    const current = pending.pop() as string;
    for (const parent of objectDefinitionChildUsers(composition, current))
      if (parent !== id && !found.includes(parent)) {
        found.push(parent);
        pending.push(parent);
      }
  }
  return found;
}

const PREFAB_CHILD_FIELDS = new Set(["id", "prefab", "variant", "x", "y", "rotationRadians", "scale", "layer", "props"]);
const PREFAB_CHILD_CHANGE_FIELDS = new Set(["variant", "x", "y", "rotationRadians", "scale", "layer"]);

function validatePrefabChildSpec(value: unknown, path: string): SceneCompositionPrefabChildSpec {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw gameplayAuthoringDiagnosticError(path, "must be an object");
  const child = value as Record<string, unknown>;
  for (const key of Object.keys(child))
    if (!PREFAB_CHILD_FIELDS.has(key)) throw gameplayAuthoringDiagnosticError(`${path}.${key}`, "is not a prefab child field");
  const id = requiredPlacementId(child.id, `${path}.id`);
  if (id.includes("/"))
    throw gameplayAuthoringDiagnosticError(`${path}.id`, "must not contain '/', which separates a child from the instance that places it");
  const prefab = requiredPlacementId(child.prefab, `${path}.prefab`);
  if (child.variant !== undefined) requiredPlacementId(child.variant, `${path}.variant`);
  for (const key of ["x", "y", "rotationRadians", "layer"] as const)
    if (child[key] !== undefined && (typeof child[key] !== "number" || !Number.isFinite(child[key])))
      throw gameplayAuthoringDiagnosticError(`${path}.${key}`, "must be a finite number");
  if (child.scale !== undefined && (typeof child.scale !== "number" || !Number.isFinite(child.scale) || child.scale <= 0))
    throw gameplayAuthoringDiagnosticError(`${path}.scale`, "must be a positive finite number");
  const props = child.props as Readonly<Record<string, SceneCompositionJsonValue>> | undefined;
  validatePlacementInstanceProps(props, `${path}.props`);
  return { ...cloneValue(child as unknown as SceneCompositionPrefabChildSpec), id, prefab };
}

function changedPrefabChild(
  child: SceneCompositionPrefabChildSpec,
  changes: unknown,
  path: string,
): SceneCompositionPrefabChildSpec {
  if (typeof changes !== "object" || changes === null || Array.isArray(changes))
    throw gameplayAuthoringDiagnosticError(path, "must be an object");
  const entries = Object.entries(changes as Record<string, unknown>);
  if (entries.length === 0) throw gameplayAuthoringDiagnosticError(path, "must change something");
  const next: Record<string, unknown> = { ...child };
  for (const [key, value] of entries) {
    if (!PREFAB_CHILD_CHANGE_FIELDS.has(key)) throw gameplayAuthoringDiagnosticError(`${path}.${key}`, "is not a prefab child field a change can set");
    if (key === "variant" && value === null) delete next.variant;
    else next[key] = value;
  }
  return validatePrefabChildSpec(next, path);
}

function validateAddObjectDefinition(
  definition: SceneCompositionPrefabSpec,
  path: string,
): SceneCompositionPrefabSpec {
  const copy = copySceneCompositionPrefabSpec(definition);
  if (copy.children !== undefined) {
    if (!Array.isArray(copy.children)) throw gameplayAuthoringDiagnosticError(`${path}.children`, "must be an array");
    copy.children.forEach((child, index) => validatePrefabChildSpec(child, `${path}.children.${index}`));
  }
  if (copy.library !== undefined) validateScenePrefabLibraryPath(copy.library, `${path}.library`);
  validatePlacementDefinitionProps(copy.props, `${path}.props`);
  const variants = copy.variants ?? {};
  for (const [variantId, variant] of Object.entries(variants)) {
    requiredPlacementId(variantId, `${path}.variants.${variantId}`);
    if (variant.extends !== undefined) {
      requiredPlacementId(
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

function validatePlacementInstanceProps(
  props: Readonly<Record<string, SceneCompositionJsonValue>> | undefined,
  path: string,
): void {
  if (props === undefined) {
    return;
  }
  for (const key of Object.keys(props)) {
    if (key === "tileMapImport") { validateTileMapImportMetadata(props[key], `${path}.${key}`); continue; }
    if (key === "componentOverrides") {
      const overrides = props[key];
      if (typeof overrides !== "object" || overrides === null || Array.isArray(overrides) || props.components !== undefined)
        throw gameplayAuthoringDiagnosticError(
          `${path}.${key}`,
          "must be an object of changed fields, on an instance without props.components of its own",
        );
      continue;
    }
    if (key !== "components") {
      throw gameplayAuthoringDiagnosticError(
        `${path}.${key}`,
        "placement patches may only write UI-owned props.components",
      );
    }
  }
}

function validatePlacementDefinitionProps(
  props: Readonly<Record<string, SceneCompositionJsonValue>> | undefined,
  path: string,
): void {
  if (props === undefined) {
    return;
  }
  validatePlacementInstanceProps(props, path);
  if (props.componentOverrides !== undefined)
    throw gameplayAuthoringDiagnosticError(
      `${path}.componentOverrides`,
      "an object definition has nothing to override; put its values in props.components",
    );
  const components = props.components;
  if (components !== undefined) {
    validatedComponentsPatch(components, `${path}.components`);
  }
}

/**
 * A variant sets props of its own the way an instance does: a whole components set, or the fields
 * it changes on what it inherits, never both.
 */
function validatePlacementVariantProps(props: SceneCompositionProps | undefined, path: string): void {
  if (props === undefined) return;
  const { componentOverrides, ...rest } = props;
  validatePlacementDefinitionProps(rest, path);
  if (componentOverrides === undefined) return;
  if (rest.components !== undefined)
    throw gameplayAuthoringDiagnosticError(
      `${path}.componentOverrides`,
      "cannot be combined with components in the same props: components replaces the whole set, componentOverrides changes fields of the inherited one",
    );
  changedFields(componentOverrides, `${path}.componentOverrides`);
}

/**
 * Every instance that changes fields of what it inherits must still resolve to valid components.
 * A fragment without such an instance is not resolved at all.
 */
/**
 * Prefab children name prefabs and variants that may change later in the same patch, so they are
 * checked on the merged composition: what they name exists, no prefab holds itself, and every
 * fragment still places unique ids.
 */
function assertPrefabChildrenResolve(composition: MutableSceneCompositionSpec, path: string): void {
  if (!Object.values(composition.prefabs).some((definition) => definition.children !== undefined)) return;
  // The composition diagnostic already points at the child that fails.
  const resolved = resolveSceneCompositionSpec(composition as SceneCompositionSpec, { path });
  for (const fragment of Object.keys(resolved.fragments)) instantiateSceneFragmentPlacements(resolved, { fragment, path });
}

function assertComponentOverridesResolve(composition: MutableSceneCompositionSpec, path: string): void {
  const variantsWithOverrides = Object.entries(composition.prefabs).flatMap(([id, definition]) =>
    Object.entries(definition.variants ?? {}).flatMap(([variantId, variant]) =>
      variant.props?.componentOverrides === undefined ? [] : [[id, variantId] as const]));
  const childrenWithOverrides = Object.entries(composition.prefabs).flatMap(([id, definition]) =>
    (definition.children ?? []).flatMap((child, index) =>
      child.props?.componentOverrides === undefined ? [] : [[id, index, child] as const]));
  if (variantsWithOverrides.length > 0 || childrenWithOverrides.length > 0) {
    let resolved: ReturnType<typeof resolveSceneCompositionSpec>;
    try {
      resolved = resolveSceneCompositionSpec(composition as SceneCompositionSpec, { path });
    } catch (error) {
      throw gameplayAuthoringDiagnosticError(path, error instanceof Error ? error.message : String(error));
    }
    // A child that changes fields of its prefab (or of the variant it names) must still be valid.
    for (const [id, index, child] of childrenWithOverrides) {
      const overridesPath = `${path}.prefabs.${id}.children.${index}.props.componentOverrides`;
      const target = resolved.prefabs[child.prefab];
      const inherited = (child.variant === undefined ? target.props : target.variants[child.variant].props).components;
      try {
        if (inherited === null || typeof inherited !== "object" || Array.isArray(inherited)) throw new Error(`prefab '${child.prefab}' has no components to change`);
        resolveDataSceneComponentsSpec(
          applyDataSceneComponentOverrides(inherited as Parameters<typeof applyDataSceneComponentOverrides>[0], child.props?.componentOverrides as Parameters<typeof applyDataSceneComponentOverrides>[1]),
          { allowTemplate: false, path: overridesPath },
        );
      } catch (error) {
        throw gameplayAuthoringDiagnosticError(
          overridesPath,
          `leaves child '${child.id}' of object definition '${id}' with components that are not valid: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    for (const [id, variantId] of variantsWithOverrides) {
      const overridesPath = `${path}.prefabs.${id}.variants.${variantId}.props.componentOverrides`;
      try {
        resolveDataSceneComponentsSpec(resolved.prefabs[id].variants[variantId].props.components, { allowTemplate: false, path: overridesPath });
      } catch (error) {
        throw gameplayAuthoringDiagnosticError(
          overridesPath,
          `leaves variant '${variantId}' of object definition '${id}' with components that are not valid: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }
  for (const [fragmentId, fragment] of Object.entries(composition.fragments ?? {})) {
    if (!(fragment.instances ?? []).some((instance) => instance.props?.componentOverrides !== undefined)) continue;
    let placements: ReturnType<typeof instantiateSceneFragmentPlacements>;
    try {
      placements = instantiateSceneFragmentPlacements(composition as SceneCompositionSpec, { fragment: fragmentId, path });
    } catch (error) {
      throw gameplayAuthoringDiagnosticError(path, error instanceof Error ? error.message : String(error));
    }
    for (const { instance, placement } of placements) {
      if (instance.componentOverrides === undefined || placement.kind !== "fragmentInstance" || placement.fragment !== fragmentId) continue;
      const overridesPath = `${path}.fragments.${fragmentId}.instances[${instance.sourceId}].props.componentOverrides`;
      try {
        resolveDataSceneComponentsSpec(instance.props.components, { allowTemplate: false, path: overridesPath });
      } catch (error) {
        throw gameplayAuthoringDiagnosticError(
          overridesPath,
          `leaves scene instance '${instance.sourceId}' with components that are not valid: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }
}

function requiredPlacementId(value: unknown, path: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw gameplayAuthoringDiagnosticError(path, "must be a non-empty string");
  }
  return value;
}

function pushUnique(values: string[], value: string): void {
  if (!values.includes(value)) {
    values.push(value);
  }
}

/** UI may migrate only visual map identity; agent-owned references stay explicit. */
export function assertSceneSpatialMigrationAllowed(
  document: SceneAuthoringDocumentSpec,
  id: string,
  includeRecipes = true,
): void {
  const owned = {
    behaviorRecipes: includeRecipes ? document.behaviorRecipes : undefined,
    gameplay: document.gameplay,
    navigation: document.navigation,
    actor: document.spatial?.actor,
    attachments: document.spatial?.attachments,
  };
  if (
    findAgentOwnedReferences(owned, {
      operationIndex: 0,
      operationKind: "removeInstance",
      instanceId: id,
      path: "document",
    }).length
  )
    throw new Error(
      `spatial.${id}: agent-owned reference requires explicit reference migration`,
    );
}

interface ReferenceScanContext {
  operationIndex: number;
  operationKind: ScenePlacementBindingMigrationOperationKind;
  instanceId: string;
  nextInstanceId?: string;
  path: string;
}

function findAgentOwnedReferences(
  value: unknown,
  context: ReferenceScanContext,
): ScenePlacementBindingMigrationReference[] {
  const references: ScenePlacementBindingMigrationReference[] = [];
  collectAgentOwnedReferences(value, context, references);
  return references;
}

function collectAgentOwnedReferences(
  value: unknown,
  context: ReferenceScanContext,
  references: ScenePlacementBindingMigrationReference[],
): void {
  if (typeof value === "string") {
    if (value === context.instanceId) {
      references.push(
        bindingMigrationReference(context, "stringValue", context.path),
      );
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((entry, index) => {
      collectAgentOwnedReferences(
        entry,
        { ...context, path: `${context.path}.${index}` },
        references,
      );
    });
    return;
  }
  if (value === null || typeof value !== "object") {
    return;
  }
  for (const [key, entry] of Object.entries(value)) {
    const childPath = `${context.path}.${key}`;
    if (key === context.instanceId) {
      references.push(
        bindingMigrationReference(context, "objectKey", childPath),
      );
    }
    collectAgentOwnedReferences(
      entry,
      { ...context, path: childPath },
      references,
    );
  }
}

function bindingMigrationReference(
  context: ReferenceScanContext,
  referenceKind: ScenePlacementBindingMigrationReferenceKind,
  path: string,
): ScenePlacementBindingMigrationReference {
  return {
    operationIndex: context.operationIndex,
    operationKind: context.operationKind,
    instanceId: context.instanceId,
    ...(context.nextInstanceId === undefined
      ? {}
      : { nextInstanceId: context.nextInstanceId }),
    owner: "agent",
    path,
    referenceKind,
    value: context.instanceId,
    ...(context.operationKind === "renameInstance" &&
    context.nextInstanceId !== undefined
      ? { suggestedValue: context.nextInstanceId }
      : {}),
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

function validatedResolvedTransform(
  transform: ScenePlacementTransform,
  path: string,
): ScenePlacementTransform {
  const patch = validatedTransformPatch(transform, path);
  if (
    patch.x === undefined ||
    patch.y === undefined ||
    patch.rotationRadians === undefined ||
    patch.scale === undefined ||
    patch.layer === undefined
  ) {
    throw gameplayAuthoringDiagnosticError(
      path,
      "must provide x, y, rotationRadians, scale, and layer",
    );
  }
  return {
    x: patch.x,
    y: patch.y,
    rotationRadians: patch.rotationRadians,
    scale: patch.scale,
    layer: patch.layer,
  };
}

function validatedResolvedTransformTarget(
  target: ScenePlacementResolvedTransformTarget,
  path: string,
): ScenePlacementResolvedTransformTarget {
  if (target?.kind === "fragmentInstance") {
    return {
      kind: target.kind,
      fragment: requiredPlacementId(target.fragment, `${path}.fragment`),
      instanceId: requiredPlacementId(target.instanceId, `${path}.instanceId`),
    };
  }
  if (target?.kind === "fragmentIncludeInstance") {
    if (!Number.isInteger(target.includeIndex) || target.includeIndex < 0) {
      throw gameplayAuthoringDiagnosticError(
        `${path}.includeIndex`,
        "must be a non-negative integer",
      );
    }
    return {
      kind: target.kind,
      fragment: requiredPlacementId(target.fragment, `${path}.fragment`),
      includeIndex: target.includeIndex,
      includedFragment: requiredPlacementId(
        target.includedFragment,
        `${path}.includedFragment`,
      ),
      instanceId: requiredPlacementId(target.instanceId, `${path}.instanceId`),
    };
  }
  throw gameplayAuthoringDiagnosticError(
    `${path}.kind`,
    "must be fragmentInstance or fragmentIncludeInstance",
  );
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
  const copy = cloneValue(components);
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

/**
 * A components edit replaces the whole set. Someone sending only the field they want to change
 * gets told that, with every missing field at once, instead of one "is required" at a time.
 */
export function rejectPartialComponents(components: unknown, path: string): void {
  if (typeof components !== "object" || components === null || Array.isArray(components)) return;
  const record = components as Record<string, unknown>;
  if (record.template !== undefined) return;
  const missing = [
    ...(record.visual === undefined && record.sprite === undefined ? ["visual"] : []),
    ...(record.collider === undefined ? ["collider"] : []),
    ...(record.layer === undefined ? ["layer"] : []),
  ];
  if (missing.length === 0) return;
  throw gameplayAuthoringDiagnosticError(
    path,
    `is missing ${missing.join(", ")}: components replace the whole set, so send visual, collider and layer together`,
  );
}

function validatedBehaviorBindingTarget(
  target: ScenePlacementBehaviorBindingTarget,
  path: string,
): ScenePlacementBehaviorBindingTarget {
  if (target?.kind === "instance") {
    return {
      kind: "instance",
      instanceId: requiredPlacementId(target.instanceId, `${path}.instanceId`),
    };
  }
  if (target?.kind === "objectDefinition") {
    return {
      kind: "objectDefinition",
      id: requiredPlacementId(target.id, `${path}.id`),
    };
  }
  throw gameplayAuthoringDiagnosticError(
    `${path}.kind`,
    "must be instance or objectDefinition",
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
  return typeof behaviorRecipes === "string"
    ? behaviorRecipes
    : [...behaviorRecipes];
}

function instanceWithBehaviorBinding(
  instance: SceneCompositionFragmentInstanceSpec,
  behaviorRecipes: ScenePlacementBehaviorBindingPatch,
): SceneCompositionFragmentInstanceSpec {
  return {
    ...instance,
    props: {
      ...(instance.props ?? {}),
      [GAMEPLAY_BEHAVIOR_BINDING_PROP]:
        behaviorBindingPropsValue(behaviorRecipes),
    },
  };
}

function objectDefinitionWithBehaviorBinding(
  definition: SceneCompositionPrefabSpec,
  behaviorRecipes: ScenePlacementBehaviorBindingPatch,
): SceneCompositionPrefabSpec {
  const props = { ...(definition.props ?? {}) };
  if (behaviorRecipes === null) {
    delete props[GAMEPLAY_BEHAVIOR_BINDING_PROP];
  } else {
    props[GAMEPLAY_BEHAVIOR_BINDING_PROP] =
      behaviorBindingPropsValue(behaviorRecipes);
  }
  return {
    ...definition,
    props,
  };
}

function cloneValue<T>(value: T): T {
  return cloneUnknown(value) as T;
}

function copySceneCompositionFragmentInstance(
  instance: SceneCompositionFragmentInstanceSpec,
): SceneCompositionFragmentInstanceSpec {
  return cloneValue(instance);
}

function copySceneCompositionPrefabSpec(
  definition: SceneCompositionPrefabSpec,
): SceneCompositionPrefabSpec {
  return cloneValue(definition);
}

function cloneUnknown(value: unknown): unknown {
  if (
    value === null ||
    typeof value === "boolean" ||
    typeof value === "number" ||
    typeof value === "string"
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(cloneUnknown);
  }
  if (typeof value === "object") {
    const copy: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      copy[key] = cloneUnknown(entry);
    }
    return copy;
  }
  return value;
}
