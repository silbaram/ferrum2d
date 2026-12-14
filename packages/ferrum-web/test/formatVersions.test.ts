import "./nativeRuntimeTestHelper.js";
import { createLegacyEngine } from "./legacyRuntimeTestHelper.js";
import { deepEqual, equal, ok, throws } from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { captureGameStateSnapshot, restoreGameStateSnapshot, validateGameStateSnapshot, type GameStateSnapshot } from "../src/core.js";
import {
  mergeScenePlacementPatch, mergeScenePrefabLibraries, resolveSceneAuthoringDocument,
  type ScenePlacementPatch, type SceneAuthoringDocumentSpec,
} from "../src/authoring.js";
import { applySceneSpatialPatch } from "../src/sceneSpatialPatch.js";
import { validateBuiltInShooterStateSnapshot, type BuiltInShooterStateSnapshot } from "../src/starter-scenes.js";

// Frozen 1.0 files (docs/engine/public-api/format-versions.md). Never regenerate them to make a test pass:
// a reader change that breaks one needs a new format version and a path that still reads this file.
async function fixture<T>(name: string): Promise<T> {
  return JSON.parse(new TextDecoder().decode(await readFile(new URL(`../../test/fixtures/formats/${name}`, import.meta.url)))) as T;
}

test("1.0 scene documents, prefab libraries and placement patches keep reading", async () => {
  const scene = await fixture<SceneAuthoringDocumentSpec>("scene-authoring-v1.json");
  const resolved = resolveSceneAuthoringDocument(scene, { validateBindings: true, validateComponents: true });
  deepEqual(resolved.bindingPlan!.instances.map(instance => instance.id), ["hero", "coin-a", "coin-b", "sign"]);

  const library = await fixture<unknown>("prefab-library-v1.json");
  const listing = structuredClone(scene) as unknown as { sceneComposition: { prefabLibraries?: string[] } };
  listing.sceneComposition.prefabLibraries = ["lamps.json"];
  const merged = mergeScenePrefabLibraries(listing as unknown as SceneAuthoringDocumentSpec, { "lamps.json": library });
  ok(merged.sceneComposition.prefabs.lamp);

  const patch = await fixture<ScenePlacementPatch>("scene-placement-patch-v2.json");
  const patched = mergeScenePlacementPatch(scene, patch);
  deepEqual(patched.changedInstanceIds, ["sign"]);
  const sign = patched.document.sceneComposition.fragments!.main!.instances!.find(instance => instance.id === "sign")!;
  deepEqual([sign.x, sign.y], [172, 36]);
});

test("documents from a newer Ferrum2D are refused with an update hint", async () => {
  const scene = await fixture<SceneAuthoringDocumentSpec>("scene-authoring-v1.json");
  throws(() => resolveSceneAuthoringDocument({ ...scene, version: 2 } as never), /must be 1 \(version 2 comes from a newer Ferrum2D/);
  const library = { ...await fixture<object>("prefab-library-v1.json"), version: 2 };
  const listing = structuredClone(scene) as unknown as { sceneComposition: { prefabLibraries?: string[] } };
  listing.sceneComposition.prefabLibraries = ["lamps.json"];
  throws(() => mergeScenePrefabLibraries(listing as unknown as SceneAuthoringDocumentSpec, { "lamps.json": library }), /newer Ferrum2D/);
  const patch = { ...await fixture<ScenePlacementPatch>("scene-placement-patch-v2.json"), version: 7 };
  throws(() => mergeScenePlacementPatch(scene, patch as never), /version must be 1, 2, 3, 4, 5 or 6 \(version 7 comes from a newer/);
  throws(() => applySceneSpatialPatch({} as never, { format: "ferrum2d.scene-spatial.patch", version: 17, operations: [] } as never), /or 16 operations \(version 17 comes from a newer/);
  // A version that was never written is refused without the update hint.
  throws(() => resolveSceneAuthoringDocument({ ...scene, version: 0 } as never), error => !String(error).includes("newer"));
});

test("a 1.0 JSON save restores and captures the same file again", async () => {
  const saved = await fixture<GameStateSnapshot>("game-state-snapshot-v2.json");
  validateGameStateSnapshot(saved);
  const engine = await createLegacyEngine(() => {}, undefined, undefined, () => ({ width: 320, height: 180 }));
  try {
    let custom: unknown;
    const restored = restoreGameStateSnapshot(engine, structuredClone(saved), { applyCustomState: state => { custom = state; } });
    ok(restored.dataSceneStateApplied);
    // Global variables travel in the custom state and are restored before the game sees the rest.
    deepEqual(custom, { chapter: 2, checkpoint: "bridge" });
    const again = captureGameStateSnapshot(engine, {
      frame: saved.frame, includeDataSceneState: true, includeDataSceneProgress: true,
      dataSceneAuthoringDocument: saved.dataScene!.authoringDocument, customState: { chapter: 2, checkpoint: "bridge" },
    });
    deepEqual(again, saved, "capture writes the same 1.0 file, so its version still describes its contents");
  } finally {
    engine.destroy();
  }
});

test("saves from a newer Ferrum2D are refused with an update hint", async () => {
  const saved = await fixture<GameStateSnapshot>("game-state-snapshot-v2.json");
  throws(() => validateGameStateSnapshot({ ...saved, version: 3 } as never), /version must be 2 \(version 3 comes from a newer Ferrum2D/);
  throws(() => validateGameStateSnapshot({ ...saved, dataScene: { ...saved.dataScene!, version: 19 } } as never), /version 19 comes from a newer Ferrum2D/);
  throws(() => validateBuiltInShooterStateSnapshot({ format: "ferrum2d.builtin-shooter-state", version: 20 } as unknown as BuiltInShooterStateSnapshot),
    /must be 19 \(version 20 comes from a newer Ferrum2D/);
  equal(saved.dataScene!.version, 5, "a save names the lowest Data Scene state version that holds what it uses");
});
