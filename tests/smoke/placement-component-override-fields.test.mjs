import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const ts = createRequire(new URL("../../apps/studio/package.json", import.meta.url))("typescript");
const source = await readFile(new URL("../../apps/studio/src/placementComponentOverrideFields.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
const { placementComponentOverridePaths: paths } = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));

test("a control shows the overridden fields it edits, and a whole replaced component covers all of its controls", () => {
  const overridden = ["visual.color", "collider", "layer"];
  assert.deepEqual(paths("component:visualColor", overridden), ["visual.color"]);
  assert.deepEqual(paths("component:visualWidth", overridden), []);
  assert.deepEqual(paths("component:colliderRadius", overridden), ["collider"]);
  assert.deepEqual(paths("component:colliderType", overridden), ["collider"]);
  assert.deepEqual(paths("component:layer", overridden), ["layer"]);
  // A legacy sprite component and a color written as tint both count.
  assert.deepEqual(paths("component:visualColor", ["visual.tint", "sprite.color"]), ["visual.tint", "sprite.color"]);
  assert.deepEqual(paths("component:visualWidth", ["sprite.width"]), ["sprite.width"]);
  // A changed shadow under the visual is not the visual's width.
  assert.deepEqual(paths("component:visualWidth", ["visual.shadow.width"]), []);
  assert.deepEqual(paths("transform:sortOrder", ["visual.sortOrder"]), ["visual.sortOrder"]);
  assert.deepEqual(paths("transform:x", overridden), []);
  assert.deepEqual(paths("component:visualColor", undefined), []);
  assert.deepEqual(paths("spatial:elevation", ["visual"]), []);
});
