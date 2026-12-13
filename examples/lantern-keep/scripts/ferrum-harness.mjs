#!/usr/bin/env node
// Lantern Keep's project checks. The generated minimal template checked a built-in shooter; this game runs a
// Data Scene (rooms in public/, game rules in src/game), so the checks read those instead.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  HARNESS_REPLAY_COVERAGE_TAGS_PATH,
  HARNESS_REPLAY_FIXTURE_FORMAT,
  HARNESS_REPLAY_FIXTURE_VERSION,
  createTemplateSurfaceReplayRun,
  runFerrumHarnessCli,
  sceneCompositionAuthoringSurface,
} from "./ferrum-harness-core.mjs";

const REPLAY_SCENARIO = "lantern-keep-surface";
const REPLAY_COVERAGE_TAGS = Object.freeze(["lantern-keep-rooms", "lantern-keep-runtime-apis"]);
/** Public APIs the game is built on. The report lists which of them src/ uses. */
const GAME_APIS = Object.freeze([
  "createEngine", "createFerrumRuntime", "loadSceneAuthoringDocument", "configureDataSceneMovementAnimation",
  "setInputActionBinding", "setPhysicsBodyVelocity", "updateDataSceneSpriteAnimations", "setPhysicsColliderEnabled",
  "createNativeGameFileSession", "DialogueSession", "resolveDialogueGraph", "AudioManager",
]);
const root = process.cwd();

await runFerrumHarnessCli({
  root,
  runtimeInputs: {
    scene: "data-scene",
    gameplay: {
      source: "src/game/game.ts",
      role: "runtime-gameplay-rules",
      implementation: "@ferrum2d/ferrum-web/core.createFerrumRuntime(dataScene)",
    },
    sceneAuthoring: {
      source: "public/scene-authoring.json",
      role: "first-room-placement-and-behavior",
      appliedByGameRuntime: true,
      implementation: "@ferrum2d/ferrum-web/core.createFerrumRuntime(dataScene) and runtime.dataScene.transition",
    },
    platform: { source: "src/main.ts", role: "browser-bootstrap" },
  },
  replayScenario: REPLAY_SCENARIO,
  replayCoverageTags: REPLAY_COVERAGE_TAGS,
  includePublicAssets: true,
  publicAssetsMode: "recursive",
  includePublicAssetsInReport: true,
  includePublicAssetsInAuthoringReport: true,
  printSkippedGameSpec: true,
  passSceneAuthoringIds: true,
  // Walls, doors and the backdrop have no behavior; the Data Scene runtime leaves them as they are.
  missingSceneBehavior: "ignore",
  inspectAuthoringSurface: ({ sceneAuthoring }) => {
    const source = gameSources();
    return {
      publicApis: Object.fromEntries(GAME_APIS.map((name) => [name, source.includes(name)])),
      rooms: ["public/scene-authoring.json", "public/room-hall.json", "public/room-vault.json"],
      sceneComposition: sceneCompositionAuthoringSurface(sceneAuthoring),
    };
  },
  createSceneAuthoringMockEngine,
  spawnSceneInstance: (() => {
    let next = 1;
    return () => ({ entityId: next++, entityGeneration: 0 });
  })(),
  createTemplateReplayRun: (result) => createTemplateSurfaceReplayRun({
    scenario: REPLAY_SCENARIO,
    phases: ["rooms-loaded", "runtime-ready"],
    summary: {
      game: "lantern-keep",
      hasFerrumDependency: result.hasFerrumDependency,
      hasMainSource: result.hasMainSource,
      authoringSurface: result.authoringSurface,
      publicAssets: result.publicAssets,
    },
  }),
  createReplayFixture: (replay) => ({
    format: HARNESS_REPLAY_FIXTURE_FORMAT,
    version: HARNESS_REPLAY_FIXTURE_VERSION,
    scenario: REPLAY_SCENARIO,
    description: "Lantern Keep authoring surface: the first room's placements and behaviors, the public APIs src/ uses and the public assets. It is not a browser frame runner.",
    coverageTagDefinitionsPath: HARNESS_REPLAY_COVERAGE_TAGS_PATH,
    coverageTags: REPLAY_COVERAGE_TAGS,
    replay,
  }),
  replayMismatchMessage: "Lantern Keep's authoring surface changed since public/gameplay-replay.fixture.json was written.",
  replayMismatchSuggestion: "If the change is intended, run npm run ferrum:update-replay-fixture and rerun npm run ferrum:replay-report.",
  replayPatchMessage: "The current authoring surface can be promoted to the replay fixture.",
  replayPatchSuggestion: "If the change is intended, run npm run ferrum:update-replay-fixture and rerun npm run ferrum:replay-report.",
});

function gameSources() {
  const files = [];
  const walk = (folder) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.name.endsWith(".ts") && !entry.name.startsWith("ferrum-studio")) files.push(file);
    }
  };
  walk(path.join(root, "src"));
  return files.sort().map((file) => readFileSync(file, "utf8")).join("\n");
}

/** Records the behavior commands the scene would apply; the harness checks that they compile and apply. */
function createSceneAuthoringMockEngine() {
  const calls = [];
  return new Proxy({ calls }, {
    get(target, name) {
      if (name in target) return target[name];
      // Only native setters (set_gameplay_*): a camelCase name would make it look like the Engine facade.
      if (typeof name !== "string" || !/^[a-z0-9_]+$/.test(name) || !name.includes("_")) return undefined;
      return (...args) => {
        calls.push([name, ...args]);
        return true;
      };
    },
  });
}
