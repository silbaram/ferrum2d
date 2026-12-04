#!/usr/bin/env node
// Records the SHA-256 of every agents template file shipped by releases that predate the install manifest.
// The installer treats a project file with one of these hashes as unedited, so legacy installs can be refreshed.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const output = path.join(repoRoot, "packages/agents/bin/released-template-hashes.json");
// beta.11 is the first agents release that writes .agents/ferrum-consumer-manifest.json.
const lastLegacyTag = "ferrum-web-v0.1.0-beta.10";

const git = (...args) => execFileSync("git", args, { cwd: repoRoot, maxBuffer: 64 * 1024 * 1024 });
const tags = git("tag", "--list", "ferrum-web-v*", "--sort=version:refname").toString().split("\n").filter(Boolean);
const last = tags.indexOf(lastLegacyTag);
if (last === -1) throw new Error(`Missing tag ${lastLegacyTag}. Fetch release tags before regenerating.`);

const hashes = {};
for (const tag of tags.slice(0, last + 1)) {
  const files = git("ls-tree", "-r", "--name-only", tag, "--", "packages/agents/templates").toString().split("\n").filter(Boolean);
  for (const file of files) {
    // packages/agents/templates/<scope>/<installed path>
    const installed = file.split("/").slice(4).join("/");
    const digest = createHash("sha256").update(git("show", `${tag}:${file}`)).digest("hex");
    (hashes[installed] ??= new Set()).add(digest);
  }
}

const sorted = Object.fromEntries(Object.keys(hashes).sort().map((file) => [file, [...hashes[file]].sort()]));
writeFileSync(output, JSON.stringify({ formatVersion: 1, throughTag: lastLegacyTag, files: sorted }, null, 2) + "\n");
console.log(`${path.relative(repoRoot, output)}: ${Object.keys(sorted).length} files from ${last + 1} tags`);
