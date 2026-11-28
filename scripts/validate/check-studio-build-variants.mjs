#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { listExampleFiles } from "../../apps/studio/server/exampleContent.mjs";

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
export const studioExamplesRoot = path.join(repositoryRoot, "apps/studio/examples");
/** Scene files and asset folders at the top of apps/studio/examples, read from the folder itself. */
async function exampleLayout() {
  const files = await listExampleFiles(studioExamplesRoot);
  return {
    files,
    scenes: files.filter(file => !file.includes("/") && file.endsWith(".scene-authoring.json")).sort(),
    folders: [...new Set(files.filter(file => file.startsWith("assets/")).map(file => file.split("/").slice(0, 2).join("/")))].sort(),
  };
}

function catalog(dir) {
  return JSON.parse(readFileSync(path.join(dir, "placement-scenes.json"), "utf8"));
}

/**
 * The product build (installed desktop Studio and its release assets) must not ship any bundled
 * example scene or asset, and its project scene list must be empty.
 */
export async function assertStudioFrontendWithoutExamples(dir) {
  if (!existsSync(path.join(dir, "index.html"))) throw new Error(`Missing Studio build ${path.join(dir, "index.html")}`);
  const { files, folders } = await exampleLayout();
  const shipped = files.filter(file => existsSync(path.join(dir, file)));
  if (shipped.length) throw new Error(`Studio product build contains example files: ${shipped.slice(0, 8).join(", ")}`);
  for (const folder of folders)
    if (existsSync(path.join(dir, folder))) throw new Error(`Studio product build contains example folder ${folder}`);
  const scenes = catalog(dir).scenes;
  if (!Array.isArray(scenes) || scenes.length !== 0)
    throw new Error(`Studio product build lists project scenes: ${JSON.stringify(scenes)}`);
}

/** The web demo build ships every example file unchanged and lists exactly the two example scenes. */
export async function assertStudioDemoWithExamples(dir) {
  if (!existsSync(path.join(dir, "index.html"))) throw new Error(`Missing Studio demo build ${path.join(dir, "index.html")}`);
  const { files, scenes: exampleScenes } = await exampleLayout();
  for (const file of files) {
    const built = path.join(dir, file);
    if (!existsSync(built)) throw new Error(`Studio demo build is missing example file ${file}`);
    if (!readFileSync(built).equals(readFileSync(path.join(studioExamplesRoot, file))))
      throw new Error(`Studio demo build changed example file ${file}`);
  }
  const listed = catalog(dir).scenes.map(scene => scene.relativePath).sort();
  if (JSON.stringify(listed) !== JSON.stringify(exampleScenes))
    throw new Error(`Studio demo build lists ${JSON.stringify(listed)}, expected ${JSON.stringify(exampleScenes)}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [product, demo] = process.argv.slice(2);
  if (!product || !demo) {
    console.error("Usage: node scripts/validate/check-studio-build-variants.mjs <product-dist> <demo-dist>");
    process.exit(2);
  }
  try {
    await assertStudioFrontendWithoutExamples(path.resolve(product));
    await assertStudioDemoWithExamples(path.resolve(demo));
    const { files, scenes } = await exampleLayout();
    console.log(JSON.stringify({ product: "no examples", demo: `${files.length} example files`, scenes }));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
