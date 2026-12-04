import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { checkGuideVersions, checkTemplateReferences, guideFiles } from "../../scripts/package/consumer-guide-checks.mjs";

test("candidate baseline and every pinned reference agree across the three shipped references", async t => {
  const temp = await mkdtemp(path.join(os.tmpdir(), "ferrum-guide-"));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const version = "1.2.3-beta.4", wrong = "1.2.3-beta.5";
  const guide = `**엔진 \`${version}\`**\n[Core](https://github.com/silbaram/ferrum2d/blob/ferrum-web-v${version}/docs/engine/public-api/core.md)\n`;
  for (const relative of guideFiles) {
    const file = path.join(temp, relative);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, guide);
  }
  assert.deepEqual(checkGuideVersions(temp, version), []);
  assert(checkGuideVersions(temp, wrong).some(error => error.includes("Update the consumer feature guide")));
  for (const relative of guideFiles) {
    const file = path.join(temp, relative);
    await writeFile(file, guide.replace("ferrum-web-v" + version, "main"));
    assert(checkGuideVersions(temp, version).some(error => error.includes(relative)));
    await writeFile(file, guide.replace(version, wrong));
    assert(checkGuideVersions(temp, version).length);
    await writeFile(file, guide);
  }
});

test("documented npm commands must exist in each generated template", () => {
  const manifests = [["one", { "ferrum:check": "", "ferrum:missing": "" }], ["two", { "ferrum:check": "" }]];
  assert.deepEqual(checkTemplateReferences("guide.md", "npm run ferrum:check", manifests), []);
  assert.match(checkTemplateReferences("guide.md", "npm run ferrum:missing", manifests).join(), /missing from the two template/);
});

test("Markdown examples reject root and internal imports and accept public subpaths", () => {
  for (const code of [
    'import { foo } from "@ferrum2d/ferrum-web"', 'await import("@ferrum2d/ferrum-web/pkg/a")',
    'export { foo } from "@ferrum2d/ferrum-web/dist/a"', 'require("@ferrum2d/ferrum-web/src/a")',
    'import "@ferrum2d/ferrum-web"',
  ]) {
    assert.equal(checkTemplateReferences("skill.md", "```js\n" + code + "\n```", []).length, 1);
  }
  assert.deepEqual(checkTemplateReferences("skill.md", '```ts\nimport { createEngine } from "@ferrum2d/ferrum-web/core";\n```', []), []);
});
