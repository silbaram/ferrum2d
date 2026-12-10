import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(new URL("../../apps/studio/package.json", import.meta.url));
const ts = require("typescript");
const source = await readFile(new URL("../../apps/studio/src/placementHostPath.ts", import.meta.url), "utf8");
const output = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { placementDisplayPath } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);

test("Windows verbatim paths display in their familiar form", () => {
  assert.equal(placementDisplayPath("\\\\?\\C:\\Users\\dev\\game"), "C:\\Users\\dev\\game");
  assert.equal(placementDisplayPath("\\\\?\\UNC\\server\\share\\game"), "\\\\server\\share\\game");
  assert.equal(
    placementDisplayPath("\\\\?\\C:\\game\\public\\scene-authoring.json: invalid JSON"),
    "C:\\game\\public\\scene-authoring.json: invalid JSON",
  );
});

test("other paths are unchanged", () => {
  for (const path of ["/home/dev/game", "C:\\game", "\\\\server\\share", "\\\\?\\Volume{1234}\\game", "-"])
    assert.equal(placementDisplayPath(path), path);
});
