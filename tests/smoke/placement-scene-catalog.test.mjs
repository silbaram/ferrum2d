import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, writeFile, symlink, rm, readFile, chmod } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { scanPlacementScenes } from "../../apps/studio/server/sceneCatalog.mjs";
const require = createRequire(new URL("../../apps/studio/package.json", import.meta.url));
const ts = require("typescript");
async function loadStudioModule(name) {
  const source = await readFile(new URL(`../../apps/studio/src/${name}.ts`, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  return import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));
}
const { folderSceneCatalog, safeSceneRelativePath, hostedSceneCatalog, scenesUsingSharedPrefab, listedPrefabLibraryPaths, prefabLibraryRelativePath, PlacementSceneReadLimitError } = await loadStudioModule("placementSceneCatalog");
const { assertPlacementWorkspaceFileSize, assertPlacementWorkspaceCanOpen } = await loadStudioModule("placementWorkspaceDocumentLimits");

test("workspace document admission keeps the file and tab boundaries", () => {
  assert.doesNotThrow(() => assertPlacementWorkspaceFileSize(2 * 1024 * 1024));
  assert.throws(() => assertPlacementWorkspaceFileSize(2 * 1024 * 1024 + 1), /2 MiB/);
  assert.doesNotThrow(() => assertPlacementWorkspaceCanOpen(7));
  assert.throws(() => assertPlacementWorkspaceCanOpen(8), /8 maximum/);
});
const doc = JSON.stringify({ format: "ferrum2d.consumer.scene-authoring", version: 1 });

test("fixed-root index finds nested generic JSON scenes, rejects symlinks, reports invalid known files and bounded reads", async () => {
  const root = await mkdtemp(join(tmpdir(), "ferrum-scenes-"));
  try {
    await mkdir(join(root, "levels")); await mkdir(join(root, "assets"));
    await writeFile(join(root, "levels/cave.json"), doc);
    await writeFile(join(root, "assets/skip.scene-authoring.json"), doc);
    await writeFile(join(root, "broken.scene-authoring.json"), "{");
    await writeFile(join(root, "game.json"), "{}");
    await writeFile(join(root, "room#1.json"), doc);
    await writeFile(join(root, "big.scene-authoring.json"), " ".repeat(2 * 1024 * 1024 + 1));
    await symlink(root, join(root, "loop"));
    await symlink(join(root, "levels/cave.json"), join(root, "linked.scene-authoring.json"));
    const value = await scanPlacementScenes(root);
    assert.deepEqual(value.scenes.map(e => [e.relativePath, e.mode]), [
      ["big.scene-authoring.json", "invalid"], ["broken.scene-authoring.json", "invalid"], ["levels/cave.json", "2d"],
    ]);
    assert.equal(value.truncated, true);
    assert.equal("document" in value.scenes[2], false);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("scene count budget truncates a catalog without emitting more than 256 entries", async () => {
  const root = await mkdtemp(join(tmpdir(), "ferrum-scene-limit-"));
  try {
    await Promise.all(Array.from({ length: 257 }, (_, i) => writeFile(join(root, `room-${String(i).padStart(3, "0")}.json`), doc)));
    const value = await scanPlacementScenes(root);
    assert.equal(value.scenes.length, 256); assert.equal(value.truncated, true);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("unreadable children retain normal scenes and report bounded diagnostics; explicit root errors reject", async context => {
  if (process.platform === "win32" || process.getuid?.() === 0) { context.skip("POSIX permission fixture requires an unprivileged Unix user"); return; }
  const root = await mkdtemp(join(tmpdir(), "ferrum-scene-unreadable-"));
  const blocked = join(root, "z-private");
  try {
    await writeFile(join(root, "a.scene-authoring.json"), doc);
    await mkdir(blocked); await writeFile(join(blocked, "room.json"), doc); await chmod(blocked, 0);
    const value = await scanPlacementScenes(root);
    assert.deepEqual(value.scenes.map(e => e.relativePath), ["a.scene-authoring.json"]);
    assert.deepEqual(value.diagnostics, [{ relativePath: "z-private", code: "EACCES" }]);
    assert.equal(value.truncated, false);
    await assert.rejects(scanPlacementScenes(blocked), { code: "EACCES" });
    const decoded = await (async () => {
      const original = globalThis.fetch;
      try { globalThis.fetch = async () => new Response(JSON.stringify(value)); return await hostedSceneCatalog(new URL("https://example.test/editor/")); }
      finally { globalThis.fetch = original; }
    })();
    assert.deepEqual(decoded.diagnostics, value.diagnostics);
  } finally { await chmod(blocked, 0o700); await rm(root, { recursive: true, force: true }); }
});

test("catalog paths reject escapes, absolute URLs, encoded separators and ambiguous fragments", () => {
  for (const path of ["../scene.json", "/scene.json", "levels/../scene.json", "a\\scene.json", "https://evil/scene.json", "x%2fscene.json", "scene.json?x", "./scene.json", "a//scene.json", "a\u0000.json"]) assert.equal(safeSceneRelativePath(path), false, path);
  assert.equal(safeSceneRelativePath("levels/지하 동굴.json"), true);
});

test("folder snapshots skip unrelated JSON/assets, retain diagnostics and lazy read-only file identity", async () => {
  const file = (path, source) => ({ name: path.split("/").pop(), webkitRelativePath: path, size: Buffer.byteLength(source), text: async () => source });
  const value = await folderSceneCatalog([
    file("game/public/town.json", doc), file("game/public/assets/skip.json", doc),
    file("game/node_modules/skip.json", doc), file("game/public/game.json", "{}"),
    file("game/public/broken.scene-authoring.json", "{"),
  ], "selection-1");
  assert.equal(value.folderSnapshot, true); assert.equal(value.label, "game");
  assert.equal(value.scenes.length, 2);
  assert.match(value.scenes[1].id, /^folder:selection-1:/);
  assert.deepEqual(await value.scenes[1].read(), JSON.parse(doc));
  assert.equal(value.scenes[0].mode, "invalid");
});

test("hosted manifest resolves relative to deployment base and refuses duplicate or escaping entries", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response(JSON.stringify({ version: 1, scenes: [{ relativePath: "levels/a b.json", mode: "2d" }], truncated: false }));
    const result = await hostedSceneCatalog(new URL("https://example.test/editor/"));
    assert.equal(result.scenes[0].id, "https://example.test/editor/levels/a%20b.json");
    globalThis.fetch = async () => new Response(JSON.stringify({ version: 1, scenes: [{ relativePath: "../bad.json", mode: "2d" }] }));
    await assert.rejects(hostedSceneCatalog(new URL("https://example.test/editor/")), /Invalid scene catalog entry/);
  } finally { globalThis.fetch = original; }
});

// The catalog module finds the library files; the SDK merges them. This stands in for the SDK.
const mergeLibraries = (document, libraries) => {
  const prefabs = { ...document.sceneComposition.prefabs };
  for (const path of document.sceneComposition.prefabLibraries) {
    if (!Object.hasOwn(libraries, path)) throw new Error(`prefab library '${path}' was not read`);
    for (const [id, prefab] of Object.entries(libraries[path].prefabs)) prefabs[id] = { ...prefab, library: path };
  }
  return { ...document, sceneComposition: { ...document.sceneComposition, prefabs } };
};
const libraryFile = (...ids) => ({ format: "ferrum2d.consumer.prefab-library", version: 1, prefabs: Object.fromEntries(ids.map(id => [id, { props: {} }])) });
const sceneFile = (libraries, prefabs = []) => ({
  format: "ferrum2d.consumer.scene-authoring", version: 1,
  sceneComposition: { ...(libraries ? { prefabLibraries: libraries } : {}), prefabs: {}, fragments: { main: { instances: prefabs.map((prefab, index) => ({ id: `i${index}`, prefab })) } } },
});

test("library paths are read only when they stay relative to the scene", () => {
  assert.deepEqual(listedPrefabLibraryPaths(sceneFile(["a.json", "../b.json", "/abs.json", "https://x/y.json", "c\\d.json", "e.txt", "f//g.json", 7])), ["a.json", "../b.json"]);
  assert.deepEqual(listedPrefabLibraryPaths({}), []);
  assert.equal(prefabLibraryRelativePath("levels/cave.json", "../prefabs/common.json"), "prefabs/common.json");
  assert.equal(prefabLibraryRelativePath("cave.json", "../outside.json"), undefined);
});

test("folder snapshots and hosted catalogs read a scene with the prefab libraries it lists", async () => {
  const file = (path, value) => Object.assign(new File([JSON.stringify(value)], path.split("/").pop()), { webkitRelativePath: path });
  const files = [
    file("game/levels/cave.scene-authoring.json", sceneFile(["../prefabs/common.prefab-library.json"], ["crate"])),
    file("game/prefabs/common.prefab-library.json", libraryFile("crate")),
    file("game/lost.scene-authoring.json", sceneFile(["missing.prefab-library.json"])),
  ];
  const folder = await folderSceneCatalog(files, "pick", mergeLibraries);
  assert.deepEqual(folder.scenes.map(scene => scene.relativePath), ["game/levels/cave.scene-authoring.json", "game/lost.scene-authoring.json"]);
  const cave = await folder.scenes[0].inspect();
  assert.equal(cave.document.sceneComposition.prefabs.crate.library, "../prefabs/common.prefab-library.json");
  assert.equal(cave.bytes, files[0].size + files[1].size);
  await assert.rejects(folder.scenes[0].inspect(files[0].size), PlacementSceneReadLimitError);
  await assert.rejects(folder.scenes[1].read(), /was not read/);
  // Without the merge the scene is the file as read, as before prefab libraries existed.
  assert.equal((await (await folderSceneCatalog(files, "pick")).scenes[0].read()).sceneComposition.prefabs.crate, undefined);

  const served = {
    "/editor/placement-scenes.json": { version: 1, scenes: [{ relativePath: "levels/cave.json", mode: "2d" }, { relativePath: "top.json", mode: "2d" }] },
    "/editor/levels/cave.json": sceneFile(["../prefabs/common.json"], ["crate"]),
    "/editor/prefabs/common.json": libraryFile("crate"),
    "/editor/top.json": sceneFile(["../outside.json"]),
  };
  const original = globalThis.fetch, asked = [];
  try {
    globalThis.fetch = async url => {
      asked.push(new URL(url).pathname);
      return Object.hasOwn(served, new URL(url).pathname) ? new Response(JSON.stringify(served[new URL(url).pathname])) : new Response("", { status: 404 });
    };
    const hosted = await hostedSceneCatalog(new URL("https://example.test/editor/"), undefined, mergeLibraries);
    assert.equal((await hosted.scenes[0].read()).sceneComposition.prefabs.crate.library, "../prefabs/common.json");
    // A library above the catalog root is never fetched; the merge reports it as not read.
    await assert.rejects(hosted.scenes[1].read(), /was not read/);
    assert.equal(asked.includes("/outside.json"), false);
  } finally { globalThis.fetch = original; }
});

test("a shared prefab is found in the other scenes that place it from the same file", async () => {
  const merged = (libraries, placed, ids = ["crate", "lamp"]) => mergeLibraries(sceneFile(libraries, placed), Object.fromEntries(libraries.map(path => [path, libraryFile(...ids)])));
  const entry = (relativePath, document, mode = "2d") => ({ id: relativePath, source: relativePath, relativePath, mode, read: async () => document, inspect: async () => ({ document, bytes: 1 }) });
  const catalog = { label: "game", truncated: false, scenes: [
    entry("town.json", merged(["prefabs/common.json"], ["crate"])),
    entry("levels/cave.json", merged(["../prefabs/common.json"], ["crate"])),
    entry("levels/lamp-only.json", merged(["../prefabs/common.json"], ["lamp"])),
    entry("levels/other-file.json", merged(["prefabs/common.json"], ["crate"])),
    entry("own.json", { ...sceneFile(undefined, ["crate"]), sceneComposition: { prefabs: { crate: {} }, fragments: { main: { instances: [{ id: "a", prefab: "crate" }] } } } }),
    entry("broken.json", {}, "invalid"),
    { ...entry("unreadable.json", {}), inspect: async () => { throw new Error("gone"); } },
  ] };
  assert.deepEqual(await scenesUsingSharedPrefab({ catalog, scene: "town.json", library: "prefabs/common.json", prefab: "crate" }), ["levels/cave.json"]);
  assert.deepEqual(await scenesUsingSharedPrefab({ catalog, scene: "levels/cave.json", library: "../prefabs/common.json", prefab: "crate" }), ["town.json"]);
  assert.deepEqual(await scenesUsingSharedPrefab({ catalog, scene: "town.json", library: "prefabs/common.json", prefab: "ghost" }), []);
});
