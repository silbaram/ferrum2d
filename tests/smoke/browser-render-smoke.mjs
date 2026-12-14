#!/usr/bin/env node
import { smokePlacementFlatLighting } from "./placement-flat-lighting-smoke.mjs";
import { showPlacementInspector, showPlacementBottom, showPlacementDock, clickPlacementControl } from "./placement-panel-navigation.mjs";
import { createReadStream } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { chromium } from "playwright-core";
import { savePlacementDocument } from "../../apps/studio/server/sceneDocumentStore.mjs";
import { smokePlacementWorkspace, preparePlacementWorkspaceSave, assertPlacementWorkspaceSave, smokePlacementDesktopWorkspace, smokePlacementSavePointerBoundary } from "./placement-workspace-smoke.mjs";
import { smokePlacementNavigation, smokePlacementNavigationMass } from "./placement-navigation-smoke.mjs";
import { smokePlacementSelection, smokePlacementSelectionMass } from "./placement-selection-smoke.mjs";
import { smokePlacementTransforms } from "./placement-transform-smoke.mjs";
import { smokePlacementLayers } from "./placement-layers-smoke.mjs";
import { smokePlacementSceneExplorer } from "./placement-scene-explorer-smoke.mjs";
import { smokePlacementUpdates } from "./placement-updates-smoke.mjs";
import { placementRegressionFixture, preparePlacementTestBuild, prepareStudioDemoBuild } from "./placement-test-build.mjs";
import { smokePlacementDemoDefault, smokePlacementProductionDefault } from "./placement-production-default-smoke.mjs";
import { smokePlacementSpatialWorkspace } from "./placement-spatial-workspace-smoke.mjs";
import {
  runtimeBudgetForSmokeMode,
  runtimeBudgetProfileIdForSmokeMode,
} from "./runtime-budget-profiles.mjs";

import { smokePhysicsLabViewport, smokeStarterProfileReset } from "./guided-examples-smoke.mjs";
import { smokeTopdownShowcase } from "./topdown-showcase-smoke.mjs";

const DEFAULT_DIST_DIR = "examples/starter-runtime/dist";
const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MODE = "render";
const DEFAULT_SCREENSHOT_ARTIFACT_DIR = "artifacts/browser-smoke-screenshots";
const LIGHTING_MODE = "lighting";
const LIGHTING_WEBGPU_MODE = "lighting-webgpu";
const MATERIAL_MODE = "material";
const MATERIAL_WEBGPU_MODE = "material-webgpu";
const CAMERA_POSTPROCESS_MODE = "camera-postprocess";
const PARTICLE_VFX_MODE = "particle-vfx";
const PRELOAD_MODE = "preload";
const VIRTUAL_CONTROLS_MODE = "virtual-controls";
const CONTENT_RUNTIME_MODE = "content-runtime";
const TOPDOWN_EFFECTS_MODE = "topdown-effects";
const TOPDOWN_MASS_OBJECTS_MODE = "topdown-mass-objects";
const TOPDOWN_MASS_OBJECTS_PLAYING_STATE = 1;
const TOPDOWN_MASS_OBJECTS_COLLISION_PAIR_BUDGET = 2_000;
const TOPDOWN_MASS_OBJECTS_TEXT_GLYPH_COUNT = 4;
const TOPDOWN_MASS_OBJECTS_BITMAP_FONT = Object.freeze({
  format: "ferrum-bitmap-font",
  version: 1,
  lineHeight: 10,
  glyphs: Object.freeze({
    A: Object.freeze({
      uv: Object.freeze({ u0: 0, v0: 0, u1: 1, v1: 1 }),
      size: Object.freeze({ width: 8, height: 8 }),
      advance: 9,
    }),
    M: Object.freeze({
      uv: Object.freeze({ u0: 0, v0: 0, u1: 1, v1: 1 }),
      size: Object.freeze({ width: 8, height: 8 }),
      advance: 9,
    }),
    S: Object.freeze({
      uv: Object.freeze({ u0: 0, v0: 0, u1: 1, v1: 1 }),
      size: Object.freeze({ width: 8, height: 8 }),
      advance: 9,
    }),
  }),
});
const TOPDOWN_TILEMAP_BUDGET_MODE = "topdown-tilemap-budget";
const TOPDOWN_TILEMAP_BUDGET_COLUMNS = 64;
const TOPDOWN_TILEMAP_BUDGET_ROWS = 32;
const TOPDOWN_TILEMAP_BUDGET_TILE_COUNT = TOPDOWN_TILEMAP_BUDGET_COLUMNS * TOPDOWN_TILEMAP_BUDGET_ROWS;
const TOPDOWN_TILEMAP_BUDGET_MAX_DRAW_CALLS = 8;
const TOPDOWN_TILEMAP_BUDGET_MAX_TEXTURE_SWITCHES = 8;
const TOPDOWN_SAVE_LOAD_MODE = "topdown-save-load";
const TOPDOWN_AUTHORED_BEHAVIOR_VARIANT_MODE = "topdown-authored-behavior-variant";
const TOPDOWN_AUTHORED_BEHAVIOR_VARIANT_PATH = "examples/topdown-shooter/public/authored-behavior.variant.json";
const TOPDOWN_HD2D_MODE = "topdown-hd2d";
const DESTRUCTIBLE_TERRAIN_MODE = "destructible-terrain";
const BREAKOUT_EFFECTS_MODE = "breakout-effects";
const PLATFORMER_EFFECTS_MODE = "platformer-effects";
const PHYSICS_SANDBOX_MODE = "physics-sandbox";
const PHYSICS_DEMO_SUITE_MODE = "physics-demo-suite";
const PLACEMENT_VIEWER_MODE = "studio";
const PLACEMENT_SPATIAL_WORKSPACE_MODE = "placement-spatial-workspace";
const PLACEMENT_VIEWER_SAVE_MODE = "studio-save";
const PLACEMENT_VIEWER_MASS_AUTHORING_MODE = "studio-mass-authoring";
const PLACEMENT_VIEWER_DESKTOP_ASSETS_MODE = "studio-desktop-assets";
const PLACEMENT_VIEWER_DESKTOP_CONFIG = "apps/studio-desktop/src-tauri/tauri.conf.json";
const PLACEMENT_VIEWER_BASE_INSTANCE_COUNT = 6;
const PLACEMENT_VIEWER_MASS_AUTHORING_COUNT = 1024;
const PLACEMENT_VIEWER_MASS_AUTHORING_MIN_INSTANCE_COUNT =
  PLACEMENT_VIEWER_BASE_INSTANCE_COUNT + PLACEMENT_VIEWER_MASS_AUTHORING_COUNT;
const PLACEMENT_VIEWER_MASS_AUTHORING_MIN_VISIBLE_RENDER_COMMAND_COUNT =
  PLACEMENT_VIEWER_BASE_INSTANCE_COUNT + Math.floor(PLACEMENT_VIEWER_MASS_AUTHORING_COUNT / 2);
const PLACEMENT_VIEWER_MASS_AUTHORING_MAX_DRAW_CALLS = 16;
const PLACEMENT_VIEWER_MASS_AUTHORING_MAX_SELECTION_MS = 500;
const PLACEMENT_VIEWER_MASS_AUTHORING_MAX_PATCH_MS = 500;
const PLACEMENT_VIEWER_DESKTOP_ASSET_ID = "local_ship";
const PLACEMENT_VIEWER_DESKTOP_ASSET_INSTANCE_ID = "local_ship_instance";
const PLACEMENT_VIEWER_DESKTOP_ASSET_WIDTH = 32;
const PLACEMENT_VIEWER_DESKTOP_ASSET_HEIGHT = 32;
const PLACEMENT_VIEWER_DESKTOP_ASSET_DATA_URL = `data:image/png;base64,${(
  await readFile(new URL("../../examples/topdown-shooter/public/assets/player.png", import.meta.url))
).toString("base64")}`;
const PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_ID = "local_asteroid";
const PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_FOLDER =
  "/tmp/ferrum-studio-desktop-assets-smoke/alternate-assets";
const PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_WIDTH = 16;
const PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_HEIGHT = 16;
const PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_DATA_URL = `data:image/png;base64,${(
  await readFile(new URL("../../examples/topdown-shooter/public/assets/bullet.png", import.meta.url))
).toString("base64")}`;
const PLACEMENT_VIEWER_DESKTOP_SHARED_ASSET_URL = "/__ferrum-desktop-assets/local_ship.png";
const PLACEMENT_VIEWER_DESKTOP_SHARED_ASSET_FOLDER =
  "/tmp/ferrum-studio-desktop-assets-smoke/shared-assets";
const PLACEMENT_VIEWER_DESKTOP_SHARED_RELOAD_ASSET_FOLDER =
  "/tmp/ferrum-studio-desktop-assets-smoke/shared-assets-alternate";
const PLACEMENT_SAVE_ENDPOINT = "/__ferrum-placement-save";
const MAX_PLACEMENT_SAVE_BYTES = 2 * 1024 * 1024;
const PHYSICS_SANDBOX_SUSTAINED_STEPS = 300;

const PHYSICS_DEMO_SUITE = [
  "rigid-materials",
  "collider-gallery",
  "contacts-sensors",
  "joints-lab",
  "ccd-tunnel-test",
  "platformer-physics",
  "scene-queries",
];
const STARTER_RUNTIME_WEAPON_PROFILE_VISUALS = Object.freeze({
  standard: { label: "Tiny green pellet", textureId: 21, width: 6, height: 6, cooldownSeconds: 0.055 },
  piercing: { label: "Long cyan spear", textureId: 22, width: 20, height: 5, cooldownSeconds: 0.22 },
  bounce: { label: "Large amber orb", textureId: 23, width: 18, height: 18, cooldownSeconds: 0.42 },
});
const RUNTIME_BUDGET_FIELDS = Object.freeze([
  ["maxSpatialBloomDrawCalls", "Bloom draws", "maxSpatialBloomDrawCalls", "count"],
  ["maxSpatialBloomTextureBytes", "Bloom targets", "maxSpatialBloomTextureBytes", "bytes"],
  ["maxSpatialBloomTexelFetchBudget", "Bloom texture load budget", "maxSpatialBloomTexelFetchBudget", "count"],
  ["maxWasmLinearMemoryBytes", "Wasm capacity", "maxWasmLinearMemoryBytes", "bytes"],
  ["maxGpuFrameTimeMs", "GPU elapsed", "maxGpuFrameTimeMs", "ms"],
  ["maxFrameTimeMs", "frame time", "maxFrameTimeMs", "ms"],
  ["maxRustUpdateTimeMs", "rust update", "maxRustUpdateTimeMs", "ms"],
  ["maxRenderTimeMs", "render", "maxRenderTimeMs", "ms"],
  ["maxDrawCalls", "draw calls", "maxDrawCalls", "count"],
  ["maxPointShadowGeometryUploadBytes", "point shadow geometry upload", "maxPointShadowGeometryUploadBytes", "bytes"],
  ["maxPointShadowGeometryVertexCount", "point shadow vertices", "maxPointShadowGeometryVertexCount", "count"],
  ["maxRenderCommandCount", "render commands", "maxRenderCommandCount", "count"],
  ["maxTextureSwitchCount", "texture switches", "maxTextureSwitchCount", "count"],
  ["maxPhysicsFixedSteps", "fixed steps", "maxPhysicsFixedSteps", "count"],
  ["maxPhysicsSolidCandidateChecks", "solid checks", "maxPhysicsSolidCandidateChecks", "count"],
  ["maxPhysicsTileCandidateChecks", "tile checks", "maxPhysicsTileCandidateChecks", "count"],
  ["maxPhysicsCcdChecks", "ccd checks", "maxPhysicsCcdChecks", "count"],
  ["maxPhysicsDebugLineCount", "physics debug lines", "maxPhysicsDebugLineCount", "count"],
  ["maxCollisionPairCount", "collision pairs", "maxCollisionPairCount", "count"],
  ["maxAssetLoadElapsedMs", "asset load", "maxAssetLoadElapsedMs", "ms"],
  ["maxJsHeapUsedBytes", "JS heap used", "maxJsHeapUsedBytes", "bytes"],
]);

// The profiler reports 0 ms when the runtime recorded no asset, so an asset
// budget needs at least one real load sample to count as measured.
const RUNTIME_BUDGET_SAMPLE_COUNTS = Object.freeze({ maxAssetLoadElapsedMs: "assetSampleCount" });

const TOPDOWN_EFFECT_SMOKE_SPEC = {
  world: { width: 800, height: 480 },
  player: { speed: 180 },
  enemies: {
    speed: 1,
    spawnInterval: 0.05,
    behavior: "static",
    spawnPattern: "edge",
    health: 4,
    scoreReward: 1,
    waves: [{ duration: 4, spawnInterval: 0.05, enemyCount: 1, spawnPattern: "edge" }],
  },
  weapons: { bulletSpeed: 900, cooldown: 0.5, lifetime: 2, damage: 1 },
  prefabs: {
    player: { width: 32, height: 32 },
    enemy: { width: 120, height: 120 },
    bullet: { width: 48, height: 48 },
  },
  camera: { preset: "follow" },
};
const TOPDOWN_TILEMAP_BUDGET_SMOKE_SPEC = createTopdownTilemapBudgetSmokeSpec();
const TOPDOWN_HD2D_SMOKE_SPEC = {
  world: { width: 256, height: 128 },
  player: { speed: 120 },
  enemies: {
    speed: 1,
    spawnInterval: 10,
    behavior: "static",
    spawnPattern: "edge",
    health: 2,
    scoreReward: 1,
    waves: [],
  },
  weapons: {
    bulletSpeed: 420,
    cooldown: 0.2,
    lifetime: 1.5,
    damage: 1,
    projectileArc: {
      enabled: true,
      launchHeight: 12,
      zVelocity: 80,
      gravity: 160,
      hitHeight: 4,
    },
  },
  prefabs: {
    player: { width: 24, height: 32 },
    enemy: { width: 24, height: 32 },
    bullet: { width: 8, height: 8 },
  },
  atlas: {
    frames: {
      "hd2d.tile": {
        texture: "bullet",
        uv: { u0: 0, v0: 0, u1: 1, v1: 1 },
        size: { width: 32, height: 32 },
      },
    },
  },
  tilemap: {
    tileWidth: 32,
    tileHeight: 32,
    tiles: {
      "1": {
        frame: "hd2d.tile",
        floor: "ground",
        elevation: 0,
        height: 8,
        kind: "bridge",
        blocksMovement: false,
        blocksProjectile: false,
        blocksVision: true,
        occluderHeight: 16,
        bridgePortal: {
          lowerFloor: "ground",
          upperFloor: "bridge",
          lowerElevation: 0,
          upperElevation: 12,
          navigationCost: 2,
        },
      },
    },
    layers: [
      {
        name: "hd2d-bridge",
        columns: 3,
        rows: 1,
        tileWidth: 32,
        tileHeight: 32,
        collision: true,
        data: [0, 1, 0],
      },
    ],
  },
  physics: {
    hd2d: {
      enabled: true,
      defaultHeight: 8,
      maxStepHeight: 4,
      maxDropHeight: 4,
    },
  },
  camera: { preset: "follow" },
};

function createTopdownTilemapBudgetSmokeSpec() {
  return {
    world: { width: TOPDOWN_TILEMAP_BUDGET_COLUMNS * 8, height: TOPDOWN_TILEMAP_BUDGET_ROWS * 8 },
    player: { speed: 1 },
    enemies: {
      speed: 1,
      spawnInterval: 999,
      behavior: "static",
      spawnPattern: "edge",
      health: 1,
      scoreReward: 1,
      waves: [],
    },
    weapons: { bulletSpeed: 420, cooldown: 10, lifetime: 1, damage: 1 },
    prefabs: {
      player: { width: 16, height: 16 },
      enemy: { width: 8, height: 8 },
      bullet: { width: 6, height: 6 },
    },
    atlas: {
      frames: {
        "budget.floor": {
          texture: 0,
          uv: { u0: 0, v0: 0, u1: 1, v1: 1 },
          size: { width: 8, height: 8 },
        },
        "budget.accent": {
          texture: 0,
          uv: { u0: 0, v0: 0, u1: 1, v1: 1 },
          size: { width: 8, height: 8 },
        },
      },
    },
    tilemap: {
      tileWidth: 8,
      tileHeight: 8,
      tiles: {
        "1": { frame: "budget.floor", color: [0.16, 0.22, 0.2, 0.42] },
        "2": { frame: "budget.accent", color: [0.28, 0.32, 0.42, 0.52] },
      },
      layers: [{
        name: "budget-floor",
        columns: TOPDOWN_TILEMAP_BUDGET_COLUMNS,
        rows: TOPDOWN_TILEMAP_BUDGET_ROWS,
        data: Array.from({ length: TOPDOWN_TILEMAP_BUDGET_TILE_COUNT }, (_, index) => (
          index % 11 === 0 ? 2 : 1
        )),
      }],
    },
    camera: { preset: "follow" },
  };
}
const MIME_TYPES = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".wasm", "application/wasm"],
  [".wav", "audio/wav"],
]);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const options = parseArgs(process.argv.slice(2));
const productionDistDir = resolve(options.distDir);
const regressionBuild = [PLACEMENT_VIEWER_MODE, PLACEMENT_VIEWER_SAVE_MODE, PLACEMENT_VIEWER_MASS_AUTHORING_MODE, PLACEMENT_SPATIAL_WORKSPACE_MODE].includes(options.mode);
const distDir = regressionBuild ? await preparePlacementTestBuild(productionDistDir, { save: options.mode === PLACEMENT_VIEWER_SAVE_MODE }) : productionDistDir;
const timeoutMs = positiveInteger(process.env.FERRUM_BROWSER_SMOKE_TIMEOUT_MS, DEFAULT_TIMEOUT_MS);

let server;
let browser;
const browserErrors = [];
let expectedSaveConflictErrors = 0;
/** URLs whose 404 a step asks for on purpose, such as linking a shared prefab file that is missing. */
const expectedMissingResources = new Set();

try {
  await assertDirectory(distDir);
  const desktopCsp = options.mode === PLACEMENT_VIEWER_DESKTOP_ASSETS_MODE
    ? await readPlacementViewerDesktopCsp()
    : undefined;
  server = await serveStatic(distDir, {
    placementSave: options.mode === PLACEMENT_VIEWER_SAVE_MODE,
    contentSecurityPolicy: desktopCsp,
    regressionFixture: options.mode === PLACEMENT_VIEWER_DESKTOP_ASSETS_MODE,
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("browser smoke server did not expose a TCP port");
  }

  const url = browserSmokeUrl(address.port, options);
  browser = await launchBrowser();
  let productionDefault;
  if (regressionBuild || options.mode === PLACEMENT_VIEWER_DESKTOP_ASSETS_MODE) {
    const productionServer = await serveStatic(productionDistDir, { contentSecurityPolicy: desktopCsp });
    try { productionDefault = await smokePlacementProductionDefault(browser, `http://${DEFAULT_HOST}:${productionServer.address().port}`, timeoutMs); }
    finally { await new Promise(resolve => productionServer.close(resolve)); }
    if (regressionBuild) {
      // The web demo keeps the bundled examples that the product build no longer ships.
      const demoServer = await serveStatic(await prepareStudioDemoBuild(), {});
      try { productionDefault.demo = await smokePlacementDemoDefault(browser, `http://${DEFAULT_HOST}:${demoServer.address().port}`, timeoutMs); }
      finally { await new Promise(resolve => demoServer.close(resolve)); }
    }
  }
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(timeoutMs);
  page.on("pageerror", (error) => {
    browserErrors.push(error.message);
  });
  page.on("console", (message) => {
    if (message.type() === "error") {
      if (expectedSaveConflictErrors > 0
        && message.location().url.endsWith(PLACEMENT_SAVE_ENDPOINT)
        && message.text().includes("status of 409")) {
        expectedSaveConflictErrors--;
        return;
      }
      if (message.text().includes("status of 404") && expectedMissingResources.delete(message.location().url)) return;
      browserErrors.push(message.text());
    }
  });
  if (options.mode === PLACEMENT_VIEWER_DESKTOP_ASSETS_MODE) {
    await installPlacementViewerDesktopAssetSmokeBridge(page);
  }

  const navigation = await page.goto(url, { waitUntil: "networkidle", timeout: timeoutMs });
  if (desktopCsp !== undefined && navigation?.headers()["content-security-policy"] !== desktopCsp) {
    throw new Error("desktop asset smoke must serve the configured Tauri CSP on the frontend document");
  }
  await waitForRuntime(page, timeoutMs);
  const modeReport = await smokeByMode(page, options.mode, timeoutMs);
  const budgetProfileId = options.budget
    ? runtimeBudgetProfileIdForSmokeMode(options.mode, options.budgetProfile)
    : undefined;
  const budgetReport = options.budget
    ? await smokeRuntimeBudget(
        page,
        timeoutMs,
        runtimeBudgetForSmokeMode(options.mode, budgetProfileId),
      )
    : {};

  const screenshotReport = options.screenshot
    ? await captureScreenshotArtifact(page, { mode: options.mode, ...options.screenshot })
    : {};
  const report = {
    ...(productionDefault ? { productionDefault, regressionBuild } : {}),
    ...(await page.evaluate(canvasReport)),
    ...modeReport,
    ...budgetReport,
    ...screenshotReport,
    mode: options.mode,
    ...(desktopCsp === undefined ? {} : {
      desktopCsp: { source: PLACEMENT_VIEWER_DESKTOP_CONFIG, policy: desktopCsp },
    }),
  };
  const budgetArtifactReport = options.budget
    ? await writeRuntimeBudgetArtifact({
        url,
        distDir,
        mode: options.mode,
        budgetProfile: budgetProfileId,
        runtimeBudget: report.runtimeBudget,
      })
    : {};
  if (report.runtimeBudget?.report?.passed === false) {
    const artifactMessage = budgetArtifactReport.runtimeBudgetArtifact
      ? `\nartifact: ${budgetArtifactReport.runtimeBudgetArtifact}`
      : "";
    throw new Error(
      `runtime budget smoke failed:${artifactMessage}\n${JSON.stringify(report.runtimeBudget.report.violations, null, 2)}`,
    );
  }
  if (browserErrors.length > 0) {
    throw new Error(`browser console/page errors:\n${browserErrors.join("\n")}`);
  }
  console.log(`${distDir}: browser render smoke ok`);
  console.log(JSON.stringify({ url, ...report, ...budgetArtifactReport }, null, 2));
} catch (error) {
  console.error(`${distDir}: browser render smoke failed`);
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  if (browserErrors.length > 0) {
    console.error(`browser console/page errors:\n${browserErrors.join("\n")}`);
  }
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => undefined);
  await closeServer(server).catch(() => undefined);
}

async function assertDirectory(path) {
  const info = await stat(path);
  if (!info.isDirectory()) {
    throw new Error(`browser smoke target is not a directory: ${path}`);
  }
}

function parseArgs(args) {
  let mode = DEFAULT_MODE;
  let distDir = DEFAULT_DIST_DIR;
  let budget = false;
  let budgetProfile;
  let screenshot;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg.startsWith("--mode=")) {
      mode = arg.slice("--mode=".length);
      continue;
    }
    if (arg === "--budget") {
      budget = true;
      continue;
    }
    if (arg.startsWith("--budget-profile=")) {
      budgetProfile = arg.slice("--budget-profile=".length);
      continue;
    }
    if (arg === "--screenshot") {
      screenshot ??= { artifactDir: DEFAULT_SCREENSHOT_ARTIFACT_DIR, threshold: {} };
      continue;
    }
    if (arg.startsWith("--screenshot-artifact-dir=")) {
      screenshot ??= { threshold: {} };
      screenshot.artifactDir = arg.slice("--screenshot-artifact-dir=".length);
      continue;
    }
    if (arg === "--screenshot-artifact-dir") {
      screenshot ??= { threshold: {} };
      screenshot.artifactDir = requiredArg(args, ++index, arg);
      continue;
    }
    if (arg.startsWith("--screenshot-name=")) {
      screenshot ??= { threshold: {} };
      screenshot.name = arg.slice("--screenshot-name=".length);
      continue;
    }
    if (arg === "--screenshot-name") {
      screenshot ??= { threshold: {} };
      screenshot.name = requiredArg(args, ++index, arg);
      continue;
    }
    if (arg.startsWith("--screenshot-baseline=")) {
      screenshot ??= { threshold: {} };
      screenshot.baseline = arg.slice("--screenshot-baseline=".length);
      continue;
    }
    if (arg === "--screenshot-baseline") {
      screenshot ??= { threshold: {} };
      screenshot.baseline = requiredArg(args, ++index, arg);
      continue;
    }
    if (arg.startsWith("--screenshot-max-average-delta=")) {
      screenshot ??= { threshold: {} };
      screenshot.threshold.maxAverageColorDelta = numberArg(arg.slice("--screenshot-max-average-delta=".length), arg);
      continue;
    }
    if (arg.startsWith("--screenshot-max-opaque-ratio-delta=")) {
      screenshot ??= { threshold: {} };
      screenshot.threshold.maxOpaqueRatioDelta = numberArg(arg.slice("--screenshot-max-opaque-ratio-delta=".length), arg);
      continue;
    }
    if (arg.startsWith("--screenshot-max-non-transparent-ratio-delta=")) {
      screenshot ??= { threshold: {} };
      screenshot.threshold.maxNonTransparentRatioDelta = numberArg(arg.slice("--screenshot-max-non-transparent-ratio-delta=".length), arg);
      continue;
    }
    if (arg.startsWith("--screenshot-min-non-transparent-ratio=")) {
      screenshot ??= { threshold: {} };
      screenshot.minNonTransparentPixelRatio = numberArg(arg.slice("--screenshot-min-non-transparent-ratio=".length), arg);
      continue;
    }
    if (arg === "--topdown-effects") {
      mode = TOPDOWN_EFFECTS_MODE;
      continue;
    }
    if (arg === "--topdown-mass-objects") {
      mode = TOPDOWN_MASS_OBJECTS_MODE;
      continue;
    }
    if (arg === "--topdown-hd2d") {
      mode = TOPDOWN_HD2D_MODE;
      continue;
    }
    if (arg === "--breakout-effects") {
      mode = BREAKOUT_EFFECTS_MODE;
      continue;
    }
    if (arg === "--destructible-terrain") {
      mode = DESTRUCTIBLE_TERRAIN_MODE;
      continue;
    }
    if (arg === "--platformer-effects") {
      mode = PLATFORMER_EFFECTS_MODE;
      continue;
    }
    distDir = arg;
  }
  if (![
    DEFAULT_MODE,
    LIGHTING_MODE,
    LIGHTING_WEBGPU_MODE,
    MATERIAL_MODE,
    MATERIAL_WEBGPU_MODE,
    CAMERA_POSTPROCESS_MODE,
    PARTICLE_VFX_MODE,
    PRELOAD_MODE,
    VIRTUAL_CONTROLS_MODE,
    CONTENT_RUNTIME_MODE,
    TOPDOWN_EFFECTS_MODE,
    TOPDOWN_MASS_OBJECTS_MODE,
    TOPDOWN_TILEMAP_BUDGET_MODE,
    TOPDOWN_SAVE_LOAD_MODE,
    TOPDOWN_AUTHORED_BEHAVIOR_VARIANT_MODE,
    TOPDOWN_HD2D_MODE,
    DESTRUCTIBLE_TERRAIN_MODE,
    BREAKOUT_EFFECTS_MODE,
    PLATFORMER_EFFECTS_MODE,
    PHYSICS_SANDBOX_MODE,
    PHYSICS_DEMO_SUITE_MODE,
    PLACEMENT_VIEWER_MODE,
    PLACEMENT_SPATIAL_WORKSPACE_MODE,
    PLACEMENT_VIEWER_SAVE_MODE,
    PLACEMENT_VIEWER_MASS_AUTHORING_MODE,
    PLACEMENT_VIEWER_DESKTOP_ASSETS_MODE,
  ].includes(mode)) {
    throw new Error(`unsupported browser smoke mode: ${mode}`);
  }
  if (screenshot && !screenshot.artifactDir) {
    screenshot.artifactDir = DEFAULT_SCREENSHOT_ARTIFACT_DIR;
  }
  return { mode, distDir, budget, budgetProfile, screenshot };
}

function browserSmokeUrl(port, options) {
  const { mode } = options;
  const params = new URLSearchParams({ preserveDrawingBuffer: "true" });
  if (options.distDir.replaceAll("\\", "/").includes("starter-runtime")) params.set("mode", "starter");
  if (mode !== DEFAULT_MODE) {
    params.set("debug", "false");
  }
  if (options.budget) {
    params.set("profilerSmoke", "true");
  }
  if (mode === LIGHTING_MODE || mode === LIGHTING_WEBGPU_MODE) {
    params.set("lightingSmoke", "true");
  }
  if (mode === LIGHTING_WEBGPU_MODE) {
    params.set("renderer", "webgpu");
  }
  if (mode === MATERIAL_MODE || mode === MATERIAL_WEBGPU_MODE) {
    params.set("materialSmoke", "true");
  }
  if (mode === MATERIAL_WEBGPU_MODE) {
    params.set("renderer", "webgpu");
  }
  if (mode === CAMERA_POSTPROCESS_MODE) {
    params.set("cameraPostProcessSmoke", "true");
  }
  if (mode === PARTICLE_VFX_MODE) {
    params.set("particleVfxSmoke", "true");
  }
  if (mode === PRELOAD_MODE) {
    params.set("preloadSmoke", "true");
  }
  if (mode === VIRTUAL_CONTROLS_MODE) {
    params.set("virtualControlsSmoke", "true");
  }
  if (mode === CONTENT_RUNTIME_MODE) {
    params.set("contentRuntimeSmoke", "true");
  }
  if (mode === TOPDOWN_EFFECTS_MODE) {
    params.set("effectSmoke", "true");
  }
  if (mode === TOPDOWN_MASS_OBJECTS_MODE) {
    params.set("massObjectsSmoke", "true");
  }
  if (mode === TOPDOWN_TILEMAP_BUDGET_MODE) {
    params.set("effectSmoke", "true");
  }
  if (mode === TOPDOWN_SAVE_LOAD_MODE) {
    params.set("effectSmoke", "true");
    // This mode checks the legacy JSON shooter snapshot, which needs compatibility physics.
    params.set("legacyPhysics", "true");
  }
  if (mode === TOPDOWN_HD2D_MODE) {
    params.set("effectSmoke", "true");
  }
  if (mode === TOPDOWN_AUTHORED_BEHAVIOR_VARIANT_MODE) {
    params.set("authoredBehaviorVariantApply", "true");
  }
  if (mode === DESTRUCTIBLE_TERRAIN_MODE) {
    params.set("destructibleTerrainDemo", "true");
  }
  if (mode === PHYSICS_SANDBOX_MODE || mode === PHYSICS_DEMO_SUITE_MODE) {
    params.set("demo", "rigid-materials");
    params.set("physicsDebugLines", options.budget ? "false" : "true");
  }
  if (mode === PLACEMENT_VIEWER_MASS_AUTHORING_MODE) {
    params.set("massAuthoring", "true");
  }
  if (mode === PLACEMENT_VIEWER_DESKTOP_ASSETS_MODE) {
    params.set("projectPath", "/tmp/ferrum-studio-desktop-assets-smoke");
  }
  return `http://${DEFAULT_HOST}:${port}/?${params.toString()}`;
}

function positiveInteger(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function requiredArg(args, index, flag) {
  const value = args[index];
  if (!value || value.startsWith("--")) {
    throw new Error(`${flag} requires a value`);
  }
  return value;
}

function numberArg(value, flag) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`${flag} requires a finite number`);
  }
  return parsed;
}

async function captureScreenshotArtifact(page, options) {
  const {
    assertScreenshotCaptureSummary,
    compareScreenshotSummaries,
    resolveScreenshotCaptureSpec,
  } = await import("../../packages/ferrum-web/dist/screenshotCapture.js");
  const captureSpec = resolveScreenshotCaptureSpec({
    name: options.name ?? `browser-${options.mode ?? "render"}`,
    minNonTransparentPixelRatio: options.minNonTransparentPixelRatio,
    comparison: options.threshold,
  });
  const artifactDir = resolve(options.artifactDir);
  await mkdir(artifactDir, { recursive: true });
  const imagePath = join(artifactDir, `${captureSpec.name}.png`);
  const summaryPath = join(artifactDir, `${captureSpec.name}.summary.json`);

  await page.screenshot({ path: imagePath, fullPage: false });
  const summary = assertScreenshotCaptureSummary(await page.evaluate(canvasScreenshotSummary), captureSpec);
  let comparison;
  if (options.baseline) {
    const baseline = JSON.parse(await readFile(resolve(options.baseline), "utf8"));
    comparison = compareScreenshotSummaries(summary, baseline.summary ?? baseline, captureSpec.comparison);
    if (!comparison.passed) {
      throw new Error(`screenshot comparison failed:\n${JSON.stringify(comparison, null, 2)}`);
    }
  }

  await writeFile(summaryPath, `${JSON.stringify({ summary, comparison }, null, 2)}\n`);
  return {
    screenshotCapture: {
      imagePath,
      summaryPath,
      summary,
      comparison,
    },
  };
}

async function readPlacementViewerDesktopCsp() {
  const config = JSON.parse(await readFile(
    new URL(`../../${PLACEMENT_VIEWER_DESKTOP_CONFIG}`, import.meta.url),
    "utf8",
  ));
  const csp = config.app?.security?.csp;
  if (csp === null || typeof csp !== "object" || Array.isArray(csp) || Object.keys(csp).length === 0) {
    throw new Error("desktop asset smoke requires an explicit nonempty object-form Tauri CSP");
  }
  return Object.entries(csp).map(([directive, sources]) => {
    if (typeof sources !== "string" && !(Array.isArray(sources) && sources.every((source) => typeof source === "string"))) {
      throw new Error(`desktop CSP ${directive} must use a string or an array of strings`);
    }
    return `${directive} ${Array.isArray(sources) ? sources.join(" ") : sources}`;
  }).join("; ");
}

async function serveStatic(root, options = {}) {
  const serverInstance = createServer(async (request, response) => {
    try {
      const pathname = new URL(request.url ?? "/", `http://${DEFAULT_HOST}`).pathname;
      if (options.placementSave === true && pathname === PLACEMENT_SAVE_ENDPOINT) {
        await handlePlacementSave(root, request, response);
        return;
      }
      if (pathname === "/favicon.ico") {
        response.writeHead(204, { "Cache-Control": "no-cache" });
        response.end();
        return;
      }
      if (options.regressionFixture && pathname === "/placement.scene-authoring.json") {
        response.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
        response.end(await readFile(placementRegressionFixture)); return;
      }
      const filePath = await resolveRequestPath(root, request.url ?? "/");
      response.writeHead(200, {
        "Cache-Control": "no-cache",
        "Content-Type": MIME_TYPES.get(extname(filePath)) ?? "application/octet-stream",
        ...(extname(filePath) === ".html" && options.contentSecurityPolicy !== undefined
          ? { "Content-Security-Policy": options.contentSecurityPolicy }
          : {}),
      });
      createReadStream(filePath).pipe(response);
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
      response.end(error instanceof Error ? error.message : String(error));
    }
  });

  await new Promise((resolveListen, rejectListen) => {
    serverInstance.once("error", rejectListen);
    serverInstance.listen(0, DEFAULT_HOST, () => {
      serverInstance.off("error", rejectListen);
      resolveListen();
    });
  });

  return serverInstance;
}

async function handlePlacementSave(root, request, response) {
  if (request.method !== "POST") {
    throw new HttpError(405, "Method not allowed");
  }
  const body = await readRequestBody(request, MAX_PLACEMENT_SAVE_BYTES);
  let result;
  try {
    const payload = JSON.parse(body);
    result = await savePlacementDocument(join(root, "placement.scene-authoring.json"), payload.document, payload.expectedDocument, payload.libraries ?? []);
  } catch (error) {
    throw new HttpError(error.code === "PLACEMENT_DOCUMENT_CONFLICT" ? 409 : 400, error.message);
  }
  response.writeHead(200, {
    "Cache-Control": "no-cache",
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(result));
}

async function readRequestBody(request, maxBytes) {
  return await new Promise((resolveBody, rejectBody) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > maxBytes) {
        rejectBody(new HttpError(413, "placement save payload too large"));
        request.destroy();
      }
    });
    request.on("end", () => resolveBody(body));
    request.on("error", rejectBody);
  });
}

async function resolveRequestPath(root, rawUrl) {
  const requestUrl = new URL(rawUrl, `http://${DEFAULT_HOST}`);
  const pathname = decodeURIComponent(requestUrl.pathname);
  const requestedPath = resolve(root, `.${pathname}`);
  if (requestedPath !== root && !requestedPath.startsWith(`${root}${sep}`)) {
    throw new HttpError(403, "Forbidden");
  }

  let info;
  try {
    info = await stat(requestedPath);
  } catch {
    throw new HttpError(404, "Not found");
  }

  if (info.isDirectory()) {
    return resolveRequestPath(root, join(pathname, "index.html"));
  }
  return requestedPath;
}

async function launchBrowser() {
  const launchOptions = {
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-precise-memory-info"],
  };
  if (process.env.FERRUM_BROWSER_EXECUTABLE) {
    return await chromium.launch({
      ...launchOptions,
      executablePath: process.env.FERRUM_BROWSER_EXECUTABLE,
    });
  }

  const channel = process.env.FERRUM_BROWSER_CHANNEL ?? "chrome";
  try {
    return await chromium.launch({ ...launchOptions, channel });
  } catch (channelError) {
    try {
      // Match the bundled full-Chromium fallback used by the package/Studio
      // gates; an unspecified channel selects a different headless executable.
      return await chromium.launch({ ...launchOptions, channel: "chromium" });
    } catch (bundledError) {
      throw new Error(
        `Unable to launch a browser for render smoke. Set FERRUM_BROWSER_CHANNEL or FERRUM_BROWSER_EXECUTABLE. ` +
          `channel error: ${describeError(channelError)} bundled error: ${describeError(bundledError)}`,
      );
    }
  }
}

async function waitForRuntime(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "runtime global was not exposed",
    () => Boolean(globalThis.ferrumRuntime?.engine ?? globalThis.ferrumEngine),
    timeoutMs,
  );
}

async function waitForPageFunction(page, description, predicate, timeoutMs, arg = null) {
  try {
    await page.waitForFunction(predicate, arg, { timeout: timeoutMs });
  } catch (error) {
    const authored = description.startsWith("Top-down authored behavior")
      ? await page.evaluate(() => ({ frame: globalThis.ferrumTopdownAuthoredBehaviorFrame, runtimeApply: globalThis.ferrumTopdownAuthoredBehaviorVariant?.runtimeApply })).catch(() => undefined)
      : undefined;
    throw new Error(`${description}: ${describeError(error)}${authored ? `\n${JSON.stringify(authored)}` : ""}`);
  }
}

/**
 * The Placement tab lists no images of its own: its card opens the Assets panel on the
 * current image, frames show their own crop there, and clicking another image while
 * one is armed switches to it and returns to the canvas.
 */
async function smokePlacementImagePicker(page, timeoutMs) {
  if (await page.locator("[data-placement-sprite-grid]").count() !== 0)
    throw new Error("The Placement tab must not repeat the Assets panel's image list.");
  const current = await page.evaluate(() => {
    const image = document.querySelector("select[data-placement-add-sprite='true']").value;
    const frame = document.querySelector("select[data-placement-add-sprite-frame='true']").value;
    return "sprite:" + image + (frame ? "/" + frame : "");
  });
  await page.click("[data-placement-pick-image]", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "Choose from Assets did not open the Assets panel on the current image",
    (key) =>
      globalThis.ferrumPlacementViewerInteraction?.pendingAdd === "add-sprite"
      && document.querySelector('.placement-runtime-dock [data-placement-panel-tab="assets"]')?.getAttribute("aria-selected") === "true"
      && document.querySelector("[data-placement-asset-filter]")?.value === "sprite"
      && document.activeElement?.dataset?.placementBrowserAsset === key,
    timeoutMs,
    current,
  );
  const tile = page.locator('[data-placement-browser-asset="sprite:turret/base"]');
  const crop = await tile.locator(".placement-frame-crop").evaluate((node) => node.style.backgroundSize);
  if (!crop.includes("%")) throw new Error(`A frame tile must crop its atlas: ${crop}`);
  await tile.click({ timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "Clicking an image while one is armed did not switch to it",
    () =>
      globalThis.ferrumPlacementViewerInteraction?.pendingAdd === "add-sprite"
      && document.querySelector("select[data-placement-add-sprite='true']").value === "turret"
      && document.querySelector("select[data-placement-add-sprite-frame='true']").value === "base"
      && document.querySelector(".demo-shell").dataset.runtimeDrawer !== "open"
      && document.querySelector("[data-placement-sprite-preview]").dataset.frameId === "base",
    timeoutMs,
  );
  await page.keyboard.press("Escape");
}

/**
 * Prefabs are the scene's own definitions, not files, so the Placement tab lists them:
 * each tile shows what the prefab draws, and choosing one arms its placement.
 */
async function smokePlacementPrefabPicker(page, timeoutMs) {
  await page.click("button[data-placement-add-kind='prefab']", { timeout: timeoutMs });
  const tiles = await page.evaluate(() =>
    Array.from(document.querySelectorAll("[data-placement-prefab-grid] [data-placement-prefab-option]"), (tile) => {
      const image = tile.querySelector(".placement-prefab-option-image");
      return {
        id: tile.dataset.placementPrefabOption,
        pressed: tile.getAttribute("aria-pressed"),
        visible: tile.getBoundingClientRect().width > 0,
        drawn: Boolean(image.style.backgroundImage || image.querySelector(".placement-frame-crop")),
        name: tile.lastElementChild.textContent,
        breaks: tile.lastElementChild.querySelectorAll("wbr").length,
      };
    }),
  );
  if (
    tiles.map((tile) => tile.id).join(",") !== "floor-tile,crate,turret,agent-marker"
    || tiles.some((tile) => !tile.visible || !tile.drawn)
    || tiles.find((tile) => tile.pressed === "true")?.id !== "crate"
  )
    throw new Error(`Prefab tiles must show each prefab's image and the current choice: ${JSON.stringify(tiles)}`);
  // A narrow tile wraps an id between its words rather than inside one.
  if (tiles.some((tile) => tile.name !== tile.id) || tiles.map((tile) => tile.breaks).join(",") !== "1,0,0,1")
    throw new Error(`Prefab tile names must keep the id and break between words: ${JSON.stringify(tiles)}`);
  const hint = await page.evaluate(() => {
    const node = document.querySelector("[data-placement-add-section='prefab'] .placement-add-hint");
    return { shown: (node?.getBoundingClientRect().height ?? 0) > 0, text: node?.textContent ?? "" };
  });
  if (!hint.shown || hint.text.length === 0)
    throw new Error(`The prefab section must say how a prefab is made: ${JSON.stringify(hint)}`);
  await page.click("[data-placement-prefab-option='turret']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "Choosing a prefab tile did not arm its placement",
    () =>
      globalThis.ferrumPlacementViewerInteraction?.pendingAdd === "add-prefab"
      && document.querySelector("select[data-placement-add-prefab='true']").value === "turret"
      && document.querySelector("[data-placement-prefab-option='turret']").getAttribute("aria-pressed") === "true",
    timeoutMs,
  );
  await page.click("[data-placement-prefab-option='crate']", { timeout: timeoutMs });
  await page.keyboard.press("Escape");
  await waitForPageFunction(
    page,
    "Escape did not cancel the prefab placement",
    () =>
      globalThis.ferrumPlacementViewerInteraction?.pendingAdd === undefined
      && document.querySelector("select[data-placement-add-prefab='true']").value === "crate",
    timeoutMs,
  );
}

/**
 * Properties edits a prefab on its own: the change reaches the objects that follow it, an object
 * edited by itself stops following until it is reverted, and a prefab in use cannot be deleted.
 * Starts and ends on a clean document.
 */
async function smokePlacementPrefabEditing(page, timeoutMs) {
  const panel = () => page.evaluate(() => {
    const node = document.querySelector(".placement-panel:not([hidden]) [data-placement-prefab-panel]");
    const status = node.querySelector("[data-placement-prefab-status]");
    const shown = (selector) => (node.querySelector(selector)?.getBoundingClientRect().height ?? 0) > 0;
    return {
      shown: node.getBoundingClientRect().height > 0,
      state: node.dataset.prefabState,
      id: node.dataset.prefabId,
      text: node.textContent,
      status: status.hidden ? "" : status.textContent,
      revert: shown("[data-placement-action=reset-to-prefab]"),
      remove: shown("[data-placement-action=remove-prefab]"),
    };
  });
  const widths = () => page.evaluate(() => Object.fromEntries(
    globalThis.ferrumPlacementViewerState.instances
      .filter((instance) => instance.instanceId.startsWith("crate_"))
      .map((instance) => [instance.instanceId, [instance.prefab, instance.visual.width, instance.ownsComponents]]),
  ));
  const waitForPanel = (description, expected) => waitForPageFunction(page, description, ({ state, id }) => {
    const node = document.querySelector(".placement-panel:not([hidden]) [data-placement-prefab-panel]");
    return node?.dataset.prefabState === state && (id === undefined || node.dataset.prefabId === id);
  }, timeoutMs, expected);
  const setWidth = async (value) => {
    await page.fill(".placement-panel:not([hidden]) [data-placement-component-field=visualWidth]", String(value));
    await page.click(".placement-panel:not([hidden]) button[data-placement-action=apply-components]");
  };
  if (await page.evaluate(() => globalThis.ferrumPlacementViewerState.draftPatch !== undefined))
    throw new Error("prefab editing smoke must start on a clean document");

  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect("crate_left"));
  await showPlacementInspector(page, "properties");
  await waitForPanel("A prefab object did not say that it follows its prefab", { state: "follows", id: "crate" });
  const following = await panel();
  if (!following.shown || following.revert || following.remove)
    throw new Error(`An object that follows its prefab offers only Edit Prefab: ${JSON.stringify(following)}`);
  // What an AI agent is handed: the object's prefab is part of where the selection is written.
  const copyReference = async () => {
    await page.click(".placement-panel:not([hidden]) [data-placement-action=copy-prefab-reference]");
    return page.evaluate(() => document.querySelector(".placement-panel:not([hidden]) [data-placement-prefab-panel]").dataset.prefabReference);
  };
  const handoff = () => page.evaluate(() => {
    globalThis.ferrumPlacementViewerRefreshHandoff();
    const value = globalThis.ferrumPlacementViewerAgentHandoff;
    return { paths: value.authoringEvidence.selectedSourcePaths, editing: value.editingObjectDefinition ?? null };
  });
  const followingHandoff = { ...await handoff(), reference: await copyReference() };
  if (
    followingHandoff.editing !== null
    || !followingHandoff.paths.some((path) => path.endsWith("#/sceneComposition/prefabs/crate"))
    || !/^Object "crate_left" at \S+\/instances\/\d+ - follows prefab "crate" \(\S+#\/sceneComposition\/prefabs\/crate\)\.$/u.test(followingHandoff.reference)
  )
    throw new Error(`A selected object hands over its prefab's place too: ${JSON.stringify(followingHandoff)}`);

  await page.click(".placement-panel:not([hidden]) [data-placement-action=edit-selected-prefab]");
  await waitForPanel("Edit Prefab did not open the prefab in Properties", { state: "editing", id: "crate" });
  const editing = await page.evaluate(() => {
    const root = document.querySelector(".placement-panel:not([hidden])");
    return {
      selected: globalThis.ferrumPlacementViewerState.selectedInstanceIds.length,
      header: root.querySelector("[data-placement-selection-header]").textContent,
      transform: root.querySelector("[data-section=transform]").getBoundingClientRect().height,
      width: root.querySelector("[data-placement-component-field=visualWidth]").value,
      apply: root.querySelector("button[data-placement-action=apply-components]").disabled,
      usage: root.querySelector("[data-placement-prefab-panel] p").textContent,
    };
  });
  if (
    editing.selected !== 0 || !editing.header.includes("crate") || editing.transform !== 0
    || editing.width !== "40" || editing.apply || !/2\D+2\D+0/u.test(editing.usage)
  )
    throw new Error(`A prefab is edited alone, from its own values: ${JSON.stringify(editing)}`);
  // No object is selected while a prefab is edited, so the handoff names the prefab itself.
  const editingHandoff = { ...await handoff(), reference: await copyReference() };
  if (
    editingHandoff.editing?.id !== "crate" || !editingHandoff.editing.sourcePath.endsWith("#/sceneComposition/prefabs/crate")
    || editingHandoff.editing.instanceCount !== 2 || editingHandoff.editing.ownComponentsCount !== 0
    || editingHandoff.editing.hasComponents !== true
    || editingHandoff.paths.length !== 1 || editingHandoff.paths[0] !== editingHandoff.editing.sourcePath
    || !/^Prefab "crate" at \S+#\/sceneComposition\/prefabs\/crate - used by 2 object\(s\): 2 follow it, 0 follow it with some fields of their own, 0 keep their own Visual and Collider\.$/u.test(editingHandoff.reference)
  )
    throw new Error(`An edited prefab is what the handoff points at: ${JSON.stringify(editingHandoff)}`);

  await setWidth(56);
  await waitForPageFunction(page, "A prefab edit did not reach the objects that follow it", () => {
    const state = globalThis.ferrumPlacementViewerState;
    const patch = globalThis.ferrumPlacementViewerExportPatch?.();
    return state.instances.filter((instance) => instance.prefab === "crate").every((instance) => instance.visual.width === 56)
      && patch?.version === 5
      && patch.operations.length === 1
      && patch.operations[0].kind === "updateObjectDefinition" && patch.operations[0].id === "crate";
  }, timeoutMs);

  await page.click(".placement-panel:not([hidden]) [data-placement-action=remove-prefab]");
  const refused = await panel();
  if (
    refused.state !== "editing" || !refused.status.includes("crate_left") || !refused.status.includes("crate_right")
    || await page.evaluate(() => !globalThis.ferrumPlacementViewerState.objectDefinitions.some((definition) => definition.id === "crate"))
  )
    throw new Error(`A prefab in use must stay and name its users: ${JSON.stringify(refused)}`);

  await page.fill(".placement-panel:not([hidden]) input[data-placement-prefab-rename-id]", "box");
  await page.click(".placement-panel:not([hidden]) [data-placement-action=rename-prefab]");
  await waitForPanel("Renaming did not keep the prefab open under its new name", { state: "editing", id: "box" });
  const renamed = await page.evaluate(() => ({
    prefabs: globalThis.ferrumPlacementViewerState.instances.filter((instance) => instance.instanceId.startsWith("crate_")).map((instance) => instance.prefab).join(","),
    tiles: Array.from(document.querySelectorAll(".placement-panel:not([hidden]) [data-placement-prefab-option]"), (tile) => tile.dataset.placementPrefabOption).join(","),
    picked: document.querySelector(".placement-panel:not([hidden]) select[data-placement-add-prefab='true']").value,
    kinds: globalThis.ferrumPlacementViewerExportPatch().operations.map((operation) => operation.kind).join(","),
  }));
  if (
    renamed.prefabs !== "box,box" || renamed.tiles !== "floor-tile,box,turret,agent-marker" || renamed.picked !== "box"
    || renamed.kinds !== "updateObjectDefinition,renameObjectDefinition"
  )
    throw new Error(`A renamed prefab keeps its objects, its tile and its place in the picker: ${JSON.stringify(renamed)}`);
  // Until it is saved the prefab is still written under its old id; that is the place to hand an AI agent.
  const renamedHandoff = { ...await handoff(), reference: await copyReference() };
  if (
    renamedHandoff.editing?.id !== "box" || !/#\/sceneComposition\/prefabs\/crate$/u.test(renamedHandoff.editing.sourcePath)
    || !renamedHandoff.paths.includes(renamedHandoff.editing.sourcePath)
    || !/^Prefab "box" at \S+#\/sceneComposition\/prefabs\/crate /u.test(renamedHandoff.reference)
  )
    throw new Error(`A prefab renamed in the draft points at its saved place in the file: ${JSON.stringify(renamedHandoff)}`);

  await page.click(".placement-panel:not([hidden]) [data-placement-action=finish-prefab-edit]");
  await waitForPageFunction(page, "Finish Editing did not close the prefab", () =>
    document.querySelector(".placement-panel:not([hidden]) [data-placement-prefab-panel]").hidden, timeoutMs);

  // An object edited by itself keeps the field it changed and goes on following the rest of its
  // prefab; each field goes back on its own, or all of them with Revert to Prefab.
  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect("crate_left"));
  await waitForPanel("The renamed prefab did not show on its object", { state: "follows", id: "box" });
  await setWidth(30);
  await waitForPanel("An object edited by itself did not show the field it changed", { state: "partial", id: "box" });
  const fields = () => page.evaluate(() => Array.from(
    document.querySelectorAll(".placement-panel:not([hidden]) [data-placement-prefab-overrides]:not([hidden]) [data-placement-action=follow-prefab-field]"),
    (button) => button.dataset.overridePath,
  ));
  const partial = {
    panel: await panel(),
    fields: await fields(),
    widths: await widths(),
    counts: await page.evaluate(() => {
      const definition = globalThis.ferrumPlacementViewerState.objectDefinitions.find((candidate) => candidate.id === "box");
      return [definition.instanceCount, definition.ownComponentsCount, definition.overriddenComponentsCount];
    }),
    marked: await page.evaluate(() => document.querySelector(".placement-panel:not([hidden]) [data-placement-component-field=visualWidth]")
      ?.closest(".placement-property-row")?.dataset.propertyOverridden),
    kinds: await page.evaluate(() => globalThis.ferrumPlacementViewerExportPatch().operations.map((operation) => operation.kind).join(",")),
    closed: (await handoff()).editing,
    reference: await copyReference(),
  };
  if (
    !partial.panel.revert || JSON.stringify(partial.fields) !== JSON.stringify(["visual.width"])
    || JSON.stringify(partial.widths) !== JSON.stringify({ crate_left: ["box", 30, false], crate_right: ["box", 56, false] })
    || JSON.stringify(partial.counts) !== "[2,0,1]" || partial.marked !== "true" || partial.closed !== null
    || partial.kinds !== "updateComponentOverrides,updateObjectDefinition,renameObjectDefinition"
    || !/^Object "crate_left" at \S+ - follows prefab "box" \(\S+\) except for its own visual\.width \(props\.componentOverrides\)\.$/u.test(partial.reference)
  )
    throw new Error(`Editing one object keeps only the field it changed: ${JSON.stringify(partial)}`);
  // A later prefab edit still reaches the object, except for the field it changed.
  await page.click(".placement-panel:not([hidden]) [data-placement-action=edit-selected-prefab]");
  await waitForPanel("Edit Prefab did not open the prefab of an object with its own field", { state: "editing", id: "box" });
  await page.fill(".placement-panel:not([hidden]) [data-placement-component-field=visualHeight]", "44");
  await page.click(".placement-panel:not([hidden]) button[data-placement-action=apply-components]");
  await page.click(".placement-panel:not([hidden]) [data-placement-action=finish-prefab-edit]");
  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect("crate_left"));
  await waitForPanel("The object with its own field did not show it after a prefab edit", { state: "partial", id: "box" });
  const sizes = await page.evaluate(() => globalThis.ferrumPlacementViewerState.instances
    .filter((instance) => instance.instanceId.startsWith("crate_"))
    .map((instance) => `${instance.instanceId}:${instance.visual.width}x${instance.visual.height}`).join(","));
  if (sizes !== "crate_left:30x44,crate_right:56x44")
    throw new Error(`A prefab edit reaches every field an object did not change itself: ${sizes}`);
  await page.click(".placement-panel:not([hidden]) [data-placement-action=follow-prefab-field][data-override-path='visual.width']");
  await waitForPanel("Prefab Value did not give the field back to the prefab", { state: "follows", id: "box" });
  const followed = { widths: await widths(), fields: await fields() };
  if (JSON.stringify(followed) !== JSON.stringify({ widths: { crate_left: ["box", 56, false], crate_right: ["box", 56, false] }, fields: [] }))
    throw new Error(`A field given back takes its prefab's value: ${JSON.stringify(followed)}`);
  await setWidth(30);
  await waitForPanel("An object edited again did not show the field it changed", { state: "partial", id: "box" });
  await page.click(".placement-panel:not([hidden]) [data-placement-action=reset-to-prefab]");
  await waitForPanel("Revert to Prefab did not make the object follow again", { state: "follows", id: "box" });
  const reverted = await widths();
  if (JSON.stringify(reverted) !== JSON.stringify({ crate_left: ["box", 56, false], crate_right: ["box", 56, false] }))
    throw new Error(`A reverted object takes its prefab's values: ${JSON.stringify(reverted)}`);

  // A variant keeps only the fields it changes on its prefab; an object picks it, and the variant
  // can be renamed, given its fields back and deleted once nothing uses it.
  const prefabPanel = ".placement-panel:not([hidden]) [data-placement-prefab-panel]";
  const variantOf = (id) => page.evaluate((variantId) => globalThis.ferrumPlacementViewerState.objectDefinitions
    .find((candidate) => candidate.id === "box")?.variantDetails.find((candidate) => candidate.id === variantId) ?? null, id);
  const heights = () => page.evaluate(() => globalThis.ferrumPlacementViewerState.instances
    .filter((instance) => instance.instanceId.startsWith("crate_"))
    .map((instance) => `${instance.instanceId}:${instance.variant ?? "-"}:${instance.visual.height}`).join(","));
  await page.click(".placement-panel:not([hidden]) [data-placement-action=edit-selected-prefab]");
  await waitForPanel("Edit Prefab did not open the prefab for its variants", { state: "editing", id: "box" });
  await page.fill(`${prefabPanel} input[data-placement-prefab-variant-id]`, "red");
  await page.click(`${prefabPanel} [data-placement-action=add-prefab-variant]`);
  await waitForPageFunction(page, "Add Variant did not open the new variant in Properties", (selector) =>
    document.querySelector(selector)?.dataset.prefabVariant === "red", timeoutMs, prefabPanel);
  await page.fill(".placement-panel:not([hidden]) [data-placement-component-field=visualHeight]", "60");
  await page.click(".placement-panel:not([hidden]) button[data-placement-action=apply-components]");
  await waitForPageFunction(page, "A variant edit did not keep only the field it changed", () =>
    JSON.stringify(globalThis.ferrumPlacementViewerState.objectDefinitions.find((candidate) => candidate.id === "box")
      ?.variantDetails.find((candidate) => candidate.id === "red")?.overriddenComponentPaths) === "[\"visual.height\"]", timeoutMs);
  const variantEditing = await page.evaluate((selector) => {
    const root = document.querySelector(".placement-panel:not([hidden])");
    const node = document.querySelector(selector);
    return {
      title: node.querySelector("strong").textContent,
      apply: root.querySelector("button[data-placement-action=apply-components]").textContent,
      fields: Array.from(node.querySelectorAll("[data-placement-prefab-variant-overrides]:not([hidden]) [data-placement-action=follow-base-field]"), (button) => button.dataset.overridePath),
      marked: root.querySelector("[data-placement-component-field=visualHeight]")?.closest(".placement-property-row")?.dataset.propertyOverridden,
      target: node.querySelector("select[data-placement-prefab-variant-target]").value,
    };
  }, prefabPanel);
  if (
    !variantEditing.title.includes("red") || !variantEditing.title.includes("box") || variantEditing.target !== "red"
    || JSON.stringify(variantEditing.fields) !== "[\"visual.height\"]" || variantEditing.marked !== "true"
    || await heights() !== "crate_left:-:44,crate_right:-:44"
  )
    throw new Error(`A variant is edited as the fields it changes on its prefab: ${JSON.stringify(variantEditing)}`);
  await page.selectOption(`${prefabPanel} select[data-placement-prefab-variant-target]`, "");
  await waitForPageFunction(page, "Choosing the prefab itself did not show the prefab's values", () =>
    document.querySelector(".placement-panel:not([hidden]) [data-placement-component-field=visualHeight]").value === "44", timeoutMs);
  await page.click(`${prefabPanel} [data-placement-action=finish-prefab-edit]`);
  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect("crate_left"));
  await waitForPanel("The object did not show its prefab before it picked a variant", { state: "follows", id: "box" });
  await page.selectOption(`${prefabPanel} select[data-placement-instance-variant]`, "red");
  await waitForPageFunction(page, "Picking a variant did not reach the object", (selector) =>
    document.querySelector(selector)?.dataset.instanceVariant === "red", timeoutMs, prefabPanel);
  const picked = {
    heights: await heights(),
    patch: await page.evaluate(() => {
      const patch = globalThis.ferrumPlacementViewerExportPatch();
      return `${patch.version}:${patch.operations.map((operation) => operation.kind).join(",")}`;
    }),
  };
  if (
    picked.heights !== "crate_left:red:60,crate_right:-:44"
    || !/^6:.*addObjectDefinitionVariant.*updateInstanceVariant/u.test(picked.patch)
  )
    throw new Error(`An object that picks a variant takes the variant's fields: ${JSON.stringify(picked)}`);
  await page.click(".placement-panel:not([hidden]) [data-placement-action=edit-selected-prefab]");
  await waitForPanel("Edit Prefab did not reopen the prefab with a variant in use", { state: "editing", id: "box" });
  await page.selectOption(`${prefabPanel} select[data-placement-prefab-variant-target]`, "red");
  await page.click(`${prefabPanel} [data-placement-action=remove-prefab-variant]`);
  const variantRefused = { panel: await panel(), variant: await variantOf("red") };
  if (!variantRefused.panel.status.includes("crate_left") || variantRefused.variant === null)
    throw new Error(`A variant in use must stay and name its users: ${JSON.stringify(variantRefused)}`);
  await page.fill(`${prefabPanel} input[data-placement-prefab-variant-id]`, "tall");
  await page.click(`${prefabPanel} [data-placement-action=rename-prefab-variant]`);
  await waitForPageFunction(page, "Rename Variant did not keep the variant open under its new name", (selector) =>
    document.querySelector(selector)?.dataset.prefabVariant === "tall", timeoutMs, prefabPanel);
  const variantHandoff = { ...await handoff(), reference: await copyReference(), heights: await heights() };
  if (
    variantHandoff.editing?.variant?.id !== "tall" || variantHandoff.editing.variant.instanceCount !== 1
    || JSON.stringify(variantHandoff.editing.variant.overriddenComponentPaths) !== "[\"visual.height\"]"
    || variantHandoff.heights !== "crate_left:tall:60,crate_right:-:44"
    || !/^Variant "tall" of prefab "box" at \S+\/variants\/tall - used by 1 object\(s\); changes visual\.height on the prefab \(props\.componentOverrides\)\.$/u.test(variantHandoff.reference)
  )
    throw new Error(`A renamed variant keeps its objects and is what the handoff points at: ${JSON.stringify(variantHandoff)}`);
  await page.click(`${prefabPanel} [data-placement-action=follow-base-field][data-override-path='visual.height']`);
  await waitForPageFunction(page, "Prefab Value did not give the variant's field back", () =>
    globalThis.ferrumPlacementViewerState.instances.find((instance) => instance.instanceId === "crate_left")?.visual.height === 44, timeoutMs);
  await page.click(`${prefabPanel} [data-placement-action=finish-prefab-edit]`);
  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect("crate_left"));
  await waitForPanel("The object did not show its prefab with a variant", { state: "follows", id: "box" });
  await page.selectOption(`${prefabPanel} select[data-placement-instance-variant]`, "");
  await waitForPageFunction(page, "No variant did not take the variant off the object", (selector) =>
    document.querySelector(selector)?.dataset.instanceVariant === "", timeoutMs, prefabPanel);
  await page.click(".placement-panel:not([hidden]) [data-placement-action=edit-selected-prefab]");
  await waitForPanel("Edit Prefab did not reopen the prefab to delete its variant", { state: "editing", id: "box" });
  await page.selectOption(`${prefabPanel} select[data-placement-prefab-variant-target]`, "tall");
  await page.click(`${prefabPanel} [data-placement-action=remove-prefab-variant]`);
  await waitForPageFunction(page, "An unused variant was not deleted", (selector) =>
    !globalThis.ferrumPlacementViewerState.objectDefinitions.find((candidate) => candidate.id === "box")?.variants.length
    && document.querySelector(selector)?.dataset.prefabVariant === "", timeoutMs, prefabPanel);
  await page.click(`${prefabPanel} [data-placement-action=finish-prefab-edit]`);
  // Edit Prefab clears the selection; the next step makes a prefab from the chosen object.
  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect("crate_left"));

  // Create Prefab makes the chosen object use the new prefab; one Undo takes both back. The crate
  // prefab was renamed above, so the object goes back to whatever it used before.
  const before = await page.evaluate(() => globalThis.ferrumPlacementViewerState.selected?.prefab);
  await page.fill(".placement-panel:not([hidden]) input[data-placement-definition-id='true']", "spare");
  await page.click(".placement-panel:not([hidden]) [data-placement-action=create-object-definition]");
  await waitForPageFunction(page, "Create Prefab did not make the object use the new prefab", () => {
    const state = globalThis.ferrumPlacementViewerState;
    const status = document.querySelector(".placement-panel:not([hidden]) [data-placement-definition-status]");
    return state.selected?.instanceId === "crate_left" && state.selected.prefab === "spare" && !state.selected.ownsComponents
      && state.draftPatch?.operations.some((operation) => operation.kind === "updateInstancePrefab" && operation.instanceId === "crate_left" && operation.prefab === "spare")
      && !status?.hidden && status?.textContent.includes("spare");
  }, timeoutMs);
  await page.click("button[data-placement-action=undo]");
  await waitForPageFunction(page, "One Undo did not take back the prefab and the switch", (prefab) => {
    const state = globalThis.ferrumPlacementViewerState;
    return state.instances.find((instance) => instance.instanceId === "crate_left")?.prefab === prefab
      && !state.objectDefinitions.some((definition) => definition.id === "spare");
  }, timeoutMs, before);

  // A prefab nothing uses is deleted from the Placement tab's Edit Prefab: made from an object
  // placed for it, which is then removed.
  await page.evaluate((prefab) => {
    globalThis.ferrumPlacementViewerAddInstance("main", { id: "spare_source", prefab, x: 40, y: 40 });
    globalThis.ferrumPlacementViewerSelect("spare_source");
  }, before);
  await page.fill(".placement-panel:not([hidden]) input[data-placement-definition-id='true']", "spare");
  await page.click(".placement-panel:not([hidden]) [data-placement-action=create-object-definition]");
  await waitForPageFunction(page, "Create Prefab did not make the placed object use it", () =>
    globalThis.ferrumPlacementViewerState.selected?.prefab === "spare", timeoutMs);
  await page.evaluate(() => globalThis.ferrumPlacementViewerRemoveInstance("spare_source"));
  await showPlacementInspector(page, "placement");
  await page.click(".placement-panel:not([hidden]) button[data-placement-add-kind='prefab']", { timeout: timeoutMs });
  await page.click(".placement-panel:not([hidden]) [data-placement-prefab-option='spare']", { timeout: timeoutMs });
  await page.click(".placement-panel:not([hidden]) [data-placement-action=edit-prefab]", { timeout: timeoutMs });
  await waitForPanel("Edit Prefab under the tiles did not open the chosen prefab", { state: "editing", id: "spare" });
  const opened = { panel: await panel(), pendingAdd: await page.evaluate(() => globalThis.ferrumPlacementViewerInteraction?.pendingAdd ?? null) };
  if (!opened.panel.shown || !opened.panel.text.includes("0") || opened.pendingAdd !== null)
    throw new Error(`Edit Prefab shows Properties and drops the armed placement: ${JSON.stringify(opened)}`);
  // Asked again while a prefab is open, Edit Prefab shows Properties again instead of doing nothing.
  await showPlacementInspector(page, "placement");
  await page.click(".placement-panel:not([hidden]) [data-placement-action=edit-prefab]", { timeout: timeoutMs });
  await waitForPageFunction(page, "Edit Prefab did nothing while a prefab was already open", () =>
    document.querySelector(".placement-panel:not([hidden]) .placement-inspector-header [role=tablist] [data-placement-panel-tab='properties']")
      ?.getAttribute("aria-selected") === "true", timeoutMs);
  await page.click(".placement-panel:not([hidden]) [data-placement-action=remove-prefab]");
  await waitForPageFunction(page, "An unused prefab was not deleted", () =>
    !globalThis.ferrumPlacementViewerState.objectDefinitions.some((definition) => definition.id === "spare")
    && document.querySelector(".placement-panel:not([hidden]) [data-placement-prefab-panel]").hidden
    && !document.querySelector(".placement-panel:not([hidden]) [data-placement-prefab-option='spare']"), timeoutMs);

  for (let step = 0; step < 32; step++) {
    if (await page.evaluate(() => globalThis.ferrumPlacementViewerHistory.undoCount === 0)) break;
    await page.click("button[data-placement-action=undo]");
  }
  await waitForPageFunction(page, "Undo did not take back the prefab edits", () => {
    const state = globalThis.ferrumPlacementViewerState;
    return state.draftPatch === undefined
      && state.instances.filter((instance) => instance.prefab === "crate" && instance.visual.width === 40).length === 2;
  }, timeoutMs);
  // Deleting the chosen prefab moved the picker to the first tile; later steps expect the default.
  await page.evaluate(() => {
    const picker = document.querySelector(".placement-panel:not([hidden]) select[data-placement-add-prefab='true']");
    picker.value = "crate";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    globalThis.ferrumPlacementViewerSelect("crate_left");
  });
  await showPlacementInspector(page, "properties");
}

async function readTopdownAuthoredBehaviorExpectedReplayHash() {
  const variant = JSON.parse(await readFile(resolve(TOPDOWN_AUTHORED_BEHAVIOR_VARIANT_PATH), "utf8"));
  const replayHash = variant?.expected?.replayHash;
  if (typeof replayHash !== "string" || replayHash.length === 0) {
    throw new Error(`${TOPDOWN_AUTHORED_BEHAVIOR_VARIANT_PATH} is missing expected.replayHash.`);
  }
  return replayHash;
}

async function smokeByMode(page, mode, timeoutMs) {
  switch (mode) {
    case LIGHTING_MODE:
      return await smokeLighting(page, timeoutMs);
    case LIGHTING_WEBGPU_MODE:
      return await smokeLightingWebGpu(page, timeoutMs);
    case MATERIAL_MODE:
      return await smokeMaterial(page, timeoutMs);
    case MATERIAL_WEBGPU_MODE:
      return await smokeMaterialWebGpu(page, timeoutMs);
    case CAMERA_POSTPROCESS_MODE:
      return await smokeCameraPostProcess(page, timeoutMs);
    case PARTICLE_VFX_MODE:
      return await smokeParticleVfx(page, timeoutMs);
    case PRELOAD_MODE:
      return await smokePreload(page, timeoutMs);
    case VIRTUAL_CONTROLS_MODE:
      return await smokeVirtualControls(page, timeoutMs);
    case CONTENT_RUNTIME_MODE:
      return await smokeContentRuntime(page, timeoutMs);
    case TOPDOWN_EFFECTS_MODE:
      return await smokeTopdownEffects(page, timeoutMs);
    case TOPDOWN_MASS_OBJECTS_MODE:
      return await smokeTopdownMassObjects(page, timeoutMs);
    case TOPDOWN_TILEMAP_BUDGET_MODE:
      return await smokeTopdownTilemapBudget(page, timeoutMs);
    case TOPDOWN_SAVE_LOAD_MODE:
      return await smokeTopdownSaveLoad(page, timeoutMs);
    case TOPDOWN_AUTHORED_BEHAVIOR_VARIANT_MODE:
      return await smokeTopdownAuthoredBehaviorVariant(
        page,
        timeoutMs,
        await readTopdownAuthoredBehaviorExpectedReplayHash(),
      );
    case TOPDOWN_HD2D_MODE:
      return await smokeTopdownHd2d(page, timeoutMs);
    case DESTRUCTIBLE_TERRAIN_MODE:
      return await smokeDestructibleTerrain(page, timeoutMs);
    case BREAKOUT_EFFECTS_MODE:
      return await smokeSceneParticleEffect(page, timeoutMs, {
        description: "Breakout brick hit particle burst",
        seed: 23,
        minimumRenderCommandDelta: 1,
      });
    case PLATFORMER_EFFECTS_MODE:
      return await smokeSceneParticleEffect(page, timeoutMs, {
        description: "Platformer landing dust particle burst",
        seed: 31,
        minimumRenderCommandDelta: 1,
      });
    case PHYSICS_SANDBOX_MODE:
      return await smokePhysicsSandbox(page, timeoutMs, "rigid-materials");
    case PHYSICS_DEMO_SUITE_MODE:
      return await smokePhysicsDemoSuite(page, timeoutMs);
    case PLACEMENT_VIEWER_MODE:
      return await smokePlacementViewer(page, timeoutMs);
    case PLACEMENT_SPATIAL_WORKSPACE_MODE:
      return await smokePlacementSpatialWorkspace(page, timeoutMs);
    case PLACEMENT_VIEWER_SAVE_MODE:
      return await smokePlacementViewerSave(page, timeoutMs);
    case PLACEMENT_VIEWER_MASS_AUTHORING_MODE:
      return await smokePlacementViewerMassAuthoring(page, timeoutMs);
    case PLACEMENT_VIEWER_DESKTOP_ASSETS_MODE:
      return await smokePlacementViewerDesktopAssets(page, timeoutMs);
    default:
      return await smokeDefaultRender(page, timeoutMs);
  }
}

async function smokeCameraPostProcess(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "camera/post-process smoke did not report fullscreen fade pass stats",
    () => {
      const stats = globalThis.ferrumCameraPostProcessSmokeFrame
        ?? globalThis.ferrumRuntime?.renderer?.stats?.();
      return Boolean(
        stats
        && stats.postProcessDrawCalls >= 1
        && stats.postProcessPassCount >= 1
        && stats.drawCalls >= stats.postProcessDrawCalls,
      );
    },
    timeoutMs,
  );
  return await page.evaluate(() => ({
    cameraPostProcessSmoke: {
      frame: globalThis.ferrumCameraPostProcessSmokeFrame,
      rendererStats: globalThis.ferrumRuntime?.renderer?.stats?.(),
    },
  }));
}

async function smokeDefaultRender(page, timeoutMs) {
  if (await page.locator(".shooter-shell").count()) return await smokeTopdownShowcase(page, timeoutMs);
  await waitForPageFunction(page, "green placeholder pixels were not rendered", hasRenderedGreenPixels, timeoutMs);
  const hasStarterRuntimeHooks = await page.evaluate(() => Boolean(
    globalThis.ferrumStarterRuntimeCaptureReport
    && globalThis.ferrumStarterRuntimeApplyWeaponProfile,
  ));
  if (hasStarterRuntimeHooks) {
    return await smokeStarterRuntime(page, timeoutMs);
  }
  return {};
}

async function smokePlacementViewer(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "placement viewer did not expose runtime, viewer state, and rendered scene metrics",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const frame = globalThis.ferrumPlacementViewerRuntimeFrame;
      return Boolean(
        globalThis.__ferrumPlacementViewer
        && state
        && state.instances?.length === 6
        && state.selectedInstanceId === "turret_left"
        && frame?.entityCount === 6
        && frame?.renderCommandCount >= 6
        && frame?.drawCalls >= 1
      );
    },
    timeoutMs,
  );

  const saveGate = await page.evaluate(async () => ({
    enabled: globalThis.ferrumPlacementViewerSaveEnabled,
    result: await globalThis.ferrumPlacementViewerSaveDraft?.(),
  }));
  if (saveGate.enabled !== false || saveGate.result !== undefined) {
    throw new Error(`placement viewer save gate should be disabled by default: ${JSON.stringify(saveGate)}`);
  }

  await smokePlacementWorkspace(page, timeoutMs);
  await smokePlacementLayers(page, timeoutMs);
  await smokePlacementSceneExplorer(page, timeoutMs);
  await smokePlacementUpdates(page, timeoutMs);
  const navigation = await smokePlacementNavigation(page, timeoutMs);
  const selection = await smokePlacementSelection(page, timeoutMs);
  const transforms = await smokePlacementTransforms(page, timeoutMs);
  await smokePlacementDocumentHistory(page, timeoutMs);
  await smokePlacementPrefabEditing(page, timeoutMs);
  await clickPlacementControl(page, "[data-placement-collider-bounds]");

  const cratePoint = await page.evaluate(() => {
    const viewer = globalThis.__ferrumPlacementViewer;
    const canvas = document.querySelector("canvas");
    if (!viewer || !(canvas instanceof HTMLCanvasElement)) {
      throw new Error("placement viewer smoke requires the viewer hook and canvas.");
    }
    const state = viewer.state();
    const crate = state.instances.find((instance) => instance.instanceId === "crate_left");
    if (!crate) {
      throw new Error(`placement viewer smoke could not find crate_left: ${JSON.stringify(state.instances)}`);
    }
    const screenX = (crate.transform.x - state.viewport.worldMinX) * state.viewport.zoom;
    const screenY = (crate.transform.y - state.viewport.worldMinY) * state.viewport.zoom;
    const rect = canvas.getBoundingClientRect();
    return {
      x: rect.left + screenX,
      y: rect.top + screenY,
      screenX,
      screenY,
      worldX: crate.transform.x,
      worldY: crate.transform.y,
    };
  });

  await page.mouse.move(cratePoint.x, cratePoint.y);
  await waitForPageFunction(
    page,
    "placement viewer pointer move did not update hovered instance",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      return Boolean(
        state?.hoveredInstanceId === "crate_left"
        && Math.abs((state.pointerWorld?.x ?? Number.NaN) - 692) < 0.1
        && Math.abs((state.pointerWorld?.y ?? Number.NaN) - 478) < 0.1
      );
    },
    timeoutMs,
  );

  await page.mouse.click(cratePoint.x, cratePoint.y);
  await waitForPageFunction(
    page,
    "placement viewer click did not update selected instance",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const selectedButton = document.querySelector("button[data-instance-id='crate_left']");
      return Boolean(
        state?.selectedInstanceId === "crate_left"
        && state?.selected?.role === "worldObject"
        && selectedButton?.getAttribute("data-selected") === "true"
      );
    },
    timeoutMs,
  );

  await page.click("input[data-placement-snap-toggle='true']", { timeout: timeoutMs });
  await page.fill("input[data-placement-transform-field='x']", "755", { timeout: timeoutMs });
  await page.fill("input[data-placement-transform-field='y']", "501", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer numeric inputs did not apply snapped draft coordinates",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      return Boolean(
        globalThis.ferrumPlacementViewerInteraction?.enabled === true
        && globalThis.ferrumPlacementViewerInteraction?.gridSize === 16
        && state?.selected?.transform.x === 752
        && state.selected.transform.y === 496
      );
    },
    timeoutMs,
  );

  await page.focus("canvas");
  await page.keyboard.press("ArrowRight");
  await waitForPageFunction(
    page,
    "placement viewer arrow-key nudge did not update selected draft coordinates",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      return Boolean(
        state?.selected?.transform.x === 768
        && state.selected.transform.y === 496
      );
    },
    timeoutMs,
  );

  const dragPoints = await page.evaluate(() => {
    const viewer = globalThis.__ferrumPlacementViewer;
    const canvas = document.querySelector("canvas");
    if (!viewer || !(canvas instanceof HTMLCanvasElement)) {
      throw new Error("placement viewer drag smoke requires viewer and canvas.");
    }
    const state = viewer.state();
    const crate = state.instances.find((instance) => instance.instanceId === "crate_left");
    if (!crate) {
      throw new Error(`placement viewer drag smoke could not find crate_left: ${JSON.stringify(state.instances)}`);
    }
    const rect = canvas.getBoundingClientRect();
    const screenForWorld = (point) => ({
      x: rect.left + ((point.x - state.viewport.worldMinX) * state.viewport.zoom),
      y: rect.top + ((point.y - state.viewport.worldMinY) * state.viewport.zoom),
    });
    return {
      from: screenForWorld(crate.transform),
      to: screenForWorld({ x: 789, y: 513 }),
    };
  });

  await page.mouse.move(dragPoints.from.x, dragPoints.from.y);
  await page.mouse.down();
  await page.mouse.move(dragPoints.to.x, dragPoints.to.y, { steps: 4 });
  await page.mouse.up();

  const movedCratePoint = await page.evaluate(() => {
    const viewer = globalThis.__ferrumPlacementViewer;
    const canvas = document.querySelector("canvas");
    if (!viewer || !(canvas instanceof HTMLCanvasElement)) {
      throw new Error("placement viewer draft smoke requires viewer and canvas.");
    }
    const state = viewer.state();
    const crate = state.instances.find((instance) => instance.instanceId === "crate_left");
    if (!crate) {
      throw new Error(`placement viewer draft smoke could not find crate_left: ${JSON.stringify(state.instances)}`);
    }
    const rect = canvas.getBoundingClientRect();
    return {
      x: rect.left + ((crate.transform.x - state.viewport.worldMinX) * state.viewport.zoom),
      y: rect.top + ((crate.transform.y - state.viewport.worldMinY) * state.viewport.zoom),
      worldX: crate.transform.x,
      worldY: crate.transform.y,
      patch: globalThis.ferrumPlacementViewerExportPatch?.(),
    };
  });

  await waitForPageFunction(
    page,
    "placement viewer drag did not publish an exportable snapped patch",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      const operation = patch?.operations?.[0];
      return Boolean(
        globalThis.ferrumPlacementViewerInteraction?.enabled === true
        && globalThis.ferrumPlacementViewerInteraction?.dragging === false
        && state?.selected?.transform.x === 784
        && state.selected.transform.y === 512
        && state.draftPatch?.operations?.length === 1
        && patch?.format === "ferrum2d.scene-placement.patch"
        && operation?.kind === "updateTransform"
        && operation.instanceId === "crate_left"
        && operation.transform?.x === 784
        && operation.transform?.y === 512
      );
    },
    timeoutMs,
  );

  await page.mouse.move(cratePoint.x, cratePoint.y);
  await waitForPageFunction(
    page,
    "placement viewer old bounds still picked moved draft instance",
    () => globalThis.ferrumPlacementViewerState?.hoveredInstanceId !== "crate_left",
    timeoutMs,
  );
  await page.mouse.move(movedCratePoint.x, movedCratePoint.y);
  await waitForPageFunction(
    page,
    "placement viewer moved draft bounds did not pick the instance",
    () => globalThis.ferrumPlacementViewerState?.hoveredInstanceId === "crate_left",
    timeoutMs,
  );

  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect?.("crate_right"));
  await waitForPageFunction(
    page,
    "placement viewer moved draft marker disappeared after selecting another instance",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const draftMarkers = Array.from(document.querySelectorAll(".placement-draft-marker"));
      return Boolean(
        state?.selectedInstanceId === "crate_right"
        && draftMarkers.some((marker) => marker.textContent?.includes("crate_left draft"))
      );
    },
    timeoutMs,
  );
  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect?.("crate_left"));
  await page.mouse.move(movedCratePoint.x, movedCratePoint.y);
  await waitForPageFunction(
    page,
    "placement viewer moved draft instance was not selectable after marker persistence check",
    () => globalThis.ferrumPlacementViewerState?.hoveredInstanceId === "crate_left",
    timeoutMs,
  );

  const report = await page.evaluate(() => {
    const state = globalThis.ferrumPlacementViewerState;
    const frame = globalThis.ferrumPlacementViewerRuntimeFrame;
    const selectedButton = document.querySelector("button[data-instance-id='crate_left']");
    const details = inspectorDetails();
    const handoffUi = placementHandoffUi();
    const pixels = placementCanvasPixels();
    const patch = globalThis.ferrumPlacementViewerExportPatch?.();
    if (state?.selectedInstanceId !== "crate_left") {
      throw new Error(`placement viewer selected instance mismatch: ${JSON.stringify(state)}`);
    }
    if (state.hoveredInstanceId !== "crate_left") {
      throw new Error(`placement viewer hovered instance mismatch: ${JSON.stringify(state)}`);
    }
    if (state.selected?.role !== "worldObject") {
      throw new Error(`placement viewer selected role mismatch: ${JSON.stringify(state.selected)}`);
    }
    if (state.instances.length !== 6) {
      throw new Error(`placement viewer instance count mismatch: ${state.instances.length}`);
    }
    // The moved crate_left is drawn by its draft marker; the runtime draws the other five.
    if (frame?.entityCount !== 6 || frame.renderCommandCount < 5 || frame.drawCalls < 1) {
      throw new Error(`placement viewer runtime frame mismatch: ${JSON.stringify(frame)}`);
    }
    if (pixels.differentFromFirstPixelCount <= 0 || pixels.nonTransparentPixelCount <= 0) {
      throw new Error(`placement viewer canvas readback was blank: ${JSON.stringify(pixels)}`);
    }
    if (details.selected !== "crate_left" || details.hovered !== "crate_left") {
      throw new Error(`placement viewer inspector mismatch: ${JSON.stringify(details)}`);
    }
    if (details.transform !== "784, 512") {
      throw new Error(`placement viewer transform controls mismatch: ${JSON.stringify(details)}`);
    }
    if (details.draft !== "1" || patch?.operations?.length !== 1) {
      throw new Error(`placement viewer draft patch mismatch: ${JSON.stringify({ details, patch })}`);
    }
    if (
      handoffUi.draftCount !== "1"
      || handoffUi.blockedReferenceCount !== "0"
      || handoffUi.copyPatchDisabled
      || handoffUi.copyHandoffDisabled
      || !handoffUi.saveDraftDisabled
    ) {
      throw new Error(`placement viewer handoff controls mismatch: ${JSON.stringify(handoffUi)}`);
    }
    if (selectedButton?.getAttribute("data-selected") !== "true") {
      throw new Error("placement viewer selected list button was not active.");
    }
    return {
      state: {
        fragment: state.fragment,
        instanceCount: state.instances.length,
        selectedInstanceId: state.selectedInstanceId,
        hoveredInstanceId: state.hoveredInstanceId,
        selectedRole: state.selected.role,
        pointerWorld: state.pointerWorld,
        draftPatch: state.draftPatch,
      },
      frame,
      details,
      interaction: globalThis.ferrumPlacementViewerInteraction,
      pixels,
      patch,
      handoffUi,
      selectedButtonText: selectedButton.textContent,
    };

    function inspectorDetails() {
      const rows = {};
      for (const term of document.querySelectorAll(".placement-details dt")) {
        rows[term.textContent ?? ""] = term.nextElementSibling?.textContent ?? "";
      }
      return rows;
    }

    function placementHandoffUi() {
      const root = document.querySelector(".placement-handoff-controls");
      return {
        draftCount: root?.getAttribute("data-draft-count"),
        blockedReferenceCount: root?.getAttribute("data-blocked-reference-count"),
        assetDiagnosticCount: root?.getAttribute("data-asset-diagnostic-count"),
        copyPatchDisabled: document.querySelector(".placement-handoff-controls button[data-placement-action='copy-patch']")
          ?.hasAttribute("disabled") ?? true,
        copyHandoffDisabled: document.querySelector(".placement-handoff-controls button[data-placement-action='copy-handoff']")
          ?.hasAttribute("disabled") ?? true,
        saveDraftDisabled: document.querySelector(".placement-handoff-controls button[data-placement-action='save-draft']")
          ?.hasAttribute("disabled") ?? true,
        status: document.querySelector(".placement-handoff-status")?.textContent ?? "",
      };
    }

    function placementCanvasPixels() {
      const canvas = document.querySelector("canvas");
      if (!(canvas instanceof HTMLCanvasElement)) {
        throw new Error("placement viewer smoke could not locate a canvas.");
      }
      const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true });
      if (!gl) {
        throw new Error("placement viewer smoke requires a WebGL2 context.");
      }
      const width = gl.drawingBufferWidth;
      const height = gl.drawingBufferHeight;
      const rect = canvas.getBoundingClientRect();
      const pixels = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const firstRed = pixels[0];
      const firstGreen = pixels[1];
      const firstBlue = pixels[2];
      const firstAlpha = pixels[3];
      let nonTransparentPixelCount = 0;
      let differentFromFirstPixelCount = 0;
      for (let index = 0; index < pixels.length; index += 4) {
        const red = pixels[index];
        const green = pixels[index + 1];
        const blue = pixels[index + 2];
        const alpha = pixels[index + 3];
        if (alpha > 0) {
          nonTransparentPixelCount += 1;
        }
        if (red !== firstRed || green !== firstGreen || blue !== firstBlue || alpha !== firstAlpha) {
          differentFromFirstPixelCount += 1;
        }
      }
      return {
        width,
        height,
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
        clientWidth: canvas.clientWidth,
        clientHeight: canvas.clientHeight,
        rectWidth: rect.width,
        rectHeight: rect.height,
        contextLost: gl.isContextLost(),
        nonTransparentPixelCount,
        differentFromFirstPixelCount,
      };
    }
  });

  await page.evaluate(() => globalThis.ferrumPlacementViewerClearDraft?.());
  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect?.("crate_left"));
  await page.selectOption("select[data-placement-behavior-recipe='true']", "agent.actor", { timeout: timeoutMs });
  await page.click("button[data-placement-action='attach-behavior-binding']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer behavior binding inspector did not publish an attach patch",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      const operation = patch?.operations?.[0];
      const details = inspectorDetails();
      return Boolean(
        state?.selectedInstanceId === "crate_left"
        && state.selected?.role === "actor"
        && state.selected?.behaviorProfiles?.[0] === "agent.actor"
        && details.behavior === "agent.actor"
        && operation?.kind === "updateBehaviorBinding"
        && operation.target?.kind === "instance"
        && operation.target.instanceId === "crate_left"
        && operation.behaviorRecipes === "agent.actor"
      );

      function inspectorDetails() {
        const rows = {};
        for (const term of document.querySelectorAll(".placement-details dt")) {
          rows[term.textContent ?? ""] = term.nextElementSibling?.textContent ?? "";
        }
        return rows;
      }
    },
    timeoutMs,
  );
  await page.click("button[data-placement-action='detach-behavior-binding']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer behavior binding inspector did not clear an attach draft",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const details = inspectorDetails();
      return Boolean(
        state?.selectedInstanceId === "crate_left"
        && state.selected?.role === "worldObject"
        && state.selected?.behaviorProfiles?.length === 0
        && details.behavior === "-"
        && globalThis.ferrumPlacementViewerExportPatch?.() === undefined
      );

      function inspectorDetails() {
        const rows = {};
        for (const term of document.querySelectorAll(".placement-details dt")) {
          rows[term.textContent ?? ""] = term.nextElementSibling?.textContent ?? "";
        }
        return rows;
      }
    },
    timeoutMs,
  );
  await page.evaluate(() => globalThis.ferrumPlacementViewerClearDraft?.());
  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect?.("turret_left"));
  await page.fill("input[data-placement-rename-id='true']", "turret_renamed", { timeout: timeoutMs });
  await page.click("button[data-placement-action='rename-selected']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer rename UI did not publish a rename patch",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      const operation = patch?.operations?.[0];
      const selectedButton = document.querySelector("button[data-instance-id='turret_renamed']");
      return Boolean(
        state?.selectedInstanceId === "turret_renamed"
        && state?.instances?.length === 6
        && selectedButton?.getAttribute("data-selected") === "true"
        && operation?.kind === "renameInstance"
        && operation.instanceId === "turret_left"
        && operation.nextInstanceId === "turret_renamed"
        && globalThis.ferrumPlacementViewerMigrationPreview?.renamedInstanceIds?.[0]?.nextInstanceId === "turret_renamed"
        && document.querySelector("[data-placement-migration-report='true']")?.getAttribute("data-reference-count") === "0"
        && document.querySelector("button[data-placement-action='save-draft']")
          ?.getAttribute("data-blocked-by-references") === "false"
      );
    },
    timeoutMs,
  );
  const placementAddActions = await page.evaluate(() =>
    Array.from(document.querySelectorAll("button[data-placement-action^='add-']"))
      .map((button) => button.getAttribute("data-placement-action"))
      .filter(Boolean),
  );
  for (const action of ["add-rect", "add-circle", "add-point", "add-sprite", "add-prefab"]) {
    if (!placementAddActions.includes(action)) {
      throw new Error(`placement viewer add palette is missing ${action}.`);
    }
  }
  const placementCanvasCenter = () => page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("placement viewer add smoke could not locate a canvas.");
    }
    canvas.scrollIntoView({ block: "center", inline: "center" });
    const rect = canvas.getBoundingClientRect();
    return {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    };
  });
  await showPlacementInspector(page, "placement");
  // Image options show once the Image kind is chosen.
  await page.click("button[data-placement-add-kind='sprite']", { timeout: timeoutMs });
  await smokePlacementImagePicker(page, timeoutMs);
  await smokePlacementPrefabPicker(page, timeoutMs);
  await page.click("button[data-placement-add-kind='sprite']", { timeout: timeoutMs });
  await page.selectOption("select[data-placement-add-sprite='true']", "turret", { timeout: timeoutMs });
  await page.selectOption("select[data-placement-add-sprite-frame='true']", "barrel", { timeout: timeoutMs });
  await page.click("button[data-placement-action='add-sprite']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer add sprite button did not enter pending add mode",
    () => globalThis.ferrumPlacementViewerInteraction?.pendingAdd === "add-sprite",
    timeoutMs,
  );
  const spriteAddPoint = await placementCanvasCenter();
  await page.mouse.move(spriteAddPoint.x, spriteAddPoint.y, { steps: 8 });
  await page.mouse.click(spriteAddPoint.x, spriteAddPoint.y);
  await waitForPageFunction(
    page,
    "placement viewer add sprite frame UI did not publish a framed sprite patch",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      const handoff = globalThis.ferrumPlacementViewerAgentHandoff;
      const operation = patch?.operations?.find((candidate) =>
        candidate.kind === "addInstance"
        && candidate.instance.props?.components?.visual?.kind === "sprite"
        && candidate.instance.props.components.visual.asset === "turret"
      );
      const handoffOperation = handoff?.draftPatch?.operations?.find((candidate) =>
        candidate.kind === "addInstance"
        && candidate.instance?.id === operation?.instance?.id
      );
      const addedId = operation?.instance?.id;
      const added = state?.instances?.find((instance) => instance.instanceId === addedId);
      const visual = operation?.instance?.props?.components?.visual;
      return Boolean(
        addedId
        && state?.selectedInstanceId === addedId
        && added?.visual?.kind === "sprite"
        && added.visual.texture.name === "turret"
        && added.visual.frame.u0 === 0.5
        && visual?.kind === "sprite"
        && visual.asset === "turret"
        && visual.frame?.u0 === 0.5
        && document.querySelector(".placement-collider-overlay[data-visible='true'][data-collider-type='aabb']")
        && handoff?.format === "ferrum2d.studio.agent-handoff"
        && handoff.workflow === "human-placement-agent-behavior"
        && handoff.placementOwner === "sceneComposition.fragments[].instances[]"
        && handoff.behaviorOwner === "sceneComposition.prefabs[].props.behaviorRecipes + behaviorRecipes.entities"
        && handoff.selectedInstanceId === addedId
        && handoff.selected?.instanceId === addedId
        && handoff.draftPatch?.operations?.length === patch.operations.length
        && handoffOperation?.instance?.props?.components?.visual?.asset === "turret"
        && Array.isArray(handoff.assetDiagnostics)
      );
    },
    timeoutMs,
  );
  await showPlacementInspector(page, "properties");
  await page.click("button[data-placement-action='remove-selected']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer remove UI did not cancel the draft sprite add",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      return Boolean(
        state?.instances?.length === 6
        && !state.instances.some((instance) => instance.visual?.kind === "sprite" && instance.visual.texture.name === "turret" && instance.sourceId !== "turret_left")
        && patch?.operations?.length === 1
        && patch.operations[0]?.kind === "renameInstance"
      );
    },
    timeoutMs,
  );
  await showPlacementInspector(page, "placement");
  await page.click("button[data-placement-action='add-rect']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer add rect button did not enter pending add mode",
    () => globalThis.ferrumPlacementViewerInteraction?.pendingAdd === "add-rect",
    timeoutMs,
  );
  const addPoint = await placementCanvasCenter();
  await page.mouse.move(addPoint.x, addPoint.y, { steps: 8 });
  await waitForPageFunction(
    page,
    "placement viewer add rect hover preview did not render",
    () => Boolean(
      globalThis.ferrumPlacementViewerInteraction?.pendingAdd === "add-rect"
      && document.querySelector("[data-placement-pending-add='add-rect']")
      && globalThis.ferrumPlacementViewerState?.pointerWorld,
    ),
    timeoutMs,
  );
  await page.mouse.click(addPoint.x, addPoint.y);
  await waitForPageFunction(
    page,
    "placement viewer add primitive UI did not publish an add patch",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      return Boolean(
        state?.selectedInstanceId === "rect_1"
        && state?.instances?.length === 7
        && state.selected?.visual?.kind === "primitive"
        && state.selected.visual.shape === "rect"
        && state.selected?.collider?.type === "aabb"
        && patch?.operations?.some((operation) =>
          operation.kind === "addInstance"
          && operation.instance.id === "rect_1"
          && operation.instance.prefab === "object"
          && operation.instance.props?.components?.visual?.kind === "primitive"
          && operation.instance.props.components.visual.shape === "rect"
          && operation.instance.props.components.collider?.type === "aabb"
        )
      );
    },
    timeoutMs,
  );
  // Runtime body metadata must survive resize, collider edits and definition extraction.
  await page.evaluate(() => {
    const patch = globalThis.ferrumPlacementViewerExportPatch();
    const components = patch.operations.find((op) => op.kind === "addInstance" && op.instance.id === "rect_1").instance.props.components;
    globalThis.ferrumPlacementViewerUpdateComponents("rect_1", {
      ...components, body: { type: "kinematic", heightSpan: { floorId: 2, elevation: 3, height: 8 } },
    });
    globalThis.ferrumPlacementViewerUpdateTransform("rect_1", { rotationRadians: Math.PI / 2 });
  });
  const resizeDrag = await page.evaluate(() => {
    const state = globalThis.ferrumPlacementViewerState;
    const selected = state?.selected;
    const handle = document.querySelector(".placement-resize-handle");
    const canvas = document.querySelector("canvas");
    if (
      !state
      || !selected
      || !(handle instanceof HTMLElement)
      || !(canvas instanceof HTMLCanvasElement)
    ) {
      throw new Error("placement viewer resize smoke requires selected instance, handle, and canvas.");
    }
    const handleRect = handle.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const screenForWorld = (point) => ({
      x: canvasRect.left + ((point.x - state.viewport.worldMinX) * state.viewport.zoom),
      y: canvasRect.top + ((point.y - state.viewport.worldMinY) * state.viewport.zoom),
    });
    return {
      from: {
        x: handleRect.left + handleRect.width * 0.5,
        y: handleRect.top + handleRect.height * 0.5,
      },
      to: screenForWorld({
        x: selected.transform.x - 24,
        y: selected.transform.y + 40,
      }),
    };
  });
  await assertPlacementGestureCancel(page, ".placement-resize-handle", resizeDrag.from, timeoutMs);
  await page.mouse.move(resizeDrag.from.x, resizeDrag.from.y);
  await page.mouse.down();
  await page.mouse.move(resizeDrag.to.x, resizeDrag.to.y, { steps: 6 });
  await page.mouse.up();
  await waitForPageFunction(
    page,
    "placement viewer resize handle did not update the primitive visual and collider patch",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      const operation = patch?.operations?.find((candidate) =>
        candidate.kind === "addInstance" && candidate.instance.id === "rect_1"
      );
      const components = operation?.instance?.props?.components;
      return Boolean(
        state?.selectedInstanceId === "rect_1"
        && document.querySelector(".placement-selection[data-resizable='true'][data-resize-kind='rect']")
        && state.selected?.visual?.kind === "primitive"
        && state.selected.visual.shape === "rect"
        && state.selected.visual.bounds.width === 80
        && state.selected.visual.bounds.height === 48
        && state.selected.collider?.type === "aabb"
        && state.selected.collider.halfWidth === 40
        && state.selected.collider.halfHeight === 24
        && components?.visual?.kind === "primitive"
        && components.visual.width === 80
        && components.visual.height === 48
        && components.collider?.type === "aabb"
        && components.collider.halfWidth === 40
        && components.collider.halfHeight === 24
      );
    },
    timeoutMs,
  );
  await page.evaluate(() => globalThis.ferrumPlacementViewerUpdateTransform("rect_1", { rotationRadians: 0 }));
  // The selection's edge lines resize one axis; drag the right edge out and back so later checks keep 80x48.
  for (const width of [100, 80]) {
    const edgeDrag = await page.evaluate((width) => {
      const state = globalThis.ferrumPlacementViewerState;
      const selected = state?.selected;
      const handle = document.querySelector(".placement-resize-handle[data-placement-resize-handle='e']");
      const canvas = document.querySelector("canvas");
      if (!state || !selected || !(handle instanceof HTMLElement) || !(canvas instanceof HTMLCanvasElement)) {
        throw new Error("placement viewer edge resize smoke requires selected instance, edge handle, and canvas.");
      }
      const handleRect = handle.getBoundingClientRect();
      if (handleRect.width <= 0 || handleRect.height <= 0) {
        throw new Error("placement viewer edge resize handle is not visible.");
      }
      const canvasRect = canvas.getBoundingClientRect();
      const from = { x: handleRect.left + handleRect.width * 0.5, y: handleRect.top + handleRect.height * 0.5 };
      return {
        from,
        to: {
          x: canvasRect.left + ((selected.transform.x + width * 0.5 - state.viewport.worldMinX) * state.viewport.zoom),
          y: from.y,
        },
      };
    }, width);
    await page.mouse.move(edgeDrag.from.x, edgeDrag.from.y);
    await page.mouse.down();
    await page.mouse.move(edgeDrag.to.x, edgeDrag.to.y, { steps: 6 });
    await page.mouse.up();
    await waitForPageFunction(
      page,
      `placement viewer edge handle did not resize rect_1 to ${width}x48`,
      (width) => {
        const state = globalThis.ferrumPlacementViewerState;
        const selected = state?.selected;
        return state?.selectedInstanceId === "rect_1"
          && selected?.visual?.kind === "primitive"
          && selected.visual.bounds.width === width
          && selected.visual.bounds.height === 48
          && selected.collider?.type === "aabb"
          && selected.collider.halfWidth === width * 0.5
          && selected.collider.halfHeight === 24;
      },
      timeoutMs,
      width,
    );
  }
  const colliderOffsetDrag = await page.evaluate(() => {
    const state = globalThis.ferrumPlacementViewerState;
    const selected = state?.selected;
    const handle = document.querySelector(
      ".placement-collider-overlay[data-visible='true'][data-offset-draggable='true'] .placement-collider-offset-handle",
    );
    const canvas = document.querySelector("canvas");
    if (
      !state
      || !selected
      || !(handle instanceof HTMLElement)
      || !(canvas instanceof HTMLCanvasElement)
    ) {
      throw new Error("placement viewer collider offset smoke requires selected instance, handle, and canvas.");
    }
    const handleRect = handle.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    if (handleRect.width <= 0 || handleRect.height <= 0) {
      throw new Error("placement viewer collider offset handle is not visible.");
    }
    if (selected.collider?.type !== "aabb") {
      throw new Error(`placement viewer collider offset smoke expected aabb collider: ${JSON.stringify(selected.collider)}`);
    }
    const screenForWorld = (point) => ({
      x: canvasRect.left + ((point.x - state.viewport.worldMinX) * state.viewport.zoom),
      y: canvasRect.top + ((point.y - state.viewport.worldMinY) * state.viewport.zoom),
    });
    const screenToWorld = (point) => ({
      x: state.viewport.worldMinX + ((point.x - canvasRect.left) / state.viewport.zoom),
      y: state.viewport.worldMinY + ((point.y - canvasRect.top) / state.viewport.zoom),
    });
    const from = {
      x: handleRect.left + handleRect.width * 0.5,
      y: handleRect.top + handleRect.height * 0.5,
    };
    const fromWorld = screenToWorld(from);
    const scale = Math.abs(selected.transform.scale) < 0.0001 ? 0.0001 : selected.transform.scale;
    return {
      from,
      to: screenForWorld({
        x: fromWorld.x + ((9 - selected.collider.offsetX) * scale),
        y: fromWorld.y + ((-7 - selected.collider.offsetY) * scale),
      }),
    };
  });
  await assertPlacementGestureCancel(page, ".placement-collider-offset-handle", colliderOffsetDrag.from, timeoutMs);
  await page.mouse.move(colliderOffsetDrag.from.x, colliderOffsetDrag.from.y);
  await page.mouse.down();
  await page.mouse.move(colliderOffsetDrag.to.x, colliderOffsetDrag.to.y, { steps: 6 });
  await page.mouse.up();
  await waitForPageFunction(
    page,
    "placement viewer collider offset handle did not update the collider patch",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      const operation = patch?.operations?.find((candidate) =>
        candidate.kind === "addInstance" && candidate.instance.id === "rect_1"
      );
      const components = operation?.instance?.props?.components;
      return Boolean(
        state?.selectedInstanceId === "rect_1"
        && document.querySelector(".placement-collider-overlay[data-visible='true'][data-offset-draggable='true']")
        && state.selected?.visual?.kind === "primitive"
        && state.selected.visual.shape === "rect"
        && state.selected.visual.bounds.width === 80
        && state.selected.visual.bounds.height === 48
        && state.selected.collider?.type === "aabb"
        && state.selected.collider.halfWidth === 40
        && state.selected.collider.halfHeight === 24
        && state.selected.collider.offsetX === 9
        && state.selected.collider.offsetY === -7
        && components?.visual?.kind === "primitive"
        && components.visual.width === 80
        && components.visual.height === 48
        && components.collider?.type === "aabb"
        && components.collider.halfWidth === 40
        && components.collider.halfHeight === 24
        && components.collider.offsetX === 9
        && components.collider.offsetY === -7
      );
    },
    timeoutMs,
  );
  await showPlacementInspector(page, "properties");
  await page.fill("input[data-placement-component-field='visualWidth']", "64", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='visualHeight']", "24", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='visualColor']", "#ffcc33", { timeout: timeoutMs });
  await page.click("button[data-placement-collider-shape='circle']", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderRadius']", "32", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderOffsetX']", "7", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderOffsetY']", "-5", { timeout: timeoutMs });
  await page.selectOption("select[data-placement-component-field='layer']", "enemy", { timeout: timeoutMs });
  await page.click("button[data-placement-action='apply-components']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer component inspector did not update the added primitive patch",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      const operation = patch?.operations?.find((candidate) =>
        candidate.kind === "addInstance" && candidate.instance.id === "rect_1"
      );
      const components = operation?.instance?.props?.components;
      return Boolean(
        state?.selectedInstanceId === "rect_1"
        && state.selected?.visual?.kind === "primitive"
        && state.selected.visual.shape === "rect"
        && state.selected.visual.bounds.width === 64
        && state.selected.visual.bounds.height === 24
        && state.selected.collider?.type === "circle"
        && state.selected.collider.radius === 32
        && state.selected.collider.offsetX === 7
        && state.selected.collider.offsetY === -5
        && state.selected.componentLayer?.name === "enemy"
        && patch?.operations?.length === 2
        && components?.visual?.kind === "primitive"
        && components.visual.width === 64
        && components.visual.height === 24
        && components.visual.color === "#ffcc33"
        && components.collider?.type === "circle"
        && components.collider.radius === 32
        && components.collider.offsetX === 7
        && components.collider.offsetY === -5
        && components.layer === "enemy"
      );
    },
    timeoutMs,
  );
  await page.click("button[data-placement-collider-shape='capsule']", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderStartX']", "-10", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderStartY']", "0", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderEndX']", "10", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderEndY']", "0", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderRadius']", "6", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderOffsetX']", "2", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderOffsetY']", "-1", { timeout: timeoutMs });
  await page.click("button[data-placement-action='apply-components']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer component inspector did not publish a capsule collider patch",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      const operation = patch?.operations?.find((candidate) =>
        candidate.kind === "addInstance" && candidate.instance.id === "rect_1"
      );
      const collider = operation?.instance?.props?.components?.collider;
      return Boolean(
        state?.selectedInstanceId === "rect_1"
        && state.selected?.collider?.type === "capsule"
        && state.selected.collider.startX === -10
        && state.selected.collider.startY === 0
        && state.selected.collider.endX === 10
        && state.selected.collider.endY === 0
        && state.selected.collider.radius === 6
        && state.selected.collider.offsetX === 2
        && state.selected.collider.offsetY === -1
        && collider?.type === "capsule"
        && collider.startX === -10
        && collider.startY === 0
        && collider.endX === 10
        && collider.endY === 0
        && collider.radius === 6
        && collider.offsetX === 2
        && collider.offsetY === -1
      );
    },
    timeoutMs,
  );
  await page.click("button[data-placement-collider-shape='orientedBox']", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderWidth']", "36", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderHeight']", "18", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderRotation']", "0.25", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderOffsetX']", "3", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderOffsetY']", "-2", { timeout: timeoutMs });
  await page.click("button[data-placement-action='apply-components']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer component inspector did not publish an oriented box collider patch",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      const operation = patch?.operations?.find((candidate) =>
        candidate.kind === "addInstance" && candidate.instance.id === "rect_1"
      );
      const collider = operation?.instance?.props?.components?.collider;
      return Boolean(
        state?.selectedInstanceId === "rect_1"
        && state.selected?.collider?.type === "orientedBox"
        && state.selected.collider.halfWidth === 18
        && state.selected.collider.halfHeight === 9
        && state.selected.collider.rotationRadians === 0.25
        && state.selected.collider.offsetX === 3
        && state.selected.collider.offsetY === -2
        && collider?.type === "orientedBox"
        && collider.halfWidth === 18
        && collider.halfHeight === 9
        && collider.rotationRadians === 0.25
        && collider.offsetX === 3
        && collider.offsetY === -2
      );
    },
    timeoutMs,
  );
  const polygonVertices = JSON.stringify([
    { x: -18, y: -8 },
    { x: 20, y: -4 },
    { x: 12, y: 14 },
    { x: -16, y: 10 },
  ]);
  await page.click("button[data-placement-collider-shape='convexPolygon']", { timeout: timeoutMs });
  await page.fill("textarea[data-placement-component-field='colliderVertices']", polygonVertices, { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderRotation']", "0.5", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderOffsetX']", "-4", { timeout: timeoutMs });
  await page.fill("input[data-placement-component-field='colliderOffsetY']", "6", { timeout: timeoutMs });
  await page.click("button[data-placement-action='apply-components']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer component inspector did not publish a convex polygon collider patch",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      const operation = patch?.operations?.find((candidate) =>
        candidate.kind === "addInstance" && candidate.instance.id === "rect_1"
      );
      const collider = operation?.instance?.props?.components?.collider;
      return Boolean(
        state?.selectedInstanceId === "rect_1"
        && state.selected?.collider?.type === "convexPolygon"
        && state.selected.collider.vertices.length === 4
        && state.selected.collider.vertices[1]?.x === 20
        && state.selected.collider.vertices[2]?.y === 14
        && state.selected.collider.rotationRadians === 0.5
        && state.selected.collider.offsetX === -4
        && state.selected.collider.offsetY === 6
        && collider?.type === "convexPolygon"
        && collider.vertices?.length === 4
        && collider.vertices[1]?.x === 20
        && collider.vertices[2]?.y === 14
        && collider.rotationRadians === 0.5
        && collider.offsetX === -4
        && collider.offsetY === 6
      );
    },
    timeoutMs,
  );
  await page.fill("input[data-placement-definition-id='true']", "rect_template", { timeout: timeoutMs });
  await page.click("button[data-placement-action='create-object-definition']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer object definition create action did not publish an addObjectDefinition patch",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      const operation = patch?.operations?.find((candidate) =>
        candidate.kind === "addObjectDefinition" && candidate.id === "rect_template"
      );
      const components = operation?.definition?.props?.components;
      return Boolean(
        state?.objectDefinitions?.some((definition) =>
          definition.id === "rect_template"
          && definition.visual?.kind === "primitive"
          && definition.collider?.type === "convexPolygon"
          && definition.componentLayer?.name === "enemy"
        )
        && document.querySelector("select[data-placement-add-prefab='true'] option[value='rect_template']")
        && components?.visual?.kind === "primitive"
        && components.visual.width === 64
        && components.visual.height === 24
        && components.collider?.type === "convexPolygon"
        && components.collider.vertices?.length === 4
        && components.collider.offsetX === -4
        && components.collider.offsetY === 6
        && components.layer === "enemy"
        && components.body?.type === "kinematic"
        && components.body.heightSpan?.floorId === 2
        && components.body.heightSpan?.elevation === 3
        && components.body.heightSpan?.height === 8
      );
    },
    timeoutMs,
  );
  await showPlacementInspector(page, "properties");
  await page.click("button[data-placement-action='remove-selected']", { timeout: timeoutMs });
  await waitForPageFunction(
    page,
    "placement viewer remove UI did not cancel the draft add",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      const patch = globalThis.ferrumPlacementViewerExportPatch?.();
      return Boolean(
        state?.instances?.length === 6
        && !state.instances.some((instance) => instance.instanceId === "rect_1")
        && patch?.operations?.length === 2
        && patch.operations[0]?.kind === "renameInstance"
        && patch.operations[1]?.kind === "addObjectDefinition"
        && patch.operations[1]?.id === "rect_template"
      );
    },
    timeoutMs,
  );
  const editReport = await page.evaluate(() => {
    const details = inspectorDetails();
    const patch = globalThis.ferrumPlacementViewerExportPatch?.();
    return {
      selectedInstanceId: globalThis.ferrumPlacementViewerState?.selectedInstanceId,
      instanceCount: globalThis.ferrumPlacementViewerState?.instances?.length,
      draftPatch: patch,
      migrationPreview: globalThis.ferrumPlacementViewerMigrationPreview,
      agentHandoff: globalThis.ferrumPlacementViewerAgentHandoff,
      details,
    };

    function inspectorDetails() {
      const rows = {};
      for (const term of document.querySelectorAll(".placement-details dt")) {
        rows[term.textContent ?? ""] = term.nextElementSibling?.textContent ?? "";
      }
      return rows;
    }
  });

  await page.evaluate(() => globalThis.ferrumPlacementViewerAddInstance("main", {
    id: "native_sprite", prefab: "object", x: 800, y: 500,
    props: { components: {
      visual: { kind: "sprite", asset: "turret", width: 32, height: 48, originY: 1, depthSort: "hd2d", tint: "#ff000080", layer: 2, sortOrder: 3 },
      collider: { type: "aabb", halfWidth: 8, halfHeight: 4 },
      body: { type: "kinematic", heightSpan: { floorId: 1, elevation: 0, height: 12 } },
      layer: "player",
    } },
  }));
  await page.fill("input[data-placement-component-field='visualWidth']", "40", { timeout: timeoutMs });
  await page.click("button[data-placement-action='apply-components']", { timeout: timeoutMs });
  await page.fill("input[data-placement-definition-id='true']", "native_template", { timeout: timeoutMs });
  await page.click("button[data-placement-action='create-object-definition']", { timeout: timeoutMs });
  await waitForPageFunction(page, "placement sprite edits lost runtime visual/body metadata", () => {
    const operations = globalThis.ferrumPlacementViewerExportPatch()?.operations;
    const components = operations?.find((op) => op.kind === "addObjectDefinition" && op.id === "native_template")?.definition.props.components;
    return components?.visual?.width === 40 && components.visual.originY === 1
      && components.visual.depthSort === "hd2d" && components.visual.layer === 2 && components.visual.sortOrder === 3
      && components.visual.tint === "#ff000080"
      && components.body?.type === "kinematic" && components.body.heightSpan?.height === 12;
  }, timeoutMs);
  const visualGeometry = await page.evaluate(() => {
    globalThis.ferrumPlacementViewerSelect("native_sprite");
    const state = globalThis.ferrumPlacementViewerUpdateTransform("native_sprite", { scale: 1.5, rotationRadians: Math.PI / 2 });
    const canvas = document.querySelector("canvas").getBoundingClientRect();
    const viewport = state.viewport;
    const screen = (x, y) => ({ x: (x - viewport.worldMinX) * viewport.zoom, y: (y - viewport.worldMinY) * viewport.zoom });
    // 40x48 bottom-origin sprite at (800,500), scaled 1.5 and rotated 90 degrees:
    // world rectangle is [800,872] x [470,530].
    const expected = screen(800, 470);
    const selection = document.querySelector(".placement-selection");
    const marker = [...document.querySelectorAll(".placement-draft-marker")].find((element) => element.textContent === "native_sprite draft");
    for (const element of [selection, marker]) {
      if (!element) throw new Error("Missing native sprite overlay");
      const rect = element.getBoundingClientRect();
      if (Math.abs(rect.x - canvas.x - expected.x) > 1 || Math.abs(rect.y - canvas.y - expected.y) > 1
        || Math.abs(rect.width - 72 * viewport.zoom) > 1 || Math.abs(rect.height - 60 * viewport.zoom) > 1) {
        throw new Error(`Pivot/rotation overlay mismatch: ${JSON.stringify(rect.toJSON())}`);
      }
    }
    const viewer = globalThis.__ferrumPlacementViewer;
    if (viewer.pickInstanceAtScreen(screen(850, 500))?.instanceId !== "native_sprite"
      || viewer.pickInstanceAtScreen(screen(770, 500))?.instanceId === "native_sprite") {
      throw new Error("Pivot/rotation picking does not match the visual");
    }
    return { pivot: true, rotation: true, scale: true, rotatedResize: true };
  });
  return { placementViewerSmoke: { target: cratePoint, movedTarget: movedCratePoint, ...report, editReport, nativeMetadataPreserved: true, visualGeometry, navigation, selection, transforms, flatLighting: await smokePlacementFlatLighting(page, timeoutMs) } };
}

async function assertPlacementGestureCancel(page, selector, point, timeoutMs) {
  await waitForPageFunction(page, "prior gesture did not finish", () =>
    globalThis.ferrumPlacementViewerHistory.transactionLabel === undefined, timeoutMs);
  const before = await page.evaluate(() => ({
    patch: JSON.stringify(globalThis.ferrumPlacementViewerExportPatch()),
    undoCount: globalThis.ferrumPlacementViewerHistory.undoCount,
  }));
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.evaluate(({ selector, point }) => {
    document.querySelector(selector).dispatchEvent(new PointerEvent("pointermove", {
      bubbles: true, pointerId: 1, buttons: 1, clientX: point.x + 30, clientY: point.y + 30,
    }));
    document.querySelector("canvas").dispatchEvent(new KeyboardEvent("keydown", {
      bubbles: true, key: "Escape", code: "Escape",
    }));
  }, { selector, point });
  await page.mouse.up();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const after = await page.evaluate(() => ({
    patch: JSON.stringify(globalThis.ferrumPlacementViewerExportPatch()),
    undoCount: globalThis.ferrumPlacementViewerHistory.undoCount,
    transaction: globalThis.ferrumPlacementViewerHistory.transactionLabel,
    dragging: globalThis.ferrumPlacementViewerInteraction.dragging,
  }));
  if (before.patch !== after.patch || before.undoCount !== after.undoCount || after.transaction || after.dragging) {
    throw new Error(`cancelled ${selector} must preserve patch/history: ${JSON.stringify({ before, after })}`);
  }
}

async function smokePlacementDocumentHistory(page, timeoutMs) {
  const point = await page.evaluate(() => {
    const state = globalThis.ferrumPlacementViewerState;
    const instance = state.instances.find(item => item.instanceId === "crate_left");
    const rect = document.querySelector("canvas").getBoundingClientRect();
    return {
      x: rect.left + (instance.transform.x - state.viewport.worldMinX) * state.viewport.zoom,
      y: rect.top + (instance.transform.y - state.viewport.worldMinY) * state.viewport.zoom,
      worldX: instance.transform.x,
    };
  });
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x + 48, point.y + 16, { steps: 6 });
  await page.mouse.up();
  await waitForPageFunction(page, "pointer gesture did not create one history entry", () => {
    const history = globalThis.ferrumPlacementViewerHistory;
    return history?.undoCount === 1 && history.transactionLabel === undefined;
  }, timeoutMs);
  const movedX = await page.evaluate(() => globalThis.ferrumPlacementViewerState.selected.transform.x);
  if (movedX === point.worldX) throw new Error("history smoke requires an actual drag edit");
  await page.keyboard.press("Control+z");
  await waitForPageFunction(page, "Undo did not clear the drag patch", () =>
    globalThis.ferrumPlacementViewerState.draftPatch === undefined
    && globalThis.ferrumPlacementViewerHistory.redoCount === 1, timeoutMs);
  await page.keyboard.press("Control+Shift+z");
  await waitForPageFunction(page, "Redo did not restore the drag", x =>
    globalThis.ferrumPlacementViewerState.selected?.transform.x === x, timeoutMs, movedX);

  // Cancel while a final pointer update is still queued. It must not reappear next frame.
  await page.mouse.move(point.x + 48, point.y + 16);
  await page.mouse.down();
  await page.evaluate(({ x, y }) => {
    const canvas = document.querySelector("canvas");
    canvas.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, buttons: 1, clientX: x + 90, clientY: y + 40 }));
    canvas.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, code: "Escape", key: "Escape" }));
  }, point);
  await page.mouse.up();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const cancelled = await page.evaluate(() => ({ x: globalThis.ferrumPlacementViewerState.selected?.transform.x, history: globalThis.ferrumPlacementViewerHistory }));
  if (cancelled.x !== movedX || cancelled.history.undoCount !== 1 || cancelled.history.transactionLabel !== undefined) {
    throw new Error(`Escape did not cancel the pending gesture: ${JSON.stringify(cancelled)}`);
  }
  await page.click("button[data-placement-action=undo]");
  await page.click("button[data-placement-action=redo]");
  await page.click("button[data-placement-action=undo]");
  await page.fill("input[data-placement-transform-field=x]", "700");
  await page.fill("input[data-placement-transform-field=x]", "710");
  await page.focus("canvas");
  const inputHistory = await page.evaluate(() => globalThis.ferrumPlacementViewerHistory);
  if (inputHistory.undoCount !== 1 || inputHistory.redoCount !== 0 || inputHistory.transactionLabel !== undefined) {
    throw new Error(`numeric input must commit one history entry: ${JSON.stringify(inputHistory)}`);
  }
  await page.keyboard.press("Control+z");
  await waitForPageFunction(page, "numeric input undo did not restore baseline", () =>
    globalThis.ferrumPlacementViewerState.draftPatch === undefined, timeoutMs);
}

async function smokePlacementViewerSave(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "placement viewer save smoke did not expose an opt-in save-enabled viewer",
    () => {
      const state = globalThis.ferrumPlacementViewerState;
      return Boolean(
        globalThis.__ferrumPlacementViewer
        && globalThis.ferrumPlacementViewerSaveEnabled === true
        && state?.instances?.length === 6
        && state.draftPatch === undefined
      );
    },
    timeoutMs,
  );

  await smokePlacementPrefabLibrarySave(page, timeoutMs);
  await smokePlacementPrefabChildrenSave(page, timeoutMs);
  const pointerSaveBoundary = await smokePlacementSavePointerBoundary(page, timeoutMs);
  await preparePlacementWorkspaceSave(page, timeoutMs);
  const suffix = Date.now().toString(36);
  const instanceId = `rect_save_smoke_${suffix}`;
  const spriteInstanceId = `sprite_save_smoke_${suffix}`;
  const prefabInstanceId = `prefab_save_smoke_${suffix}`;
  const definitionId = `definition_save_smoke_${suffix}`;
  const definitionInstanceId = `definition_instance_save_smoke_${suffix}`;
  const saveResult = await page.evaluate(async ({ id, spriteId, prefabId, objectDefinitionId, objectDefinitionInstanceId }) => {
    const addState = globalThis.ferrumPlacementViewerAddInstance?.("main", {
      id,
      prefab: "object",
      x: 736,
      y: 496,
      layer: 2,
      props: {
        components: {
          visual: {
            kind: "primitive",
            shape: "rect",
            width: 72,
            height: 28,
            color: "#46d9c8",
          },
          collider: {
            type: "circle",
            radius: 18,
            offsetX: 5,
            offsetY: -3,
            isTrigger: true,
          },
          layer: "pickup",
        },
      },
    });
    const addSpriteState = globalThis.ferrumPlacementViewerAddInstance?.("main", {
      id: spriteId,
      prefab: "object",
      x: 784,
      y: 512,
      props: {
        components: {
          visual: {
            kind: "sprite",
            asset: "turret",
            width: 34,
            height: 42,
            frame: { u0: 0.5, v0: 0, u1: 1, v1: 1 },
            originX: 0.5,
            originY: 0.5,
          },
          collider: {
            type: "aabb",
            halfWidth: 17,
            halfHeight: 21,
          },
          layer: "enemy",
        },
      },
    });
    const addPrefabState = globalThis.ferrumPlacementViewerAddInstance?.("main", {
      id: prefabId,
      prefab: "crate",
      x: 832,
      y: 544,
    });
    const addDefinitionState = globalThis.ferrumPlacementViewerAddObjectDefinition?.(objectDefinitionId, {
      props: {
        components: {
          visual: {
            kind: "primitive",
            shape: "circle",
            radius: 22,
            color: "#a78bfa",
          },
          collider: {
            type: "circle",
            radius: 22,
          },
          layer: "pickup",
        },
      },
    });
    const addDefinitionInstanceState = globalThis.ferrumPlacementViewerAddInstance?.("main", {
      id: objectDefinitionInstanceId,
      prefab: objectDefinitionId,
      x: 880,
      y: 560,
    });
    globalThis.__ferrumPlacementViewer.setLayerEditing({ hiddenLayers: [2], lockedLayers: [0] });
    globalThis.ferrumPlacementViewerSelect(objectDefinitionInstanceId);
    const beforeSavePatch = globalThis.ferrumPlacementViewerExportPatch?.();
    return {
      addSelectedInstanceId: addState?.selectedInstanceId,
      addSpriteSelectedInstanceId: addSpriteState?.selectedInstanceId,
      addPrefabSelectedInstanceId: addPrefabState?.selectedInstanceId,
      addDefinitionVisible:
        addDefinitionState?.objectDefinitions?.some((definition) => definition.id === objectDefinitionId),
      addDefinitionInstanceSelectedInstanceId: addDefinitionInstanceState?.selectedInstanceId,
      beforeSavePatch,
    };
  }, {
    id: instanceId,
    spriteId: spriteInstanceId,
    prefabId: prefabInstanceId,
    objectDefinitionId: definitionId,
    objectDefinitionInstanceId: definitionInstanceId,
  });
  await showPlacementDock(page, "scene");
  const saveLayer = page.locator('.placement-panel:not([hidden]) [data-render-layer="2"]');
  await saveLayer.locator('[data-layer-control=filter]').click();
  await saveLayer.locator('[data-layer-control=solo]').click();
  saveResult.saved = await page.evaluate(() => globalThis.ferrumPlacementViewerSaveDraft?.());
  const addOperation = saveResult.beforeSavePatch?.operations?.find((operation) =>
    operation.kind === "addInstance" && operation.instance?.id === instanceId
  );
  const addSpriteOperation = saveResult.beforeSavePatch?.operations?.find((operation) =>
    operation.kind === "addInstance" && operation.instance?.id === spriteInstanceId
  );
  const addPrefabOperation = saveResult.beforeSavePatch?.operations?.find((operation) =>
    operation.kind === "addInstance" && operation.instance?.id === prefabInstanceId
  );
  const addDefinitionOperation = saveResult.beforeSavePatch?.operations?.find((operation) =>
    operation.kind === "addObjectDefinition" && operation.id === definitionId
  );
  const addDefinitionInstanceOperation = saveResult.beforeSavePatch?.operations?.find((operation) =>
    operation.kind === "addInstance" && operation.instance?.id === definitionInstanceId
  );
  if (
    saveResult.addSelectedInstanceId !== instanceId
    || saveResult.addSpriteSelectedInstanceId !== spriteInstanceId
    || saveResult.addPrefabSelectedInstanceId !== prefabInstanceId
    || saveResult.addDefinitionVisible !== true
    || saveResult.addDefinitionInstanceSelectedInstanceId !== definitionInstanceId
    || saveResult.saved?.saved !== true
    || addOperation?.instance?.props?.components?.visual?.kind !== "primitive"
    || addSpriteOperation?.instance?.props?.components?.visual?.frame?.u0 !== 0.5
    || addPrefabOperation?.instance?.prefab !== "crate"
    || addDefinitionOperation?.definition?.props?.components?.visual?.kind !== "primitive"
    || addDefinitionInstanceOperation?.instance?.prefab !== definitionId
  ) {
    throw new Error(`placement viewer save smoke did not save expected add patches:\n${JSON.stringify(saveResult, null, 2)}`);
  }

  await page.waitForLoadState("networkidle", { timeout: timeoutMs }).catch(() => undefined);
  await waitForPageFunction(
    page,
    "placement viewer save smoke did not reload the persisted primitive instance",
    ({ id, spriteId, prefabId, objectDefinitionId, objectDefinitionInstanceId }) => {
      const state = globalThis.ferrumPlacementViewerState;
      const instance = state?.instances?.find((candidate) => candidate.instanceId === id);
      const sprite = state?.instances?.find((candidate) => candidate.instanceId === spriteId);
      const prefab = state?.instances?.find((candidate) => candidate.instanceId === prefabId);
      const objectDefinition = state?.objectDefinitions?.find((candidate) => candidate.id === objectDefinitionId);
      const objectDefinitionInstance = state?.instances?.find((candidate) =>
        candidate.instanceId === objectDefinitionInstanceId
      );
      return Boolean(
        globalThis.ferrumPlacementViewerSaveEnabled === true
        && state?.instances?.length === 10
        && state.draftPatch === undefined
        && instance?.visual?.kind === "primitive"
        && instance.visual.shape === "rect"
        && instance.visual.bounds.width === 72
        && instance.visual.bounds.height === 28
        && instance.collider?.type === "circle"
        && instance.collider.radius === 18
        && instance.collider.offsetX === 5
        && instance.collider.offsetY === -3
        && instance.collider.isTrigger === true
        && instance.componentLayer?.name === "pickup"
        && sprite?.visual?.kind === "sprite"
        && sprite.visual.texture.name === "turret"
        && sprite.visual.frame.u0 === 0.5
        && sprite.collider?.type === "aabb"
        && sprite.componentLayer?.name === "enemy"
        && prefab?.prefab === "crate"
        && prefab.visual?.kind === "sprite"
        && objectDefinition?.visual?.kind === "primitive"
        && objectDefinition.collider?.type === "circle"
        && objectDefinition.componentLayer?.name === "pickup"
        && objectDefinitionInstance?.prefab === objectDefinitionId
        && objectDefinitionInstance.visual?.kind === "primitive"
        && objectDefinitionInstance.collider?.type === "circle"
      );
    },
    timeoutMs,
    {
      id: instanceId,
      spriteId: spriteInstanceId,
      prefabId: prefabInstanceId,
      objectDefinitionId: definitionId,
      objectDefinitionInstanceId: definitionInstanceId,
    },
  );

  await assertPlacementWorkspaceSave(page, timeoutMs);
  const conflict = await smokePlacementSaveConflict(page, timeoutMs);
  const report = await page.evaluate(({ id, spriteId, prefabId, objectDefinitionId, objectDefinitionInstanceId }) => {
    const state = globalThis.ferrumPlacementViewerState;
    const instance = state?.instances?.find((candidate) => candidate.instanceId === id);
    const sprite = state?.instances?.find((candidate) => candidate.instanceId === spriteId);
    const prefab = state?.instances?.find((candidate) => candidate.instanceId === prefabId);
    const objectDefinition = state?.objectDefinitions?.find((candidate) => candidate.id === objectDefinitionId);
    const objectDefinitionInstance = state?.instances?.find((candidate) =>
      candidate.instanceId === objectDefinitionInstanceId
    );
    return {
      placementViewerSaveSmoke: {
        instanceId: id,
        spriteInstanceId: spriteId,
        prefabInstanceId: prefabId,
        definitionId: objectDefinitionId,
        definitionInstanceId: objectDefinitionInstanceId,
        instanceCount: state?.instances?.length ?? 0,
        draftPatch: state?.draftPatch,
        savedDocumentInstanceCount:
          globalThis.ferrumPlacementViewerSavedDocument?.sceneComposition?.fragments?.main?.instances?.length,
        visual: instance?.visual,
        collider: instance?.collider,
        componentLayer: instance?.componentLayer,
        spriteVisual: sprite?.visual,
        prefab: prefab?.prefab,
        objectDefinition,
        objectDefinitionInstancePrefab: objectDefinitionInstance?.prefab,
      },
    };
  }, {
    id: instanceId,
    spriteId: spriteInstanceId,
    prefabId: prefabInstanceId,
    objectDefinitionId: definitionId,
    objectDefinitionInstanceId: definitionInstanceId,
  });
  return { ...report, placementSavePointerBoundary: pointerSaveBoundary, placementSaveConflict: conflict };
}

/**
 * A prefab moved to a shared file is saved in that file, a scene links and unlinks such a file,
 * and a prefab another scene places from the file keeps its name and place. Starts on a clean
 * document and ends with the scene file as it was.
 */
/**
 * A prefab placed inside another: added and moved in the prefab strip, it shows on every object of
 * the outer prefab, is saved into the scene file and comes back the same when the saved scene opens.
 */
async function smokePlacementPrefabChildrenSave(page, timeoutMs) {
  const panel = ".placement-panel:not([hidden])";
  const strip = `${panel} [data-placement-prefab-panel]`;
  const readScene = async () => {
    const response = await page.request.get(new URL("placement.scene-authoring.json", page.url()).href, { headers: { "cache-control": "no-cache" } });
    return response.json();
  };
  const save = async () => {
    const result = await page.evaluate(() => globalThis.ferrumPlacementViewerSaveDraft());
    if (result?.saved !== true)
      throw new Error(`a scene with prefab children did not save: ${JSON.stringify({ result, error: await page.evaluate(() => globalThis.ferrumPlacementViewerLastSaveError) })}`);
  };
  const placed = () => page.evaluate(() => globalThis.ferrumPlacementViewerState.instances
    .filter((instance) => instance.instanceId.startsWith("crate_"))
    .map((instance) => `${instance.instanceId}@${Math.round(instance.transform.x)},${Math.round(instance.transform.y)}${instance.prefabChild ? "*" : ""}`)
    .join(" "));
  const editCrate = async () => {
    await page.evaluate(() => globalThis.ferrumPlacementViewerSelect("crate_left"));
    await showPlacementInspector(page, "properties");
    await page.click(`${panel} [data-placement-action=edit-selected-prefab]`);
    await waitForPageFunction(page, "Edit Prefab did not open the prefab for its children", (selector) => {
      const node = document.querySelector(selector);
      return node?.dataset.prefabState === "editing" && node.dataset.prefabId === "crate";
    }, timeoutMs, strip);
  };
  const original = await readScene();
  if (await page.evaluate(() => globalThis.ferrumPlacementViewerState.draftPatch !== undefined))
    throw new Error("prefab children smoke must start on a clean scene");
  const before = await placed();

  await editCrate();
  await page.fill(`${strip} input[data-placement-prefab-child-id]`, "flag");
  await page.selectOption(`${strip} select[data-placement-prefab-child-prefab]`, "turret");
  await page.click(`${strip} [data-placement-action=add-prefab-child]`);
  await waitForPageFunction(page, "Add Child did not place the child with every object of the prefab", () => {
    const ids = globalThis.ferrumPlacementViewerState.instances.map((instance) => instance.instanceId);
    return ids.includes("crate_left/flag") && ids.includes("crate_right/flag");
  }, timeoutMs);
  await page.fill(`${strip} [data-placement-prefab-child='flag'] input[data-placement-prefab-child-field=x]`, "12");
  await page.press(`${strip} [data-placement-prefab-child='flag'] input[data-placement-prefab-child-field=x]`, "Enter");
  await page.fill(`${strip} [data-placement-prefab-child='flag'] input[data-placement-prefab-child-field=y]`, "-20");
  await page.press(`${strip} [data-placement-prefab-child='flag'] input[data-placement-prefab-child-field=y]`, "Enter");
  await waitForPageFunction(page, "Moving the child did not move it on every object", () => {
    const at = (id) => globalThis.ferrumPlacementViewerState.instances.find((instance) => instance.instanceId === id)?.transform;
    const [left, flag] = [at("crate_left"), at("crate_left/flag")];
    return left && flag && Math.abs(flag.x - left.x - 12) < 1e-6 && Math.abs(flag.y - left.y + 20) < 1e-6;
  }, timeoutMs);
  const drafted = {
    placed: await placed(),
    rows: await page.evaluate((selector) => Array.from(document.querySelectorAll(`${selector} [data-placement-prefab-child]`), (row) => row.dataset.placementPrefabChild), strip),
    listed: await page.evaluate(() => document.querySelector(".placement-panel:not([hidden]) [data-instance-id='crate_left/flag']")?.closest(".placement-instance-row")?.dataset.prefabChild ?? null),
    kinds: await page.evaluate(() => globalThis.ferrumPlacementViewerExportPatch().operations.map((operation) => operation.kind).join(",")),
  };
  if (JSON.stringify(drafted.rows) !== "[\"flag\"]" || drafted.listed !== "true" || drafted.kinds !== "addObjectDefinitionChild")
    throw new Error(`A child added and moved in the prefab strip is one patch operation: ${JSON.stringify(drafted)}`);
  // An object placed now shows the child before it is saved; Select Objects Using It finds every
  // object of the prefab, and an object that holds it as a child counts as the one that placed it.
  await page.evaluate(() => globalThis.ferrumPlacementViewerAddInstance("main", { id: "crate_new", prefab: "crate", x: 40, y: 40 }));
  const added = await page.evaluate(() => ({
    listed: globalThis.ferrumPlacementViewerState.instances.filter((instance) => instance.instanceId.startsWith("crate_new"))
      .map((instance) => `${instance.instanceId}${instance.prefabChild ? `<${instance.prefabChild.instanceId}` : ""}`),
    row: document.querySelector(".placement-panel:not([hidden]) [data-instance-id='crate_new/flag']")?.closest(".placement-instance-row")?.dataset.prefabChild ?? null,
  }));
  if (JSON.stringify(added) !== JSON.stringify({ listed: ["crate_new", "crate_new/flag<crate_new"], row: "true" }))
    throw new Error(`An object placed before saving lists its prefab child: ${JSON.stringify(added)}`);
  await editCrate();
  await page.click(`${strip} [data-placement-action=select-prefab-users]`);
  const users = await page.evaluate(() => globalThis.ferrumPlacementViewerState.selectedInstanceIds.join(","));
  if (users !== "crate_left,crate_right,crate_new")
    throw new Error(`Select Objects Using It chooses every object of the prefab: ${users}`);
  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect());
  await page.click("button[data-placement-action=undo]");
  await waitForPageFunction(page, "Undo did not take the placed object away", () =>
    !globalThis.ferrumPlacementViewerState.instances.some((instance) => instance.instanceId.startsWith("crate_new")), timeoutMs);
  await editCrate();
  // Choosing the child chooses the object that placed it.
  await page.click(`${strip} [data-placement-action=finish-prefab-edit]`);
  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect("crate_left/flag"));
  const chosen = await page.evaluate(() => globalThis.ferrumPlacementViewerState.selectedInstanceIds.join(","));
  if (chosen !== "crate_left")
    throw new Error(`Choosing a prefab child chooses the object that placed it: ${chosen}`);

  await save();
  const saved = await readScene();
  const reopened = { placed: await placed(), dirty: await page.evaluate(() => globalThis.ferrumPlacementViewerState.draftPatch !== undefined) };
  if (
    JSON.stringify(saved.sceneComposition.prefabs.crate.children) !== JSON.stringify([{ id: "flag", prefab: "turret", x: 12, y: -20 }])
    || reopened.dirty || reopened.placed !== drafted.placed
  )
    throw new Error(`A saved prefab child is in the scene file and back the same after the save: ${JSON.stringify({ children: saved.sceneComposition.prefabs.crate.children, reopened, drafted: drafted.placed })}`);

  // Taken out again, the scene file ends as it started.
  await editCrate();
  await page.click(`${strip} [data-placement-prefab-child='flag'] [data-placement-action=remove-prefab-child]`);
  await waitForPageFunction(page, "Remove Child did not take the child off every object", () =>
    !globalThis.ferrumPlacementViewerState.instances.some((instance) => instance.prefabChild), timeoutMs);
  await page.click(`${strip} [data-placement-action=finish-prefab-edit]`);
  await save();
  const restored = await readScene();
  const canonical = (value) => JSON.stringify(value, (_key, item) =>
    item !== null && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0)))
      : item);
  if (canonical(restored) !== canonical(original) || await placed() !== before)
    throw new Error("The scene file must end as it started after its prefab child is taken out");
  await page.evaluate(() => globalThis.ferrumPlacementViewerSelect());
}

async function smokePlacementPrefabLibrarySave(page, timeoutMs) {
  const LIBRARY = "prefabs/smoke.prefab-library.json";
  const PREFAB = "shared_spare";
  const panel = ".placement-panel:not([hidden])";
  const readJson = async (path) => {
    const response = await page.request.get(new URL(path, page.url()).href, { headers: { "cache-control": "no-cache" } });
    return response.ok() ? response.json() : undefined;
  };
  const canonical = (value) => JSON.stringify(value, (_key, item) =>
    item !== null && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0)))
      : item);
  const disk = async () => ({ scene: await readJson("placement.scene-authoring.json"), library: await readJson(LIBRARY) });
  const save = async () => {
    const result = await page.evaluate(() => globalThis.ferrumPlacementViewerSaveDraft());
    if (result?.saved !== true)
      throw new Error(`a scene with a shared prefab file did not save: ${JSON.stringify({ result, error: await page.evaluate(() => globalThis.ferrumPlacementViewerLastSaveError) })}`);
  };
  const view = () => page.evaluate((id) => {
    const state = globalThis.ferrumPlacementViewerState;
    const node = document.querySelector(".placement-panel:not([hidden]) [data-placement-prefab-panel]");
    const status = node?.querySelector("[data-placement-prefab-status]");
    const definition = state.objectDefinitions.find((candidate) => candidate.id === id);
    return {
      dirty: state.draftPatch !== undefined,
      listed: state.prefabLibraries ?? null,
      definition: definition ? { library: definition.library ?? null, width: definition.visual?.width ?? null } : null,
      panelLibrary: node?.dataset.prefabLibrary ?? null,
      status: status && !status.hidden ? status.textContent : "",
      linked: Array.from(document.querySelectorAll("[data-placement-prefab-libraries] li"), (item) => item.dataset.placementPrefabLibrary),
      libraryStatus: Array.from(document.querySelectorAll("[data-placement-library-status]"), (item) => (item.hidden ? "" : item.textContent)).join(""),
    };
  }, PREFAB);
  const waitFor = (description, check) => waitForPageFunction(page, description, check, timeoutMs, { id: PREFAB, library: LIBRARY });
  const openPrefab = async () => {
    await showPlacementInspector(page, "placement");
    await page.click(`${panel} button[data-placement-add-kind='prefab']`, { timeout: timeoutMs });
    await page.click(`${panel} [data-placement-prefab-option='${PREFAB}']`, { timeout: timeoutMs });
    await page.click(`${panel} [data-placement-action=edit-prefab]`, { timeout: timeoutMs });
    await waitFor("Edit Prefab did not open the shared prefab", ({ id }) => {
      const node = document.querySelector(".placement-panel:not([hidden]) [data-placement-prefab-panel]");
      return node?.dataset.prefabState === "editing" && node.dataset.prefabId === id;
    });
  };
  const showLinkedFiles = async () => {
    await showPlacementInspector(page, "placement");
    await page.click(`${panel} button[data-placement-add-kind='prefab']`, { timeout: timeoutMs });
  };
  const original = (await disk()).scene;
  if (await page.evaluate(() => globalThis.ferrumPlacementViewerState.draftPatch !== undefined) || original?.sceneComposition?.prefabLibraries !== undefined)
    throw new Error("shared prefab file smoke must start on a clean scene without shared files");

  // A new prefab is moved to a shared file before its first save. It is made from an object placed
  // for it and removed again, so the scene ends up placing nothing from the file.
  await page.evaluate(() => {
    globalThis.ferrumPlacementViewerAddInstance("main", { id: "library_source", prefab: "crate", x: 40, y: 40 });
    globalThis.ferrumPlacementViewerSelect("library_source");
  });
  await showPlacementInspector(page, "properties");
  await page.fill(`${panel} input[data-placement-definition-id='true']`, PREFAB);
  await page.click(`${panel} [data-placement-action=create-object-definition]`);
  await waitFor("Create Prefab did not make the placed object use the new prefab", ({ id }) =>
    globalThis.ferrumPlacementViewerState.selected?.prefab === id);
  await page.evaluate(() => globalThis.ferrumPlacementViewerRemoveInstance("library_source"));
  await openPrefab();
  await page.fill(`${panel} input[data-placement-prefab-library-path]`, LIBRARY);
  await page.click(`${panel} [data-placement-action=move-prefab-to-library]`);
  await waitFor("Move to Shared File did not move the prefab", ({ library }) =>
    document.querySelector(".placement-panel:not([hidden]) [data-placement-prefab-panel]").dataset.prefabLibrary === library);
  const moved = { view: await view(), patch: await page.evaluate(() => globalThis.ferrumPlacementViewerExportPatch()) };
  const added = moved.patch.operations.find((operation) => operation.kind === "addObjectDefinition");
  if (
    moved.patch.version !== 6 || added?.id !== PREFAB || added.definition.library !== LIBRARY
    || moved.view.definition?.library !== LIBRARY || JSON.stringify(moved.view.listed) !== JSON.stringify([LIBRARY])
  )
    throw new Error(`A prefab moved to a shared file is drafted there: ${JSON.stringify(moved)}`);
  await page.click(`${panel} [data-placement-action=finish-prefab-edit]`);
  await save();
  const created = { ...await disk(), view: await view() };
  if (
    created.library?.format !== "ferrum2d.consumer.prefab-library" || created.library.version !== 1
    || Object.keys(created.library).length !== 3 || Object.keys(created.library.prefabs).join(",") !== PREFAB
    || created.library.prefabs[PREFAB].library !== undefined
    || JSON.stringify(created.scene.sceneComposition.prefabLibraries) !== JSON.stringify([LIBRARY])
    || created.scene.sceneComposition.prefabs[PREFAB] !== undefined
    || created.view.dirty || created.view.definition?.library !== LIBRARY || created.view.linked.join(",") !== LIBRARY
  )
    throw new Error(`The save writes the prefab to its shared file and the scene lists the file: ${JSON.stringify(created)}`);

  // Unlinking saves at once; the file stays for the scenes that still use it.
  await showLinkedFiles();
  await page.click(`${panel} [data-placement-action=unlink-prefab-library][data-library-path='${LIBRARY}']`);
  await waitFor("Unlink did not take the shared file off the scene", ({ id }) => {
    const state = globalThis.ferrumPlacementViewerState;
    return state.prefabLibraries === undefined && state.draftPatch === undefined
      && !state.objectDefinitions.some((definition) => definition.id === id);
  });
  const unlinked = await disk();
  if (canonical(unlinked.scene) !== canonical(original) || canonical(unlinked.library) !== canonical(created.library))
    throw new Error(`Unlinking returns the scene file and leaves the shared file: ${JSON.stringify(unlinked)}`);

  // Linking an existing file brings its prefabs into the scene, and saves at once too.
  // The grey path in the empty field is only an example: Link Shared File says what to type.
  await showLinkedFiles();
  await page.fill(`${panel} input[data-placement-link-library-path]`, "");
  await page.click(`${panel} [data-placement-action=link-prefab-library]`);
  await waitFor("Link Shared File with an empty field did not say what to type", () =>
    Array.from(document.querySelectorAll("[data-placement-library-status]")).some((item) => !item.hidden && item.textContent.includes("Move to Shared File")));
  expectedMissingResources.add(new URL("prefabs/missing.prefab-library.json", page.url()).href);
  await page.fill(`${panel} input[data-placement-link-library-path]`, "prefabs/missing.prefab-library.json");
  await page.click(`${panel} [data-placement-action=link-prefab-library]`);
  await waitFor("A missing shared file did not report why it cannot be linked", () =>
    Array.from(document.querySelectorAll("[data-placement-library-status]")).some((item) => !item.hidden
      && item.textContent.includes("missing.prefab-library.json") && item.textContent.includes("Move to Shared File")));
  if ((await view()).listed !== null || canonical((await disk()).scene) !== canonical(original))
    throw new Error("A shared file that cannot be read must not be linked");
  await showLinkedFiles();
  await page.fill(`${panel} input[data-placement-link-library-path]`, LIBRARY);
  await page.click(`${panel} [data-placement-action=link-prefab-library]`);
  await waitFor("Link Shared File did not bring the file's prefab into the scene", ({ id, library }) => {
    const state = globalThis.ferrumPlacementViewerState;
    return state.draftPatch === undefined && state.objectDefinitions.some((definition) => definition.id === id && definition.library === library);
  });
  const linked = await disk();
  if (canonical(linked.scene) !== canonical(created.scene) || canonical(linked.library) !== canonical(created.library))
    throw new Error(`Linking lists the file in the scene and leaves the file alone: ${JSON.stringify(linked)}`);

  // Another scene of the project places the prefab from the same file: its values may change
  // here, its name and place may not.
  const catalogRoute = "**/placement-scenes.json";
  const otherRoute = "**/other.scene-authoring.json";
  await page.route(catalogRoute, (route) => route.fulfill({ json: { version: 1, scenes: [
    { relativePath: "placement.scene-authoring.json", mode: "2d" }, { relativePath: "other.scene-authoring.json", mode: "2d" },
  ] } }));
  await page.route(otherRoute, (route) => route.fulfill({ json: {
    format: "ferrum2d.consumer.scene-authoring", version: 1,
    sceneComposition: { prefabLibraries: [LIBRARY], prefabs: {}, initialFragment: "main", fragments: { main: { instances: [{ id: "far_spare", prefab: PREFAB, x: 0, y: 0 }] } } },
  } }));
  await openPrefab();
  const kept = (await view()).definition;
  for (const attempt of ["rename-prefab", "move-prefab-to-scene", "remove-prefab"]) {
    await page.fill(`${panel} input[data-placement-prefab-rename-id]`, attempt === "rename-prefab" ? "renamed_spare" : PREFAB);
    await page.click(`${panel} [data-placement-action=${attempt}]`);
    await waitFor(`${attempt} on a prefab another scene uses did not say which scene uses it`, () => {
      const status = document.querySelector(".placement-panel:not([hidden]) [data-placement-prefab-status]");
      return !status.hidden && status.textContent.includes("other.scene-authoring.json");
    });
    const after = await view();
    if (after.dirty || canonical(after.definition) !== canonical(kept))
      throw new Error(`${attempt} must leave a prefab another scene uses as it is: ${JSON.stringify(after)}`);
    // Clear the report so the next attempt is seen to make its own.
    await page.evaluate(() => { document.querySelector(".placement-panel:not([hidden]) [data-placement-prefab-status]").hidden = true; });
  }
  await page.unroute(catalogRoute);
  await page.unroute(otherRoute);
  await page.fill(`${panel} [data-placement-component-field=visualWidth]`, "52");
  await page.click(`${panel} button[data-placement-action=apply-components]`);
  await waitFor("A value edit on a shared prefab was not drafted", () =>
    globalThis.ferrumPlacementViewerExportPatch()?.operations.some((operation) => operation.kind === "updateObjectDefinition"));
  // The handoff names the shared file, where the prefab is written.
  const handoff = await page.evaluate(() => {
    globalThis.ferrumPlacementViewerRefreshHandoff();
    return globalThis.ferrumPlacementViewerAgentHandoff.editingObjectDefinition?.sourcePath;
  });
  if (!handoff?.endsWith(`${LIBRARY}#/prefabs/${PREFAB}`))
    throw new Error(`A shared prefab is handed over by its place in the shared file: ${handoff}`);
  await save();
  const edited = await disk();
  if (
    edited.library.prefabs[PREFAB].props.components.visual.width !== 52
    || canonical(edited.scene) !== canonical(created.scene)
  )
    throw new Error(`A value edit on a shared prefab changes only the shared file: ${JSON.stringify(edited)}`);

  // Brought back into the scene and deleted, the prefab leaves the file; unlinking restores the scene.
  await openPrefab();
  await page.click(`${panel} [data-placement-action=move-prefab-to-scene]`);
  await waitFor("Bring into This Scene did not move the prefab back", ({ id }) =>
    globalThis.ferrumPlacementViewerState.objectDefinitions.some((definition) => definition.id === id && definition.library === undefined));
  await page.click(`${panel} [data-placement-action=remove-prefab]`);
  await waitFor("The prefab brought back was not deleted", ({ id }) =>
    !globalThis.ferrumPlacementViewerState.objectDefinitions.some((definition) => definition.id === id));
  await save();
  const emptied = await disk();
  if (Object.keys(emptied.library.prefabs).length !== 0 || canonical(emptied.scene) !== canonical(created.scene))
    throw new Error(`A prefab that left its shared file is gone from the file: ${JSON.stringify(emptied)}`);
  await showLinkedFiles();
  await page.click(`${panel} [data-placement-action=unlink-prefab-library][data-library-path='${LIBRARY}']`);
  await waitFor("The last unlink did not save", () => {
    const state = globalThis.ferrumPlacementViewerState;
    return state.prefabLibraries === undefined && state.draftPatch === undefined;
  });
  if (canonical((await disk()).scene) !== canonical(original))
    throw new Error("The scene file must end as it started");
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    const picker = document.querySelector(".placement-panel:not([hidden]) select[data-placement-add-prefab='true']");
    picker.value = "crate";
    picker.dispatchEvent(new Event("change", { bubbles: true }));
    globalThis.ferrumPlacementViewerSelect();
  });
  await showPlacementInspector(page, "properties");
}

async function smokePlacementSaveConflict(page, timeoutMs) {
  const source = await (await page.request.get(new URL("placement.scene-authoring.json", page.url()).href)).json();
  const external = { ...source, metadata: { ...source.metadata, smokeWriter: "external-agent" } };
  const externalSave = await page.request.post(new URL(PLACEMENT_SAVE_ENDPOINT, page.url()).href, {
    data: { document: external, expectedDocument: source },
  });
  if (!externalSave.ok()) throw new Error(`external fixture save failed: ${await externalSave.text()}`);
  await page.evaluate(() => globalThis.ferrumPlacementViewerUpdateTransform("crate_left", { x: 800 }));
  const before = await page.evaluate(() => JSON.stringify(globalThis.ferrumPlacementViewerExportPatch()));
  let releaseRequest;
  const requestGate = new Promise(resolve => { releaseRequest = resolve; });
  await page.route(`**${PLACEMENT_SAVE_ENDPOINT}`, async route => { await requestGate; await route.continue(); }, { times: 1 });
  expectedSaveConflictErrors++;
  const response = page.waitForResponse(response => response.url().endsWith(PLACEMENT_SAVE_ENDPOINT), { timeout: timeoutMs });
  const saving = page.evaluate(() => globalThis.ferrumPlacementViewerSaveDraft());
  await waitForPageFunction(page, "save did not block document UI", () => document.querySelector(".demo-shell")?.inert === true, timeoutMs);
  const repeated = await page.evaluate(() => globalThis.ferrumPlacementViewerSaveDraft());
  if (repeated !== undefined) throw new Error("duplicate save should be ignored while pending");
  releaseRequest();
  const result = await saving;
  const status = (await response).status();
  const state = await page.evaluate(() => ({
    patch: JSON.stringify(globalThis.ferrumPlacementViewerExportPatch()),
    error: globalThis.ferrumPlacementViewerLastSaveError,
    inert: document.querySelector(".demo-shell").inert,
    undoCount: globalThis.ferrumPlacementViewerHistory.undoCount,
  }));
  const persisted = await (await page.request.get(new URL("placement.scene-authoring.json", page.url()).href)).json();
  if (status !== 409 || result !== undefined || !state.error?.includes("changed on disk")
    || state.patch !== before || state.inert || state.undoCount !== 1
    || JSON.stringify(persisted) !== JSON.stringify(external)) {
    throw new Error(`save conflict must preserve disk and draft: ${JSON.stringify({ status, result, state, persisted })}`);
  }
  return { status, draftPreserved: true, externalDocumentPreserved: true, duplicateSaveBlocked: true };
}

async function smokePlacementViewerMassAuthoring(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "placement viewer mass authoring smoke did not load or render the 1000+ instance fixture",
    ({ minInstanceCount, minVisibleRenderCommandCount, maxDrawCalls }) => {
      const state = globalThis.ferrumPlacementViewerState;
      const frame = globalThis.ferrumPlacementViewerRuntimeFrame;
      return Boolean(
        state?.instances?.length >= minInstanceCount
        && frame?.entityCount >= minInstanceCount
        && frame.renderCommandCount >= minVisibleRenderCommandCount
        && frame.renderCommandCount <= frame.entityCount
        && frame.drawCalls >= 1
        && frame.drawCalls <= maxDrawCalls
      );
    },
    timeoutMs,
    {
      minInstanceCount: PLACEMENT_VIEWER_MASS_AUTHORING_MIN_INSTANCE_COUNT,
      minVisibleRenderCommandCount: PLACEMENT_VIEWER_MASS_AUTHORING_MIN_VISIBLE_RENDER_COMMAND_COUNT,
      maxDrawCalls: PLACEMENT_VIEWER_MASS_AUTHORING_MAX_DRAW_CALLS,
    },
  );
  const targetInstanceId = "mass_crate_0512";
  const actionReport = await page.evaluate(({ targetId }) => {
    const beforeSelect = performance.now();
    const selectedState = globalThis.ferrumPlacementViewerSelect?.(targetId);
    const selectMs = performance.now() - beforeSelect;
    const selected = selectedState?.instances?.find((instance) => instance.instanceId === targetId);
    if (selected === undefined) {
      throw new Error(`placement viewer mass authoring could not select ${targetId}.`);
    }
    const beforePatch = performance.now();
    const patchedState = globalThis.ferrumPlacementViewerUpdateTransform?.(targetId, {
      x: selected.transform.x + 16,
      y: selected.transform.y + 16,
    });
    const patchMs = performance.now() - beforePatch;
    const patch = globalThis.ferrumPlacementViewerExportPatch?.();
    return {
      selectedInstanceId: patchedState?.selectedInstanceId,
      instanceCount: patchedState?.instances?.length ?? 0,
      draftOperationCount: patch?.operations?.length ?? 0,
      draftMarkerCount: document.querySelectorAll(".placement-draft-marker").length,
      selectedButtonActive:
        document.querySelector(`button[data-instance-id='${targetId}']`)?.getAttribute("data-selected") === "true",
      handoffSelectedInstanceId: globalThis.ferrumPlacementViewerAgentHandoff?.selectedInstanceId,
      handoffDraftOperationCount:
        globalThis.ferrumPlacementViewerAgentHandoff?.draftPatch?.operations?.length ?? 0,
      selectMs,
      patchMs,
      frame: globalThis.ferrumPlacementViewerRuntimeFrame,
    };
  }, { targetId: targetInstanceId });
  if (
    actionReport.selectedInstanceId !== targetInstanceId
    || actionReport.instanceCount < PLACEMENT_VIEWER_MASS_AUTHORING_MIN_INSTANCE_COUNT
    || actionReport.draftOperationCount !== 1
    || actionReport.draftMarkerCount !== 1
    || actionReport.selectedButtonActive !== true
    || actionReport.handoffSelectedInstanceId !== targetInstanceId
    || actionReport.handoffDraftOperationCount !== 1
    || actionReport.selectMs > PLACEMENT_VIEWER_MASS_AUTHORING_MAX_SELECTION_MS
    || actionReport.patchMs > PLACEMENT_VIEWER_MASS_AUTHORING_MAX_PATCH_MS
  ) {
    throw new Error(`placement viewer mass authoring action mismatch:\n${JSON.stringify(actionReport, null, 2)}`);
  }

  return {
    placementViewerMassAuthoringSmoke: {
      targetInstanceId,
      minInstanceCount: PLACEMENT_VIEWER_MASS_AUTHORING_MIN_INSTANCE_COUNT,
      minVisibleRenderCommandCount: PLACEMENT_VIEWER_MASS_AUTHORING_MIN_VISIBLE_RENDER_COMMAND_COUNT,
      maxDrawCalls: PLACEMENT_VIEWER_MASS_AUTHORING_MAX_DRAW_CALLS,
      maxSelectionMs: PLACEMENT_VIEWER_MASS_AUTHORING_MAX_SELECTION_MS,
      maxPatchMs: PLACEMENT_VIEWER_MASS_AUTHORING_MAX_PATCH_MS,
      actionReport,
      navigation: await smokePlacementNavigationMass(page, timeoutMs),
      selection: await smokePlacementSelectionMass(page, timeoutMs),
    },
  };
}

function createPlacementViewerDesktopAssetSmokeDocument() {
  return {
    format: "ferrum2d.consumer.scene-authoring",
    version: 1,
    sceneComposition: {
      initialFragment: "main",
      prefabs: {
        object: {
          props: {},
        },
        "local-ship": {
          props: {
            components: {
              visual: {
                kind: "sprite",
                asset: PLACEMENT_VIEWER_DESKTOP_ASSET_ID,
                width: 48,
                height: 32,
              },
              collider: "none",
              layer: "player",
            },
          },
        },
      },
      fragments: {
        main: {
          instances: [
            {
              id: PLACEMENT_VIEWER_DESKTOP_ASSET_INSTANCE_ID,
              prefab: "local-ship",
              x: 760,
              y: 480,
            },
          ],
        },
      },
    },
    behaviorRecipes: {
      entities: {},
    },
  };
}

async function installPlacementViewerDesktopAssetSmokeBridge(page) {
  const projectPath = "/tmp/ferrum-studio-desktop-assets-smoke";
  const sceneDocumentPath = `${projectPath}/public/scene-authoring.json`;
  const handoffPath = `${projectPath}/.ferrum-placement-handoff.json`;
  const assetFolderPath = `${projectPath}/public/assets`;
  const assetFilePath = `${assetFolderPath}/local_ship.png`;
  const reloadAssetFolderPath = PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_FOLDER;
  const reloadAssetFilePath = `${reloadAssetFolderPath}/local_asteroid.png`;
  await page.addInitScript(
    ({
      assetFilePath,
      assetFolderPath,
      assetId,
      dataUrl,
      document,
      handoffPath,
      projectPath,
      reloadAssetFilePath,
      reloadAssetFolderPath,
      reloadAssetId,
      reloadDataUrl,
      sceneDocumentPath,
      sharedAssetFolderPath,
      sharedReloadAssetFolderPath,
      sharedAssetUrl,
    }) => {
      const initialAssetFolder = {
        assetFolderPath,
        exists: true,
        imageCount: 1,
        images: [
          {
            id: assetId,
            fileName: "local_ship.png",
            path: assetFilePath,
            runtimeUrl: dataUrl,
          },
        ],
        diagnostics: [],
      };
      const reloadAssetFolder = {
        assetFolderPath: reloadAssetFolderPath,
        exists: true,
        imageCount: 1,
        images: [
          {
            id: reloadAssetId,
            fileName: "local_asteroid.png",
            path: reloadAssetFilePath,
            runtimeUrl: reloadDataUrl,
          },
        ],
        diagnostics: [],
      };
      const assetFolderForPath = (path) => {
        if (path === sharedAssetFolderPath || path === sharedReloadAssetFolderPath) {
          return {
            ...initialAssetFolder,
            assetFolderPath: path,
            images: [{
              ...initialAssetFolder.images[0],
              path: `${path}/local_ship.png`,
              runtimeUrl: sharedAssetUrl,
              ...(globalThis.__ferrumDesktopAssetContentRevision ? { contentRevision: globalThis.__ferrumDesktopAssetContentRevision } : {}),
            }],
          };
        }
        return path === reloadAssetFolderPath ? reloadAssetFolder : initialAssetFolder;
      };
      const documentsByPath = new Map([[sceneDocumentPath, document]]);
      // The files "on disk", so a smoke can change one behind Studio's back.
      globalThis.__placementDesktopDocuments = documentsByPath;
      globalThis.__placementDesktopCommands = [];
      globalThis.__TAURI__ = {
        core: {
          async invoke(command, args) {
            globalThis.__placementDesktopCommands.push({ command, args: structuredClone(args) });
            if (command === "load_placement_tile_assets") {
              return { format: "ferrum2d.tile-import.project", version: 1, assets: [] };
            }
            if (command === "load_placement_pixel_assets") return { format: "ferrum2d.pixel.project", version: 1, catalogRevision: "", assets: [] };
            if (command === "load_placement_aseprite_assets") {
              return { format: "ferrum2d.aseprite.project", version: 1, assets: [] };
            }
            if (command === "load_placement_normal_assets") {
              return { format: "ferrum2d.sprite-normal.project", version: 1, registered: true, entries: [], textures: {} };
            }
            if (command === "load_placement_project_folder") {
              return {
                projectPath: args?.projectPath ?? projectPath,
                sceneDocumentPath,
                handoffPath,
                assetFolder: initialAssetFolder,
                document,
              };
            }
            if (command === "load_placement_scene_document") {
              const path = args?.sceneDocumentPath ?? sceneDocumentPath;
              if (path.includes("invalid.scene")) throw new Error("Invalid scene fixture");
              if (!documentsByPath.has(path)) documentsByPath.set(path, structuredClone(document));
              return {
                path,
                document: structuredClone(documentsByPath.get(path)),
              };
            }
            if (command === "inspect_placement_asset_folder") {
              if (args?.assetFolderPath === globalThis.__ferrumDesktopHeldInspectionPath) {
                globalThis.__ferrumDesktopInspectionHeld = true;
                await new Promise(resolve => { globalThis.__ferrumDesktopReleaseInspection = resolve; });
              }
              return assetFolderForPath(args?.assetFolderPath ?? assetFolderPath);
            }
            if (command === "save_placement_agent_handoff") {
              return {
                path: handoffPath,
                handoff: args?.handoff,
              };
            }
            if (command === "save_placement_scene_document") {
              const path = args?.sceneDocumentPath ?? sceneDocumentPath;
              if (JSON.stringify(args?.expectedDocument) !== JSON.stringify(documentsByPath.get(path))) {
                throw new Error("scene document changed on disk; reload before saving");
              }
              documentsByPath.set(path, structuredClone(args.document));
              return {
                path,
                document: args?.document ?? document,
              };
            }
            throw new Error(`unsupported desktop asset smoke command: ${command}`);
          },
        },
      };
    },
    {
      assetFilePath,
      assetFolderPath,
      assetId: PLACEMENT_VIEWER_DESKTOP_ASSET_ID,
      dataUrl: PLACEMENT_VIEWER_DESKTOP_ASSET_DATA_URL,
      document: createPlacementViewerDesktopAssetSmokeDocument(),
      handoffPath,
      projectPath,
      reloadAssetFilePath,
      reloadAssetFolderPath,
      reloadAssetId: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_ID,
      reloadDataUrl: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_DATA_URL,
      sceneDocumentPath,
      sharedAssetFolderPath: PLACEMENT_VIEWER_DESKTOP_SHARED_ASSET_FOLDER,
      sharedReloadAssetFolderPath: PLACEMENT_VIEWER_DESKTOP_SHARED_RELOAD_ASSET_FOLDER,
      sharedAssetUrl: PLACEMENT_VIEWER_DESKTOP_SHARED_ASSET_URL,
    },
  );
}

async function smokePlacementViewerDesktopAssets(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "placement viewer desktop asset smoke did not register the local texture in runtime",
    ({ assetId, dataUrl, height, instanceId, width }) => {
      const state = globalThis.ferrumPlacementViewerState;
      const frame = globalThis.ferrumPlacementViewerRuntimeFrame;
      const runtimeAssets = globalThis.ferrumPlacementViewerRuntimeAssets;
      const desktop = globalThis.ferrumPlacementViewerDesktop;
      const handoff = globalThis.ferrumPlacementViewerAgentHandoff;
      const instance = state?.instances?.find((candidate) => candidate.instanceId === instanceId);
      return Boolean(
        globalThis.__ferrumPlacementViewer
        && state?.instances?.length === 1
        && state.selectedInstanceId === instanceId
        && instance?.visual?.kind === "sprite"
        && instance.visual.texture?.name === assetId
        && frame?.entityCount >= 1
        && frame.renderCommandCount >= 1
        && frame.drawCalls >= 1
        && runtimeAssets?.textures?.[assetId] === dataUrl
        && runtimeAssets.textureIds?.[assetId] > 0
        && desktop?.assetFolderRuntimeStatus === "ready"
        && desktop.assetFolderRuntimeTextureCount === 1
        && handoff?.assetFolder?.status === "ready"
        && handoff.assetFolder.images?.[0]?.id === assetId
        && handoff.assetFolder.images[0].runtimeUrl === dataUrl
        && handoff.assetFolder.images[0].width === width
        && handoff.assetFolder.images[0].height === height
      );
    },
    timeoutMs,
    {
      assetId: PLACEMENT_VIEWER_DESKTOP_ASSET_ID,
      dataUrl: PLACEMENT_VIEWER_DESKTOP_ASSET_DATA_URL,
      width: PLACEMENT_VIEWER_DESKTOP_ASSET_WIDTH,
      height: PLACEMENT_VIEWER_DESKTOP_ASSET_HEIGHT,
      instanceId: PLACEMENT_VIEWER_DESKTOP_ASSET_INSTANCE_ID,
    },
  );

  await page.evaluate((assetFolderPath) => {
    const openAssetFolder = globalThis.ferrumPlacementViewerOpenAssetFolder;
    if (typeof openAssetFolder !== "function") {
      throw new Error("placement viewer desktop asset smoke requires the open asset folder hook.");
    }
    return openAssetFolder(assetFolderPath);
  }, PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_FOLDER);
  await waitForPageFunction(
    page,
    "placement viewer desktop asset smoke did not reload runtime textures after asset folder switch",
    ({ assetId, dataUrl, height, oldAssetId, width }) => {
      const runtimeAssets = globalThis.ferrumPlacementViewerRuntimeAssets;
      const desktop = globalThis.ferrumPlacementViewerDesktop;
      const handoff = globalThis.ferrumPlacementViewerAgentHandoff;
      const option = document.querySelector(`select[data-placement-add-sprite='true'] option[value='${assetId}']`);
      return Boolean(
        desktop?.assetFolderRuntimeStatus === "ready"
        && desktop.assetFolderRuntimeTextureCount === 1
        && runtimeAssets?.textures?.[assetId] === dataUrl
        && runtimeAssets.textures?.[oldAssetId] === undefined
        && runtimeAssets.textureIds?.[assetId] > 0
        && handoff?.assetFolder?.status === "ready"
        && handoff.assetFolder.images?.[0]?.id === assetId
        && handoff.assetFolder.images[0].runtimeUrl === dataUrl
        && handoff.assetFolder.images[0].width === width
        && handoff.assetFolder.images[0].height === height
        && option
      );
    },
    timeoutMs,
    {
      assetId: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_ID,
      dataUrl: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_DATA_URL,
      width: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_WIDTH,
      height: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_HEIGHT,
      oldAssetId: PLACEMENT_VIEWER_DESKTOP_ASSET_ID,
    },
  );

  await showPlacementInspector(page, "placement");
  await page.click("button[data-placement-add-kind='sprite']", { timeout: timeoutMs });
  await page.selectOption("select[data-placement-add-sprite='true']", PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_ID, {
    timeout: timeoutMs,
  });
  await page.click("button[data-placement-action='add-sprite']", { timeout: timeoutMs });
  const addPoint = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("placement viewer desktop asset add smoke could not locate a canvas.");
    }
    canvas.scrollIntoView({ block: "center", inline: "center" });
    const rect = canvas.getBoundingClientRect();
    return {
      x: rect.left + rect.width * 0.58,
      y: rect.top + rect.height * 0.52,
    };
  });
  await page.mouse.move(addPoint.x, addPoint.y, { steps: 6 });
  await waitForPageFunction(
    page,
    "placement viewer desktop asset pending sprite preview did not use the local texture",
    ({ assetId, dataUrl, draftHeight, draftWidth }) => {
      const interaction = globalThis.ferrumPlacementViewerInteraction;
      const marker = document.querySelector(`.placement-pending-add-marker[data-placement-asset-id='${assetId}']`);
      return Boolean(
        interaction?.pendingAdd === "add-sprite"
        && interaction.pendingAddPreview?.assetId === assetId
        && interaction.pendingAddPreview.thumbnailUrl === dataUrl
        && interaction.pendingAddPreview.width === draftWidth
        && interaction.pendingAddPreview.height === draftHeight
        && marker?.getAttribute("data-placement-preview-width") === String(draftWidth)
        && marker.getAttribute("data-placement-preview-height") === String(draftHeight)
        && marker.style.backgroundImage.includes(dataUrl)
      );
    },
    timeoutMs,
    {
      assetId: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_ID,
      dataUrl: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_DATA_URL,
      draftWidth: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_WIDTH,
      draftHeight: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_HEIGHT,
    },
  );
  await page.mouse.click(addPoint.x, addPoint.y);
  await waitForPageFunction(
    page,
    "placement viewer desktop asset draft add did not keep the local sprite asset",
    ({ assetId, dataUrl, draftHeight, draftWidth }) => {
      const state = globalThis.ferrumPlacementViewerState;
      const handoff = globalThis.ferrumPlacementViewerAgentHandoff;
      const runtimeAssets = globalThis.ferrumPlacementViewerRuntimeAssets;
      const operation = state?.draftPatch?.operations?.find((candidate) =>
        candidate.kind === "addInstance"
        && candidate.instance?.props?.components?.visual?.kind === "sprite"
        && candidate.instance.props.components.visual.asset === assetId
      );
      const addedId = operation?.instance?.id;
      const added = state?.instances?.find((candidate) => candidate.instanceId === addedId);
      const marker = document.querySelector(`.placement-draft-marker[data-placement-asset-id='${assetId}']`);
      const handoffOperation = handoff?.draftPatch?.operations?.find((candidate) =>
        candidate.kind === "addInstance"
        && candidate.instance?.id === addedId
      );
      return Boolean(
        addedId
        && state?.instances?.length === 2
        && state.selectedInstanceId === addedId
        && added?.visual?.kind === "sprite"
        && added.visual.texture?.name === assetId
        && added.visual.bounds.width === draftWidth
        && added.visual.bounds.height === draftHeight
        && operation.instance.props.components.visual.width === draftWidth
        && operation.instance.props.components.visual.height === draftHeight
        && operation.instance.props.components.collider.halfWidth === draftWidth * 0.5
        && operation.instance.props.components.collider.halfHeight === draftHeight * 0.5
        && runtimeAssets?.textureIds?.[assetId] > 0
        && marker?.style.backgroundImage.includes(dataUrl)
        && handoffOperation?.instance?.props?.components?.visual?.asset === assetId
        && handoff?.assetFolder?.images?.[0]?.runtimeUrl === dataUrl
        && handoff.assetFolder.images[0].width === draftWidth
        && handoff.assetFolder.images[0].height === draftHeight
      );
    },
    timeoutMs,
    {
      assetId: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_ID,
      dataUrl: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_DATA_URL,
      draftWidth: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_WIDTH,
      draftHeight: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_HEIGHT,
    },
  );

  const report = await page.evaluate(({ assetId, dataUrl, initialAssetId, instanceId, reloadAssetFolderPath }) => {
    const canvas = document.querySelector("canvas");
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("placement viewer desktop asset smoke could not locate a canvas.");
    }
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true });
    if (!gl) {
      throw new Error("placement viewer desktop asset smoke requires a WebGL2 context.");
    }
    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    const firstRed = pixels[0];
    const firstGreen = pixels[1];
    const firstBlue = pixels[2];
    const firstAlpha = pixels[3];
    let nonTransparentPixelCount = 0;
    let differentFromFirstPixelCount = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const alpha = pixels[index + 3];
      if (alpha > 0) {
        nonTransparentPixelCount += 1;
      }
      if (red !== firstRed || green !== firstGreen || blue !== firstBlue || alpha !== firstAlpha) {
        differentFromFirstPixelCount += 1;
      }
    }
    const state = globalThis.ferrumPlacementViewerState;
    const initialInstance = state?.instances?.find((candidate) => candidate.instanceId === instanceId);
    const addOperation = state?.draftPatch?.operations?.find((candidate) =>
      candidate.kind === "addInstance"
      && candidate.instance?.props?.components?.visual?.asset === assetId
    );
    const addedInstance = state?.instances?.find((candidate) => candidate.instanceId === addOperation?.instance?.id);
    return {
      assetId,
      selectedInstanceId: state?.selectedInstanceId,
      initialVisual: initialInstance?.visual,
      addedInstanceId: addedInstance?.instanceId,
      addedVisual: addedInstance?.visual,
      draftPatch: state?.draftPatch,
      frame: globalThis.ferrumPlacementViewerRuntimeFrame,
      runtimeAssets: globalThis.ferrumPlacementViewerRuntimeAssets,
      desktopState: globalThis.ferrumPlacementViewerDesktop,
      handoffAssetFolder: globalThis.ferrumPlacementViewerAgentHandoff?.assetFolder,
      handoffDraftPatch: globalThis.ferrumPlacementViewerAgentHandoff?.draftPatch,
      initialAssetId,
      expectedRuntimeUrl: dataUrl,
      reloadAssetFolderPath,
      pixels: {
        width,
        height,
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
        contextLost: gl.isContextLost(),
        nonTransparentPixelCount,
        differentFromFirstPixelCount,
      },
    };
  }, {
    assetId: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_ID,
    dataUrl: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_DATA_URL,
    initialAssetId: PLACEMENT_VIEWER_DESKTOP_ASSET_ID,
    instanceId: PLACEMENT_VIEWER_DESKTOP_ASSET_INSTANCE_ID,
    reloadAssetFolderPath: PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_FOLDER,
  });
  if (report.pixels.differentFromFirstPixelCount <= 0 || report.pixels.nonTransparentPixelCount <= 0) {
    throw new Error(`placement viewer desktop asset canvas readback was blank: ${JSON.stringify(report.pixels)}`);
  }

  return {
    placementViewerDesktopAssetSmoke: {
      ...report,
      sameNameReload: await smokePlacementViewerDesktopSameNameAssets(page, timeoutMs),
      workspace: await smokePlacementDesktopWorkspace(page, timeoutMs),
      externalChange: await smokePlacementDesktopExternalChange(page, timeoutMs),
    },
  };
}

/**
 * A scene file changed outside Studio, as an AI agent would: a clean document is read again by
 * itself, one with unsaved edits or a typed value asks first, an unchanged file is left alone, a
 * file that cannot be shown leaves the open document working, and a background tab is read when
 * it is shown.
 */
async function smokePlacementDesktopExternalChange(page, timeoutMs) {
  for (let step = 0; step < 64; step++) {
    if (await page.evaluate(() => globalThis.ferrumPlacementViewerHistory.undoCount === 0)) break;
    await page.click("button[data-placement-action=undo]");
  }
  const read = () => page.evaluate(() => {
    const state = globalThis.ferrumPlacementViewerState;
    const notice = document.querySelector("[data-placement-workspace-notice]");
    return {
      draft: state.draftPatch !== undefined,
      positions: Object.fromEntries(state.instances.map((instance) => [instance.instanceId, instance.transform.x])),
      selected: state.selectedInstanceIds,
      locked: state.lockedInstanceIds,
      notice: notice.hidden
        ? null
        : { kind: notice.dataset.kind, actions: Array.from(notice.querySelectorAll("button"), (button) => button.dataset.placementNoticeAction) },
    };
  });
  // Moves the first authored object in the file on disk and returns its id and new x.
  const changeOnDisk = (file) => page.evaluate((file) => {
    const path = file ?? globalThis.ferrumPlacementViewerDesktop.sceneDocumentPath;
    const next = structuredClone(globalThis.__placementDesktopDocuments.get(path));
    const composition = next.sceneComposition;
    const instance = composition.fragments[composition.initialFragment ?? Object.keys(composition.fragments)[0]].instances
      .find((candidate) => candidate.id !== undefined);
    instance.x = (instance.x ?? 0) + 48;
    globalThis.__placementDesktopDocuments.set(path, next);
    return { id: instance.id, x: instance.x };
  }, file);
  const check = () => page.evaluate(() => globalThis.ferrumPlacementViewerCheckDisk());
  const clickNotice = (action) => page.click(`[data-placement-workspace-notice] button[data-placement-notice-action=${action}]`);
  const waitFor = (description, expected) => waitForPageFunction(page, description, ({ id, x, draft, notice }) => {
    const state = globalThis.ferrumPlacementViewerState;
    const node = document.querySelector("[data-placement-workspace-notice]");
    return state.instances.find((instance) => instance.instanceId === id)?.transform.x === x
      && (state.draftPatch !== undefined) === draft
      && (notice === null ? node.hidden : !node.hidden && node.dataset.kind === notice);
  }, timeoutMs, expected);

  const before = await read();
  if (before.draft) throw new Error(`external change smoke must start on a clean document: ${JSON.stringify(before)}`);
  // The desktop host reads keys back in its own order; the same scene in another key order is unchanged.
  await page.evaluate(() => {
    const path = globalThis.ferrumPlacementViewerDesktop.sceneDocumentPath;
    const reorder = (value) => Array.isArray(value)
      ? value.map(reorder)
      : value && typeof value === "object"
        ? Object.fromEntries(Object.entries(value).reverse().map(([key, item]) => [key, reorder(item)]))
        : value;
    globalThis.__placementDesktopDocuments.set(path, reorder(globalThis.__placementDesktopDocuments.get(path)));
  });
  const loads = () => page.evaluate(() => globalThis.__placementDesktopCommands.filter((entry) => entry.command === "load_placement_scene_document").length);
  const loadsBefore = await loads();
  await check();
  const unchanged = await read();
  if (
    unchanged.notice !== null || JSON.stringify(unchanged.positions) !== JSON.stringify(before.positions)
    || await loads() <= loadsBefore
  )
    throw new Error(`An unchanged scene file must be looked at and left alone: ${JSON.stringify(unchanged)}`);

  const first = await changeOnDisk();
  await page.evaluate((id) => globalThis.ferrumPlacementViewerSelect(id), first.id);
  await check();
  await waitFor("A clean document did not read its changed file again", { ...first, draft: false, notice: "info" });
  const reloaded = await read();
  if (JSON.stringify(reloaded.selected) !== JSON.stringify([first.id]) || JSON.stringify(reloaded.locked) !== JSON.stringify(before.locked))
    throw new Error(`Reading a file again keeps the selection and locks that still exist: ${JSON.stringify({ before, reloaded })}`);
  await clickNotice("dismiss");

  // Unsaved edits are not thrown away without asking. An earlier step may have left the object locked.
  await page.evaluate((id) => {
    if (globalThis.ferrumPlacementViewerState.lockedInstanceIds.includes(id))
      document.querySelector(`.placement-panel:not([hidden]) button[data-placement-lock-instance="${id}"]`).click();
  }, first.id);
  await waitForPageFunction(page, "The object under test did not unlock", (id) =>
    !globalThis.ferrumPlacementViewerState.lockedInstanceIds.includes(id), timeoutMs, first.id);
  await page.evaluate(() => globalThis.ferrumPlacementViewerNudgeSelected({ x: 8 }));
  const mine = first.x + 8;
  const second = await changeOnDisk();
  await check();
  await waitFor("A document with unsaved edits must ask before reading its file again", { id: first.id, x: mine, draft: true, notice: "warning" });
  const asked = await read();
  if (JSON.stringify(asked.notice.actions) !== JSON.stringify(["reload", "later"]))
    throw new Error(`An external change over unsaved edits offers Read Again and Later: ${JSON.stringify(asked)}`);
  await clickNotice("later");
  await check();
  await waitFor("Later must not ask again about the same change", { id: first.id, x: mine, draft: true, notice: null });

  const third = await changeOnDisk();
  await check();
  await waitFor("A newer external change must ask again", { id: first.id, x: mine, draft: true, notice: "warning" });
  await clickNotice("reload");
  await waitFor("Read Again did not replace the unsaved edits with the file", { ...third, draft: false, notice: "info" });
  await clickNotice("dismiss");

  // A value typed into Properties but not applied is unsaved work too.
  const widthField = ".placement-panel:not([hidden]) [data-placement-component-field=visualWidth]";
  await page.fill(widthField, "77");
  const fourth = await changeOnDisk();
  await check();
  await waitFor("A typed but unapplied value must ask before its document is read again", { ...third, draft: false, notice: "warning" });
  if (await page.inputValue(widthField) !== "77") throw new Error("Asking about an external change must keep the typed value");
  await clickNotice("reload");
  await waitFor("Read Again did not replace the typed value with the file", { ...fourth, draft: false, notice: "info" });
  await clickNotice("dismiss");

  // A file Studio cannot show leaves the open document as it was, and still editable.
  const valid = await page.evaluate(() => {
    const path = globalThis.ferrumPlacementViewerDesktop.sceneDocumentPath;
    const saved = globalThis.__placementDesktopDocuments.get(path);
    const next = structuredClone(saved);
    let renamed = false;
    const visit = (value) => {
      if (renamed || value === null || typeof value !== "object") return;
      for (const [key, item] of Object.entries(value)) {
        if ((key === "texture" || key === "asset") && typeof item === "string") { value[key] = "image_studio_never_loaded"; renamed = true; return; }
        visit(item);
      }
    };
    visit(next.sceneComposition);
    if (!renamed) throw new Error(`external change smoke needs a texture in its scene: ${JSON.stringify(saved.sceneComposition).slice(0, 600)}`);
    globalThis.__placementDesktopDocuments.set(path, next);
    return saved;
  });
  await check();
  await waitFor("A file that cannot be shown must leave the open document in place", { ...fourth, draft: false, notice: "warning" });
  const refused = await page.evaluate(() => ({
    actions: Array.from(document.querySelectorAll("[data-placement-workspace-notice] button"), (button) => button.dataset.placementNoticeAction),
    panels: document.querySelectorAll(".placement-panel:not([hidden])").length,
    text: document.querySelector("[data-placement-workspace-notice]").textContent,
    saved: JSON.stringify(globalThis.ferrumPlacementViewerSavedDocument),
  }));
  if (JSON.stringify(refused.actions) !== JSON.stringify(["dismiss"]) || refused.panels !== 1 || refused.saved !== JSON.stringify(valid))
    throw new Error(`A refused external change keeps the open document and its Properties panel: ${JSON.stringify({ ...refused, saved: refused.saved === JSON.stringify(valid) })}`);
  await clickNotice("dismiss");
  await page.evaluate(() => globalThis.ferrumPlacementViewerNudgeSelected({ x: 8 }));
  await waitFor("The open document must stay editable after a refused external change", { id: fourth.id, x: fourth.x + 8, draft: true, notice: null });
  await page.click("button[data-placement-action=undo]");
  await check();
  await waitFor("The same unopenable file must not be reported twice", { ...fourth, draft: false, notice: null });
  await page.evaluate((saved) => {
    globalThis.__placementDesktopDocuments.set(globalThis.ferrumPlacementViewerDesktop.sceneDocumentPath, saved);
  }, valid);
  const fifth = await changeOnDisk();
  await check();
  await waitFor("A repaired file must be read again", { ...fifth, draft: false, notice: "info" });
  await clickNotice("dismiss");

  // A background tab is left alone until it is shown.
  const tabsState = await page.evaluate(() => ({
    active: globalThis.ferrumPlacementWorkspaceActiveDocument,
    other: globalThis.ferrumPlacementWorkspaceDocuments.find((entry) => entry.key !== globalThis.ferrumPlacementWorkspaceActiveDocument && !entry.dirty)?.key,
  }));
  if (tabsState.other === undefined) throw new Error("external change smoke needs a second clean document");
  const background = await changeOnDisk(tabsState.other);
  await check();
  await waitFor("A background document's file must not touch the document on screen", { ...fifth, draft: false, notice: null });
  await page.click(`button[data-placement-document-key="${tabsState.other}"]`);
  await waitFor("A background document must read its changed file when shown", { ...background, draft: false, notice: "info" });
  await page.click(`button[data-placement-document-key="${tabsState.active}"]`);
  await waitFor("Choosing another tab must clear the notice about the last one", { ...fifth, draft: false, notice: null });
  return { first, second, third, fourth, fifth, background };
}

async function smokePlacementViewerDesktopSameNameAssets(page, timeoutMs) {
  const originalImage = Buffer.from(PLACEMENT_VIEWER_DESKTOP_ASSET_DATA_URL.split(",")[1], "base64");
  const replacementImage = Buffer.from(PLACEMENT_VIEWER_DESKTOP_RELOAD_ASSET_DATA_URL.split(",")[1], "base64");
  let image = originalImage;
  let uploadGate;
  let fetchCount = 0;
  let totalFetchCount = 0;
  await page.route(`**${PLACEMENT_VIEWER_DESKTOP_SHARED_ASSET_URL}*`, async (route) => {
    if (route.request().resourceType() === "fetch") totalFetchCount++;
    const responseImage = image;
    if (uploadGate !== undefined && route.request().resourceType() === "fetch" && ++fetchCount === 2) {
      // First fetch reads metadata; hold the following runtime upload until another inspection completes.
      const gate = uploadGate;
      await page.evaluate(() => { globalThis.__ferrumDesktopAssetUploadHeld = true; });
      await gate;
    }
    await route.fulfill({
      body: responseImage,
      contentType: "image/png",
      headers: { "Cache-Control": "no-store" },
    });
  });

  // Keep the inspection's result in the page and poll for it. Awaiting the returned promise through
  // page.evaluate can fail with "Promise was collected" when the page collects garbage mid-inspection.
  let inspectionCount = 0;
  const inspectFolder = async (path) => {
    const key = `inspection${++inspectionCount}`;
    await page.evaluate(({ assetFolderPath, key }) => {
      const results = (globalThis.__ferrumDesktopSameNameInspections ??= {});
      globalThis.ferrumPlacementViewerOpenAssetFolder(assetFolderPath).then(
        (value) => { results[key] = { value: value ?? null }; },
        (error) => { results[key] = { error: String(error?.message ?? error) }; },
      );
    }, { assetFolderPath: path, key });
    await waitForPageFunction(page, `desktop asset folder inspection of ${path} did not finish`,
      (key) => globalThis.__ferrumDesktopSameNameInspections?.[key] !== undefined, timeoutMs, key);
    const result = await page.evaluate((key) => {
      const settled = globalThis.__ferrumDesktopSameNameInspections[key];
      delete globalThis.__ferrumDesktopSameNameInspections[key];
      return settled;
    }, key);
    if (result.error !== undefined) throw new Error(`desktop asset folder inspection of ${path} failed: ${result.error}`);
    return result.value;
  };
  const readyPixelHash = async (path, width, height) => {
    await waitForPageFunction(
      page,
      "desktop asset reload did not become ready for a same-name image at an unchanged URL",
      ({ assetId, height, path, runtimeUrl, width }) => {
        const desktop = globalThis.ferrumPlacementViewerDesktop;
        const assets = globalThis.ferrumPlacementViewerRuntimeAssets;
        const folder = globalThis.ferrumPlacementViewerAgentHandoff?.assetFolder;
        const revision = desktop?.assetFolderImages?.[0]?.contentRevision;
        const expectedUrl = new URL(runtimeUrl, location.href);
        if (revision) expectedUrl.searchParams.set("revision", revision);
        return desktop?.assetFolderPath === path
          && desktop.assetFolderRuntimeStatus === "ready"
          && assets?.textures?.[assetId] === (revision ? expectedUrl.href : runtimeUrl)
          && folder?.images?.[0]?.width === width
          && folder.images[0].height === height;
      },
      timeoutMs,
      { path, width, height, assetId: PLACEMENT_VIEWER_DESKTOP_ASSET_ID, runtimeUrl: PLACEMENT_VIEWER_DESKTOP_SHARED_ASSET_URL },
    );
    // Wait for the newly uploaded texture to reach a rendered frame before reading pixels.
    await page.evaluate(() => new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame))));
    return await page.evaluate(placementViewerCanvasFingerprint);
  };
  const openFolder = async (path, width, height) => {
    await inspectFolder(path);
    return await readyPixelHash(path, width, height);
  };

  const original = await openFolder(PLACEMENT_VIEWER_DESKTOP_SHARED_ASSET_FOLDER, 32, 32);
  image = replacementImage;
  const switched = await openFolder(PLACEMENT_VIEWER_DESKTOP_SHARED_RELOAD_ASSET_FOLDER, 16, 16);
  if (switched === original) {
    throw new Error("switching folders with the same asset id/URL kept the previous rendered texture");
  }
  image = originalImage;
  const reinspected = await openFolder(PLACEMENT_VIEWER_DESKTOP_SHARED_RELOAD_ASSET_FOLDER, 32, 32);
  if (reinspected !== original) {
    throw new Error("reinspecting the same folder did not render the updated image bytes");
  }

  let releaseUpload;
  uploadGate = new Promise((resolveUpload) => { releaseUpload = resolveUpload; });
  image = replacementImage;
  try {
    await inspectFolder(PLACEMENT_VIEWER_DESKTOP_SHARED_ASSET_FOLDER);
    await waitForPageFunction(page, "desktop asset race fixture did not hold an older texture upload",
      () => globalThis.__ferrumDesktopAssetUploadHeld === true, timeoutMs);
    image = originalImage;
    await inspectFolder(PLACEMENT_VIEWER_DESKTOP_SHARED_RELOAD_ASSET_FOLDER);
  } finally {
    uploadGate = undefined;
    releaseUpload();
  }
  const latest = await readyPixelHash(PLACEMENT_VIEWER_DESKTOP_SHARED_RELOAD_ASSET_FOLDER, 32, 32);
  if (latest !== original) {
    throw new Error("a delayed older upload replaced the latest folder's rendered texture");
  }
  await page.evaluate(() => { globalThis.__ferrumDesktopAssetContentRevision = "0000000000000001"; });
  await openFolder(PLACEMENT_VIEWER_DESKTOP_SHARED_RELOAD_ASSET_FOLDER, 32, 32);
  const beforeUnchanged = totalFetchCount;
  await openFolder(PLACEMENT_VIEWER_DESKTOP_SHARED_RELOAD_ASSET_FOLDER, 32, 32);
  const unchangedFetches = totalFetchCount - beforeUnchanged;
  if (unchangedFetches !== 1) throw new Error("Unchanged native revision must only refresh metadata, not upload textures: " + unchangedFetches);
  image = replacementImage;
  await page.evaluate(() => { globalThis.__ferrumDesktopAssetContentRevision = "0000000000000002"; });
  const beforeChanged = totalFetchCount;
  const changedRevision = await openFolder(PLACEMENT_VIEWER_DESKTOP_SHARED_RELOAD_ASSET_FOLDER, 16, 16);
  if (totalFetchCount - beforeChanged !== 2 || changedRevision === original) throw new Error("Changed native revision did not reload exactly the changed texture");
  await page.evaluate(path => {
    globalThis.__ferrumDesktopHeldInspectionPath = path;
    globalThis.__ferrumDesktopOldInspection = globalThis.ferrumPlacementViewerOpenAssetFolder(path);
  }, PLACEMENT_VIEWER_DESKTOP_SHARED_ASSET_FOLDER);
  await waitForPageFunction(page, "old native inspection was not held", () => globalThis.__ferrumDesktopInspectionHeld === true, timeoutMs);
  await page.evaluate(path => { globalThis.__ferrumDesktopNewInspection = globalThis.ferrumPlacementViewerOpenAssetFolder(path); }, PLACEMENT_VIEWER_DESKTOP_SHARED_RELOAD_ASSET_FOLDER);
  await page.evaluate(() => globalThis.__ferrumDesktopReleaseInspection());
  const inspectionResults = await page.evaluate(async () => {
    const results = await Promise.all([globalThis.__ferrumDesktopOldInspection, globalThis.__ferrumDesktopNewInspection]);
    delete globalThis.__ferrumDesktopAssetContentRevision;
    delete globalThis.__ferrumDesktopHeldInspectionPath;
    return results;
  });
  if (inspectionResults[0] !== undefined || inspectionResults[1] !== PLACEMENT_VIEWER_DESKTOP_SHARED_RELOAD_ASSET_FOLDER)
    throw new Error("Stale native inspection published a result " + JSON.stringify(inspectionResults));
  image = originalImage;
  await openFolder(PLACEMENT_VIEWER_DESKTOP_SHARED_RELOAD_ASSET_FOLDER, 32, 32);
  return {
    assetId: PLACEMENT_VIEWER_DESKTOP_ASSET_ID,
    runtimeUrl: PLACEMENT_VIEWER_DESKTOP_SHARED_ASSET_URL,
    originalPixelHash: original,
    switchedPixelHash: switched,
    reinspectedPixelHash: reinspected,
    latestAfterDelayedUploadPixelHash: latest,
    unchangedRevisionFetches: unchangedFetches,
    changedRevisionReloaded: true,
    staleInspectionDiscarded: true,
  };
}

function placementViewerCanvasFingerprint() {
  const canvas = document.querySelector("canvas");
  const gl = canvas?.getContext("webgl2");
  if (!gl) {
    throw new Error("desktop asset reload requires a WebGL2 canvas for texture evidence");
  }
  if (gl.isContextLost() || gl.drawingBufferWidth === 0 || gl.drawingBufferHeight === 0) {
    throw new Error("desktop asset reload cannot inspect a lost or empty WebGL drawing buffer");
  }
  const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
  gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  let hash = 2166136261;
  for (const byte of pixels) {
    hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

async function smokeStarterRuntime(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "starter runtime profile panel was not rendered",
    () => Boolean(document.querySelector("[data-starter-runtime-profile-panel='true']")),
    timeoutMs,
  );
  const initial = await page.evaluate(() => {
    const captureReport = globalThis.ferrumStarterRuntimeCaptureReport;
    const applyWeaponProfile = globalThis.ferrumStarterRuntimeApplyWeaponProfile;
    if (typeof captureReport !== "function" || typeof applyWeaponProfile !== "function") {
      throw new Error("Starter Runtime profile/report hooks are missing.");
    }
    const initial = captureReport();
    if (initial.format !== "ferrum2d.starter-runtime.report") {
      throw new Error(`Starter Runtime report format mismatch: ${initial.format}`);
    }
    if (initial.weaponProfile !== "standard") {
      throw new Error(`Starter Runtime initial weapon profile mismatch: ${initial.weaponProfile}`);
    }
    if (initial.projectileVisual !== "Tiny green pellet" || initial.projectileTextureId !== 21) {
      throw new Error(`Starter Runtime initial projectile visual mismatch: ${JSON.stringify(initial)}`);
    }
    const standardButton = document.querySelector("[data-starter-profile-button='standard']");
    if (standardButton?.getAttribute("aria-pressed") !== "true") {
      throw new Error("Starter Runtime standard profile button is not active.");
    }
    return {
      label: initial.label,
      weaponProfile: initial.weaponProfile,
      profileSwitchCount: initial.profileSwitchCount,
      captureCount: initial.captureCount,
      lastPanelAction: initial.lastPanelAction,
      projectileVisual: initial.projectileVisual,
      projectileTextureId: initial.projectileTextureId,
      projectileWidth: initial.projectileWidth,
      projectileHeight: initial.projectileHeight,
      fireCooldownSeconds: initial.fireCooldownSeconds,
      replayHash: initial.replayHash,
      comparisonPassed: initial.comparison.passed,
    };
  });

  const populated = await waitForStarterRuntimePopulation(page, timeoutMs);
  await page.click("[data-starter-profile-button='piercing']", { timeout: timeoutMs });
  const piercing = await waitForStarterRuntimeProfile(page, "piercing", "Piercing", timeoutMs, populated);
  await page.click("[data-starter-profile-button='bounce']", { timeout: timeoutMs });
  const switched = await waitForStarterRuntimeProfile(page, "bounce", "Bounce", timeoutMs);
  const projectile = await waitForStarterRuntimeProjectileVisual(page, timeoutMs);
  await page.click("[data-starter-capture-button='true']", { timeout: timeoutMs });
  const captured = await waitForStarterRuntimeCapture(page, switched.captureCount, timeoutMs);
  const restart = await smokeStarterProfileReset(page, timeoutMs);

  return {
    starterRuntime: {
      initial,
      populated,
      piercing,
      switched,
      projectile,
      captured,
      restart,
    },
  };
}

async function waitForStarterRuntimePopulation(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "starter runtime enemy population was not preserved for profile switching smoke",
    () => (globalThis.ferrumRuntime?.engine?.entityCount?.() ?? 0) >= 2,
    timeoutMs,
  );
  return await page.evaluate(() => ({
    entityCount: globalThis.ferrumRuntime?.engine?.entityCount?.() ?? 0,
    timeSeconds: globalThis.ferrumRuntime?.engine?.time?.() ?? 0,
  }));
}

async function waitForStarterRuntimeProfile(page, profile, label, timeoutMs, beforeOverride) {
  const visual = STARTER_RUNTIME_WEAPON_PROFILE_VISUALS[profile];
  const before = beforeOverride ?? await page.evaluate(() => ({
    entityCount: globalThis.ferrumRuntime?.engine?.entityCount?.() ?? 0,
    timeSeconds: globalThis.ferrumRuntime?.engine?.time?.() ?? 0,
  }));
  await waitForPageFunction(
    page,
    `starter runtime ${label} button click was not reflected`,
    ({ profile, label, visual, before }) => {
      const panel = document.querySelector("[data-starter-runtime-profile-panel='true']");
      const button = document.querySelector(`[data-starter-profile-button='${profile}']`);
      const runtime = globalThis.ferrumRuntime;
      const report = globalThis.ferrumStarterRuntimeReport;
      return Boolean(
        globalThis.ferrumStarterRuntimeWeaponProfile === profile
        && (runtime?.engine?.gameState?.() ?? 0) === 1
        && (runtime?.engine?.time?.() ?? 0) >= before.timeSeconds
        && (runtime?.engine?.entityCount?.() ?? 0) >= before.entityCount
        && report?.weaponProfile === profile
        && report?.weaponProfileSummary?.length > 0
        && report?.projectileVisual === visual.label
        && report?.projectileTextureId === visual.textureId
        && report?.projectileWidth === visual.width
        && report?.projectileHeight === visual.height
        && Math.abs((report?.fireCooldownSeconds ?? 0) - visual.cooldownSeconds) < 0.000001
        && panel?.textContent?.includes(label)
        && panel?.textContent?.includes(`${label} applied`)
        && panel?.textContent?.includes(visual.label)
        && panel?.textContent?.includes(`${visual.width}x${visual.height}`)
        && button?.getAttribute("aria-pressed") === "true"
        && button?.classList.contains("is-active"),
      );
    },
    timeoutMs,
    { profile, label, visual, before },
  );
  return await page.evaluate((profile) => {
    const report = globalThis.ferrumStarterRuntimeReport;
    if (!report) {
      throw new Error("Starter Runtime report is missing after profile click.");
    }
    const button = document.querySelector(`[data-starter-profile-button='${profile}']`);
    return {
      label: report.label,
      weaponProfile: report.weaponProfile,
      profileSwitchCount: report.profileSwitchCount,
      captureCount: report.captureCount,
      lastPanelAction: report.lastPanelAction,
      projectileVisual: report.projectileVisual,
      projectileTextureId: report.projectileTextureId,
      projectileWidth: report.projectileWidth,
      projectileHeight: report.projectileHeight,
      fireCooldownSeconds: report.fireCooldownSeconds,
      replayHash: report.replayHash,
      comparisonPassed: report.comparison.passed,
      entityCount: globalThis.ferrumRuntime?.engine?.entityCount?.() ?? 0,
      timeSeconds: globalThis.ferrumRuntime?.engine?.time?.() ?? 0,
      activeButton: button?.textContent ?? "",
    };
  }, profile);
}

async function waitForStarterRuntimeProjectileVisual(page, timeoutMs) {
  await page.keyboard.down("Space");
  await page.waitForTimeout(650);
  await page.keyboard.up("Space");
  await waitForPageFunction(
    page,
    "starter runtime projectile visual texture was not rendered",
    ({ expectedTextureId }) => {
      const runtime = globalThis.ferrumRuntime;
      const stats = runtime?.renderer?.stats?.();
      return Boolean(
        globalThis.ferrumStarterRuntimeReport?.projectileTextureId === expectedTextureId
        && (runtime?.engine?.entityCount?.() ?? 0) >= 2
        && (stats?.renderCommandCount ?? 0) >= 2
        && (stats?.textureSwitchCount ?? 0) >= 1,
      );
    },
    timeoutMs,
    { expectedTextureId: STARTER_RUNTIME_WEAPON_PROFILE_VISUALS.bounce.textureId },
  );
  return await page.evaluate(() => {
    const stats = globalThis.ferrumRuntime?.renderer?.stats?.();
    return {
      entityCount: globalThis.ferrumRuntime?.engine?.entityCount?.() ?? 0,
      renderCommandCount: stats?.renderCommandCount ?? 0,
      textureSwitchCount: stats?.textureSwitchCount ?? 0,
      projectileTextureId: globalThis.ferrumStarterRuntimeReport?.projectileTextureId,
      projectileVisual: globalThis.ferrumStarterRuntimeReport?.projectileVisual,
      projectileWidth: globalThis.ferrumStarterRuntimeReport?.projectileWidth,
      projectileHeight: globalThis.ferrumStarterRuntimeReport?.projectileHeight,
    };
  });
}

async function waitForStarterRuntimeCapture(page, previousCaptureCount, timeoutMs) {
  await waitForPageFunction(
    page,
    "starter runtime capture button click was not reflected",
    ({ previousCaptureCount }) => {
      const panel = document.querySelector("[data-starter-runtime-profile-panel='true']");
      const report = globalThis.ferrumStarterRuntimeReport;
      const nextCaptureCount = previousCaptureCount + 1;
      const expectedStatus = `Report captured #${nextCaptureCount}`;
      return Boolean(
        report?.captureCount === nextCaptureCount
        && report?.lastPanelAction === expectedStatus
        && panel?.textContent?.includes(expectedStatus)
        && panel?.textContent?.includes(`Reports${nextCaptureCount}`),
      );
    },
    timeoutMs,
    { previousCaptureCount },
  );
  return await page.evaluate(() => {
    const report = globalThis.ferrumStarterRuntimeReport;
    if (!report) {
      throw new Error("Starter Runtime report is missing after capture click.");
    }
    return {
      label: report.label,
      weaponProfile: report.weaponProfile,
      profileSwitchCount: report.profileSwitchCount,
      captureCount: report.captureCount,
      lastPanelAction: report.lastPanelAction,
      projectileVisual: report.projectileVisual,
      projectileTextureId: report.projectileTextureId,
      projectileWidth: report.projectileWidth,
      projectileHeight: report.projectileHeight,
      fireCooldownSeconds: report.fireCooldownSeconds,
      replayHash: report.replayHash,
      comparisonPassed: report.comparison.passed,
    };
  });
}

async function smokeRuntimeBudget(page, timeoutMs, budget) {
  await waitForPageFunction(
    page,
    "runtime profiler did not collect frame samples for budget smoke",
    () => (globalThis.ferrumRuntime?.profiler?.snapshot?.().frameSampleCount ?? 0) >= 2,
    timeoutMs,
  );
  const snapshot = await page.evaluate(() => {
    const profiler = globalThis.ferrumRuntime?.profiler;
    if (!profiler) {
      throw new Error("Runtime budget smoke requires window.ferrumRuntime.profiler.");
    }
    const snapshot = profiler.snapshot();
    const memory = globalThis.performance?.memory;
    if (memory && Number.isFinite(memory.usedJSHeapSize)) {
      snapshot.jsHeapUsedBytes = memory.usedJSHeapSize;
      snapshot.maxJsHeapUsedBytes = memory.usedJSHeapSize;
      if (Number.isFinite(memory.totalJSHeapSize)) {
        snapshot.jsHeapTotalBytes = memory.totalJSHeapSize;
      }
      if (Number.isFinite(memory.jsHeapSizeLimit)) {
        snapshot.jsHeapLimitBytes = memory.jsHeapSizeLimit;
      }
    } else {
      snapshot.jsHeapMetricUnavailable = true;
    }
    return snapshot;
  });
  const report = evaluateRuntimeBudgetSnapshot(snapshot, budget);
  return {
    runtimeBudget: {
      budget,
      report,
      snapshot,
    },
  };
}

async function writeRuntimeBudgetArtifact({ url, distDir, mode, budgetProfile, runtimeBudget }) {
  const artifactDir = process.env.FERRUM_BROWSER_SMOKE_BUDGET_ARTIFACT_DIR;
  if (!artifactDir || runtimeBudget === undefined) {
    return {};
  }
  await mkdir(artifactDir, { recursive: true });
  const artifactName = `${safeArtifactSegment(mode)}-${safeArtifactSegment(budgetProfile ?? "default")}.json`;
  const artifactPath = join(artifactDir, artifactName);
  const payload = {
    format: "ferrum2d.browser-smoke.runtime-budget-report",
    version: 1,
    recordedAt: new Date().toISOString(),
    mode,
    budgetProfile: budgetProfile ?? null,
    distDir,
    url,
    runtimeBudget,
  };
  await writeFile(artifactPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  return { runtimeBudgetArtifact: artifactPath };
}

function safeArtifactSegment(value) {
  return String(value).replace(/[^a-zA-Z0-9._-]+/gu, "-");
}

async function smokeLighting(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "lighting pass did not report lights or warm pixels",
    lightingObserved,
    timeoutMs,
  );
  return await page.evaluate(() => ({
    lightingSmoke: {
      rendererStats: globalThis.ferrumRuntime?.renderer?.stats?.(),
    },
  }));
}

async function smokeLightingWebGpu(page, timeoutMs) {
  const initial = await webGpuLightingStatus(page);
  if (!initial.webgpuAvailable || initial.renderer !== "webgpu") {
    return {
      webgpuLightingSmoke: {
        skipped: true,
        reason: initial.webgpuAvailable
          ? "WebGPU renderer was not selected; runtime likely fell back to WebGL2"
          : "WebGPU is not available in this browser",
        renderer: initial.renderer,
        webgpuAvailable: initial.webgpuAvailable,
        rendererStats: initial.rendererStats,
      },
    };
  }

  await waitForPageFunction(
    page,
    "WebGPU lighting pass did not report lighting stats",
    () => {
      const runtime = globalThis.ferrumRuntime;
      const stats = runtime?.renderer?.stats?.();
      return Boolean(
        runtime?.renderer
        && typeof runtime.renderer.gpuDevice === "function"
        && stats
        && stats.lightingDrawCalls >= 2
        && stats.pointLightCount >= 1
        && stats.tileOccluderCount >= 1
        && stats.shadowDrawCalls >= 1
        && stats.shadowCasterCount >= 1
        && stats.renderCommandCount > 0
      );
    },
    timeoutMs,
  );
  const viewportZoomCases = await page.evaluate(async () => {
    const renderer = globalThis.ferrumRuntime.renderer;
    const canvas = document.querySelector("canvas");
    const width = canvas.width, height = canvas.height;
    for (const zoom of [0.5, 2]) {
      renderer.setViewportZoom(zoom);
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const viewport = renderer.viewportSize();
      if (viewport.width !== canvas.clientWidth / zoom || viewport.height !== canvas.clientHeight / zoom
        || canvas.width !== width || canvas.height !== height || renderer.stats().renderCommandCount === 0) {
        throw new Error("WebGPU zoom must update logical units while preserving the device backbuffer and rendering");
      }
    }
    renderer.setViewportZoom(1);
    return 2;
  });
  const status = await webGpuLightingStatus(page);
  return {
    webgpuLightingSmoke: {
      skipped: false,
      viewportZoomCases,
      renderer: status.renderer,
      webgpuAvailable: status.webgpuAvailable,
      rendererStats: status.rendererStats,
    },
  };
}

async function smokeMaterial(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "material preset did not add outline sprite passes",
    materialObserved,
    timeoutMs,
  );
  return await page.evaluate(() => ({
    materialSmoke: {
      rendererStats: globalThis.ferrumRuntime?.renderer?.stats?.(),
    },
  }));
}

async function smokeMaterialWebGpu(page, timeoutMs) {
  const initial = await webGpuMaterialStatus(page);
  if (!initial.webgpuAvailable || initial.renderer !== "webgpu") {
    return {
      webgpuMaterialSmoke: {
        skipped: true,
        reason: initial.webgpuAvailable
          ? "WebGPU renderer was not selected; runtime likely fell back to WebGL2"
          : "WebGPU is not available in this browser",
        renderer: initial.renderer,
        webgpuAvailable: initial.webgpuAvailable,
        rendererStats: initial.rendererStats,
      },
    };
  }

  await waitForPageFunction(
    page,
    "WebGPU material preset did not add outline sprite passes",
    () => {
      const renderer = globalThis.ferrumRuntime?.renderer;
      const stats = renderer?.stats?.();
      return Boolean(
        renderer
        && typeof renderer.gpuDevice === "function"
        && stats
        && stats.renderCommandCount > 0
        && stats.drawCalls >= 5,
      );
    },
    timeoutMs,
  );
  const status = await webGpuMaterialStatus(page);
  return {
    webgpuMaterialSmoke: {
      skipped: false,
      renderer: status.renderer,
      webgpuAvailable: status.webgpuAvailable,
      rendererStats: status.rendererStats,
    },
  };
}

async function webGpuMaterialStatus(page) {
  return await page.evaluate(() => {
    const renderer = globalThis.ferrumRuntime?.renderer;
    return {
      webgpuAvailable: Boolean(globalThis.navigator?.gpu),
      renderer: typeof renderer?.gpuDevice === "function" ? "webgpu" : "webgl2",
      rendererStats: renderer?.stats?.(),
    };
  });
}

async function smokeParticleVfx(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "particle VFX trail emitter did not spawn visible particles",
    () => {
      const frame = globalThis.ferrumParticleVfxSmokeFrame;
      return Boolean(
        frame
        && frame.emitter?.mode === "trail"
        && frame.emitter?.emittedBurstCount >= 2
        && frame.emitter?.spawnedParticleCount >= 4
        && frame.particleCount > 0
        && frame.renderCommandCount > 1,
      );
    },
    timeoutMs,
  );
  return await page.evaluate(() => ({
    particleVfxSmoke: globalThis.ferrumParticleVfxSmokeFrame,
  }));
}

async function webGpuLightingStatus(page) {
  return await page.evaluate(() => {
    const renderer = globalThis.ferrumRuntime?.renderer;
    return {
      webgpuAvailable: Boolean(globalThis.navigator?.gpu),
      renderer: typeof renderer?.gpuDevice === "function" ? "webgpu" : "webgl2",
      rendererStats: renderer?.stats?.(),
    };
  });
}

async function smokePreload(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "asset preload smoke did not expose a completed loading overlay report",
    () => {
      const report = globalThis.ferrumAssetPreloadSmoke;
      return Boolean(
        report
        && report.overlay?.status === "complete"
        && report.overlay?.progress?.ratio === 1
        && report.first?.fetched === report.first?.total
        && (!report.cacheSupported || report.second?.cached === report.second?.total),
      );
    },
    timeoutMs,
  );
  return await page.evaluate(() => ({
    assetPreloadSmoke: globalThis.ferrumAssetPreloadSmoke,
  }));
}

async function smokeVirtualControls(page, timeoutMs) {
  await page.evaluate(() => {
    const controls = globalThis.ferrumVirtualControls;
    if (!controls) {
      throw new Error("Virtual controls smoke requires window.ferrumVirtualControls.");
    }
    controls.setJoystickVector(1, -1);
    controls.setButtonPressed("primary", true);
  });
  await waitForPageFunction(
    page,
    "virtual controls did not map joystick/button state into runtime input",
    () => {
      const input = globalThis.ferrumVirtualControlsSmokeFrame?.input;
      return Boolean(input?.w && input?.d && input?.space && input?.mouseLeft);
    },
    timeoutMs,
  );

  const pressed = await page.evaluate(() => ({
    input: globalThis.ferrumVirtualControlsSmokeFrame?.input,
    state: globalThis.ferrumVirtualControls?.state?.(),
  }));

  await page.evaluate(() => {
    const controls = globalThis.ferrumVirtualControls;
    if (!controls) {
      throw new Error("Virtual controls smoke requires window.ferrumVirtualControls.");
    }
    controls.releaseAll();
  });
  await waitForPageFunction(
    page,
    "virtual controls did not release runtime input",
    () => {
      const input = globalThis.ferrumVirtualControlsSmokeFrame?.input;
      return Boolean(input && !input.w && !input.d && !input.space && !input.mouseLeft);
    },
    timeoutMs,
  );

  return {
    virtualControlsSmoke: {
      pressed,
      released: await page.evaluate(() => ({
        input: globalThis.ferrumVirtualControlsSmokeFrame?.input,
        state: globalThis.ferrumVirtualControls?.state?.(),
      })),
    },
  };
}

async function smokeContentRuntime(page, timeoutMs) {
  const expectedBody = "Ferrum2D localized cutscene online for Minimal Game.";
  const expectedHud = "Content runtime HUD connected through createFerrumRuntime.";
  const expectedSubtitle = "Accessibility subtitles connected through createFerrumRuntime.";
  await waitForPageFunction(
    page,
    "content runtime smoke did not expose localized cutscene dialog, HUD, and subtitles",
    ({ expectedBody, expectedHud, expectedSubtitle }) => {
      const frame = globalThis.ferrumContentRuntimeSmokeFrame;
      const animation = globalThis.ferrumContentRuntimeAnimationFrame;
      const dialog = document.querySelector("[data-ferrum-ui-dialog='minimal-content-cutscene']");
      const hud = document.querySelector("[data-ferrum-ui-panel='minimal-content-hud']");
      const subtitles = document.querySelector("[data-ferrum-ui-panel='minimal-content-subtitles']");
      return Boolean(
        frame
        && frame.sequenceId === "minimal-content-runtime"
        && frame.locale === "en"
        && frame.dialogId === "minimal-content-cutscene"
        && frame.title === "Runtime Cutscene"
        && frame.body === expectedBody
        && frame.dialogueEventObserved === true
        && frame.renderCommandCount > 0
        && frame.gameState === 1
        && animation?.state === "runtime"
        && animation?.eventObserved === true
        && animation?.renderCommandCount > 0
        && animation?.gameState === 1
        && dialog?.textContent?.includes(expectedBody)
        && hud?.textContent?.includes("Runtime HUD")
        && hud?.textContent?.includes(expectedHud)
        && hud?.textContent?.includes("State")
        && subtitles?.textContent?.includes("Runtime Subtitles")
        && subtitles?.textContent?.includes(expectedSubtitle)
      );
    },
    timeoutMs,
    { expectedBody, expectedHud, expectedSubtitle },
  );
  return await page.evaluate(() => ({
    contentRuntimeSmoke: {
      frame: globalThis.ferrumContentRuntimeSmokeFrame,
      animation: globalThis.ferrumContentRuntimeAnimationFrame,
      dialogText: document.querySelector("[data-ferrum-ui-dialog='minimal-content-cutscene']")?.textContent ?? "",
      hudText: document.querySelector("[data-ferrum-ui-panel='minimal-content-hud']")?.textContent ?? "",
      subtitleText: document.querySelector("[data-ferrum-ui-panel='minimal-content-subtitles']")?.textContent ?? "",
    },
  }));
}

function evaluateRuntimeBudgetSnapshot(snapshot, budget) {
  const violations = [];
  for (const [id, label, snapshotField, unit] of RUNTIME_BUDGET_FIELDS) {
    const limit = budget[id];
    const actual = snapshot[snapshotField];
    if (limit === undefined) {
      continue;
    }
    const sampleCount = RUNTIME_BUDGET_SAMPLE_COUNTS[id];
    if (actual === undefined || (sampleCount !== undefined && !(snapshot[sampleCount] > 0))) {
      violations.push({ id, label, actual: null, limit, unit, reason: "missingMetric" });
      continue;
    }
    if (!Number.isFinite(actual)) {
      violations.push({ id, label, actual: null, limit, unit, reason: "nonFiniteMetric" });
      continue;
    }
    if (actual > limit) {
      violations.push({ id, label, actual, limit, unit });
    }
  }
  return {
    passed: violations.length === 0,
    violations,
  };
}

async function smokeTopdownAuthoredBehaviorVariant(page, timeoutMs, expectedReplayHash) {
  await waitForPageFunction(
    page,
    "Top-down authored behavior variant smoke did not expose variant summary",
    () => globalThis.ferrumTopdownAuthoredBehaviorVariant?.replayScenario === "example-topdown-authored-behavior",
    timeoutMs,
  );
  await page.evaluate(({ expectedReplayHash }) => {
    const summary = globalThis.ferrumTopdownAuthoredBehaviorVariant;
    if (!summary) {
      throw new Error("Top-down authored behavior variant summary is missing.");
    }
    if (summary.commandCount !== 15) {
      throw new Error(`Top-down authored behavior variant command count mismatch: ${summary.commandCount}`);
    }
    if (summary.instanceCount !== 8) {
      throw new Error(`Top-down authored behavior variant instance count mismatch: ${summary.instanceCount}`);
    }
    if (summary.expectedReplayHash !== expectedReplayHash) {
      throw new Error(`Top-down authored behavior variant replay hash mismatch: ${summary.expectedReplayHash}`);
    }
    if (
      !Number.isInteger(summary.expectedStateIds?.["interaction-source"]) ||
      !Number.isInteger(summary.expectedStateIds?.["test-projectile"]) ||
      !Number.isInteger(summary.expectedStateIds?.["timer-source"])
    ) {
      throw new Error(`Top-down authored behavior variant state id mismatch: ${JSON.stringify(summary.expectedStateIds)}`);
    }
    if (summary.runtimeApply?.instanceCount !== 8) {
      throw new Error(`Top-down authored behavior variant runtime instance count mismatch: ${summary.runtimeApply?.instanceCount}`);
    }
    if (summary.runtimeApply?.commandCount !== 15) {
      throw new Error(`Top-down authored behavior variant runtime command count mismatch: ${summary.runtimeApply?.commandCount}`);
    }
    if (summary.runtimeApply?.machineCount !== 3) {
      throw new Error(`Top-down authored behavior variant runtime FSM count mismatch: ${summary.runtimeApply?.machineCount}`);
    }
    if (summary.runtimeApply?.applyId !== 1) {
      throw new Error(`Top-down authored behavior variant runtime apply id mismatch: ${summary.runtimeApply?.applyId}`);
    }
    if (
      !Number.isInteger(summary.runtimeApply?.initialStateIds?.["interaction-source"]) ||
      !Number.isInteger(summary.runtimeApply?.initialStateIds?.["test-projectile"]) ||
      !Number.isInteger(summary.runtimeApply?.initialStateIds?.["timer-source"]) ||
      summary.runtimeApply?.currentStateIds?.["interaction-source"] !== summary.runtimeApply?.initialStateIds?.["interaction-source"] ||
      summary.runtimeApply?.currentStateIds?.["test-projectile"] !== summary.runtimeApply?.initialStateIds?.["test-projectile"] ||
      summary.runtimeApply?.currentStateIds?.["timer-source"] !== summary.runtimeApply?.initialStateIds?.["timer-source"]
    ) {
      throw new Error(`Top-down authored behavior variant runtime FSM state mismatch: ${JSON.stringify(summary.runtimeApply)}`);
    }
    if (
      summary.runtimeApply?.placementAnchorReplayBody !== "pickup" ||
      summary.runtimeApply?.placementTarget !== "worldCenter" ||
      summary.runtimeApply?.placementOffsetX !== 400 ||
      summary.runtimeApply?.placementOffsetY !== 240 ||
      summary.runtimeApply?.placementScale !== 0.4
    ) {
      throw new Error(`Top-down authored behavior variant runtime placement mismatch: ${JSON.stringify(summary.runtimeApply)}`);
    }
    const playerHandle = summary.runtimeApply?.builtInPlayerHandle;
    const playerAction = summary.runtimeApply?.builtInPlayerAction;
    const playerDashAction = summary.runtimeApply?.builtInPlayerDashAction;
    if (
      playerHandle === undefined ||
      summary.runtimeApply?.handles?.["builtin-player"]?.entityId !== playerHandle.entityId ||
      summary.runtimeApply?.handles?.["builtin-player"]?.entityGeneration !== playerHandle.entityGeneration ||
      playerAction?.actionId !== 1 ||
      Math.abs(playerAction.cooldownSeconds - 0.08) > 0.0001 ||
      Math.abs(playerAction.remainingCooldownSeconds) > 0.0001 ||
      Math.abs(playerAction.speed - 720) > 0.0001 ||
      Math.abs(playerAction.damage - 2) > 0.0001 ||
      Math.abs(playerAction.lifetimeSeconds - 1.6) > 0.0001
    ) {
      throw new Error(`Top-down authored behavior variant built-in player action mismatch: ${JSON.stringify(summary.runtimeApply)}`);
    }
    if (
      playerDashAction?.actionId !== 2 ||
      Math.abs(playerDashAction.cooldownSeconds - 0.75) > 0.0001 ||
      Math.abs(playerDashAction.remainingCooldownSeconds) > 0.0001 ||
      Math.abs(playerDashAction.distance - 96) > 0.0001
    ) {
      throw new Error(`Top-down authored behavior variant built-in player dash action mismatch: ${JSON.stringify(summary.runtimeApply)}`);
    }
    if (typeof globalThis.ferrumTopdownAuthoredBehaviorStart !== "function") {
      throw new Error("Top-down authored behavior start helper is missing.");
    }
    if (typeof globalThis.ferrumTopdownAuthoredBehaviorResetAndReapply !== "function") {
      throw new Error("Top-down authored behavior reset/re-apply helper is missing.");
    }
    if (typeof globalThis.ferrumTopdownAuthoredBehaviorApplyCurrentStateCommands !== "function") {
      throw new Error("Top-down authored behavior state command apply helper is missing.");
    }
    globalThis.ferrumTopdownAuthoredBehaviorStart();
  }, { expectedReplayHash });
  await page.waitForTimeout(500);
  const firstRun = await page.evaluate(() => {
    const summary = globalThis.ferrumTopdownAuthoredBehaviorVariant;
    const frame = globalThis.ferrumTopdownAuthoredBehaviorFrame;
    if (!summary || !frame) {
      throw new Error("Top-down authored behavior playable summary is missing.");
    }
    if (frame.applyId !== summary.runtimeApply.applyId) {
      throw new Error(`Top-down authored behavior playable apply id mismatch: ${JSON.stringify(frame)}`);
    }
    if (frame.maxScore !== 15) {
      throw new Error(`Top-down authored behavior playable score mismatch: ${JSON.stringify(frame)}`);
    }
    if (
      !frame.observedEventKinds.includes("collisionDamage") ||
      !frame.observedEventKinds.includes("interaction") ||
      !frame.observedEventKinds.includes("behaviorStateChanged") ||
      !frame.observedEventKinds.includes("timer")
    ) {
      throw new Error(`Top-down authored behavior playable event mismatch: ${JSON.stringify(frame.observedEventKinds)}`);
    }
    if (frame.interactionEventCount !== 1 || frame.collisionDamageEventCount !== 2 || frame.behaviorStateChangedEventCount !== 3) {
      throw new Error(`Top-down authored behavior playable event count mismatch: ${JSON.stringify(frame)}`);
    }
    const interaction = frame.interactionEvents[0];
    const collisionDamage = frame.collisionDamageEvents[0];
    const handles = summary.runtimeApply.handles;
    const interactionStateChanged = frame.behaviorStateChangedEvents.find((event) => event.sourceId === handles["interaction-source"].entityId);
    const projectileStateChanged = frame.behaviorStateChangedEvents.find((event) => event.sourceId === handles["test-projectile"].entityId);
    const timerStateChanged = frame.behaviorStateChangedEvents.find((event) => event.sourceId === handles["timer-source"].entityId);
    if (
      interaction.tokenId !== 7 ||
      interaction.once !== true ||
      interaction.consumedThisFrame !== true ||
      interaction.sourceId !== handles["interaction-source"].entityId ||
      interaction.sourceGeneration !== handles["interaction-source"].entityGeneration
    ) {
      throw new Error(`Top-down authored behavior interaction payload mismatch: ${JSON.stringify(interaction)}`);
    }
    if (
      collisionDamage.sourceId !== handles["test-projectile"].entityId ||
      collisionDamage.sourceGeneration !== handles["test-projectile"].entityGeneration ||
      collisionDamage.actorId !== handles["rewarded-enemy"].entityId ||
      collisionDamage.actorGeneration !== handles["rewarded-enemy"].entityGeneration ||
      collisionDamage.targetRemoved !== true ||
      collisionDamage.payloadBits !== 0x3f800000
    ) {
      throw new Error(`Top-down authored behavior collision payload mismatch: ${JSON.stringify(collisionDamage)}`);
    }
    if (
      frame.currentStateIds?.["interaction-source"] !== summary.expectedStateIds?.["interaction-source"] ||
      frame.currentStateIds?.["test-projectile"] !== summary.expectedStateIds?.["test-projectile"] ||
      frame.currentStateIds?.["timer-source"] !== summary.expectedStateIds?.["timer-source"]
    ) {
      throw new Error(`Top-down authored behavior playable FSM mismatch: ${JSON.stringify(frame.currentStateIds)}`);
    }
    if (
      interactionStateChanged?.payloadBits !== summary.runtimeApply.initialStateIds["interaction-source"] ||
      interactionStateChanged?.tokenId !== summary.expectedStateIds["interaction-source"] ||
      projectileStateChanged?.payloadBits !== summary.runtimeApply.initialStateIds["test-projectile"] ||
      projectileStateChanged?.tokenId !== summary.expectedStateIds["test-projectile"] ||
      timerStateChanged?.payloadBits !== summary.runtimeApply.initialStateIds["timer-source"] ||
      timerStateChanged?.tokenId !== summary.expectedStateIds["timer-source"]
    ) {
      throw new Error(`Top-down authored behavior state change telemetry mismatch: ${JSON.stringify(frame.behaviorStateChangedEvents)}`);
    }
    return { summary, frame };
  });
  const firstStateCommandApply = await page.evaluate(() => {
    const stateCommandApply = globalThis.ferrumTopdownAuthoredBehaviorApplyCurrentStateCommands();
    const expectedStateIds = globalThis.ferrumTopdownAuthoredBehaviorVariant?.expectedStateIds;
    if (
      stateCommandApply?.applyId !== 1 ||
      stateCommandApply.mode !== "replaceSupported" ||
      stateCommandApply.machineCount !== 3 ||
      stateCommandApply.states?.["interaction-source"] !== "triggered" ||
      stateCommandApply.states?.["test-projectile"] !== "spent" ||
      stateCommandApply.states?.["timer-source"] !== "awake" ||
      stateCommandApply.stateIds?.["interaction-source"] !== expectedStateIds?.["interaction-source"] ||
      stateCommandApply.stateIds?.["test-projectile"] !== expectedStateIds?.["test-projectile"] ||
      stateCommandApply.stateIds?.["timer-source"] !== expectedStateIds?.["timer-source"] ||
      stateCommandApply.commandCounts?.["interaction-source"] !== 0 ||
      stateCommandApply.commandCounts?.["test-projectile"] !== 1 ||
      stateCommandApply.commandCounts?.["timer-source"] !== 0 ||
      JSON.stringify(stateCommandApply.commandTypes?.["interaction-source"]) !== "[]" ||
      JSON.stringify(stateCommandApply.commandTypes?.["test-projectile"]) !== JSON.stringify(["configureLifetime"]) ||
      JSON.stringify(stateCommandApply.commandTypes?.["timer-source"]) !== "[]" ||
      stateCommandApply.resultCounts?.["interaction-source"] !== 13 ||
      stateCommandApply.resultCounts?.["test-projectile"] !== 14 ||
      stateCommandApply.resultCounts?.["timer-source"] !== 13
    ) {
      throw new Error(`Top-down authored behavior state command apply mismatch: ${JSON.stringify(stateCommandApply)}`);
    }
    return stateCommandApply;
  });

  await page.evaluate(() => {
    const runtimeApply = globalThis.ferrumTopdownAuthoredBehaviorResetAndReapply();
    if (runtimeApply?.applyId !== 2) {
      throw new Error(`Top-down authored behavior reset/re-apply id mismatch: ${JSON.stringify(runtimeApply)}`);
    }
    if (
      runtimeApply?.instanceCount !== 8 ||
      runtimeApply.commandCount !== 15 ||
      runtimeApply.builtInPlayerAction?.actionId !== 1 ||
      runtimeApply.builtInPlayerAction?.speed !== 720 ||
      runtimeApply.builtInPlayerDashAction?.actionId !== 2 ||
      runtimeApply.builtInPlayerDashAction?.distance !== 96
    ) {
      throw new Error(`Top-down authored behavior reset/re-apply runtime action mismatch: ${JSON.stringify(runtimeApply)}`);
    }
    if (globalThis.ferrumTopdownAuthoredBehaviorFrame !== undefined) {
      throw new Error(`Top-down authored behavior frame state was not cleared: ${JSON.stringify(globalThis.ferrumTopdownAuthoredBehaviorFrame)}`);
    }
    if (globalThis.ferrumTopdownAuthoredBehaviorStateCommandApply !== undefined) {
      throw new Error(`Top-down authored behavior state command apply state was not cleared: ${JSON.stringify(globalThis.ferrumTopdownAuthoredBehaviorStateCommandApply)}`);
    }
    globalThis.ferrumTopdownAuthoredBehaviorStart();
  });
  await waitForPageFunction(
    page,
    "Top-down authored behavior reset/re-apply did not produce playable events",
    () => {
      const summary = globalThis.ferrumTopdownAuthoredBehaviorVariant;
      const frame = globalThis.ferrumTopdownAuthoredBehaviorFrame;
      return Boolean(
        summary?.runtimeApply?.applyId === 2
        && frame?.applyId === 2
        && frame?.maxScore === 15
        && frame?.interactionEventCount === 1
        && frame?.collisionDamageEventCount === 2
        && frame?.behaviorStateChangedEventCount === 3
      );
    },
    timeoutMs,
  );
  const secondRun = await page.evaluate(() => {
    const summary = globalThis.ferrumTopdownAuthoredBehaviorVariant;
    const frame = globalThis.ferrumTopdownAuthoredBehaviorFrame;
    if (!summary || !frame) {
      throw new Error("Top-down authored behavior reset/re-apply summary is missing.");
    }
    if (summary.runtimeApply?.applyId !== 2 || frame.applyId !== 2) {
      throw new Error(`Top-down authored behavior reset/re-apply summary mismatch: ${JSON.stringify(summary.runtimeApply)}`);
    }
    if (
      frame.maxScore !== 15 ||
      frame.interactionEventCount !== 1 ||
      frame.collisionDamageEventCount !== 2 ||
      frame.behaviorStateChangedEventCount !== 3
    ) {
      throw new Error(`Top-down authored behavior reset/re-apply frame mismatch: ${JSON.stringify(frame)}`);
    }
    const interaction = frame.interactionEvents[0];
    const collisionDamage = frame.collisionDamageEvents[0];
    const handles = summary.runtimeApply.handles;
    const interactionStateChanged = frame.behaviorStateChangedEvents.find((event) => event.sourceId === handles["interaction-source"].entityId);
    const projectileStateChanged = frame.behaviorStateChangedEvents.find((event) => event.sourceId === handles["test-projectile"].entityId);
    const timerStateChanged = frame.behaviorStateChangedEvents.find((event) => event.sourceId === handles["timer-source"].entityId);
    if (
      interaction.tokenId !== 7 ||
      interaction.once !== true ||
      interaction.consumedThisFrame !== true ||
      interaction.sourceId !== handles["interaction-source"].entityId ||
      interaction.sourceGeneration !== handles["interaction-source"].entityGeneration
    ) {
      throw new Error(`Top-down authored behavior reset/re-apply interaction payload mismatch: ${JSON.stringify(interaction)}`);
    }
    if (
      collisionDamage.sourceId !== handles["test-projectile"].entityId ||
      collisionDamage.sourceGeneration !== handles["test-projectile"].entityGeneration ||
      collisionDamage.actorId !== handles["rewarded-enemy"].entityId ||
      collisionDamage.actorGeneration !== handles["rewarded-enemy"].entityGeneration ||
      collisionDamage.targetRemoved !== true ||
      collisionDamage.payloadBits !== 0x3f800000
    ) {
      throw new Error(`Top-down authored behavior reset/re-apply collision payload mismatch: ${JSON.stringify(collisionDamage)}`);
    }
    if (
      frame.currentStateIds?.["interaction-source"] !== summary.expectedStateIds?.["interaction-source"] ||
      frame.currentStateIds?.["test-projectile"] !== summary.expectedStateIds?.["test-projectile"] ||
      frame.currentStateIds?.["timer-source"] !== summary.expectedStateIds?.["timer-source"]
    ) {
      throw new Error(`Top-down authored behavior reset/re-apply FSM mismatch: ${JSON.stringify(frame.currentStateIds)}`);
    }
    if (
      interactionStateChanged?.payloadBits !== summary.runtimeApply.initialStateIds["interaction-source"] ||
      interactionStateChanged?.tokenId !== summary.expectedStateIds["interaction-source"] ||
      projectileStateChanged?.payloadBits !== summary.runtimeApply.initialStateIds["test-projectile"] ||
      projectileStateChanged?.tokenId !== summary.expectedStateIds["test-projectile"] ||
      timerStateChanged?.payloadBits !== summary.runtimeApply.initialStateIds["timer-source"] ||
      timerStateChanged?.tokenId !== summary.expectedStateIds["timer-source"]
    ) {
      throw new Error(`Top-down authored behavior reset/re-apply state change telemetry mismatch: ${JSON.stringify(frame.behaviorStateChangedEvents)}`);
    }
    return { summary, frame };
  });
  const secondStateCommandApply = await page.evaluate(() => {
    const stateCommandApply = globalThis.ferrumTopdownAuthoredBehaviorApplyCurrentStateCommands();
    if (
      stateCommandApply?.applyId !== 2 ||
      stateCommandApply.mode !== "replaceSupported" ||
      stateCommandApply.machineCount !== 3 ||
      stateCommandApply.states?.["interaction-source"] !== "triggered" ||
      stateCommandApply.states?.["test-projectile"] !== "spent" ||
      stateCommandApply.states?.["timer-source"] !== "awake" ||
      stateCommandApply.commandCounts?.["interaction-source"] !== 0 ||
      stateCommandApply.commandCounts?.["test-projectile"] !== 1 ||
      stateCommandApply.commandCounts?.["timer-source"] !== 0 ||
      JSON.stringify(stateCommandApply.commandTypes?.["interaction-source"]) !== "[]" ||
      JSON.stringify(stateCommandApply.commandTypes?.["test-projectile"]) !== JSON.stringify(["configureLifetime"]) ||
      JSON.stringify(stateCommandApply.commandTypes?.["timer-source"]) !== "[]" ||
      stateCommandApply.resultCounts?.["interaction-source"] !== 13 ||
      stateCommandApply.resultCounts?.["test-projectile"] !== 14 ||
      stateCommandApply.resultCounts?.["timer-source"] !== 13
    ) {
      throw new Error(`Top-down authored behavior reset/re-apply state command mismatch: ${JSON.stringify(stateCommandApply)}`);
    }
    return stateCommandApply;
  });
  await page.waitForTimeout(250);
  const secondRunFollowup = await page.evaluate(() => {
    const frame = globalThis.ferrumTopdownAuthoredBehaviorFrame;
    if (
      frame?.applyId !== 2 ||
      frame.interactionEventCount !== 1 ||
      frame.collisionDamageEventCount !== 2 ||
      frame.behaviorStateChangedEventCount !== 3
    ) {
      throw new Error(`Top-down authored behavior reset/re-apply one-shot event repeated: ${JSON.stringify(frame)}`);
    }
    return frame;
  });

  return {
    topdownAuthoredBehaviorVariantSmoke: secondRun.summary,
    topdownAuthoredBehaviorFrameSmoke: firstRun.frame,
    topdownAuthoredBehaviorStateCommandApplySmoke: firstStateCommandApply,
    topdownAuthoredBehaviorResetReapplySmoke: secondRun.frame,
    topdownAuthoredBehaviorResetReapplyStateCommandApplySmoke: secondStateCommandApply,
    topdownAuthoredBehaviorResetReapplyFollowupSmoke: secondRunFollowup,
  };
}

async function smokeTopdownEffects(page, timeoutMs) {
  await page.evaluate((spec) => {
    const engine = globalThis.ferrumEngine;
    if (!engine) {
      throw new Error("Top-down effect smoke requires window.ferrumEngine.");
    }
    globalThis.ferrumTopdownSmokeFrame = undefined;
    engine.setGameSpec(spec);
    engine.clearParticles();
    engine.setParticleSeed(13);
    engine.resetGame();
  }, TOPDOWN_EFFECT_SMOKE_SPEC);

  await page.evaluate(() => {
    if (globalThis.ferrumTopdownSmokeStart) {
      globalThis.ferrumTopdownSmokeStart();
      return;
    }
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Enter", key: "Enter", bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "Enter", key: "Enter", bubbles: true }));
  });
  await waitForPageFunction(
    page,
    "Top-down Shooter did not enter Playing state",
    () => globalThis.ferrumEngine?.gameState?.() === 1,
    timeoutMs,
  );
  await waitForPageFunction(
    page,
    "Top-down Shooter did not spawn the smoke enemy",
    () => (globalThis.ferrumEngine?.entityCount?.() ?? 0) >= 2,
    timeoutMs,
  );

  await page.evaluate(() => {
    if (globalThis.ferrumTopdownSmokeFireAt) {
      globalThis.ferrumTopdownSmokeFireAt(1, 1);
      return;
    }
    const canvas = document.querySelector("canvas");
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("Top-down effect smoke could not locate a canvas.");
    }
    const eventInit = { clientX: canvas.getBoundingClientRect().left + 1, clientY: canvas.getBoundingClientRect().top + 1, button: 0, bubbles: true };
    canvas.dispatchEvent(new MouseEvent("mousemove", eventInit));
    canvas.dispatchEvent(new MouseEvent("mousedown", eventInit));
    window.dispatchEvent(new MouseEvent("mouseup", eventInit));
  });

  await waitForPageFunction(
    page,
    "Top-down Shooter effect smoke did not observe both particle burst and enemy tint flash",
    topdownEffectsObserved,
    timeoutMs,
  );
  return await page.evaluate(() => ({
    effectSmoke: globalThis.ferrumTopdownSmokeFrame,
    entityCountAfterEffect: globalThis.ferrumEngine?.entityCount?.() ?? 0,
    particleCountAfterEffect: globalThis.ferrumEngine?.particleCount?.() ?? 0,
  }));
}

async function smokeTopdownMassObjects(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "Top-down Shooter mass object smoke did not restore and render 1000+ objects",
    ({ playingState, collisionPairBudget }) => {
      const frame = globalThis.ferrumTopdownMassObjectsSmokeFrame;
      if (!frame) {
        return false;
      }
      return frame.restored === true
        && frame.gameState === playingState
        && frame.enemyCount >= 1024
        && frame.entityCount >= 1025
        && frame.snapshotEntityCount >= 1025
        && frame.renderCommandCount >= 1024
        && frame.maxRenderCommandCount >= 1024
        && frame.spriteCount >= 1024
        && frame.drawCalls >= 1
        && frame.drawCalls <= 8
        && frame.textureSwitchCount <= 8
        && frame.collisionPairCount >= 0
        && frame.collisionPairCount <= collisionPairBudget
        && frame.maxCollisionPairCount >= 0
        && frame.maxCollisionPairCount <= collisionPairBudget;
    },
    timeoutMs,
    {
      playingState: TOPDOWN_MASS_OBJECTS_PLAYING_STATE,
      collisionPairBudget: TOPDOWN_MASS_OBJECTS_COLLISION_PAIR_BUDGET,
    },
  );

  await page.evaluate(async (atlas) => {
    const engine = globalThis.ferrumEngine;
    if (!engine) {
      throw new Error("Top-down mass object bitmap text smoke requires window.ferrumEngine.");
    }
    const player = engine.builtInShooterPlayerHandle();
    if (!player) {
      throw new Error("Top-down mass object bitmap text smoke requires the player handle.");
    }
    const fontId = 31;
    const textId = 31;
    await engine.loadBitmapFont(fontId, {
      image: "/assets/enemy.png",
      data: atlas,
    });
    const textSpec = {
      fontId,
      text: "MASS",
      x: -18,
      y: -28,
      alignment: "center",
      renderLayer: 100,
      anchor: player,
    };
    if (
      !engine.setWorldText(textId, textSpec)
      || !engine.setWorldText(textId, { ...textSpec, x: -17 })
      || !engine.setWorldText(textId, textSpec)
      || !engine.setWorldText(textId, textSpec)
    ) {
      throw new Error("Top-down mass object world text setup failed.");
    }
  }, TOPDOWN_MASS_OBJECTS_BITMAP_FONT);

  await waitForPageFunction(
    page,
    "Top-down Shooter mass object bitmap text did not join the render budget scenario",
    ({ glyphCount }) => {
      const engine = globalThis.ferrumEngine;
      const frame = globalThis.ferrumTopdownMassObjectsSmokeFrame;
      return engine?.worldTextCount?.() === 1
        && engine?.worldTextGlyphCount?.() === glyphCount
        && frame !== undefined
        && frame.renderCommandCount >= frame.entityCount + glyphCount - 1;
    },
    timeoutMs,
    { glyphCount: TOPDOWN_MASS_OBJECTS_TEXT_GLYPH_COUNT },
  );
  return await page.evaluate(() => ({
    topdownMassObjectsSmoke: globalThis.ferrumTopdownMassObjectsSmokeFrame,
    rendererStats: globalThis.ferrumRuntime?.renderer?.stats?.(),
    entityCountAfterMassObjects: globalThis.ferrumEngine?.entityCount?.() ?? 0,
    spriteCountAfterMassObjects: globalThis.ferrumEngine?.spriteCount?.() ?? 0,
    worldTextCount: globalThis.ferrumEngine?.worldTextCount?.() ?? 0,
    worldTextGlyphCount: globalThis.ferrumEngine?.worldTextGlyphCount?.() ?? 0,
  }));
}

async function smokeTopdownTilemapBudget(page, timeoutMs) {
  await page.evaluate((spec) => {
    const engine = globalThis.ferrumEngine;
    if (!engine) {
      throw new Error("Top-down tilemap budget smoke requires window.ferrumEngine.");
    }
    engine.setGameSpec(spec);
    engine.clearParticles();
    engine.resetGame();
  }, TOPDOWN_TILEMAP_BUDGET_SMOKE_SPEC);

  await page.evaluate(() => {
    if (globalThis.ferrumTopdownSmokeStart) {
      globalThis.ferrumTopdownSmokeStart();
      return;
    }
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Enter", key: "Enter", bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "Enter", key: "Enter", bubbles: true }));
  });

  await waitForPageFunction(
    page,
    "Top-down tilemap budget smoke did not render the dense tilemap within renderer budgets",
    ({ expectedTileCount, maxDrawCalls, maxTextureSwitches }) => {
      const engine = globalThis.ferrumEngine;
      const stats = globalThis.ferrumRuntime?.renderer?.stats?.();
      return Boolean(
        engine?.gameState?.() === 1
        && stats
        && stats.renderCommandCount >= expectedTileCount
        && stats.spriteCount >= expectedTileCount
        && stats.drawCalls >= 1
        && stats.drawCalls <= maxDrawCalls
        && stats.textureSwitchCount <= maxTextureSwitches
      );
    },
    timeoutMs,
    {
      expectedTileCount: TOPDOWN_TILEMAP_BUDGET_TILE_COUNT,
      maxDrawCalls: TOPDOWN_TILEMAP_BUDGET_MAX_DRAW_CALLS,
      maxTextureSwitches: TOPDOWN_TILEMAP_BUDGET_MAX_TEXTURE_SWITCHES,
    },
  );

  return await page.evaluate((expectedTileCount) => {
    const stats = globalThis.ferrumRuntime?.renderer?.stats?.();
    const engine = globalThis.ferrumEngine;
    return {
      topdownTilemapBudgetSmoke: {
        expectedTileCount,
        gameState: engine?.gameState?.() ?? -1,
        entityCount: engine?.entityCount?.() ?? 0,
        engineSpriteCount: engine?.spriteCount?.() ?? 0,
        renderCommandCount: stats?.renderCommandCount ?? 0,
        spriteCount: stats?.spriteCount ?? 0,
        drawCalls: stats?.drawCalls ?? 0,
        batchCount: stats?.batchCount ?? 0,
        textureBindCount: stats?.textureBindCount ?? 0,
        textureSwitchCount: stats?.textureSwitchCount ?? 0,
        rendererStats: stats,
      },
    };
  }, TOPDOWN_TILEMAP_BUDGET_TILE_COUNT);
}

async function smokeTopdownSaveLoad(page, timeoutMs) {
  await page.evaluate((spec) => {
    const engine = globalThis.ferrumEngine;
    if (!engine) {
      throw new Error("Top-down save/load smoke requires window.ferrumEngine.");
    }
    engine.setGameSpec(spec);
    engine.clearParticles();
    engine.resetGame();
  }, TOPDOWN_EFFECT_SMOKE_SPEC);

  await page.evaluate(() => {
    if (globalThis.ferrumTopdownSmokeStart) {
      globalThis.ferrumTopdownSmokeStart();
      return;
    }
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Enter", key: "Enter", bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "Enter", key: "Enter", bubbles: true }));
  });
  await waitForPageFunction(
    page,
    "Top-down Shooter save/load smoke did not enter Playing state",
    () => globalThis.ferrumEngine?.gameState?.() === 1,
    timeoutMs,
  );
  await waitForPageFunction(
    page,
    "Top-down Shooter save/load smoke did not spawn an enemy",
    () => (globalThis.ferrumEngine?.entityCount?.() ?? 0) >= 2,
    timeoutMs,
  );

  await page.evaluate(() => {
    if (globalThis.ferrumTopdownSmokeFireAt) {
      globalThis.ferrumTopdownSmokeFireAt(1, 1);
      return;
    }
    const canvas = document.querySelector("canvas");
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("Top-down save/load smoke could not locate a canvas.");
    }
    const rect = canvas.getBoundingClientRect();
    const eventInit = {
      clientX: rect.left + 1,
      clientY: rect.top + 1,
      button: 0,
      bubbles: true,
    };
    canvas.dispatchEvent(new MouseEvent("mousemove", eventInit));
    canvas.dispatchEvent(new MouseEvent("mousedown", eventInit));
    window.dispatchEvent(new MouseEvent("mouseup", eventInit));
  });
  await waitForPageFunction(
    page,
    "Top-down Shooter save/load smoke did not spawn a bullet",
    () => (globalThis.ferrumEngine?.entityCount?.() ?? 0) >= 3,
    timeoutMs,
  );

  const report = await page.evaluate(() => {
    const engine = globalThis.ferrumEngine;
    if (!engine) {
      throw new Error("Top-down save/load smoke requires window.ferrumEngine.");
    }
    const savedGameState = captureGameplaySnapshot(0);
    const saved = savedGameState.builtInShooter;
    if (!saved) {
      throw new Error("Top-down save/load smoke could not capture a shooter snapshot.");
    }
    const savedHash = stableShooterStateSnapshot(saved);
    const beforeReset = {
      gameState: engine.gameState(),
      entityCount: engine.entityCount(),
      score: engine.score(),
    };
    engine.resetGame();
    const afterReset = {
      gameState: engine.gameState(),
      entityCount: engine.entityCount(),
      score: engine.score(),
    };
    const restored = engine.restoreShooterStateSnapshot?.(saved) === true;
    const restoredGameState = captureGameplaySnapshot(0);
    const restoredSnapshot = restoredGameState.builtInShooter;
    if (!restoredSnapshot) {
      throw new Error("Top-down save/load smoke could not recapture restored shooter state.");
    }
    const restoredHash = stableShooterStateSnapshot(restoredSnapshot);
    return {
      restored,
      savedHash,
      restoredHash,
      beforeReset,
      afterReset,
      afterRestore: {
        gameState: engine.gameState(),
        entityCount: engine.entityCount(),
        score: engine.score(),
      },
      savedGameState,
      restoredGameState,
      savedEntityCount: saved.entityCount,
      restoredEntityCount: restoredSnapshot.entityCount,
    };

    function captureGameplaySnapshot(frame) {
      return {
        format: "ferrum2d.game-state.snapshot",
        version: 2,
        frame,
        source: "ferrum-runtime",
        scene: {
          score: engine.score(),
          gameState: engine.gameState(),
          entityCount: engine.entityCount(),
          spriteCount: engine.spriteCount(),
          cameraX: engine.cameraX(),
          cameraY: engine.cameraY(),
        },
        builtInShooter: engine.captureShooterStateSnapshot?.(),
      };
    }

    function stableShooterStateSnapshot(snapshot) {
      return JSON.stringify({
        format: snapshot.format,
        version: snapshot.version,
        headerFloats: snapshot.headerFloats,
        headerU32s: snapshot.headerU32s,
        entityFloats: snapshot.entityFloats,
        entityU32s: snapshot.entityU32s,
        entityCount: snapshot.entityCount,
        floatsPerEntity: snapshot.floatsPerEntity,
        u32sPerEntity: snapshot.u32sPerEntity,
      });
    }
  });

  if (!report.restored) {
    throw new Error("Top-down save/load smoke restore returned false.");
  }
  if (report.savedHash !== report.restoredHash) {
    throw new Error(`Top-down save/load smoke hash mismatch:\n${JSON.stringify(report, null, 2)}`);
  }
  if (report.afterRestore.gameState !== report.beforeReset.gameState) {
    throw new Error(`Top-down save/load smoke did not restore gameState:\n${JSON.stringify(report, null, 2)}`);
  }
  if (report.afterRestore.entityCount !== report.beforeReset.entityCount) {
    throw new Error(`Top-down save/load smoke did not restore entityCount:\n${JSON.stringify(report, null, 2)}`);
  }
  const gameplayReplay = await compareTopdownSaveLoadGameplayReplay(report);
  if (!gameplayReplay.comparison.passed) {
    throw new Error(`Top-down save/load gameplay replay mismatch:\n${JSON.stringify(gameplayReplay, null, 2)}`);
  }
  const {
    savedGameState: _savedGameState,
    restoredGameState: _restoredGameState,
    ...smokeReport
  } = report;
  return { saveLoadSmoke: { ...smokeReport, gameplayReplay } };
}

async function compareTopdownSaveLoadGameplayReplay(report) {
  const {
    compareGameplayReplayRuns,
    createGameplayReplayRun,
  } = await import("../../packages/ferrum-web/dist/gameplayReplay.js");
  const {
    hashGameStateSnapshot,
  } = await import("../../packages/ferrum-web/dist/gameStateSnapshot.js");
  const expectedRun = createGameplayReplayRun([withGameStateSnapshotHash(report.savedGameState, hashGameStateSnapshot)]);
  const actualRun = createGameplayReplayRun([withGameStateSnapshotHash(report.restoredGameState, hashGameStateSnapshot)]);
  return {
    expectedHash: expectedRun.replayHash,
    actualHash: actualRun.replayHash,
    comparison: compareGameplayReplayRuns(expectedRun, actualRun),
  };
}

function withGameStateSnapshotHash(snapshot, hashGameStateSnapshot) {
  return {
    ...snapshot,
    snapshotHash: hashGameStateSnapshot(snapshot),
  };
}

async function smokeTopdownHd2d(page, timeoutMs) {
  const initial = await page.evaluate((spec) => {
    const engine = globalThis.ferrumEngine;
    if (!engine) {
      throw new Error("Top-down HD-2D smoke requires window.ferrumEngine.");
    }
    const resolved = engine.setGameSpec(spec);
    engine.resetGame();

    const bridgeFloorId = 1;
    const groundFloorId = 2;
    const path = engine.queryTilemapNavigationPath({
      fromX: 16,
      fromY: 16,
      toX: 80,
      toY: 16,
      heightSpan: { floorId: groundFloorId, elevation: 0, height: 8 },
      toHeightSpan: { floorId: bridgeFloorId, elevation: 12, height: 8 },
    });
    const underpassPath = engine.queryTilemapNavigationPath({
      fromX: 16,
      fromY: 16,
      toX: 80,
      toY: 16,
      heightSpan: { floorId: groundFloorId, elevation: 0, height: 8 },
    });
    return {
      projectileArc: resolved.projectileArc,
      path: path === undefined ? undefined : {
        pointCount: path.pointCount,
        points: path.points,
        distance: path.distance,
        floatsPerPoint: path.pointBuffer.length / Math.max(1, path.pointCount),
        debugLineCount: path.debugLineBuffer.lineCount,
      },
      underpassPath: underpassPath === undefined ? undefined : {
        pointCount: underpassPath.pointCount,
        points: underpassPath.points,
      },
    };
  }, TOPDOWN_HD2D_SMOKE_SPEC);

  if (!initial.projectileArc?.enabled) {
    throw new Error(`Top-down HD-2D smoke did not enable projectileArc:\n${JSON.stringify(initial, null, 2)}`);
  }
  if (!initial.path || initial.path.pointCount < 3) {
    throw new Error(`Top-down HD-2D smoke did not produce a bridge portal path:\n${JSON.stringify(initial, null, 2)}`);
  }
  if (initial.path.floatsPerPoint !== 5) {
    throw new Error(`Top-down HD-2D smoke path did not use 5-float HD-2D points:\n${JSON.stringify(initial, null, 2)}`);
  }
  if (!initial.underpassPath || initial.underpassPath.points.some((point) => point.heightSpan?.floorId !== 2)) {
    throw new Error(`Top-down HD-2D smoke did not preserve lower-floor bridge underpass path:\n${JSON.stringify(initial, null, 2)}`);
  }
  const floors = initial.path.points.map((point) => point.heightSpan?.floorId);
  if (!floors.includes(2) || !floors.includes(1)) {
    throw new Error(`Top-down HD-2D smoke path did not include ground and bridge floors:\n${JSON.stringify(initial, null, 2)}`);
  }

  await page.evaluate(() => {
    if (globalThis.ferrumTopdownSmokeStart) {
      globalThis.ferrumTopdownSmokeStart();
      return;
    }
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Enter", key: "Enter", bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "Enter", key: "Enter", bubbles: true }));
  });
  await waitForPageFunction(
    page,
    "Top-down HD-2D smoke did not enter Playing state",
    () => globalThis.ferrumEngine?.gameState?.() === 1,
    timeoutMs,
  );
  await waitForPageFunction(
    page,
    "Top-down HD-2D smoke did not render tile/entity commands",
    () => (globalThis.ferrumRuntime?.renderer?.stats?.().renderCommandCount ?? 0) > 0,
    timeoutMs,
  );

  return await page.evaluate((initialReport) => ({
    topdownHd2dSmoke: {
      ...initialReport,
      gameState: globalThis.ferrumEngine?.gameState?.() ?? -1,
      renderCommandCount: globalThis.ferrumRuntime?.renderer?.stats?.().renderCommandCount ?? 0,
      entityCount: globalThis.ferrumEngine?.entityCount?.() ?? 0,
    },
  }), initial);
}

async function smokeDestructibleTerrain(page, timeoutMs) {
  await waitForPageFunction(
    page,
    "Destructible terrain smoke did not observe the initial Top-down Shooter render",
    () => (globalThis.ferrumRuntime?.renderer?.stats?.().renderCommandCount ?? 0) > 0,
    timeoutMs,
  );

  const initial = await page.evaluate(() => {
    const engine = globalThis.ferrumEngine;
    const renderer = globalThis.ferrumRuntime?.renderer;
    if (!engine || !renderer) {
      throw new Error("Destructible terrain smoke requires window.ferrumEngine and window.ferrumRuntime.renderer.");
    }
    const target = { layerIndex: 1, column: 2, row: 1, x: 400, y: 240 };
    const beforeHit = engine.queryNearestTileObstacle({ x: target.x, y: target.y, maxDistance: 0 });
    const beforeRenderCommandCount = renderer.stats().renderCommandCount;
    const changed = engine.setShooterTilemapTilesRect(target.layerIndex, target.column, target.row, 1, 1, 0);
    const afterHit = engine.queryNearestTileObstacle({ x: target.x, y: target.y, maxDistance: 0 });
    return {
      target,
      changed,
      beforeHit,
      afterHit,
      beforeRenderCommandCount,
    };
  });

  if (!initial.beforeHit) {
    throw new Error("Destructible terrain smoke target did not start on a collision tile.");
  }
  if (!initial.changed) {
    throw new Error("Destructible terrain smoke target tile was not changed.");
  }
  if (initial.afterHit) {
    throw new Error("Destructible terrain smoke target still reports a collision hit after removal.");
  }

  await waitForPageFunction(
    page,
    "Destructible terrain smoke did not observe a rendered tile count drop",
    (beforeRenderCommandCount) => {
      const renderer = globalThis.ferrumRuntime?.renderer;
      return Boolean(renderer && renderer.stats().renderCommandCount < beforeRenderCommandCount);
    },
    timeoutMs,
    initial.beforeRenderCommandCount,
  );

  return await page.evaluate((initialReport) => ({
    destructibleTerrain: {
      ...initialReport,
      afterRenderCommandCount: globalThis.ferrumRuntime?.renderer?.stats?.().renderCommandCount ?? 0,
    },
  }), initial);
}


async function smokeSceneParticleEffect(page, timeoutMs, options) {
  await page.evaluate((seed) => {
    const engine = globalThis.ferrumEngine ?? globalThis.ferrumRuntime?.engine;
    if (!engine) {
      throw new Error("Scene effect smoke requires a Ferrum engine runtime.");
    }
    engine.clearParticles();
    engine.setParticleSeed(seed);
    engine.resetGame();
  }, options.seed);

  await waitForPageFunction(
    page,
    `${options.description} was not observed`,
    (minimumRenderCommandDelta) => {
      const runtime = globalThis.ferrumRuntime;
      const engine = globalThis.ferrumEngine ?? runtime?.engine;
      if (!engine || !runtime?.renderer) {
        return false;
      }
      const particleCount = engine.particleCount?.() ?? 0;
      const renderCommandCount = runtime.renderer.stats?.().renderCommandCount ?? engine.spriteCount?.() ?? 0;
      const entityCount = engine.entityCount?.() ?? 0;
      return engine.gameState?.() === 1
        && particleCount > 0
        && renderCommandCount >= entityCount + minimumRenderCommandDelta;
    },
    timeoutMs,
    options.minimumRenderCommandDelta,
  );

  return await page.evaluate(() => {
    const runtime = globalThis.ferrumRuntime;
    const engine = globalThis.ferrumEngine ?? runtime?.engine;
    return {
      effectSmoke: {
        particleCount: engine?.particleCount?.() ?? 0,
        renderCommandCount: runtime?.renderer?.stats?.().renderCommandCount ?? engine?.spriteCount?.() ?? 0,
        entityCount: engine?.entityCount?.() ?? 0,
        gameState: engine?.gameState?.() ?? -1,
      },
    };
  });
}

async function smokePhysicsSandbox(page, timeoutMs, demoId) {
  await page.evaluate(async (id) => {
    if (globalThis.ferrumPhysicsSandboxLoadDemo) {
      await globalThis.ferrumPhysicsSandboxLoadDemo(id);
    }
  }, demoId);

  const readFrame = async () => {
    const frame = await page.evaluate(() => globalThis.ferrumPhysicsSandboxSmokeFrame);
    if (frame.physicsStepError !== undefined) {
      throw new Error(`Physics scenario ${demoId} stopped its world: ${frame.physicsStepError}`);
    }
    return frame;
  };

  await waitForPageFunction(
    page,
    `Physics sandbox did not render debug lines for ${demoId}`,
    (expectedDemoId) => {
      const frame = globalThis.ferrumPhysicsSandboxSmokeFrame;
      const debugLinesEnabled = new URL(globalThis.location.href).searchParams.get("physicsDebugLines") !== "false";
      return Boolean(
        frame
        && frame.demoId === expectedDemoId
        && (frame.physicsStepError !== undefined || (
          frame.bodyCount >= 2
          && frame.visibleBodyCount >= 2
          && frame.worldTextCount > 0
          && (debugLinesEnabled
            ? frame.physicsDebugLineCount > 0 && frame.customDebugLineCount > 0
            : frame.physicsDebugLineCount === 0 && frame.customDebugLineCount === 0)
          && frame.frameCount > 1
        )),
      );
    },
    timeoutMs,
    demoId,
  );

  const initialFrame = await readFrame();
  const viewportCheck = demoId === "rigid-materials" ? await smokePhysicsLabViewport(page, timeoutMs) : undefined;
  const startStep = (viewportCheck ? await readFrame() : initialFrame).physicsStepCount;
  await waitForPageFunction(
    page,
    `Physics sandbox did not complete ${PHYSICS_SANDBOX_SUSTAINED_STEPS} additional physics steps for ${demoId}`,
    ({ expectedDemoId, target }) => {
      const frame = globalThis.ferrumPhysicsSandboxSmokeFrame;
      return frame?.demoId === expectedDemoId
        && (frame.physicsStepError !== undefined || frame.physicsStepCount >= target);
    },
    timeoutMs,
    { expectedDemoId: demoId, target: startStep + PHYSICS_SANDBOX_SUSTAINED_STEPS },
  );

  return { ...(viewportCheck ? { physicsViewport: viewportCheck } : {}), physicsSandbox: await readFrame() };
}

async function smokePhysicsDemoSuite(page, timeoutMs) {
  const reports = [];
  for (const demoId of PHYSICS_DEMO_SUITE) {
    let report;
    try { report = await smokePhysicsSandbox(page, timeoutMs, demoId); }
    catch (error) { throw new Error(`Physics scenario ${demoId} failed: ${error.message}`, { cause: error }); }
    reports.push(report.physicsSandbox);
  }
  return { physicsDemoSuite: reports };
}

function topdownEffectsObserved() {
  const frame = globalThis.ferrumTopdownSmokeFrame;
  return Boolean(
    frame
    && frame.maxEnemyFlashCommandCount > 0
    && frame.maxParticleCount > 0
    && frame.renderCommandCount > 0
    && globalThis.ferrumEngine?.gameState?.() === 1,
  );
}

function hasRenderedGreenPixels() {
  const report = readReport();
  return report.width > 0 && report.height > 0 && report.greenPixelCount > 25 && report.renderCommandCount > 0;

  function readReport() {
    function emptyReport(width = 0, height = 0) {
      return {
        width,
        height,
        greenPixelCount: 0,
        nonTransparentPixelCount: 0,
        warmPixelCount: 0,
        renderCommandCount: 0,
        entityCount: 0,
        gameState: -1,
      };
    }

    const canvas = document.querySelector("canvas");
    if (!(canvas instanceof HTMLCanvasElement)) {
      return emptyReport();
    }

    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true });
    if (!gl) {
      return emptyReport(canvas.width, canvas.height);
    }

    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

    let greenPixelCount = 0;
    let warmPixelCount = 0;
    let nonTransparentPixelCount = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const alpha = pixels[index + 3];
      if (alpha > 0) {
        nonTransparentPixelCount += 1;
      }
      if (green > 110 && red < 120 && blue < 170 && alpha > 200) {
        greenPixelCount += 1;
      }
      if (red > 160 && green > 80 && blue < 120 && alpha > 160) {
        warmPixelCount += 1;
      }
    }

    const runtime = globalThis.ferrumRuntime;
    return {
      width,
      height,
      greenPixelCount,
      warmPixelCount,
      nonTransparentPixelCount,
      renderCommandCount: runtime?.renderer?.stats?.().renderCommandCount ?? runtime?.engine?.spriteCount?.() ?? globalThis.ferrumEngine?.spriteCount?.() ?? 0,
      entityCount: runtime?.engine?.entityCount?.() ?? 0,
      gameState: runtime?.engine?.gameState?.() ?? -1,
    };
  }
}

function lightingObserved() {
  const stats = globalThis.ferrumRuntime?.renderer?.stats?.();
  const report = readReport();
  return Boolean(
    stats
    && stats.lightingDrawCalls >= 2
    && stats.pointLightCount >= 1
    && stats.tileOccluderCount >= 1
    && stats.shadowDrawCalls >= 1
    && stats.shadowCasterCount >= 1
    && report.warmPixelCount > 25
    && report.renderCommandCount > 0,
  );

  function readReport() {
    function emptyReport(width = 0, height = 0) {
      return {
        width,
        height,
        warmPixelCount: 0,
        renderCommandCount: 0,
      };
    }

    const canvas = document.querySelector("canvas");
    if (!(canvas instanceof HTMLCanvasElement)) {
      return emptyReport();
    }

    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true });
    if (!gl) {
      return emptyReport(canvas.width, canvas.height);
    }

    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

    let warmPixelCount = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const alpha = pixels[index + 3];
      if (red > 160 && green > 80 && blue < 120 && alpha > 160) {
        warmPixelCount += 1;
      }
    }

    const runtime = globalThis.ferrumRuntime;
    return {
      width,
      height,
      warmPixelCount,
      renderCommandCount: runtime?.renderer?.stats?.().renderCommandCount ?? runtime?.engine?.spriteCount?.() ?? globalThis.ferrumEngine?.spriteCount?.() ?? 0,
    };
  }
}

function materialObserved() {
  const stats = globalThis.ferrumRuntime?.renderer?.stats?.();
  const report = readReport();
  return Boolean(
    stats
    && stats.renderCommandCount > 0
    && stats.drawCalls >= 5
    && report.greenPixelCount > 25,
  );

  function readReport() {
    const canvas = document.querySelector("canvas");
    if (!(canvas instanceof HTMLCanvasElement)) {
      return { greenPixelCount: 0 };
    }

    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true });
    if (!gl) {
      return { greenPixelCount: 0 };
    }

    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

    let greenPixelCount = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const alpha = pixels[index + 3];
      if (green > 110 && red < 120 && blue < 170 && alpha > 200) {
        greenPixelCount += 1;
      }
    }
    return { greenPixelCount };
  }
}

function canvasReport() {
  const canvas = document.querySelector("canvas");
  if (!(canvas instanceof HTMLCanvasElement)) {
    return emptyReport();
  }

  const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true });
  if (!gl) {
    return emptyReport(canvas.width, canvas.height);
  }

  const width = gl.drawingBufferWidth;
  const height = gl.drawingBufferHeight;
  const pixels = new Uint8Array(width * height * 4);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

  let greenPixelCount = 0;
  let warmPixelCount = 0;
  let nonTransparentPixelCount = 0;
  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const alpha = pixels[index + 3];
    if (alpha > 0) {
      nonTransparentPixelCount += 1;
    }
    if (green > 110 && red < 120 && blue < 170 && alpha > 200) {
      greenPixelCount += 1;
    }
    if (red > 160 && green > 80 && blue < 120 && alpha > 160) {
      warmPixelCount += 1;
    }
  }

  const runtime = globalThis.ferrumRuntime;
  return {
    width,
    height,
    greenPixelCount,
    warmPixelCount,
    nonTransparentPixelCount,
    renderCommandCount: runtime?.renderer?.stats?.().renderCommandCount ?? runtime?.engine?.spriteCount?.() ?? globalThis.ferrumEngine?.spriteCount?.() ?? 0,
    entityCount: runtime?.engine?.entityCount?.() ?? 0,
    gameState: runtime?.engine?.gameState?.() ?? -1,
  };

  function emptyReport(width = 0, height = 0) {
    return {
      width,
      height,
      greenPixelCount: 0,
      warmPixelCount: 0,
      nonTransparentPixelCount: 0,
      renderCommandCount: 0,
      entityCount: 0,
      gameState: -1,
    };
  }
}

function canvasScreenshotSummary() {
  const canvas = document.querySelector("canvas");
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error("screenshot capture requires a canvas element.");
  }

  const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true });
  if (!gl) {
    throw new Error("screenshot capture requires a WebGL2 canvas.");
  }

  const width = gl.drawingBufferWidth;
  const height = gl.drawingBufferHeight;
  const pixels = new Uint8Array(width * height * 4);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

  let hash = 0x811c9dc5;
  let redTotal = 0;
  let greenTotal = 0;
  let blueTotal = 0;
  let alphaTotal = 0;
  let opaqueCount = 0;
  let nonTransparentCount = 0;
  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const alpha = pixels[index + 3];
    redTotal += red;
    greenTotal += green;
    blueTotal += blue;
    alphaTotal += alpha;
    if (alpha >= 255) {
      opaqueCount += 1;
    }
    if (alpha > 0) {
      nonTransparentCount += 1;
    }
    hash = fnvByte(hash, red);
    hash = fnvByte(hash, green);
    hash = fnvByte(hash, blue);
    hash = fnvByte(hash, alpha);
  }
  hash = fnvByte(hash, width & 0xff);
  hash = fnvByte(hash, height & 0xff);

  const pixelCount = width * height;
  return {
    format: "ferrum-screenshot-capture-summary",
    version: 1,
    width,
    height,
    pixelCount,
    opaquePixelRatio: opaqueCount / pixelCount,
    nonTransparentPixelRatio: nonTransparentCount / pixelCount,
    averageColor: {
      r: redTotal / (pixelCount * 255),
      g: greenTotal / (pixelCount * 255),
      b: blueTotal / (pixelCount * 255),
      a: alphaTotal / (pixelCount * 255),
    },
    contentHash: hash.toString(16).padStart(8, "0"),
  };

  function fnvByte(current, byte) {
    return Math.imul((current ^ byte) >>> 0, 0x01000193) >>> 0;
  }
}

function closeServer(serverInstance) {
  if (!serverInstance) {
    return Promise.resolve();
  }
  return new Promise((resolveClose, rejectClose) => {
    serverInstance.close((error) => {
      if (error) {
        rejectClose(error);
      } else {
        resolveClose();
      }
    });
  });
}

function describeError(error) {
  return error instanceof Error ? error.message : String(error);
}
