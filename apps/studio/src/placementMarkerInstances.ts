import {
  instantiateSceneFragment,
  resolveSceneAuthoringDocument,
  type ResolveSceneAuthoringDocumentOptions,
  type ResolvedSceneAuthoringDocument,
  type SceneAuthoringDocumentSpec,
} from "@ferrum2d/ferrum-web/authoring";

const NO_MARKERS: ReadonlySet<string> = new Set();

/**
 * An instance without `props.components` is a position marker: the game places its own object
 * there (create-game built-in runtime entities, an empty Prefab object). A Data Scene cannot spawn
 * one, so Studio opens, moves and saves markers but leaves them out of the runtime preview.
 * Physics, spatial and component catalog documents validate components on every edit, so markers
 * stay unsupported there. Only instances placed directly in the initial fragment count.
 */
export function placementMarkerInstanceIds(document: unknown): ReadonlySet<string> {
  if (!isSceneDocument(document) || document.physics || document.spatial || document.componentTemplates !== undefined)
    return NO_MARKERS;
  const initial = initialFragment(document);
  if (!initial?.fragment.instances?.length) return NO_MARKERS;
  const direct = new Set(initial.fragment.instances.map(instance => instance.id));
  let instances;
  try {
    instances = instantiateSceneFragment(document.sceneComposition);
  } catch {
    // The full document resolve reports the structural error.
    return NO_MARKERS;
  }
  const markers = instances.filter(instance => instance.props.components === undefined && direct.has(instance.id));
  return markers.length ? new Set(markers.map(instance => instance.id)) : NO_MARKERS;
}

/** The document the Data Scene runtime applies: the same document without its markers. */
export function placementRuntimeSceneDocument<T extends SceneAuthoringDocumentSpec>(
  document: T,
  markers = placementMarkerInstanceIds(document),
): T {
  const initial = markers.size ? initialFragment(document) : undefined;
  if (!initial) return document;
  return {
    ...document,
    sceneComposition: {
      ...document.sceneComposition,
      fragments: {
        ...document.sceneComposition.fragments,
        [initial.id]: {
          ...initial.fragment,
          instances: initial.fragment.instances?.filter(instance => instance.id === undefined || !markers.has(instance.id)),
        },
      },
    },
  };
}

/**
 * Resolves with `validateComponents: true` for every instance except markers, which keep their
 * place in the returned composition and binding plan.
 */
export function resolvePlacementSceneDocument(
  document: unknown,
  options: Omit<ResolveSceneAuthoringDocumentOptions, "validateComponents">,
): ResolvedSceneAuthoringDocument {
  const markers = placementMarkerInstanceIds(document);
  if (!markers.size) return resolveSceneAuthoringDocument(document, { ...options, validateComponents: true });
  resolveSceneAuthoringDocument(placementRuntimeSceneDocument(document as SceneAuthoringDocumentSpec, markers), {
    ...options,
    validateComponents: true,
  });
  return resolveSceneAuthoringDocument(document, { ...options, validateComponents: false });
}

function initialFragment(document: SceneAuthoringDocumentSpec) {
  const { fragments, initialFragment: id = Object.keys(fragments ?? {})[0] } = document.sceneComposition;
  const fragment = id === undefined || !fragments || !Object.prototype.hasOwnProperty.call(fragments, id) ? undefined : fragments[id];
  return id === undefined || !fragment ? undefined : { id, fragment };
}

function isSceneDocument(value: unknown): value is SceneAuthoringDocumentSpec {
  if (typeof value !== "object" || value === null) return false;
  const composition = (value as { sceneComposition?: unknown }).sceneComposition;
  return typeof composition === "object" && composition !== null;
}
