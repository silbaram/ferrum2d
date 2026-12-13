import { deepEqual, equal, rejects, throws } from "node:assert/strict";
import { test } from "node:test";

import {
  SCENE_AUTHORING_DOCUMENT_FORMAT,
  SCENE_AUTHORING_DOCUMENT_VERSION,
  SCENE_PLACEMENT_PATCH_FORMAT,
  SCENE_PLACEMENT_PATCH_PREFAB_VERSION,
  SCENE_PREFAB_LIBRARY_FORMAT,
  SCENE_PREFAB_LIBRARY_VERSION,
  createScenePlacementViewer,
  instantiateSceneFragment,
  loadSceneAuthoringDocument,
  mergeScenePlacementPatch,
  mergeScenePrefabLibraries,
  resolveSceneAuthoringDocument,
  resolveScenePrefabLibraryUrl,
  scenePrefabLibraryPaths,
  splitScenePrefabLibraries,
  validateScenePrefabLibraryPath,
} from "../src/authoring.js";
import type {
  SceneAuthoringDocumentSpec,
  ScenePlacementPatch,
  ScenePrefabLibrarySpec,
} from "../src/authoring.js";

const COMMON = "prefabs/common.prefab-library.json";
const PROPS = "../shared/props.prefab-library.json";

const CRATE = {
  sprite: { texture: "crate", width: 16, height: 16 },
  collider: { type: "aabb", halfWidth: 8, halfHeight: 8 },
  layer: "wall",
} as const;
const DOOR = {
  sprite: { texture: "door", width: 16, height: 32 },
  collider: "none",
  layer: "wall",
} as const;

function library(prefabs: ScenePrefabLibrarySpec["prefabs"]): ScenePrefabLibrarySpec {
  return { format: SCENE_PREFAB_LIBRARY_FORMAT, version: SCENE_PREFAB_LIBRARY_VERSION, prefabs };
}

/** The scene file as it is on disk: it lists the library and uses a prefab it does not define. */
function sceneFile(): SceneAuthoringDocumentSpec {
  return {
    format: SCENE_AUTHORING_DOCUMENT_FORMAT,
    version: SCENE_AUTHORING_DOCUMENT_VERSION,
    sceneComposition: {
      initialFragment: "main",
      prefabLibraries: [COMMON],
      prefabs: { door: { props: { components: DOOR } } },
      fragments: {
        main: {
          instances: [
            { id: "crate_a", prefab: "crate", x: 10, y: 20 },
            { id: "door_a", prefab: "door", x: 30, y: 40 },
          ],
        },
      },
    },
    behaviorRecipes: { entities: {} },
  };
}

function commonLibrary(): ScenePrefabLibrarySpec {
  return library({ crate: { props: { components: CRATE } } });
}

function patch(operations: ScenePlacementPatch["operations"], version: ScenePlacementPatch["version"] = SCENE_PLACEMENT_PATCH_PREFAB_VERSION): ScenePlacementPatch {
  return { format: SCENE_PLACEMENT_PATCH_FORMAT, version, operations };
}

test("mergeScenePrefabLibraries adds library prefabs marked with their file, and split puts them back", () => {
  const file = sceneFile();
  const common = commonLibrary();
  const merged = mergeScenePrefabLibraries(file, { [COMMON]: common });

  deepEqual(Object.keys(merged.sceneComposition.prefabs), ["door", "crate"]);
  equal(merged.sceneComposition.prefabs.crate?.library, COMMON);
  equal(merged.sceneComposition.prefabs.door?.library, undefined);
  deepEqual(scenePrefabLibraryPaths(merged), [COMMON]);
  // The source objects are not touched.
  deepEqual(Object.keys(file.sceneComposition.prefabs), ["door"]);
  equal((common.prefabs.crate as { library?: string }).library, undefined);

  const resolved = resolveSceneAuthoringDocument(merged, { validateComponents: true });
  equal(resolved.sceneComposition.prefabs.crate?.library, COMMON);
  deepEqual(resolved.sceneComposition.prefabLibraries, [COMMON]);
  deepEqual(instantiateSceneFragment(merged.sceneComposition).map((instance) => instance.prefab), ["crate", "door"]);

  const split = splitScenePrefabLibraries(merged);
  deepEqual(split.document, file);
  deepEqual(split.libraries, { [COMMON]: common });
});

test("a scene without prefab libraries merges and splits to itself", () => {
  const file = sceneFile();
  const composition = file.sceneComposition as unknown as { prefabLibraries?: string[]; prefabs: Record<string, unknown> };
  delete composition.prefabLibraries;
  composition.prefabs.crate = { props: { components: CRATE } };

  deepEqual(mergeScenePrefabLibraries(file, {}), file);
  deepEqual(splitScenePrefabLibraries(file), { document: file, libraries: {} });
  deepEqual(scenePrefabLibraryPaths(file), []);
});

test("mergeScenePrefabLibraries rejects what it cannot merge and says where", () => {
  const file = sceneFile();
  throws(() => mergeScenePrefabLibraries(file, {}), /prefabLibraries\.0.*.{1,2}prefabs\/common\.prefab-library\.json.{1,2} was not read/);
  throws(() => mergeScenePrefabLibraries(file, { [COMMON]: { ...commonLibrary(), format: "nope" } }),
    /common\.prefab-library\.json#\/format.*must be ferrum2d\.consumer\.prefab-library/);
  throws(() => mergeScenePrefabLibraries(file, { [COMMON]: { ...commonLibrary(), version: 2 } }), /#\/version.*must be 1/);
  throws(() => mergeScenePrefabLibraries(file, { [COMMON]: { ...commonLibrary(), note: "x" } }),
    /common\.prefab-library\.json#\/note.*the file holds format, version and prefabs/);
  throws(() => mergeScenePrefabLibraries(file, { [COMMON]: library({ door: { props: { components: DOOR } } }) }),
    /#\/prefabs\/door.*prefab .{1,2}door.{1,2} is also defined in sceneAuthoring\.sceneComposition\.prefabs/);

  const twoLibraries = sceneFile();
  (twoLibraries.sceneComposition as unknown as { prefabLibraries: string[] }).prefabLibraries = [COMMON, PROPS];
  throws(() => mergeScenePrefabLibraries(twoLibraries, { [COMMON]: commonLibrary(), [PROPS]: commonLibrary() }),
    /shared\/props\.prefab-library\.json#\/prefabs\/crate.*also defined in prefabs\/common\.prefab-library\.json/);

  // A merged document is not a scene file: merging it again would duplicate the library prefabs.
  const merged = mergeScenePrefabLibraries(file, { [COMMON]: commonLibrary() });
  throws(() => mergeScenePrefabLibraries(merged, { [COMMON]: commonLibrary() }),
    /prefabs\.crate\.library.*a scene file keeps only its own prefabs/);
  throws(() => mergeScenePrefabLibraries(file, { [COMMON]: library({ crate: { library: COMMON, props: { components: CRATE } } }) }),
    /#\/prefabs\/crate\/library.*remove it from the library file/);

  const listedTwice = sceneFile();
  (listedTwice.sceneComposition as unknown as { prefabLibraries: string[] }).prefabLibraries = [COMMON, COMMON];
  throws(() => scenePrefabLibraryPaths(listedTwice), /prefabLibraries\.1.*twice/);
});

test("a scene resolved without its libraries says to read them first", () => {
  throws(() => resolveSceneAuthoringDocument(sceneFile()),
    /references unknown prefab .{1,2}crate.{1,2}; this scene lists prefabLibraries, so read it with loadSceneAuthoringDocument or mergeScenePrefabLibraries first/);
  const merged = mergeScenePrefabLibraries(sceneFile(), { [COMMON]: commonLibrary() });
  (merged.sceneComposition.prefabs.crate as { library: string }).library = PROPS;
  throws(() => resolveSceneAuthoringDocument(merged), /prefabs\.crate\.library.*which prefabLibraries does not list/);
  throws(() => splitScenePrefabLibraries(merged), /prefabs\.crate\.library.*does not list/);
});

test("validateScenePrefabLibraryPath takes relative json paths only", () => {
  for (const good of [COMMON, PROPS, "a.json"]) equal(validateScenePrefabLibraryPath(good, "p"), good);
  for (const [bad, reason] of [
    ["", /non-empty/],
    ["/abs/a.json", /relative to the scene file/],
    ["C:/a.json", /relative to the scene file/],
    ["https://example.com/a.json", /relative to the scene file/],
    ["a\\b.json", /separate folders with/],
    ["a//b.json", /must not contain empty or/],
    ["./a.json", /must not contain empty or/],
    ["a.json?x=1", /relative to the scene file/],
    ["prefabs/common", /\.json file/],
    ["prefabs/.json", /\.json file/],
  ] as const)
    throws(() => validateScenePrefabLibraryPath(bad, "p"), reason);
  throws(() => validateScenePrefabLibraryPath(3, "p"), /non-empty string/);
});

test("loadSceneAuthoringDocument reads the libraries next to the scene", async () => {
  equal(resolveScenePrefabLibraryUrl("./scene-authoring.json", COMMON), `./${COMMON}`);
  equal(resolveScenePrefabLibraryUrl("https://game.test/levels/one.json?v=2#x", PROPS), `https://game.test/levels/${PROPS}`);
  equal(resolveScenePrefabLibraryUrl("scene.json", COMMON), COMMON);

  const files: Record<string, unknown> = {
    "./levels/one.scene-authoring.json": sceneFile(),
    [`./levels/${COMMON}`]: commonLibrary(),
  };
  const requested: string[] = [];
  const fetchFiles = async (input: string, init?: RequestInit) => {
    requested.push(`${input} ${init?.cache}`);
    const body = files[input];
    return { ok: body !== undefined, status: body === undefined ? 404 : 200, json: async () => structuredClone(body) } as Response;
  };

  const loaded = await loadSceneAuthoringDocument<SceneAuthoringDocumentSpec>("./levels/one.scene-authoring.json", { fetch: fetchFiles });
  deepEqual(requested, ["./levels/one.scene-authoring.json no-cache", `./levels/${COMMON} no-cache`]);
  equal(loaded.sceneComposition.prefabs.crate?.library, COMMON);
  resolveSceneAuthoringDocument(loaded, { validateComponents: true });

  delete files[`./levels/${COMMON}`];
  await rejects(loadSceneAuthoringDocument("./levels/one.scene-authoring.json", { fetch: fetchFiles }),
    /levels\/prefabs\/common\.prefab-library\.json could not be read: HTTP 404/);
});

test("mergeScenePlacementPatch moves a definition between the scene and a library in version 6", () => {
  const merged = mergeScenePrefabLibraries(sceneFile(), { [COMMON]: commonLibrary() });

  const moved = mergeScenePlacementPatch(merged, patch([
    { kind: "moveObjectDefinition", id: "door", library: COMMON },
    { kind: "moveObjectDefinition", id: "crate", library: null },
  ])).document;
  equal(moved.sceneComposition.prefabs.door?.library, COMMON);
  equal(moved.sceneComposition.prefabs.crate?.library, undefined);
  const split = splitScenePrefabLibraries(moved);
  deepEqual(Object.keys(split.document.sceneComposition.prefabs), ["crate"]);
  deepEqual(split.libraries[COMMON]?.prefabs, { door: { props: { components: DOOR } } });
  // The source document is untouched.
  equal(merged.sceneComposition.prefabs.door?.library, undefined);

  // A path the scene does not list yet becomes a new, empty library.
  const created = mergeScenePlacementPatch(merged, patch([
    { kind: "moveObjectDefinition", id: "door", library: PROPS },
  ])).document;
  deepEqual(created.sceneComposition.prefabLibraries, [COMMON, PROPS]);
  deepEqual(splitScenePrefabLibraries(created).libraries[PROPS]?.prefabs, { door: { props: { components: DOOR } } });

  // A new definition can be born in a library.
  const added = mergeScenePlacementPatch(merged, patch([
    { kind: "addObjectDefinition", id: "lamp", definition: { library: COMMON, props: { components: DOOR } } },
    { kind: "addInstance", fragment: "main", instance: { id: "lamp_a", prefab: "lamp", x: 1, y: 2 } },
  ])).document;
  deepEqual(Object.keys(splitScenePrefabLibraries(added).libraries[COMMON]?.prefabs ?? {}), ["crate", "lamp"]);

  for (const operation of [
    { kind: "moveObjectDefinition", id: "door", library: COMMON },
    { kind: "addPrefabLibrary", path: PROPS },
    { kind: "removePrefabLibrary", path: COMMON },
  ] as const)
    throws(() => mergeScenePlacementPatch(merged, patch([operation], 5)), /requires scene placement patch version 6/);
  throws(() => mergeScenePlacementPatch(merged, patch([
    { kind: "addObjectDefinition", id: "lamp", definition: { library: COMMON, props: { components: DOOR } } },
  ], 5)), /definition\.library.*requires scene placement patch version 6/);
  throws(() => mergeScenePlacementPatch(merged, patch([{ kind: "moveObjectDefinition", id: "ghost", library: null }])),
    /references unknown object definition .{1,2}ghost.{1,2}/);
  throws(() => mergeScenePlacementPatch(merged, patch([{ kind: "moveObjectDefinition", id: "door", library: "/abs.json" }])),
    /operations\.0\.library.*relative to the scene file/);
  throws(() => mergeScenePlacementPatch(merged, patch([{ kind: "moveObjectDefinition", id: "door", library: COMMON }]), { allowedFragments: ["main"] }),
    /document-wide write scope/);
});

test("mergeScenePlacementPatch attaches and detaches prefab libraries", () => {
  const merged = mergeScenePrefabLibraries(sceneFile(), { [COMMON]: commonLibrary() });
  const props = library({ barrel: { props: { components: CRATE } } });

  // With the file's content the scene gains its prefabs; an instance in the same patch can use them.
  const attached = mergeScenePlacementPatch(merged, patch([
    { kind: "addPrefabLibrary", path: PROPS },
    { kind: "addInstance", fragment: "main", instance: { id: "barrel_a", prefab: "barrel", x: 1, y: 2 } },
  ]), { prefabLibraries: { [PROPS]: props } }).document;
  deepEqual(attached.sceneComposition.prefabLibraries, [COMMON, PROPS]);
  equal(attached.sceneComposition.prefabs.barrel?.library, PROPS);
  const split = splitScenePrefabLibraries(attached);
  deepEqual(split.libraries[PROPS], props);
  deepEqual(split.document.sceneComposition.prefabLibraries, [COMMON, PROPS]);

  // Without it the library starts empty.
  const empty = mergeScenePlacementPatch(merged, patch([{ kind: "addPrefabLibrary", path: PROPS }])).document;
  deepEqual(splitScenePrefabLibraries(empty).libraries[PROPS]?.prefabs, {});

  throws(() => mergeScenePlacementPatch(merged, patch([{ kind: "addPrefabLibrary", path: COMMON }])), /already listed/);
  throws(() => mergeScenePlacementPatch(merged, patch([{ kind: "addPrefabLibrary", path: PROPS }]),
    { prefabLibraries: { [PROPS]: library({ door: { props: { components: DOOR } } }) } }),
    /defines object definition .{1,2}door.{1,2}, which this scene already has/);
  throws(() => mergeScenePlacementPatch(merged, patch([{ kind: "addPrefabLibrary", path: PROPS }]),
    { prefabLibraries: { [PROPS]: { format: "nope" } } }), /operations\.0\.path.*must be ferrum2d\.consumer\.prefab-library/);

  throws(() => mergeScenePlacementPatch(merged, patch([{ kind: "removePrefabLibrary", path: COMMON }])),
    /prefab library .{1,2}prefabs\/common\.prefab-library\.json.{1,2} is in use: object definition .{1,2}crate.{1,2} is used by 1 scene instance\(s\): .{1,2}crate_a.{1,2}/);
  throws(() => mergeScenePlacementPatch(merged, patch([{ kind: "removePrefabLibrary", path: PROPS }])), /is not listed/);
  const detached = mergeScenePlacementPatch(merged, patch([
    { kind: "removeInstance", instanceId: "crate_a" },
    { kind: "removePrefabLibrary", path: COMMON },
  ])).document;
  equal(detached.sceneComposition.prefabLibraries, undefined);
  deepEqual(Object.keys(detached.sceneComposition.prefabs), ["door"]);
  deepEqual(splitScenePrefabLibraries(detached).libraries, {});
});

test("ScenePlacementViewer moves a definition to a library as an undoable draft", () => {
  const merged = mergeScenePrefabLibraries(sceneFile(), { [COMMON]: commonLibrary() });
  const viewer = createScenePlacementViewer({ document: merged, viewport: { cssWidth: 320, cssHeight: 180 } });
  const libraries = () => viewer.state().objectDefinitions.map((definition) => [definition.id, definition.library ?? null]);

  deepEqual(libraries(), [["door", null], ["crate", COMMON]]);
  equal(viewer.exportPatch(), undefined);

  viewer.moveObjectDefinition("door", PROPS);
  viewer.renameObjectDefinition("door", "gate");
  viewer.moveObjectDefinition("crate", null);
  deepEqual(libraries(), [["gate", PROPS], ["crate", null]]);
  const exported = viewer.exportPatch() as ScenePlacementPatch;
  equal(exported.version, SCENE_PLACEMENT_PATCH_PREFAB_VERSION);
  deepEqual(exported.operations, [
    { kind: "moveObjectDefinition", id: "door", library: PROPS },
    { kind: "moveObjectDefinition", id: "crate", library: null },
    { kind: "renameObjectDefinition", id: "door", nextId: "gate" },
  ]);
  const saved = splitScenePrefabLibraries(mergeScenePlacementPatch(merged, exported).document);
  deepEqual(Object.keys(saved.document.sceneComposition.prefabs), ["crate"]);
  deepEqual(Object.keys(saved.libraries[PROPS]?.prefabs ?? {}), ["gate"]);
  deepEqual(saved.libraries[COMMON]?.prefabs, {});

  // Moving back to where the file keeps it leaves no operation behind.
  viewer.moveObjectDefinition("crate", COMMON);
  deepEqual(viewer.exportPatch()?.operations.map((operation) => operation.kind), ["moveObjectDefinition", "renameObjectDefinition"]);
  viewer.undo();
  viewer.undo();
  viewer.undo();
  viewer.undo();
  equal(viewer.exportPatch(), undefined);
  deepEqual(libraries(), [["door", null], ["crate", COMMON]]);
  viewer.redo();
  deepEqual(libraries(), [["door", PROPS], ["crate", COMMON]]);

  // A definition added in the draft carries its library in the add operation.
  viewer.addObjectDefinition("lamp", { props: { components: DOOR } });
  viewer.moveObjectDefinition("lamp", COMMON);
  deepEqual(libraries().slice(-1), [["lamp", COMMON]]);
  const withLamp = viewer.exportPatch() as ScenePlacementPatch;
  equal(withLamp.version, SCENE_PLACEMENT_PATCH_PREFAB_VERSION);
  deepEqual(withLamp.operations[withLamp.operations.length - 1], { kind: "addObjectDefinition", id: "lamp", definition: { library: COMMON, props: { components: DOOR } } });
  // The state lists the libraries the saved scene would list, one only a new definition names included.
  viewer.moveObjectDefinition("lamp", "new/lamps.prefab-library.json");
  deepEqual(viewer.state().prefabLibraries?.slice(-1), ["new/lamps.prefab-library.json"]);
  viewer.moveObjectDefinition("lamp", null);
  equal(viewer.state().prefabLibraries?.includes("new/lamps.prefab-library.json"), false);
  deepEqual(viewer.exportPatch()?.operations.slice(-1)[0], { kind: "addObjectDefinition", id: "lamp", definition: { props: { components: DOOR } } });

  throws(() => viewer.moveObjectDefinition("ghost", COMMON), /ghost/);
  throws(() => viewer.moveObjectDefinition("crate", "C:/x.json"), /relative to the scene file/);
});
