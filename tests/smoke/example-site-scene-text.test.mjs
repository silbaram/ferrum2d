import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

// The scene tab's JSON text (examples/site/src/sceneText.ts): still valid JSON, but number arrays stay compact
// and a tile grid prints one row per line.
const ts = createRequire(new URL("../../examples/site/package.json", import.meta.url))("typescript");
const source = ts.transpileModule(await readFile(new URL("../../examples/site/src/sceneText.ts", import.meta.url), "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const { sceneText } = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
const tilemapScene = JSON.parse(await readFile(new URL("../../examples/site/src/examples/tilemap/scene.json", import.meta.url), "utf8"));

test("objects keep JSON.stringify's two-space layout and number arrays stay on one line", () => {
  const document = { id: "robot", nested: { list: [{ a: 1 }, "b"], empty: [], none: {} }, gravity: [0, -9.5, 0], skip: undefined };
  assert.equal(sceneText(document), [
    "{",
    '  "id": "robot",',
    '  "nested": {',
    '    "list": [',
    "      {",
    '        "a": 1',
    "      },",
    '      "b"',
    "    ],",
    '    "empty": [],',
    '    "none": {}',
    "  },",
    '  "gravity": [0, -9.5, 0]',
    "}",
  ].join("\n"));
  assert.deepEqual(JSON.parse(sceneText(document)), JSON.parse(JSON.stringify(document)));
  // A missing array item is null, as in JSON.stringify.
  assert.equal(sceneText([1, "a", undefined]), '[\n  1,\n  "a",\n  null\n]');
});

test("a number array beside a columns field prints one grid row per line", () => {
  const text = sceneText({ columns: 3, rows: 2, tiles: [1, 2, 3, 4, 5, 6], other: [7, 8, 9, 10] });
  assert.equal(text, '{\n  "columns": 3,\n  "rows": 2,\n  "tiles": [\n    1, 2, 3,\n    4, 5, 6\n  ],\n  "other": [\n    7, 8, 9,\n    10\n  ]\n}');
  // Short arrays and non-integer columns stay on one line.
  assert.match(sceneText({ columns: 4, tiles: [1, 2] }), /"tiles": \[1, 2\]/);
  assert.match(sceneText({ columns: 1.5, tiles: [1, 2, 3] }), /"tiles": \[1, 2, 3\]/);
});

test("the tile map scene reads as its 20 × 12 map and parses back unchanged", async () => {
  const text = sceneText(tilemapScene);
  assert.deepEqual(JSON.parse(text), tilemapScene);
  const rows = text.split("\n").filter(line => /^\s+(\d+, ){19}\d+,?$/.test(line));
  assert.equal(rows.length, 12);
  // The file itself is written in the same layout.
  assert.equal(await readFile(new URL("../../examples/site/src/examples/tilemap/scene.json", import.meta.url), "utf8"), text + "\n");
});
