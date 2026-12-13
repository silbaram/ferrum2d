import { readFileSync } from "node:fs";
import path from "node:path";

export const guideFiles = [
  "packages/agents/templates/shared/.agents/harness/ferrum-feature-guide.md",
  "packages/agents/README.md",
  "docs/engine/ai-feature-guide.md",
];

export function checkGuideVersions(root, candidate) {
  const errors = [];
  let guideVersion;
  for (const file of guideFiles) {
    const source = readFileSync(path.join(root, file), "utf8");
    const version = source.match(/\*\*엔진 `(\d+\.\d+\.\d+(?:-beta\.\d+)?)`\*\*/)?.[1];
    if (file === guideFiles[0]) guideVersion = version;
    if (!version || version !== guideVersion) errors.push(`${file}: expected consumer guide baseline ${guideVersion ?? "(missing)"}`);
    const pins = [...source.matchAll(/github\.com\/silbaram\/ferrum2d\/(?:blob|tree|releases\/download)\/([^/\s)]+)\//g)];
    if (!pins.length || pins.some(([, tag]) => tag !== `ferrum-web-v${version}`)) {
      errors.push(`${file}: pin release references to ferrum-web-v${version}`);
    }
  }
  if (candidate && candidate !== guideVersion) {
    errors.push(`Update the consumer feature guide baseline and pinned links to ${candidate} (current: ${guideVersion ?? "missing"}).`);
  }
  return errors;
}

export function checkTemplateReferences(file, source, manifests) {
  const errors = [];
  const commands = new Set([...source.matchAll(/\bnpm\s+run\s+(ferrum:[\w:-]+)/g)].map(match => match[1]));
  for (const command of commands) {
    for (const [template, scripts] of manifests) {
      if (!Object.hasOwn(scripts, command)) errors.push(`${file}: ${command} is missing from the ${template} template`);
    }
  }
  if (file.endsWith(".md")) {
    const fence = /^ {0,3}(`{3,}|~{3,})[^\n]*\n([\s\S]*?)^ {0,3}\1[ \t]*$/gm;
    const forbidden = /\b(?:from\s*|import\s*(?:\(\s*)?|require\s*\(\s*)["'](@ferrum2d\/ferrum-web(?:\/(?:dist|pkg|src)(?:\/[^"']*)?)?)["']/g;
    for (const [, , block] of source.matchAll(fence)) {
      for (const [, specifier] of block.matchAll(forbidden)) {
        errors.push(`${file}: use a purpose-specific public import instead of ${specifier}`);
      }
    }
  }
  return errors;
}
