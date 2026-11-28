import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolveSceneAuthoringDocument } from "../../packages/ferrum-web/dist/authoring.js";
import { studioBuildProfile } from "../../apps/studio/server/exampleContent.mjs";

const ts = createRequire(new URL("../../apps/studio/package.json", import.meta.url))("typescript");
const source = ts.transpileModule(await readFile(new URL("../../apps/studio/src/placementStartupScene.ts", import.meta.url), "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const startup = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
const { BLANK_SCENE_SOURCE, PLACEMENT_EXAMPLES, defaultPlacementSceneUrl, placementBlankSceneDocument, resolvePlacementStartupScene, studioBuild } = startup;

const product = studioBuildProfile({ command: "build", mode: "production" });
const demo = studioBuildProfile({ command: "build", mode: "demo" });
const regression = studioBuildProfile({ command: "build", mode: "test" });
const dev = studioBuildProfile({ command: "serve", mode: "development" });
const garden = "./placement.garden.scene-authoring.json";
const village = "./placement.village.scene-authoring.json";

test("each build mode has one profile for examples and regression fixtures", () => {
  assert.deepEqual(product, { examples: false, regressionFixtures: false });
  assert.deepEqual(demo, { examples: true, regressionFixtures: false });
  assert.deepEqual(regression, { examples: true, regressionFixtures: true });
  assert.deepEqual(dev, { examples: true, regressionFixtures: false });
  // Outside Vite the defines are missing; the module must behave like the product build.
  assert.deepEqual(studioBuild, product);
});

test("the product build opens a new scene for the default and every example address", () => {
  assert.equal(defaultPlacementSceneUrl(product), BLANK_SCENE_SOURCE);
  for (const scene of [null, "", "default"])
    assert.deepEqual(resolvePlacementStartupScene(scene, product), { url: BLANK_SCENE_SOURCE, exampleUnavailable: false });
  for (const scene of ["garden", "2d", "village", "hd2d"])
    assert.deepEqual(resolvePlacementStartupScene(scene, product), { url: BLANK_SCENE_SOURCE, exampleUnavailable: true }, scene);
  assert.throws(() => resolvePlacementStartupScene("forest", product), /Unsupported placement scene fixture 'forest'/);
});

test("the web demo and dev server open the bundled examples", () => {
  for (const build of [demo, dev]) {
    assert.equal(defaultPlacementSceneUrl(build), garden);
    assert.deepEqual(resolvePlacementStartupScene(null, build), { url: garden, exampleUnavailable: false });
    for (const [scene, url] of [["garden", garden], ["2d", garden], ["village", village], ["hd2d", village]])
      assert.deepEqual(resolvePlacementStartupScene(scene, build), { url, exampleUnavailable: false }, scene);
    assert.throws(() => resolvePlacementStartupScene("forest", build), /Unsupported/);
  }
});

test("regression builds keep minimal fixtures under the default and hd2d names", () => {
  assert.equal(defaultPlacementSceneUrl(regression), "./placement.scene-authoring.json");
  assert.deepEqual(resolvePlacementStartupScene("default", regression), { url: "./placement.scene-authoring.json", exampleUnavailable: false });
  assert.deepEqual(resolvePlacementStartupScene("hd2d", regression), { url: "./placement.hd2d.scene-authoring.json", exampleUnavailable: false });
  assert.deepEqual(resolvePlacementStartupScene("village", regression), { url: village, exampleUnavailable: false });
  assert.deepEqual(resolvePlacementStartupScene("2d", regression), { url: garden, exampleUnavailable: false });
});

test("the example list matches the bundled files and has no overlapping names", () => {
  assert.deepEqual(PLACEMENT_EXAMPLES.map(example => example.id), ["garden", "village"]);
  const aliases = PLACEMENT_EXAMPLES.flatMap(example => example.aliases);
  assert.equal(new Set(aliases).size, aliases.length, "an address name opens one example");
  assert(!aliases.includes("default"));
  for (const example of PLACEMENT_EXAMPLES) {
    assert(example.aliases.includes(example.id));
    assert(example.label.trim());
    assert(existsSync(new URL(`../../apps/studio/examples/${example.url.slice(2)}`, import.meta.url)), example.url);
  }
});

test("the new scene is a valid empty 2D document", () => {
  const document = placementBlankSceneDocument();
  assert.notEqual(placementBlankSceneDocument(), document, "each call returns a fresh document");
  const resolved = resolveSceneAuthoringDocument(document, { validateBindings: true, validateComponents: true });
  assert.equal(resolved.sceneComposition.initialFragment, "main");
  assert.equal(resolved.sceneComposition.fragments.main.instances.length, 0);
  assert.equal(document.spatial, undefined);
});
