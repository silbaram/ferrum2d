#!/usr/bin/env node
import { lstat, mkdir, open, readdir, readFile, rename, rm, unlink, writeFile } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const templatesRoot = path.join(packageRoot, "templates");
const allowedTools = new Set(["codex", "claude", "gemini"]);
const markerStart = "<!-- ferrum2d-consumer-agents:start -->";
const markerEnd = "<!-- ferrum2d-consumer-agents:end -->";

const manifestName = ".agents/ferrum-consumer-manifest.json";
// Installs from beta.10 and earlier have no manifest. A file whose bytes match a template shipped
// by one of those releases is unedited (scripts/package/generate-agents-released-hashes.mjs).
const releasedHashesFile = path.join(packageRoot, "bin/released-template-hashes.json");
const instructionFiles = { codex: "AGENTS.md", claude: "CLAUDE.md", gemini: "GEMINI.md" };

const roles = [
  ["project", "project setup, Vite/TypeScript and scripts"],
  ["architecture", "module boundaries and public API seams"],
  ["game-spec", "scene-authoring.json and topdown Shooter game.json"],
  ["asset", "assets, manifests and loading paths; use ferrum-consumer-pixel-art for pixel assets"],
  ["gameplay", "gameplay through public APIs"],
  ["playtest", "browser playtests, smoke and debug evidence"],
  ["build", "production builds and local deployment artifacts"],
];

try {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    process.exit(0);
  }
  await initAgents(options);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

function parseArgs(args) {
  const parsed = {
    command: "init",
    dryRun: false,
    force: false,
    help: false,
    instructions: true,
    target: ".",
    tools: ["codex", "claude", "gemini"],
  };

  let index = 0;
  if (args[0] && !args[0].startsWith("-")) {
    parsed.command = args[0];
    index = 1;
  }

  for (; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--help" || arg === "-h") {
      parsed.help = true;
      continue;
    }
    if (arg === "--dry-run") {
      parsed.dryRun = true;
      continue;
    }
    if (arg === "--force") {
      parsed.force = true;
      continue;
    }
    if (arg === "--no-instructions") {
      parsed.instructions = false;
      continue;
    }
    if (arg === "--target") {
      parsed.target = requireValue(args, index, arg);
      index += 1;
      continue;
    }
    if (arg.startsWith("--target=")) {
      parsed.target = arg.slice("--target=".length);
      continue;
    }
    if (arg === "--tools") {
      parsed.tools = parseTools(requireValue(args, index, arg));
      index += 1;
      continue;
    }
    if (arg.startsWith("--tools=")) {
      parsed.tools = parseTools(arg.slice("--tools=".length));
      continue;
    }
    throw new Error(`Unknown option: ${arg}`);
  }

  if (parsed.command !== "init") {
    throw new Error(`Unknown command: ${parsed.command}`);
  }

  return parsed;
}

function requireValue(args, index, optionName) {
  const value = args[index + 1];
  if (!value || value.startsWith("-")) {
    throw new Error(`Missing value for ${optionName}.`);
  }
  return value;
}

function parseTools(value) {
  const tools = value.split(",").map((tool) => tool.trim().toLowerCase()).filter(Boolean);
  if (!tools.length) throw new Error("--tools requires at least one tool");
  const expanded = tools.includes("all") ? ["codex", "claude", "gemini"] : tools;
  for (const tool of expanded) {
    if (!allowedTools.has(tool)) {
      throw new Error(`Unknown tool '${tool}'. Expected one of: codex, claude, gemini, all.`);
    }
  }
  return [...new Set(expanded)];
}

function digest(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

async function existing(pathname) {
  try { return await lstat(pathname); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
}

// Never follow a managed directory or file through a symlink in the game project.
async function readTarget(root, relative) {
  let current = root;
  const parts = relative.split("/");
  for (const [index, part] of parts.entries()) {
    current = path.join(current, part);
    const stats = await existing(current);
    if (!stats) return undefined;
    if (index === parts.length - 1 && stats.isFile()) return readFile(current);
    if (!stats.isDirectory() || index === parts.length - 1) throw new Error(`Unexpected file type: ${relative}`);
  }
}

function ownerOf(relative) {
  if (relative.includes("\\") || relative.split("/").some(part => !part || part === "." || part === "..")) return;
  if (/^\.agents\/(skills|harness)\//.test(relative)) return "shared";
  for (const [tool, name] of Object.entries(instructionFiles)) {
    if (relative === name) return tool;
  }
  if (relative === ".codex/config.toml" || relative.startsWith(".codex/agents/")) return "codex";
  if (/^\.claude\/(agents|skills)\//.test(relative)) return "claude";
  if (relative.startsWith(".gemini/commands/ferrum/")) return "gemini";
}

function readManifest(bytes) {
  if (!bytes) return {};
  const data = JSON.parse(bytes);
  if (data.formatVersion !== 1 || typeof data.packageVersion !== "string" ||
      !data.files || typeof data.files !== "object" || Array.isArray(data.files)) {
    throw new Error(`Invalid manifest: ${manifestName}`);
  }
  for (const [relative, hash] of Object.entries(data.files)) {
    if (!ownerOf(relative) || typeof hash !== "string" || !/^[a-f0-9]{64}$/.test(hash)) {
      throw new Error(`Invalid manifest entry: ${relative}`);
    }
  }
  return data.files;
}

async function collectTemplates(directory, files, prefix = "") {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name;
    const source = path.join(directory, entry.name);
    if (entry.isDirectory()) await collectTemplates(source, files, relative + "/");
    else if (entry.isFile()) files.set(relative, await readFile(source));
  }
}

function updateInstructions(relative, bytes, block) {
  const managed = `${markerStart}\n${block.trim()}\n${markerEnd}`;
  if (!bytes) return managed + "\n";
  const current = bytes.toString("utf8");
  const start = current.indexOf(markerStart), end = current.indexOf(markerEnd);
  if (start === -1 && end === -1) return current + (current.endsWith("\n") ? "\n" : "\n\n") + managed + "\n";
  if (start === -1 || end < start || start !== current.lastIndexOf(markerStart) || end !== current.lastIndexOf(markerEnd)) {
    throw new Error(`Incomplete or duplicate managed block in ${relative}. Repair its start and end markers before rerunning init.`);
  }
  return current.slice(0, start) + managed + current.slice(end + markerEnd.length);
}

async function planInstall(root, { tools, instructions, force }) {
  const oldManifest = await readTarget(root, manifestName);
  const previous = readManifest(oldManifest);
  const { files: released } = JSON.parse(await readFile(releasedHashesFile, "utf8"));
  const hashes = { ...previous };
  const templates = new Map();
  for (const scope of ["shared", ...tools]) await collectTemplates(path.join(templatesRoot, scope), templates);
  const actions = [];
  for (const [relative, bytes] of templates) {
    const current = await readTarget(root, relative);
    const hash = digest(bytes);
    const currentHash = current && digest(current);
    const unedited = currentHash === previous[relative] || released[relative]?.includes(currentHash);
    if (current && currentHash !== hash && !unedited && !force) {
      actions.push({ action: "skip modified", relative });
      continue;
    }
    hashes[relative] = hash;
    actions.push({ action: currentHash === hash ? "unchanged" : current ? "replace" : "create", relative, bytes });
  }
  for (const relative of Object.keys(previous)) {
    const owner = ownerOf(relative);
    if (templates.has(relative) || Object.values(instructionFiles).includes(relative) || (owner !== "shared" && !tools.includes(owner))) continue;
    const current = await readTarget(root, relative);
    if (current && digest(current) !== previous[relative]) {
      actions.push({ action: "keep removed, modified", relative });
      continue;
    }
    if (current) actions.push({ action: "delete", relative });
    delete hashes[relative];
  }
  if (instructions) {
    for (const tool of tools) {
      const relative = instructionFiles[tool];
      const current = await readTarget(root, relative);
      const bytes = Buffer.from(updateInstructions(relative, current, instructionsFor(tool)));
      hashes[relative] = digest(bytes);
      actions.push({ action: current?.equals(bytes) ? "unchanged" : current ? "replace block" : "create", relative, bytes });
    }
  }
  const { version } = JSON.parse(await readFile(path.join(packageRoot, "package.json"), "utf8"));
  const files = Object.fromEntries(Object.entries(hashes).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
  const bytes = Buffer.from(JSON.stringify({ formatVersion: 1, packageVersion: version, files }, null, 2) + "\n");
  actions.push({ action: oldManifest?.equals(bytes) ? "unchanged" : oldManifest ? "replace" : "create", relative: manifestName, bytes });
  return actions;
}

async function writeAtomic(file, bytes) {
  await mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temp, bytes, { flag: "wx", mode: (await existing(file))?.mode });
    await rename(temp, file);
  } finally {
    await rm(temp, { force: true });
  }
}

async function initAgents(options) {
  const root = path.resolve(options.target);
  const apply = async () => {
    const actions = await planInstall(root, options);
    for (const { action, relative, bytes } of actions) {
      console.log(`${action}: ${relative}`);
      if (action === "skip modified") {
        console.log(relative === ".codex/config.toml"
          ? "  Merge the [agents] settings manually, or review the file before replacing it with --force."
          : "  Review local edits before replacing this file with --force.");
      }
      if (options.dryRun) continue;
      const target = path.join(root, relative);
      if (action === "delete") await unlink(target);
      else if (bytes && action !== "unchanged") await writeAtomic(target, bytes);
    }
    console.log(`${options.dryRun ? "Dry run complete" : "Ferrum2D consumer agents installed"}: ${root}`);
  };
  if (options.dryRun) return apply();
  await mkdir(root, { recursive: true });
  const lock = path.join(root, ".ferrum-consumer-install.lock");
  // Serialize changes to a manifest shared by all three tools.
  const handle = await open(lock, "wx").catch(error => {
    if (error.code !== "EEXIST") throw error;
    throw new Error(`Install lock exists at ${lock}. If no installer is running, remove the stale lock and retry.`);
  });
  try { await apply(); }
  finally { await handle.close(); await unlink(lock); }
}

function instructionsFor(tool) {
  const roleName = role => {
    if (tool === "gemini") return "/ferrum:" + (role === "asset" ? "assets" : role);
    const name = `consumer-${role}-agent`;
    return tool === "codex" ? name.replaceAll("-", "_") : name;
  };
  const list = roles.map(([role, purpose]) => `- ${roleName(role)}: ${purpose}`).join("\n");
  return `# Ferrum2D Consumer Development

Use these roles for games that depend on @ferrum2d/ferrum-web. Their shared skills are in .agents/skills/.${tool === "gemini" ? "\nGemini reads GEMINI.md and .gemini/commands/ferrum/*.toml." : ""}

${list}

Read .agents/harness/ferrum-feature-guide.md and verify the installed runtime version, public types and matching release documents before implementing a feature.
Read .agents/harness/ferrum-game-presentation.md for the installation-only boundary and browser review.
Read .agents/harness/ferrum-game-development.md for the shared workflow. Use npm run ferrum:check for a full generated-project check and npm run ferrum:deploy-report for the built artifact. Use npm run ferrum:report, npm run ferrum:validate and npm run ferrum:smoke when available. For data-driven changes, use npm run ferrum:authoring-report and npm run ferrum:replay-report. Inspect format, version, ok and failure path/message/suggestion before reporting success.

Engine internals, publishing and release management are outside these roles.`;
}

function printHelp() {
  console.log(`Usage:
  npx --yes --allow-remote=root --package=<agents .tgz URL from the GitHub Release> ferrum2d-agents init [options]

Options:
  --target <dir>             Project root to update. Default: .
  --tools <list>             Comma list: codex,claude,gemini,all. Default: codex,claude,gemini
  --no-instructions          Do not create or update AGENTS.md, CLAUDE.md, GEMINI.md
  --dry-run                  Print what would change without writing files
  --force                    Replace existing managed files
  -h, --help                 Show this help
`);
}
