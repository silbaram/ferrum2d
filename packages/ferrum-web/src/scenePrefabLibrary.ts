import { newerFormatVersionHint } from "./formatVersion.js";
import { sceneCompositionDiagnosticError } from "./diagnostics.js";
import type { SceneCompositionPrefabSpec, SceneCompositionSpec } from "./sceneComposition.js";

export const SCENE_PREFAB_LIBRARY_FORMAT = "ferrum2d.consumer.prefab-library" as const;
export const SCENE_PREFAB_LIBRARY_VERSION = 1 as const;

/** One file of prefabs that several scene files list in `sceneComposition.prefabLibraries`. */
export interface ScenePrefabLibrarySpec {
  format: typeof SCENE_PREFAB_LIBRARY_FORMAT;
  version: typeof SCENE_PREFAB_LIBRARY_VERSION;
  prefabs: Readonly<Record<string, SceneCompositionPrefabSpec>>;
}

/** Any scene document shape that carries a composition; other keys pass through untouched. */
export interface ScenePrefabLibraryDocument {
  sceneComposition: SceneCompositionSpec;
}

export interface ScenePrefabLibraryOptions {
  path?: string;
}

export interface SplitScenePrefabLibrariesResult<T> {
  /** The scene file: its own prefabs only. */
  document: T;
  /** Every listed library file, keyed by the path the scene lists it under. */
  libraries: Record<string, ScenePrefabLibrarySpec>;
}

export interface LoadSceneAuthoringDocumentOptions {
  /** Defaults to the global fetch. */
  fetch?: (input: string, init?: RequestInit) => Promise<Response>;
  init?: RequestInit;
  path?: string;
}

/** The library paths a scene lists, checked. An absent list is an empty one. */
export function scenePrefabLibraryPaths(
  document: unknown,
  options: ScenePrefabLibraryOptions = {},
): string[] {
  const path = options.path ?? "sceneAuthoring";
  const composition = compositionOf(document, path);
  return validatedLibraryList(composition.prefabLibraries, `${path}.sceneComposition.prefabLibraries`);
}

/** Checks one library path: relative to the scene file's folder, `/` separated, a `.json` file. */
export function validateScenePrefabLibraryPath(value: unknown, path: string): string {
  if (typeof value !== "string" || value.length === 0)
    throw sceneCompositionDiagnosticError(path, "must be a non-empty string");
  if (value.includes("\\"))
    throw sceneCompositionDiagnosticError(path, "must separate folders with '/'");
  if (value.startsWith("/") || /[:?#]/.test(value))
    throw sceneCompositionDiagnosticError(path, "must be a path relative to the scene file, not an absolute path or a URL");
  const segments = value.split("/");
  if (segments.some((segment) => segment.length === 0 || segment === "."))
    throw sceneCompositionDiagnosticError(path, "must not contain empty or '.' path segments");
  if (!value.endsWith(".json") || segments[segments.length - 1] === ".json")
    throw sceneCompositionDiagnosticError(path, "must name a .json file");
  return value;
}

/**
 * Returns the scene as the rest of the SDK reads it: the prefabs of every listed library are added
 * to `sceneComposition.prefabs`, each marked with the `library` path it came from.
 */
export function mergeScenePrefabLibraries<T extends ScenePrefabLibraryDocument>(
  document: T,
  libraries: Readonly<Record<string, unknown>>,
  options: ScenePrefabLibraryOptions = {},
): T {
  const path = options.path ?? "sceneAuthoring";
  const composition = compositionOf(document, path);
  const prefabsPath = `${path}.sceneComposition.prefabs`;
  const listPath = `${path}.sceneComposition.prefabLibraries`;
  const list = validatedLibraryList(composition.prefabLibraries, listPath);
  const own = recordOf(composition.prefabs, prefabsPath);
  for (const [id, prefab] of Object.entries(own))
    if (isRecord(prefab) && prefab.library !== undefined)
      throw sceneCompositionDiagnosticError(
        `${prefabsPath}.${id}.library`,
        "a scene file keeps only its own prefabs; this one belongs in its prefab library file",
      );
  const prefabs: Record<string, unknown> = { ...own };
  const owner = new Map<string, string>(Object.keys(own).map((id) => [id, prefabsPath]));
  list.forEach((libraryPath, index) => {
    if (!Object.prototype.hasOwnProperty.call(libraries, libraryPath))
      throw sceneCompositionDiagnosticError(`${listPath}.${index}`, `prefab library '${libraryPath}' was not read`);
    const library = validatedLibrary(libraries[libraryPath], libraryPath);
    for (const [id, prefab] of Object.entries(library.prefabs)) {
      const taken = owner.get(id);
      if (taken !== undefined)
        throw sceneCompositionDiagnosticError(
          `${libraryPath}#/prefabs/${id}`,
          `prefab '${id}' is also defined in ${taken}; a prefab id must be unique across the scene and its libraries`,
        );
      owner.set(id, libraryPath);
      prefabs[id] = { ...(prefab as object), library: libraryPath };
    }
  });
  return {
    ...document,
    sceneComposition: { ...composition, prefabs },
  } as T;
}

/**
 * The reverse of mergeScenePrefabLibraries: prefabs marked with a `library` go back to that file
 * and leave the scene. Every listed library is returned, an emptied one included. A library file
 * holds nothing but format, version and prefabs, so the result is the whole file.
 */
export function splitScenePrefabLibraries<T extends ScenePrefabLibraryDocument>(
  document: T,
  options: ScenePrefabLibraryOptions = {},
): SplitScenePrefabLibrariesResult<T> {
  const path = options.path ?? "sceneAuthoring";
  const composition = compositionOf(document, path);
  const prefabsPath = `${path}.sceneComposition.prefabs`;
  const list = validatedLibraryList(composition.prefabLibraries, `${path}.sceneComposition.prefabLibraries`);
  const libraries: Record<string, ScenePrefabLibrarySpec> = {};
  for (const libraryPath of list)
    libraries[libraryPath] = { format: SCENE_PREFAB_LIBRARY_FORMAT, version: SCENE_PREFAB_LIBRARY_VERSION, prefabs: {} };
  const own: Record<string, unknown> = {};
  for (const [id, prefab] of Object.entries(recordOf(composition.prefabs, prefabsPath))) {
    if (!isRecord(prefab) || prefab.library === undefined) {
      own[id] = prefab;
      continue;
    }
    const target = typeof prefab.library === "string" ? libraries[prefab.library] : undefined;
    if (target === undefined)
      throw sceneCompositionDiagnosticError(
        `${prefabsPath}.${id}.library`,
        `names prefab library '${String(prefab.library)}', which sceneComposition.prefabLibraries does not list`,
      );
    const { library: _library, ...spec } = prefab;
    (target.prefabs as Record<string, unknown>)[id] = spec;
  }
  return {
    document: { ...document, sceneComposition: { ...composition, prefabs: own } } as T,
    libraries,
  };
}

/** Where a library listed by the scene at `sceneUrl` is read from. */
export function resolveScenePrefabLibraryUrl(sceneUrl: string, libraryPath: string): string {
  const end = sceneUrl.search(/[?#]/);
  const file = end === -1 ? sceneUrl : sceneUrl.slice(0, end);
  return `${file.slice(0, file.lastIndexOf("/") + 1)}${libraryPath}`;
}

/**
 * Reads a scene file and the prefab libraries it lists, and returns the merged document that
 * `resolveSceneAuthoringDocument` and the runtime take. A scene without libraries is returned as read.
 */
export async function loadSceneAuthoringDocument<T extends ScenePrefabLibraryDocument = ScenePrefabLibraryDocument>(
  url: string,
  options: LoadSceneAuthoringDocumentOptions = {},
): Promise<T> {
  const path = options.path ?? "sceneAuthoring";
  const read = options.fetch ?? ((input: string, init?: RequestInit) => fetch(input, init));
  const init = options.init ?? { cache: "no-cache" as RequestCache };
  const readJson = async (target: string): Promise<unknown> => {
    const response = await read(target, init);
    if (!response.ok) throw new Error(`${target} could not be read: HTTP ${response.status}`);
    return response.json();
  };
  const document = await readJson(url);
  const list = scenePrefabLibraryPaths(document, { path });
  const libraries: Record<string, unknown> = {};
  await Promise.all(list.map(async (libraryPath) => {
    libraries[libraryPath] = await readJson(resolveScenePrefabLibraryUrl(url, libraryPath));
  }));
  return mergeScenePrefabLibraries(document as T, libraries, { path });
}

function compositionOf(document: unknown, path: string): SceneCompositionSpec & Record<string, unknown> {
  if (!isRecord(document)) throw sceneCompositionDiagnosticError(path, "must be an object");
  if (!isRecord(document.sceneComposition))
    throw sceneCompositionDiagnosticError(`${path}.sceneComposition`, "must be an object");
  return document.sceneComposition as unknown as SceneCompositionSpec & Record<string, unknown>;
}

function validatedLibraryList(value: unknown, path: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw sceneCompositionDiagnosticError(path, "must be an array of prefab library paths");
  const seen = new Set<string>();
  return value.map((entry, index) => {
    const libraryPath = validateScenePrefabLibraryPath(entry, `${path}.${index}`);
    if (seen.has(libraryPath))
      throw sceneCompositionDiagnosticError(`${path}.${index}`, `lists prefab library '${libraryPath}' twice`);
    seen.add(libraryPath);
    return libraryPath;
  });
}

function validatedLibrary(value: unknown, libraryPath: string): ScenePrefabLibrarySpec {
  if (!isRecord(value)) throw sceneCompositionDiagnosticError(libraryPath, "must be an object");
  if (value.format !== SCENE_PREFAB_LIBRARY_FORMAT)
    throw sceneCompositionDiagnosticError(`${libraryPath}#/format`, `must be ${SCENE_PREFAB_LIBRARY_FORMAT}`);
  if (value.version !== SCENE_PREFAB_LIBRARY_VERSION)
    throw sceneCompositionDiagnosticError(`${libraryPath}#/version`, `must be ${SCENE_PREFAB_LIBRARY_VERSION}${newerFormatVersionHint(value.version, SCENE_PREFAB_LIBRARY_VERSION)}`);
  const prefabs = recordOf(value.prefabs, `${libraryPath}#/prefabs`);
  // Nothing else may ride along: a save rewrites the file from its prefabs alone.
  const unknown = Object.keys(value).find((key) => key !== "format" && key !== "version" && key !== "prefabs");
  if (unknown !== undefined)
    throw sceneCompositionDiagnosticError(
      `${libraryPath}#/${unknown}`,
      "is not part of a prefab library; the file holds format, version and prefabs",
    );
  for (const [id, prefab] of Object.entries(prefabs)) {
    if (!isRecord(prefab)) throw sceneCompositionDiagnosticError(`${libraryPath}#/prefabs/${id}`, "must be an object");
    if (prefab.library !== undefined)
      throw sceneCompositionDiagnosticError(
        `${libraryPath}#/prefabs/${id}/library`,
        "is set by the SDK when a scene is read; remove it from the library file",
      );
    if (Array.isArray(prefab.children))
      prefab.children.forEach((child, index) => {
        if (isRecord(child) && typeof child.prefab === "string" && !Object.prototype.hasOwnProperty.call(prefabs, child.prefab))
          throw sceneCompositionDiagnosticError(
            `${libraryPath}#/prefabs/${id}/children/${index}/prefab`,
            `names prefab '${child.prefab}', which is not in this file; ${SHARED_CHILD_RULE}`,
          );
      });
  }
  return value as unknown as ScenePrefabLibrarySpec;
}

const SHARED_CHILD_RULE = "a child of a prefab in a prefab library names a prefab of the same file, so every scene that lists the file can place it";

/**
 * The first child of a prefab kept in a prefab library that names a prefab kept elsewhere (in the
 * scene file or another library), or undefined. `libraryOf` gives where a prefab is kept.
 */
export function prefabLibraryChildOutsideItsFile(
  prefabs: Readonly<Record<string, { readonly children?: readonly { readonly id: string; readonly prefab: string }[] }>>,
  libraryOf: (id: string) => string | undefined,
): { id: string; index: number; childId: string; prefab: string; library: string; childLibrary?: string; message: string } | undefined {
  for (const [id, prefab] of Object.entries(prefabs)) {
    const library = libraryOf(id);
    if (library === undefined) continue;
    const children = prefab.children ?? [];
    for (let index = 0; index < children.length; index += 1) {
      const child = children[index];
      const childLibrary = libraryOf(child.prefab);
      if (childLibrary === library) continue;
      const where = childLibrary === undefined ? "the scene file" : `prefab library '${childLibrary}'`;
      return {
        id, index, childId: child.id, prefab: child.prefab, library, ...(childLibrary === undefined ? {} : { childLibrary }),
        message: `prefab '${id}' is kept in prefab library '${library}', but its child '${child.id}' names prefab '${child.prefab}' kept in ${where}; ${SHARED_CHILD_RULE}`,
      };
    }
  }
  return undefined;
}

function recordOf(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) throw sceneCompositionDiagnosticError(path, "must be an object");
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
