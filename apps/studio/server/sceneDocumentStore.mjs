import { mkdir, open, readFile, rename, stat, unlink } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";

let pending = Promise.resolve();

function validate(document) {
  if (!document || document.format !== "ferrum2d.consumer.scene-authoring"
    || document.version !== 1
    || !document.sceneComposition || typeof document.sceneComposition !== "object"
    || Array.isArray(document.sceneComposition)) {
    throw new Error("invalid placement scene document");
  }
}

function validateLibrary(document, path) {
  if (!document || typeof document !== "object" || Array.isArray(document)
    || document.format !== "ferrum2d.consumer.prefab-library" || document.version !== 1
    || !document.prefabs || typeof document.prefabs !== "object" || Array.isArray(document.prefabs)
    || Object.keys(document).some(key => key !== "format" && key !== "version" && key !== "prefabs")) {
    throw new Error(`invalid prefab library '${path}'`);
  }
}

/** A library is named relative to the scene file and stays inside the scene's folder tree. */
function libraryFile(sceneFile, path, root) {
  if (typeof path !== "string" || path.length === 0 || path.startsWith("/") || /[\\:?#]/u.test(path)
    || !path.endsWith(".json") || path.split("/").some(part => part === "" || part === ".")) {
    throw new Error(`invalid prefab library path '${String(path)}'`);
  }
  const file = resolve(dirname(sceneFile), path);
  if (!file.startsWith(`${resolve(root)}${sep}`)) throw new Error(`prefab library '${path}' is outside the scene folder`);
  return file;
}

function conflict(message) {
  const error = new Error(message);
  error.code = "PLACEMENT_DOCUMENT_CONFLICT";
  return error;
}

/**
 * Serialize this host's writes. Independent external writers are checked before replacement.
 * `libraries` are the prefab library files the save changes: `{ path, document, expectedDocument }`,
 * where a null expectedDocument means the file must not exist yet. Every file is checked and
 * written to a temporary file before the first one is replaced; libraries go first, the scene last.
 */
export async function savePlacementDocument(file, document, expectedDocument, libraries = [], root = dirname(file)) {
  validate(document);
  validate(expectedDocument);
  if (!Array.isArray(libraries)) throw new Error("invalid prefab libraries");
  const listed = Array.isArray(document.sceneComposition.prefabLibraries) ? document.sceneComposition.prefabLibraries : [];
  const files = libraries.map(library => {
    const path = library?.path;
    const target = libraryFile(file, path, root);
    if (!listed.includes(path)) throw new Error(`prefab library '${path}' is not listed by the scene being saved`);
    validateLibrary(library.document, path);
    if (library.expectedDocument !== null && library.expectedDocument !== undefined) validateLibrary(library.expectedDocument, path);
    return {
      file: target, document: library.document, expected: library.expectedDocument ?? null, label: `Prefab library '${path}'`,
      // A prefab moved into a shared file that is not linked yet would replace a file that is there.
      exists: `Prefab library '${path}' already exists on disk; undo the move, link the file with Link Shared File and move the prefab into it again.`,
    };
  });
  if (new Set(files.map(entry => entry.file)).size !== files.length) throw new Error("a prefab library is saved twice");
  files.push({ file, document, expected: expectedDocument, label: "Scene document" });
  const result = pending.catch(() => {}).then(async () => {
    const check = async () => {
      for (const entry of files) {
        let disk;
        try {
          disk = JSON.parse(await readFile(entry.file, "utf8"));
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
        if (entry.expected === null) {
          if (disk !== undefined) throw conflict(entry.exists ?? `${entry.label} already exists on disk; reload before saving.`);
        } else if (!isDeepStrictEqual(disk, entry.expected)) {
          throw conflict(`${entry.label} changed on disk; reload before saving.`);
        }
      }
    };
    await check();
    const temporaries = [];
    try {
      for (const entry of files) {
        await mkdir(dirname(entry.file), { recursive: true });
        const temporary = join(dirname(entry.file), `.ferrum-scene-save-${randomUUID()}.tmp`);
        const handle = await open(temporary, "wx");
        temporaries.push(temporary);
        try {
          if (entry.expected !== null) await handle.chmod((await stat(entry.file)).mode);
          await handle.writeFile(`${JSON.stringify(entry.document, null, 2)}\n`, "utf8");
          await handle.sync();
        } finally {
          await handle.close().catch(() => {});
        }
      }
      await check();
      for (const [index, entry] of files.entries()) await rename(temporaries[index], entry.file);
      return { saved: true, document };
    } finally {
      for (const temporary of temporaries)
        await unlink(temporary).catch(error => { if (error.code !== "ENOENT") throw error; });
    }
  });
  pending = result;
  return result;
}
