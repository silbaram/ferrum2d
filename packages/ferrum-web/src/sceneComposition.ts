import { sceneCompositionDiagnosticError } from "./diagnostics.js";
import { DATA_SCENE_COMPONENT_OVERRIDES_PROP, applyDataSceneComponentOverrides } from "./sceneComponentOverrides.js";

export type SceneCompositionJsonValue =
  | null
  | boolean
  | number
  | string
  | readonly SceneCompositionJsonValue[]
  | { readonly [key: string]: SceneCompositionJsonValue };

export type SceneCompositionProps = Readonly<Record<string, SceneCompositionJsonValue>>;

export interface SceneCompositionTransformSpec {
  x?: number;
  y?: number;
  rotationRadians?: number;
  scale?: number;
  layer?: number;
}

export interface ResolvedSceneCompositionTransform {
  x: number;
  y: number;
  rotationRadians: number;
  scale: number;
  layer: number;
}

export interface SceneCompositionPrefabSpec {
  /**
   * The prefab library file this prefab is kept in, as the scene lists it. Set on a document merged
   * by `mergeScenePrefabLibraries`; a scene file on disk never carries it.
   */
  library?: string;
  props?: SceneCompositionProps;
  variants?: Readonly<Record<string, SceneCompositionPrefabVariantSpec>>;
  /** Other prefabs placed with this one, relative to it. Placing this prefab places them too. */
  children?: readonly SceneCompositionPrefabChildSpec[];
}

/**
 * A prefab placed inside another prefab. Its transform is relative to the prefab that lists it, and
 * the instance it becomes is named `<placed instance id>/<child id>`.
 */
export interface SceneCompositionPrefabChildSpec extends SceneCompositionTransformSpec {
  id: string;
  prefab: string;
  variant?: string;
  props?: SceneCompositionProps;
}

export interface SceneCompositionPrefabVariantSpec {
  extends?: string;
  props?: SceneCompositionProps;
}

export interface SceneCompositionFragmentInstanceSpec extends SceneCompositionTransformSpec {
  id?: string;
  prefab: string;
  variant?: string;
  props?: SceneCompositionProps;
}

export interface SceneCompositionFragmentIncludeSpec extends SceneCompositionTransformSpec {
  fragment: string;
  idPrefix?: string;
  props?: SceneCompositionProps;
  instanceTransforms?: Readonly<Record<string, SceneCompositionTransformSpec>>;
}

export interface SceneCompositionFragmentSpec {
  include?: readonly SceneCompositionFragmentIncludeSpec[];
  instances?: readonly SceneCompositionFragmentInstanceSpec[];
}

export interface SceneCompositionSpec {
  initialFragment?: string;
  /** Prefab library files this scene uses, relative to the scene file. Merge them before resolving. */
  prefabLibraries?: readonly string[];
  prefabs: Readonly<Record<string, SceneCompositionPrefabSpec>>;
  fragments?: Readonly<Record<string, SceneCompositionFragmentSpec>>;
}

export interface ResolveSceneCompositionOptions {
  path?: string;
}

export interface InstantiateSceneFragmentOptions extends SceneCompositionTransformSpec {
  fragment?: string;
  idPrefix?: string;
  props?: SceneCompositionProps;
  maxDepth?: number;
  path?: string;
}

export interface ApplySceneCompositionOptions extends InstantiateSceneFragmentOptions {}

export interface ResolvedSceneCompositionPrefabVariant {
  id: string;
  extends?: string;
  props: SceneCompositionProps;
}

export interface ResolvedSceneCompositionPrefab {
  id: string;
  /** Present when the prefab came from a prefab library file. */
  library?: string;
  props: SceneCompositionProps;
  variants: Readonly<Record<string, ResolvedSceneCompositionPrefabVariant>>;
  /** Present when the prefab places other prefabs with it. */
  children?: readonly ResolvedSceneCompositionPrefabChild[];
}

export interface ResolvedSceneCompositionPrefabChild extends ResolvedSceneCompositionTransform {
  id: string;
  prefab: string;
  variant?: string;
  props: SceneCompositionProps;
}

export interface ResolvedSceneCompositionFragmentInstance extends ResolvedSceneCompositionTransform {
  id?: string;
  prefab: string;
  variant?: string;
  props: SceneCompositionProps;
}

export interface ResolvedSceneCompositionFragmentInclude extends ResolvedSceneCompositionTransform {
  fragment: string;
  idPrefix: string;
  props: SceneCompositionProps;
  instanceTransforms: Readonly<Record<string, SceneCompositionTransformSpec>>;
}

export interface ResolvedSceneCompositionFragment {
  id: string;
  include: readonly ResolvedSceneCompositionFragmentInclude[];
  instances: readonly ResolvedSceneCompositionFragmentInstance[];
}

export interface ResolvedSceneCompositionSpec {
  initialFragment: string;
  /** Present when the scene lists prefab library files. */
  prefabLibraries?: readonly string[];
  prefabs: Readonly<Record<string, ResolvedSceneCompositionPrefab>>;
  fragments: Readonly<Record<string, ResolvedSceneCompositionFragment>>;
}

export interface ResolvedSceneCompositionInstance extends ResolvedSceneCompositionTransform {
  id: string;
  sourceId: string;
  prefab: string;
  variant?: string;
  /** `components` here is the merged set; `componentOverrides` never reaches a resolved instance's props. */
  props: SceneCompositionProps;
  /** The instance's own `props.componentOverrides`, when it changes some fields of what it inherits. */
  componentOverrides?: SceneCompositionProps;
  /** With `componentOverrides`: the components the instance would have without them. */
  inheritedComponents?: SceneCompositionProps;
}

export type SceneCompositionInstancePlacement =
  | SceneCompositionDirectInstancePlacement
  | SceneCompositionIncludedInstancePlacement
  | SceneCompositionPrefabChildPlacement;

export interface SceneCompositionDirectInstancePlacement {
  kind: "fragmentInstance";
  fragment: string;
  instanceId: string;
  parentTransform: ResolvedSceneCompositionTransform;
}

export interface SceneCompositionIncludedInstancePlacement {
  kind: "fragmentIncludeInstance";
  fragment: string;
  includeIndex: number;
  includedFragment: string;
  instanceId: string;
  parentTransform: ResolvedSceneCompositionTransform;
}

/**
 * An instance a prefab child became. It is written in the prefab, not in the scene: it moves with the
 * instance that placed the prefab and changes only where the prefab lists it.
 */
export interface SceneCompositionPrefabChildPlacement {
  kind: "prefabChildInstance";
  /** The fragment and authored id of the scene instance that placed the outermost prefab. */
  fragment: string;
  instanceId: string;
  /** The resolved id of that scene instance. */
  rootInstanceId: string;
  /** The prefab that lists this child, and the child's id in its children. */
  prefab: string;
  childId: string;
  /** The world transform of the instance the child's own transform is relative to. */
  parentTransform: ResolvedSceneCompositionTransform;
}

export interface ResolvedSceneCompositionPlacementInstance {
  instance: ResolvedSceneCompositionInstance;
  placement: SceneCompositionInstancePlacement;
}

export interface SceneCompositionTarget {
  spawnSceneInstance(instance: ResolvedSceneCompositionInstance): unknown;
}

export interface SceneCompositionApplyResult {
  fragment: string;
  instances: readonly ResolvedSceneCompositionInstance[];
  spawnResults: readonly unknown[];
}

const DEFAULT_TRANSFORM: ResolvedSceneCompositionTransform = Object.freeze({
  x: 0,
  y: 0,
  rotationRadians: 0,
  scale: 1,
  layer: 0,
});

export function resolveSceneCompositionSpec(
  spec: SceneCompositionSpec,
  options: ResolveSceneCompositionOptions = {},
): ResolvedSceneCompositionSpec {
  const path = options.path ?? "sceneComposition";
  if (!isRecord(spec)) {
    throw sceneCompositionDiagnosticError(path, "must be an object");
  }

  const prefabLibraries = resolvePrefabLibraryList(spec.prefabLibraries, `${path}.prefabLibraries`);
  const prefabs = resolvePrefabs(requiredRecord(spec.prefabs, `${path}.prefabs`), `${path}.prefabs`, prefabLibraries);
  validatePrefabChildren(prefabs, `${path}.prefabs`);
  const fragmentSource = spec.fragments ?? { main: {} };
  const fragments = resolveFragments(
    requiredRecord(fragmentSource, `${path}.fragments`),
    prefabs,
    `${path}.fragments`,
    prefabLibraries.length > 0,
  );
  const initialFragment = optionalString(spec.initialFragment, `${path}.initialFragment`, Object.keys(fragments)[0] ?? "main");
  if (fragments[initialFragment] === undefined) {
    throw sceneCompositionDiagnosticError(`${path}.initialFragment`, `references unknown fragment '${initialFragment}'`);
  }
  validateFragmentIncludes(fragments, path);

  return {
    initialFragment,
    ...(prefabLibraries.length === 0 ? {} : { prefabLibraries }),
    prefabs,
    fragments,
  };
}

export function instantiateSceneFragment(
  spec: SceneCompositionSpec | ResolvedSceneCompositionSpec,
  options: InstantiateSceneFragmentOptions = {},
): ResolvedSceneCompositionInstance[] {
  const path = options.path ?? "sceneComposition";
  const composition = isResolvedSceneCompositionSpec(spec)
    ? spec
    : resolveSceneCompositionSpec(spec as SceneCompositionSpec, { path });
  const fragment = options.fragment ?? composition.initialFragment;
  if (composition.fragments[fragment] === undefined) {
    throw sceneCompositionDiagnosticError(`${path}.fragment`, `references unknown fragment '${fragment}'`);
  }
  const maxDepth = positiveInteger(options.maxDepth ?? 16, `${path}.maxDepth`);
  const rootTransform = resolveTransform(options, path);
  const rootProps = propsObject(options.props, `${path}.props`);
  const placements = collectFragmentInstances(composition, fragment, {
    transform: rootTransform,
    props: rootProps,
    idPrefix: optionalString(options.idPrefix, `${path}.idPrefix`, ""),
    maxDepth,
    path,
    stack: [],
  });
  const instances = placements.map((placement) => placement.instance);

  const seen = new Set<string>();
  for (const instance of instances) {
    if (seen.has(instance.id)) {
      throw sceneCompositionDiagnosticError(`${path}.instances.${instance.id}`, "resolved instance id must be unique");
    }
    seen.add(instance.id);
  }
  return instances;
}

export function instantiateSceneFragmentPlacements(
  spec: SceneCompositionSpec | ResolvedSceneCompositionSpec,
  options: InstantiateSceneFragmentOptions = {},
): ResolvedSceneCompositionPlacementInstance[] {
  const path = options.path ?? "sceneComposition";
  const composition = isResolvedSceneCompositionSpec(spec)
    ? spec
    : resolveSceneCompositionSpec(spec as SceneCompositionSpec, { path });
  const fragment = options.fragment ?? composition.initialFragment;
  if (composition.fragments[fragment] === undefined) {
    throw sceneCompositionDiagnosticError(`${path}.fragment`, `references unknown fragment '${fragment}'`);
  }
  const placements = collectFragmentInstances(composition, fragment, {
    transform: resolveTransform(options, path),
    props: propsObject(options.props, `${path}.props`),
    idPrefix: optionalString(options.idPrefix, `${path}.idPrefix`, ""),
    maxDepth: positiveInteger(options.maxDepth ?? 16, `${path}.maxDepth`),
    path,
    stack: [],
  });

  const seen = new Set<string>();
  for (const { instance } of placements) {
    if (seen.has(instance.id)) {
      throw sceneCompositionDiagnosticError(`${path}.instances.${instance.id}`, "resolved instance id must be unique");
    }
    seen.add(instance.id);
  }
  return placements;
}

export function applySceneCompositionFragment(
  target: SceneCompositionTarget,
  spec: SceneCompositionSpec | ResolvedSceneCompositionSpec,
  options: ApplySceneCompositionOptions = {},
): SceneCompositionApplyResult {
  const path = options.path ?? "sceneComposition";
  if (!isRecord(target) || typeof target.spawnSceneInstance !== "function") {
    throw sceneCompositionDiagnosticError(`${path}.target`, "must expose spawnSceneInstance(instance)");
  }
  const composition = isResolvedSceneCompositionSpec(spec)
    ? spec
    : resolveSceneCompositionSpec(spec as SceneCompositionSpec, { path });
  const fragment = options.fragment ?? composition.initialFragment;
  const instances = instantiateSceneFragment(composition, { ...options, fragment, path });
  return {
    fragment,
    instances,
    spawnResults: instances.map((instance) => target.spawnSceneInstance(instance)),
  };
}

interface CollectFragmentContext {
  transform: ResolvedSceneCompositionTransform;
  props: SceneCompositionProps;
  idPrefix: string;
  maxDepth: number;
  path: string;
  stack: readonly string[];
}

function resolvePrefabLibraryList(value: unknown, path: string): string[] {
  if (value === undefined) return [];
  return arrayOf(value, path).map((entry, index) => requiredString(entry, `${path}.${index}`));
}

function resolvePrefabs(
  input: Readonly<Record<string, unknown>>,
  path: string,
  prefabLibraries: readonly string[],
): Record<string, ResolvedSceneCompositionPrefab> {
  const prefabs: Record<string, ResolvedSceneCompositionPrefab> = {};
  for (const [prefabId, prefabSpec] of Object.entries(input)) {
    const prefabPath = `${path}.${prefabId}`;
    if (!isRecord(prefabSpec)) {
      throw sceneCompositionDiagnosticError(prefabPath, "must be an object");
    }
    const props = propsObject(prefabSpec.props, `${prefabPath}.props`);
    if (props[DATA_SCENE_COMPONENT_OVERRIDES_PROP] !== undefined)
      throw sceneCompositionDiagnosticError(
        `${prefabPath}.props.${DATA_SCENE_COMPONENT_OVERRIDES_PROP}`,
        "a prefab has nothing to override; put its values in props.components, and overrides in a variant or an instance",
      );
    const library = optionalString(prefabSpec.library, `${prefabPath}.library`, undefined);
    if (library !== undefined && !prefabLibraries.includes(library))
      throw sceneCompositionDiagnosticError(
        `${prefabPath}.library`,
        `names prefab library '${library}', which prefabLibraries does not list`,
      );
    const children = resolvePrefabChildList(prefabSpec.children, `${prefabPath}.children`);
    prefabs[prefabId] = {
      id: prefabId,
      ...(library === undefined ? {} : { library }),
      props,
      variants: resolvePrefabVariants(prefabId, props, requiredRecord(prefabSpec.variants ?? {}, `${prefabPath}.variants`), prefabPath),
      ...(children.length === 0 ? {} : { children }),
    };
  }
  return prefabs;
}

/** The deepest a prefab may sit inside other prefabs, the same as nested fragment includes. */
export const SCENE_COMPOSITION_MAX_PREFAB_DEPTH = 16;
const PREFAB_CHILD_KEYS = new Set(["id", "prefab", "variant", "x", "y", "rotationRadians", "scale", "layer", "props"]);

function resolvePrefabChildList(value: unknown, path: string): ResolvedSceneCompositionPrefabChild[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw sceneCompositionDiagnosticError(path, "must be an array");
  const seen = new Set<string>();
  return value.map((child, index) => {
    const childPath = `${path}.${index}`;
    if (!isRecord(child)) throw sceneCompositionDiagnosticError(childPath, "must be an object");
    for (const key of Object.keys(child))
      if (!PREFAB_CHILD_KEYS.has(key)) throw sceneCompositionDiagnosticError(`${childPath}.${key}`, "is not a prefab child field");
    const id = requiredString(child.id, `${childPath}.id`);
    if (id.includes("/"))
      throw sceneCompositionDiagnosticError(`${childPath}.id`, "must not contain '/', which separates a child from the instance that places it");
    if (seen.has(id)) throw sceneCompositionDiagnosticError(`${childPath}.id`, `repeats child id '${id}'`);
    seen.add(id);
    const variant = optionalString(child.variant, `${childPath}.variant`, undefined);
    return {
      id,
      prefab: requiredString(child.prefab, `${childPath}.prefab`),
      ...(variant === undefined ? {} : { variant }),
      ...resolveTransform(child, childPath),
      props: instanceProps(child.props, `${childPath}.props`),
    };
  });
}

/** Every child names a prefab and variant that exist, and no prefab contains itself or nests too deep. */
function validatePrefabChildren(prefabs: Readonly<Record<string, ResolvedSceneCompositionPrefab>>, path: string): void {
  for (const prefab of Object.values(prefabs))
    prefab.children?.forEach((child, index) => {
      const childPath = `${path}.${prefab.id}.children.${index}`;
      const target = prefabs[child.prefab];
      if (target === undefined) throw sceneCompositionDiagnosticError(`${childPath}.prefab`, `references unknown prefab '${child.prefab}'`);
      if (child.variant !== undefined && !Object.prototype.hasOwnProperty.call(target.variants, child.variant))
        throw sceneCompositionDiagnosticError(`${childPath}.variant`, `references unknown variant '${child.variant}' for prefab '${child.prefab}'`);
    });
  const depths = new Map<string, number>();
  const visit = (id: string, stack: readonly string[]): number => {
    const known = depths.get(id);
    if (known !== undefined) return known;
    let depth = 0;
    prefabs[id].children?.forEach((child, index) => {
      const childPath = `${path}.${id}.children.${index}.prefab`;
      if (child.prefab === id || stack.includes(child.prefab))
        throw sceneCompositionDiagnosticError(childPath, `prefab '${child.prefab}' would contain itself: ${[...stack, id, child.prefab].join(" > ")}`);
      depth = Math.max(depth, 1 + visit(child.prefab, [...stack, id]));
      if (depth > SCENE_COMPOSITION_MAX_PREFAB_DEPTH)
        throw sceneCompositionDiagnosticError(childPath, `prefabs nest more than ${SCENE_COMPOSITION_MAX_PREFAB_DEPTH} levels deep`);
    });
    depths.set(id, depth);
    return depth;
  };
  for (const id of Object.keys(prefabs)) visit(id, []);
}

function resolvePrefabVariants(
  prefabId: string,
  prefabProps: SceneCompositionProps,
  input: Readonly<Record<string, unknown>>,
  prefabPath: string,
): Record<string, ResolvedSceneCompositionPrefabVariant> {
  const rawVariants: Record<string, SceneCompositionPrefabVariantSpec> = {};
  for (const [variantId, variantSpec] of Object.entries(input)) {
    const variantPath = `${prefabPath}.variants.${variantId}`;
    if (!isRecord(variantSpec)) {
      throw sceneCompositionDiagnosticError(variantPath, "must be an object");
    }
    rawVariants[variantId] = {
      extends: optionalString(variantSpec.extends, `${variantPath}.extends`, undefined),
      props: propsObject(variantSpec.props, `${variantPath}.props`),
    };
  }

  const resolved: Record<string, ResolvedSceneCompositionPrefabVariant> = {};
  for (const variantId of Object.keys(rawVariants)) {
    resolved[variantId] = resolvePrefabVariant(prefabId, prefabProps, rawVariants, variantId, [], `${prefabPath}.variants`);
  }
  return resolved;
}

function resolvePrefabVariant(
  prefabId: string,
  prefabProps: SceneCompositionProps,
  variants: Readonly<Record<string, SceneCompositionPrefabVariantSpec>>,
  variantId: string,
  stack: readonly string[],
  path: string,
): ResolvedSceneCompositionPrefabVariant {
  const variant = variants[variantId];
  if (variant === undefined) {
    throw sceneCompositionDiagnosticError(`${path}.${variantId}`, `prefab '${prefabId}' variant is not defined`);
  }
  if (stack.includes(variantId)) {
    throw sceneCompositionDiagnosticError(`${path}.${variantId}.extends`, "variant inheritance must not contain cycles");
  }
  const inheritedProps = variant.extends === undefined
    ? prefabProps
    : resolvePrefabVariant(prefabId, prefabProps, variants, variant.extends, [...stack, variantId], path).props;
  return {
    id: variantId,
    ...(variant.extends === undefined ? {} : { extends: variant.extends }),
    props: mergePropsLayer(inheritedProps, variant.props ?? {}, `${path}.${variantId}.props`).props,
  };
}

function resolveFragments(
  input: Readonly<Record<string, unknown>>,
  prefabs: Readonly<Record<string, ResolvedSceneCompositionPrefab>>,
  path: string,
  listsPrefabLibraries = false,
): Record<string, ResolvedSceneCompositionFragment> {
  const fragments: Record<string, ResolvedSceneCompositionFragment> = {};
  for (const [fragmentId, fragmentSpec] of Object.entries(input)) {
    const fragmentPath = `${path}.${fragmentId}`;
    if (!isRecord(fragmentSpec)) {
      throw sceneCompositionDiagnosticError(fragmentPath, "must be an object");
    }
    fragments[fragmentId] = {
      id: fragmentId,
      include: arrayOf(fragmentSpec.include ?? [], `${fragmentPath}.include`).map((include, index) =>
        resolveFragmentInclude(include, `${fragmentPath}.include.${index}`),
      ),
      instances: arrayOf(fragmentSpec.instances ?? [], `${fragmentPath}.instances`).map((instance, index) =>
        resolveFragmentInstance(instance, prefabs, `${fragmentPath}.instances.${index}`, listsPrefabLibraries),
      ),
    };
  }
  return fragments;
}

function resolveFragmentInclude(
  value: unknown,
  path: string,
): ResolvedSceneCompositionFragmentInclude {
  if (!isRecord(value)) {
    throw sceneCompositionDiagnosticError(path, "must be an object");
  }
  return {
    fragment: requiredString(value.fragment, `${path}.fragment`),
    idPrefix: optionalString(value.idPrefix, `${path}.idPrefix`, ""),
    ...resolveTransform(value, path),
    props: includeProps(value.props, `${path}.props`),
    instanceTransforms: resolveFragmentInstanceTransforms(
      value.instanceTransforms,
      `${path}.instanceTransforms`,
    ),
  };
}

function resolveFragmentInstance(
  value: unknown,
  prefabs: Readonly<Record<string, ResolvedSceneCompositionPrefab>>,
  path: string,
  listsPrefabLibraries: boolean,
): ResolvedSceneCompositionFragmentInstance {
  if (!isRecord(value)) {
    throw sceneCompositionDiagnosticError(path, "must be an object");
  }
  const prefab = requiredString(value.prefab, `${path}.prefab`);
  const resolvedPrefab = prefabs[prefab];
  if (resolvedPrefab === undefined) {
    // A scene read without its library files has none of their prefabs.
    throw sceneCompositionDiagnosticError(`${path}.prefab`, `references unknown prefab '${prefab}'${listsPrefabLibraries
      ? "; this scene lists prefabLibraries, so read it with loadSceneAuthoringDocument or mergeScenePrefabLibraries first"
      : ""}`);
  }
  const variant = optionalString(value.variant, `${path}.variant`, undefined);
  if (variant !== undefined && !Object.prototype.hasOwnProperty.call(resolvedPrefab.variants, variant)) {
    throw sceneCompositionDiagnosticError(`${path}.variant`, `references unknown variant '${variant}' for prefab '${prefab}'`);
  }
  return {
    id: optionalString(value.id, `${path}.id`, undefined),
    prefab,
    ...(variant === undefined ? {} : { variant }),
    ...resolveTransform(value, path),
    props: instanceProps(value.props, `${path}.props`),
  };
}

function validateFragmentIncludes(
  fragments: Readonly<Record<string, ResolvedSceneCompositionFragment>>,
  path: string,
): void {
  for (const fragment of Object.values(fragments)) {
    for (const include of fragment.include) {
      if (fragments[include.fragment] === undefined) {
        throw sceneCompositionDiagnosticError(`${path}.fragments.${fragment.id}.include.${include.fragment}`, `references unknown fragment '${include.fragment}'`);
      }
    }
  }
}

function collectFragmentInstances(
  composition: ResolvedSceneCompositionSpec,
  fragmentId: string,
  context: CollectFragmentContext,
): ResolvedSceneCompositionPlacementInstance[] {
  if (context.stack.length >= context.maxDepth) {
    throw sceneCompositionDiagnosticError(`${context.path}.fragments.${fragmentId}`, "fragment include depth exceeded maxDepth");
  }
  if (context.stack.includes(fragmentId)) {
    throw sceneCompositionDiagnosticError(`${context.path}.fragments.${fragmentId}`, "fragment includes must not contain cycles");
  }
  const fragment = composition.fragments[fragmentId];
  if (fragment === undefined) {
    throw sceneCompositionDiagnosticError(`${context.path}.fragments.${fragmentId}`, `references unknown fragment '${fragmentId}'`);
  }
  const nextStack = [...context.stack, fragmentId];
  const instances: ResolvedSceneCompositionPlacementInstance[] = [];
  fragment.include.forEach((include, includeIndex) => {
    const parentTransform = composeTransform(context.transform, include);
    const includePrefix = `${context.idPrefix}${include.idPrefix}`;
    const includedInstances = collectFragmentInstances(composition, include.fragment, {
      transform: parentTransform,
      props: mergeProps(context.props, include.props),
      idPrefix: includePrefix,
      maxDepth: context.maxDepth,
      path: context.path,
      stack: nextStack,
    });
    const unmatchedOverrides = new Set(Object.keys(include.instanceTransforms));
    // A prefab child moves with the instance that placed it; it has no transform of its own here.
    const moved = new Map<string, { from: ResolvedSceneCompositionTransform; to: ResolvedSceneCompositionTransform }>();
    for (const included of includedInstances) {
      if (!included.instance.id.startsWith(includePrefix)) {
        throw sceneCompositionDiagnosticError(
          `${context.path}.fragments.${fragmentId}.include.${includeIndex}`,
          "resolved instance id must preserve the include prefix",
        );
      }
      const relativeInstanceId = included.instance.id.slice(includePrefix.length);
      if (included.placement.kind === "prefabChildInstance") {
        if (include.instanceTransforms[relativeInstanceId] !== undefined)
          throw sceneCompositionDiagnosticError(
            `${context.path}.fragments.${fragmentId}.include.${includeIndex}.instanceTransforms.${relativeInstanceId}`,
            "names a prefab child, which moves with the instance that places its prefab",
          );
        const owner = moved.get(included.placement.rootInstanceId);
        instances.push(owner === undefined ? included : {
          instance: { ...included.instance, ...composeTransform(owner.to, inverseComposeTransform(owner.from, included.instance)) },
          placement: {
            ...included.placement,
            parentTransform: composeTransform(owner.to, inverseComposeTransform(owner.from, included.placement.parentTransform)),
          },
        });
        continue;
      }
      const override = include.instanceTransforms[relativeInstanceId];
      unmatchedOverrides.delete(relativeInstanceId);
      const instance = override === undefined
        ? included.instance
        : {
          ...included.instance,
          ...composeTransform(
            parentTransform,
            applyTransformPatch(inverseComposeTransform(parentTransform, included.instance), override),
          ),
        };
      if (override !== undefined) moved.set(included.instance.id, { from: included.instance, to: instance });
      instances.push({
        instance,
        placement: {
          kind: "fragmentIncludeInstance",
          fragment: fragmentId,
          includeIndex,
          includedFragment: include.fragment,
          instanceId: relativeInstanceId,
          parentTransform: { ...parentTransform },
        },
      });
    }
    const unmatchedOverride = unmatchedOverrides.values().next().value as string | undefined;
    if (unmatchedOverride !== undefined) {
      throw sceneCompositionDiagnosticError(
        `${context.path}.fragments.${fragmentId}.include.${includeIndex}.instanceTransforms.${unmatchedOverride}`,
        `references unknown included scene instance '${unmatchedOverride}'`,
      );
    }
  });
  fragment.instances.forEach((instance, index) => {
    const prefab = composition.prefabs[instance.prefab];
    if (prefab === undefined) {
      throw sceneCompositionDiagnosticError(`${context.path}.fragments.${fragmentId}.instances.${index}.prefab`, `references unknown prefab '${instance.prefab}'`);
    }
    const variant = instance.variant === undefined ? undefined : prefab.variants[instance.variant];
    const prefabProps = variant?.props ?? prefab.props;
    const sourceId = instance.id ?? `${fragmentId}.${index}`;
    const layered = mergePropsLayer(
      mergeProps(prefabProps, context.props),
      instance.props,
      `${context.path}.fragments.${fragmentId}.instances.${index}.props`,
    );
    instances.push({
      instance: {
        id: `${context.idPrefix}${sourceId}`,
        sourceId,
        prefab: instance.prefab,
        ...(instance.variant === undefined ? {} : { variant: instance.variant }),
        ...composeTransform(context.transform, instance),
        props: layered.props,
        ...(layered.overrides === undefined ? {} : { componentOverrides: layered.overrides, inheritedComponents: layered.inherited }),
      },
      placement: {
        kind: "fragmentInstance",
        fragment: fragmentId,
        instanceId: sourceId,
        parentTransform: { ...context.transform },
      },
    });
    if (prefab.children !== undefined) {
      const placed = instances[instances.length - 1].instance;
      collectPrefabChildren(composition, prefab, placed, { fragment: fragmentId, instanceId: sourceId, rootInstanceId: placed.id }, context, instances, 1);
    }
  });
  return instances;
}

/** The instances a placed prefab's children become, each followed by its own children. */
/**
 * The children an instance resolved outside a fragment gets from its prefab, as a fragment would
 * place them after it. An editor uses this for an instance it added but has not saved.
 */
export function instantiatePrefabChildren(
  composition: ResolvedSceneCompositionSpec,
  parent: ResolvedSceneCompositionInstance,
  fragment: string,
  path: string,
): ResolvedSceneCompositionPlacementInstance[] {
  const prefab = composition.prefabs[parent.prefab];
  if (prefab?.children === undefined) return [];
  const instances: ResolvedSceneCompositionPlacementInstance[] = [];
  collectPrefabChildren(
    composition,
    prefab,
    parent,
    { fragment, instanceId: parent.sourceId, rootInstanceId: parent.id },
    { transform: { x: 0, y: 0, rotationRadians: 0, scale: 1, layer: 0 }, props: {}, idPrefix: "", maxDepth: SCENE_COMPOSITION_MAX_PREFAB_DEPTH, path, stack: [] },
    instances,
    1,
  );
  return instances;
}

function collectPrefabChildren(
  composition: ResolvedSceneCompositionSpec,
  prefab: ResolvedSceneCompositionPrefab,
  parent: ResolvedSceneCompositionInstance,
  root: { fragment: string; instanceId: string; rootInstanceId: string },
  context: CollectFragmentContext,
  instances: ResolvedSceneCompositionPlacementInstance[],
  depth: number,
): void {
  prefab.children?.forEach((child, index) => {
    const childPath = `${context.path}.prefabs.${prefab.id}.children.${index}`;
    // `depth` is how far below the placed instance this child sits; the resolver allows the same.
    if (depth > SCENE_COMPOSITION_MAX_PREFAB_DEPTH)
      throw sceneCompositionDiagnosticError(childPath, `prefabs nest more than ${SCENE_COMPOSITION_MAX_PREFAB_DEPTH} levels deep`);
    const childPrefab = composition.prefabs[child.prefab];
    if (childPrefab === undefined) throw sceneCompositionDiagnosticError(`${childPath}.prefab`, `references unknown prefab '${child.prefab}'`);
    const variant = child.variant === undefined ? undefined : childPrefab.variants[child.variant];
    const parentTransform = sourceTransformOf(parent);
    const layered = mergePropsLayer(mergeProps(variant?.props ?? childPrefab.props, context.props), child.props, `${childPath}.props`);
    const instance: ResolvedSceneCompositionInstance = {
      id: `${parent.id}/${child.id}`,
      sourceId: `${parent.sourceId}/${child.id}`,
      prefab: child.prefab,
      ...(child.variant === undefined ? {} : { variant: child.variant }),
      ...composeTransform(parentTransform, child),
      props: layered.props,
      ...(layered.overrides === undefined ? {} : { componentOverrides: layered.overrides, inheritedComponents: layered.inherited }),
    };
    instances.push({
      instance,
      placement: { kind: "prefabChildInstance", ...root, prefab: prefab.id, childId: child.id, parentTransform },
    });
    collectPrefabChildren(composition, childPrefab, instance, root, context, instances, depth + 1);
  });
}

function sourceTransformOf(instance: ResolvedSceneCompositionTransform): ResolvedSceneCompositionTransform {
  return { x: instance.x, y: instance.y, rotationRadians: instance.rotationRadians, scale: instance.scale, layer: instance.layer };
}

function resolveFragmentInstanceTransforms(
  value: unknown,
  path: string,
): Record<string, SceneCompositionTransformSpec> {
  if (value === undefined) {
    return {};
  }
  const input = requiredRecord(value, path);
  const transforms: Record<string, SceneCompositionTransformSpec> = {};
  for (const [instanceId, transform] of Object.entries(input)) {
    requiredString(instanceId, `${path}.${instanceId}`);
    if (!isRecord(transform)) {
      throw sceneCompositionDiagnosticError(`${path}.${instanceId}`, "must be an object");
    }
    transforms[instanceId] = resolveTransformPatch(transform, `${path}.${instanceId}`);
  }
  return transforms;
}

function resolveTransformPatch(
  value: { x?: unknown; y?: unknown; rotationRadians?: unknown; scale?: unknown; layer?: unknown },
  path: string,
): SceneCompositionTransformSpec {
  return {
    ...(value.x === undefined ? {} : { x: finiteNumber(value.x, `${path}.x`) }),
    ...(value.y === undefined ? {} : { y: finiteNumber(value.y, `${path}.y`) }),
    ...(value.rotationRadians === undefined
      ? {}
      : { rotationRadians: finiteNumber(value.rotationRadians, `${path}.rotationRadians`) }),
    ...(value.scale === undefined ? {} : { scale: positiveNumber(value.scale, `${path}.scale`) }),
    ...(value.layer === undefined ? {} : { layer: finiteNumber(value.layer, `${path}.layer`) }),
  };
}

function applyTransformPatch(
  transform: ResolvedSceneCompositionTransform,
  patch: SceneCompositionTransformSpec,
): ResolvedSceneCompositionTransform {
  return {
    x: patch.x ?? transform.x,
    y: patch.y ?? transform.y,
    rotationRadians: patch.rotationRadians ?? transform.rotationRadians,
    scale: patch.scale ?? transform.scale,
    layer: patch.layer ?? transform.layer,
  };
}

function inverseComposeTransform(
  parent: ResolvedSceneCompositionTransform,
  world: ResolvedSceneCompositionTransform,
): ResolvedSceneCompositionTransform {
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

function composeTransform(
  parent: ResolvedSceneCompositionTransform,
  child: ResolvedSceneCompositionTransform,
): ResolvedSceneCompositionTransform {
  const cos = Math.cos(parent.rotationRadians);
  const sin = Math.sin(parent.rotationRadians);
  const scaledX = child.x * parent.scale;
  const scaledY = child.y * parent.scale;
  return {
    x: parent.x + scaledX * cos - scaledY * sin,
    y: parent.y + scaledX * sin + scaledY * cos,
    rotationRadians: parent.rotationRadians + child.rotationRadians,
    scale: parent.scale * child.scale,
    layer: parent.layer + child.layer,
  };
}

function resolveTransform(
  value: { x?: unknown; y?: unknown; rotationRadians?: unknown; scale?: unknown; layer?: unknown },
  path: string,
): ResolvedSceneCompositionTransform {
  return {
    x: finiteNumber(value.x ?? DEFAULT_TRANSFORM.x, `${path}.x`),
    y: finiteNumber(value.y ?? DEFAULT_TRANSFORM.y, `${path}.y`),
    rotationRadians: finiteNumber(value.rotationRadians ?? DEFAULT_TRANSFORM.rotationRadians, `${path}.rotationRadians`),
    scale: positiveNumber(value.scale ?? DEFAULT_TRANSFORM.scale, `${path}.scale`),
    layer: finiteNumber(value.layer ?? DEFAULT_TRANSFORM.layer, `${path}.layer`),
  };
}

function propsObject(value: unknown, path: string): SceneCompositionProps {
  if (value === undefined) {
    return {};
  }
  if (!isRecord(value)) {
    throw sceneCompositionDiagnosticError(path, "must be an object");
  }
  return cloneJsonObject(value, path);
}

/** What can be told from the instance alone; the inherited components are checked when it is placed. */
function instanceProps(value: unknown, path: string): SceneCompositionProps {
  const props = propsObject(value, path);
  const overrides = props[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
  if (overrides === undefined) return props;
  const overridesPath = `${path}.${DATA_SCENE_COMPONENT_OVERRIDES_PROP}`;
  if (!isJsonObject(overrides)) throw sceneCompositionDiagnosticError(overridesPath, "must be an object");
  if (props.components !== undefined)
    throw sceneCompositionDiagnosticError(
      overridesPath,
      "cannot be combined with components in the same props: components replaces the whole set, componentOverrides changes fields of the inherited one",
    );
  return props;
}

/** The props an include passes down replace or add whole values; it has no single prefab to override fields of. */
function includeProps(value: unknown, path: string): SceneCompositionProps {
  const props = propsObject(value, path);
  if (props[DATA_SCENE_COMPONENT_OVERRIDES_PROP] !== undefined)
    throw sceneCompositionDiagnosticError(
      `${path}.${DATA_SCENE_COMPONENT_OVERRIDES_PROP}`,
      "is read on an instance or a prefab variant; an include passes whole props to every instance it brings in",
    );
  return props;
}

/**
 * Adds one layer (a variant or an instance) to the props it inherits. `components` in the layer
 * replaces the inherited set; `componentOverrides` changes the fields it names and is not kept.
 */
export function mergePropsLayer(
  inherited: SceneCompositionProps,
  layer: SceneCompositionProps,
  path: string,
): { props: SceneCompositionProps; overrides?: SceneCompositionProps; inherited?: SceneCompositionProps } {
  const overrides = layer[DATA_SCENE_COMPONENT_OVERRIDES_PROP];
  if (overrides === undefined) return { props: mergeProps(inherited, layer) };
  const overridesPath = `${path}.${DATA_SCENE_COMPONENT_OVERRIDES_PROP}`;
  if (!isJsonObject(overrides)) throw sceneCompositionDiagnosticError(overridesPath, "must be an object");
  if (layer.components !== undefined)
    throw sceneCompositionDiagnosticError(
      overridesPath,
      "cannot be combined with components in the same props: components replaces the whole set, componentOverrides changes fields of the inherited one",
    );
  const components = inherited.components;
  if (!isJsonObject(components))
    throw sceneCompositionDiagnosticError(overridesPath, "has no inherited components to change; the prefab defines none");
  if (components.template !== undefined)
    throw sceneCompositionDiagnosticError(
      overridesPath,
      "cannot change fields of a shared component template; give the instance its own components instead",
    );
  const { [DATA_SCENE_COMPONENT_OVERRIDES_PROP]: _overrides, ...rest } = layer;
  return {
    props: { ...mergeProps(inherited, rest), components: applyDataSceneComponentOverrides(components, overrides) },
    overrides: cloneJsonObject(overrides, overridesPath),
    inherited: cloneJsonObject(components, `${path}.components`),
  };
}

function mergeProps(...entries: readonly SceneCompositionProps[]): SceneCompositionProps {
  let result: Record<string, SceneCompositionJsonValue> = {};
  for (const entry of entries) {
    result = mergeJsonObjects(result, entry);
  }
  return result;
}

function mergeJsonObjects(
  base: Readonly<Record<string, SceneCompositionJsonValue>>,
  override: Readonly<Record<string, SceneCompositionJsonValue>>,
): Record<string, SceneCompositionJsonValue> {
  const result: Record<string, SceneCompositionJsonValue> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const previous = result[key];
    result[key] = key !== "components" && isJsonObject(previous) && isJsonObject(value)
      ? mergeJsonObjects(previous, value)
      : cloneJsonValue(value, key);
  }
  return result;
}

function cloneJsonObject(value: Readonly<Record<string, unknown>>, path: string): Record<string, SceneCompositionJsonValue> {
  const result: Record<string, SceneCompositionJsonValue> = {};
  for (const [key, child] of Object.entries(value)) {
    result[key] = cloneJsonValue(child, `${path}.${key}`);
  }
  return result;
}

function cloneJsonValue(value: unknown, path: string): SceneCompositionJsonValue {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return value;
  }
  if (typeof value === "number") {
    return finiteNumber(value, path);
  }
  if (Array.isArray(value)) {
    return value.map((entry, index) => cloneJsonValue(entry, `${path}.${index}`));
  }
  if (isRecord(value)) {
    return cloneJsonObject(value, path);
  }
  throw sceneCompositionDiagnosticError(path, "must be JSON-compatible");
}

function arrayOf(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) {
    throw sceneCompositionDiagnosticError(path, "must be an array");
  }
  return value;
}

function requiredRecord(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw sceneCompositionDiagnosticError(path, "must be an object");
  }
  return value;
}

function requiredString(value: unknown, path: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw sceneCompositionDiagnosticError(path, "must be a non-empty string");
  }
  return value;
}

function optionalString<T extends string | undefined>(value: unknown, path: string, fallback: T): string | T {
  if (value === undefined) {
    return fallback;
  }
  return requiredString(value, path);
}

function positiveInteger(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    throw sceneCompositionDiagnosticError(path, "must be a positive integer");
  }
  return value;
}

function positiveNumber(value: unknown, path: string): number {
  const number = finiteNumber(value, path);
  if (number <= 0) {
    throw sceneCompositionDiagnosticError(path, "must be greater than 0");
  }
  return number;
}

function finiteNumber(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw sceneCompositionDiagnosticError(path, "must be a finite number");
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object"
    && value !== null
    && !Array.isArray(value)
    && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function isJsonObject(value: unknown): value is Readonly<Record<string, SceneCompositionJsonValue>> {
  return isRecord(value);
}

function isResolvedSceneCompositionSpec(
  value: SceneCompositionSpec | ResolvedSceneCompositionSpec,
): value is ResolvedSceneCompositionSpec {
  const firstPrefab = Object.values(value.prefabs ?? {})[0];
  const firstFragment = Object.values(value.fragments ?? {})[0];
  return isRecord(firstPrefab)
    && typeof firstPrefab.id === "string"
    && isRecord(firstPrefab.variants)
    && isRecord(firstFragment)
    && typeof firstFragment.id === "string"
    && Array.isArray(firstFragment.instances)
    && Array.isArray(firstFragment.include);
}
