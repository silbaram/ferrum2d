#!/usr/bin/env node
// Lantern Keep's headless runtime replay: the real first room on a fixed step. The hero stands beside the
// keeper and Space starts a talk through the room's interaction recipe, so the replay covers the authored
// recipes, the Data Scene variables and the physics state (custom.nativeRuntime hashes the whole Engine).
// Walking and the wisps are game code in src/game and are covered by tests/playtest instead.
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  captureDeterministicRuntimeSnapshots,
  RUNTIME_REPLAY_COVERAGE_TAGS,
  RUNTIME_REPLAY_COVERAGE_TAGS_PATH,
  RUNTIME_REPLAY_FIXTURE_PATH,
  RUNTIME_REPLAY_SCENARIO,
  runRuntimeReplayCli,
} from "./ferrum-runtime-replay-core.mjs";

const RECIPE_FORMAT = "ferrum2d.consumer.runtime-gameplay-replay.recipe";
const RECIPE_VERSION = 1;
const TEMPLATE_RUNTIME_REPLAY_RECIPE = Object.freeze({
  format: RECIPE_FORMAT,
  version: RECIPE_VERSION,
  template: "lantern-keep",
  scenario: RUNTIME_REPLAY_SCENARIO,
  status: "configured",
  fixture: RUNTIME_REPLAY_FIXTURE_PATH,
  coverageTagDefinitionsPath: RUNTIME_REPLAY_COVERAGE_TAGS_PATH,
  coverageTags: [...RUNTIME_REPLAY_COVERAGE_TAGS],
  deterministicRun: {
    fixedDelta: 1 / 60,
    seed: "lantern-keep-gatehouse",
    inputSequence: [
      { frame: 1, action: "press", control: "Space" },
      { frame: 2, action: "release", control: "Space" },
    ],
    captureFrames: [0, 1, 2, 30],
  },
  canonicalState: {
    required: [
      "GameStateSnapshot.format/version/source/frame/scene",
      "scene.score",
      "scene.gameState",
      "scene.entityCount",
      "scene.spriteCount",
      "scene.cameraX",
      "scene.cameraY",
      "custom.game",
      "custom.runtime",
      "custom.talks",
      "custom.nativeRuntime.sha256",
    ],
    optional: [
      "physics",
      "project-owned custom JSON state",
    ],
    excluded: [
      "render commands",
      "audio playback",
      "DOM state",
      "wall-clock timings",
      "debug overlay",
      "profiler output",
    ],
  },
  implementationSteps: [
    "Apply public/scene-authoring.json with its prefab library and bind the interaction key, as src/game does.",
    "Advance fixed timestep frames using the seed/input sequence above.",
    "Capture a non-empty, strictly increasing GameStateSnapshot[] at captureFrames.",
    "Compute snapshotHash with hashGameStateSnapshot(...) for manually constructed snapshots.",
    "Run npm run ferrum:update-runtime-replay-fixture, then npm run ferrum:runtime-replay-report.",
  ],
});

const PROJECT_RUNTIME_REPLAY_CONFIGURED = true;

await runRuntimeReplayCli({
  recipe: TEMPLATE_RUNTIME_REPLAY_RECIPE,
  configured: PROJECT_RUNTIME_REPLAY_CONFIGURED,
  createProjectRuntimeReplayRun,
});

async function createProjectRuntimeReplayRun() {
  const {
    createGameplayReplayRun,
    hashGameStateSnapshot,
  } = await import("@ferrum2d/ferrum-web/quality");
  const snapshots = await captureProjectRuntimeSnapshots({ hashGameStateSnapshot });
  return createGameplayReplayRun(snapshots, { path: "runtimeGameplayReplay" });
}

async function captureProjectRuntimeSnapshots({ hashGameStateSnapshot }) {
  const viewport = { width: 640, height: 384 };
  let scene;
  const textures = [];
  // Headless: texture names only need stable ids.
  const textureId = (name) => {
    if (!textures.includes(name)) textures.push(name);
    return textures.indexOf(name) + 1;
  };
  return captureDeterministicRuntimeSnapshots({
    recipe: TEMPLATE_RUNTIME_REPLAY_RECIPE,
    hashGameStateSnapshot,
    viewport,
    setupEngine: async ({ engine }) => {
      const { applyDataSceneAuthoringDocument } = await import("@ferrum2d/ferrum-web/authoring");
      scene = applyDataSceneAuthoringDocument(engine, await readRoom("public/scene-authoring.json"), { textureId });
      if (!engine.setInputActionBinding(91, 0, { control: "space", activation: "pressed" }))
        throw new Error("The interaction key was not bound.");
      if (!engine.setPhysicsBodyPosition(scene.entityHandles.hero, 130, 150))
        throw new Error("The hero could not be placed beside the keeper.");
    },
    setupFiles: ({ files }) => files.bindTextureResolver("lantern-keep.headless-textures", textureId),
    customState: ({ recipe }) => ({
      game: "lantern-keep",
      talks: scene.variables.get("talks"),
      runtime: {
        mode: "headless-engine",
        seed: recipe.deterministicRun.seed,
        fixedDelta: recipe.deterministicRun.fixedDelta,
        inputSequence: recipe.deterministicRun.inputSequence,
        viewport,
      },
    }),
  });
}

/** A room document with its prefab library merged, as loadSceneAuthoringDocument does in the browser. */
async function readRoom(file) {
  const { mergeScenePrefabLibraries, scenePrefabLibraryPaths } = await import("@ferrum2d/ferrum-web/authoring");
  const document = JSON.parse(await readFile(file, "utf8"));
  const libraries = {};
  for (const library of scenePrefabLibraryPaths(document))
    libraries[library] = JSON.parse(await readFile(path.join(path.dirname(file), library), "utf8"));
  return mergeScenePrefabLibraries(document, libraries);
}
