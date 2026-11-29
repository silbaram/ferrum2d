// Needs the built Web SDK, so CI runs it with the Studio build checks
// (test:studio-build-variants), after test:web builds the SDK.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolveSceneAuthoringDocument } from "../../packages/ferrum-web/dist/authoring.js";

const ts = createRequire(new URL("../../apps/studio/package.json", import.meta.url))("typescript");
const source = ts.transpileModule(await readFile(new URL("../../apps/studio/src/placementStartupScene.ts", import.meta.url), "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const { placementBlankSceneDocument } = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));

test("the product build's new scene is a valid empty 2D document", () => {
  const document = placementBlankSceneDocument();
  const resolved = resolveSceneAuthoringDocument(document, { validateBindings: true, validateComponents: true });
  assert.equal(resolved.sceneComposition.initialFragment, "main");
  assert.equal(resolved.sceneComposition.fragments.main.instances.length, 0);
});
