import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";

const exec = promisify(execFile);
const manifest = ".agents/ferrum-consumer-manifest.json";
const guide = ".agents/harness/ferrum-feature-guide.md";
const replay = ".agents/harness/ferrum-runtime-replay.md";

async function project(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "ferrum-agents-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const pkg = path.join(dir, "pkg"), game = path.join(dir, "game");
  await cp("packages/agents", pkg, { recursive: true });
  const file = relative => path.join(game, relative);
  async function put(relative, bytes) {
    await mkdir(path.dirname(file(relative)), { recursive: true });
    await writeFile(file(relative), bytes);
  }
  const run = async (...args) => (await exec(process.execPath, [path.join(pkg, "bin/ferrum2d-agents.mjs"), "init", "--target", game, ...args])).stdout;
  return { dir, pkg, file, put, read: relative => readFile(file(relative), "utf8"), run };
}

test("fresh install records package version and SHA-256; identical reruns do not write", async t => {
  const p = await project(t);
  await p.run();
  const data = JSON.parse(await p.read(manifest));
  assert.equal(data.packageVersion, JSON.parse(await readFile(path.join(p.pkg, "package.json"))).version);
  for (const [file, hash] of Object.entries(data.files)) {
    assert.equal(createHash("sha256").update(await p.read(file)).digest("hex"), hash);
  }
  const before = (await stat(p.file(manifest))).mtimeMs;
  assert.doesNotMatch(await p.run(), /^(?:replace|create|delete|skip)/m);
  assert.equal((await stat(p.file(manifest))).mtimeMs, before);
});

test("upgrade refreshes pristine files, preserves edits and removes retired pristine files", async t => {
  const p = await project(t);
  const shared = path.join(p.pkg, "templates/shared");
  await writeFile(path.join(shared, guide), "old guide");
  const retired = ".agents/harness/retired.md";
  await writeFile(path.join(shared, retired), "retired");
  await p.run();
  await p.put(replay, "my changes");
  await writeFile(path.join(shared, guide), "new guide");
  await rm(path.join(shared, retired));
  const preview = await p.run("--dry-run");
  for (const [action, file] of [["replace", guide], ["skip modified", replay], ["delete", retired]]) assert(preview.includes(action + ": " + file));
  assert.equal(await p.read(guide), "old guide");
  await p.run();
  assert.equal(await p.read(guide), "new guide");
  assert.equal(await p.read(replay), "my changes");
  await assert.rejects(p.read(retired), { code: "ENOENT" });
  assert((await p.run("--force")).includes("replace: " + replay));
  assert.equal(await p.read(replay), await readFile(path.join(shared, replay), "utf8"));
});

test("legacy install adopts equal files, reports edited config and updates only the marked block", async t => {
  const p = await project(t);
  await p.run();
  await rm(p.file(manifest));
  await p.put("AGENTS.md", "before\n<!-- ferrum2d-consumer-agents:start -->\nold block\n<!-- ferrum2d-consumer-agents:end -->\nafter\n");
  await p.put(".codex/config.toml", "user settings");
  const log = await p.run();
  assert(log.includes("Merge the [agents] settings manually"));
  assert(log.includes("--force"));
  assert.equal(await p.read(".codex/config.toml"), "user settings");
  const data = JSON.parse(await p.read(manifest));
  assert(data.files[guide]);
  assert.equal(data.files[".codex/config.toml"], undefined);
  const instructions = await p.read("AGENTS.md");
  assert(instructions.startsWith("before\n") && instructions.endsWith("\nafter\n") && !instructions.includes("old block"));
});

test("legacy install refreshes files that match a released template and keeps edited ones", async t => {
  const p = await project(t);
  await p.run();
  await rm(p.file(manifest));
  const releasedFile = path.join(p.pkg, "bin/released-template-hashes.json");
  const released = JSON.parse(await readFile(releasedFile, "utf8"));
  released.files[guide] = [createHash("sha256").update("released guide").digest("hex")];
  await writeFile(releasedFile, JSON.stringify(released));
  await p.put(guide, "released guide");
  await p.put(replay, "my changes");
  const log = await p.run();
  assert(log.includes("replace: " + guide) && log.includes("skip modified: " + replay));
  assert.equal(await p.read(guide), await readFile(path.join(p.pkg, "templates/shared", guide), "utf8"));
  assert.equal(await p.read(replay), "my changes");
});

test("incomplete instruction block rejects the entire plan before changing files", async t => {
  const p = await project(t);
  await p.put("CLAUDE.md", "custom\n<!-- ferrum2d-consumer-agents:start -->");
  await assert.rejects(p.run("--force"), /Incomplete or duplicate managed block in CLAUDE.md/);
  await assert.rejects(p.read(guide), { code: "ENOENT" });
  assert.equal(await p.read("CLAUDE.md"), "custom\n<!-- ferrum2d-consumer-agents:start -->");
});

test("dry-run, tool selection and no-instructions respect installed scopes", async t => {
  const p = await project(t);
  assert((await p.run("--tools", "codex", "--dry-run")).includes("create: AGENTS.md"));
  await assert.rejects(stat(p.file("")), { code: "ENOENT" });
  await p.run("--tools", "codex", "--no-instructions");
  const first = JSON.parse(await p.read(manifest)).files;
  assert(first[guide] && first[".codex/config.toml"] && !first["AGENTS.md"]);
  assert(!Object.keys(first).some(key => key.startsWith(".claude/")));
  await p.run("--tools", "gemini");
  const next = JSON.parse(await p.read(manifest)).files;
  assert(next["GEMINI.md"] && next[".codex/config.toml"]);
  assert(!next["AGENTS.md"]);
});
