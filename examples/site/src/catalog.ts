import type { ExampleStart } from "./example";
import { breakoutCopy } from "./examples/breakout/messages";
import { collisionCopy } from "./examples/collision/messages";
import { inputCopy } from "./examples/input/messages";
import { cameraCopy } from "./examples/camera/messages";
import { movementCopy } from "./examples/movement/messages";
import { platformerCopy } from "./examples/platformer/messages";
import { spriteCopy } from "./examples/sprite/messages";
import { tilemapCopy } from "./examples/tilemap/messages";
import { animationCopy } from "./examples/animation/messages";
import { layersCopy } from "./examples/layers/messages";
import { textCopy } from "./examples/text/messages";
import { massDrawCopy } from "./examples/mass-draw/messages";
import { pixelPerfectCopy } from "./examples/pixel-perfect/messages";
import { rigidBodiesCopy } from "./examples/rigid-bodies/messages";
import { physicsQueriesCopy } from "./examples/physics-queries/messages";
import { particlesCopy } from "./examples/particles/messages";
import { lightingCopy } from "./examples/lighting/messages";
import { postprocessCopy } from "./examples/postprocess/messages";
import { audioCopy } from "./examples/audio/messages";
import { gameUiCopy } from "./examples/game-ui/messages";
import { saveLoadCopy } from "./examples/save-load/messages";
import { sceneTransitionCopy } from "./examples/scene-transition/messages";
import { interactionCopy } from "./examples/interaction/messages";
import { navigationCopy } from "./examples/navigation/messages";
import { dialogueCopy } from "./examples/dialogue/messages";
import { cutsceneCopy } from "./examples/cutscene/messages";
import { hudCopy } from "./examples/hud/messages";
import { projectilesCopy } from "./examples/projectiles/messages";
import { behaviorFsmCopy } from "./examples/behavior-fsm/messages";
import { topdownShooterCopy } from "./examples/topdown-shooter/messages";
import { jointsCopy } from "./examples/joints/messages";
import { fastCollisionsCopy } from "./examples/fast-collisions/messages";
import { destructibleTerrainCopy } from "./examples/destructible-terrain/messages";
import { spriteMaterialsCopy } from "./examples/sprite-materials/messages";
import { pixelPostprocessCopy } from "./examples/pixel-postprocess/messages";
import { assetLoadingCopy } from "./examples/asset-loading/messages";
import { levelStreamingCopy } from "./examples/level-streaming/messages";
import { shadowsCopy } from "./examples/hd2d-shadows/messages";
import { effectsCopy } from "./examples/hd2d-effects/messages";
import { attachmentsCopy } from "./examples/attachments/messages";
import { hd2dMovementCopy } from "./examples/hd2d-movement/messages";
import { impactsCopy } from "./examples/impacts/messages";
import { stackingCopy } from "./examples/stacking/messages";
import { collisionFiltersCopy } from "./examples/collision-filters/messages";
import { physicsTicksCopy } from "./examples/physics-ticks/messages";
import { rewindCopy } from "./examples/rewind/messages";
import { ropeBridgeCopy } from "./examples/rope-bridge/messages";
import { vehicleCopy } from "./examples/vehicle/messages";
import { buoyancyCopy } from "./examples/buoyancy/messages";
import { centerOfMassCopy } from "./examples/center-of-mass/messages";
import { pinballCopy } from "./examples/pinball/messages";
import { catapultCopy } from "./examples/catapult/messages";
import type { LocalizedText } from "./locale";

/** Groups in display order, from individual engine features to games and tools. */
export const groups = [
  { id: "drawing", title: { ko: "그리기", en: "Rendering" }, icon: "image" },
  { id: "motion", title: { ko: "움직임과 화면", en: "Movement & View" }, icon: "move" },
  { id: "physics", title: { ko: "충돌과 물리", en: "Collision & Physics" }, icon: "atom" },
  { id: "machines", title: { ko: "물리 장치", en: "Physics Machines" }, icon: "hammer" },
  { id: "effects", title: { ko: "효과와 소리", en: "Effects & Audio" }, icon: "sparkles" },
  { id: "gameplay", title: { ko: "게임플레이", en: "Gameplay" }, icon: "mouse-pointer-click" },
  { id: "systems", title: { ko: "게임 구성", en: "Game Systems" }, icon: "puzzle" },
  { id: "hd2d", title: { ko: "HD-2D", en: "HD-2D" }, icon: "layout-grid" },
  { id: "games", title: { ko: "게임 데모", en: "Game Demos" }, icon: "gamepad-2" },
  { id: "tools", title: { ko: "도구", en: "Tools" }, icon: "wrench" },
] as const;

export type GroupId = (typeof groups)[number]["id"];

type Size = { width: number; height: number };
/** A planar example shows a world and keeps its ratio. A spatial example has a camera instead of planar
 * world bounds, so it gives only the display ratio. */
type Presentation = { world: Size; viewport?: never } | { viewport: Size; world?: never };

/** An example that runs inside the site, opened with `?example=<id>`. Everything here is data the frame
 * shows; the module behind `load` runs the engine. */
export type SiteExample = Presentation & {
  id: string;
  group: Exclude<GroupId, "tools">;
  title: LocalizedText;
  /** One sentence: what this example shows. */
  summary: LocalizedText;
  thumbnail?: string;
  /** "볼 것": two or three short sentences. */
  observe: readonly LocalizedText[];
  /** The "설명" tab. */
  about: { useCase: LocalizedText; steps: readonly LocalizedText[]; reading: LocalizedText };
  /** The "API" tab: the calls this example makes. */
  api: readonly { name: string; text: LocalizedText }[];
  /** Adds the "이벤트" tab for lines the example reports with `host.event`. */
  events?: boolean;
  /** Adds a Game Spec tab for the document shown by the example. */
  gameSpec?: boolean;
  /** Repository paths of this example's files. */
  sources: readonly string[];
  load(): Promise<ExampleStart>;
  /** The main source file, shown in the "소스" tab. */
  code(): Promise<string>;
};

export const examples: readonly SiteExample[] = [
  {
    id: "sprite",
    group: "drawing",
    ...spriteCopy,
    thumbnail: "thumbs/example-sprite.jpg",
    world: { width: 640, height: 384 },
    sources: [
      "examples/site/src/examples/sprite/index.ts",
      "examples/site/src/examples/sprite/scene.json",
      "examples/site/src/examples/sprite/messages.ts",
      "scripts/assets/build-example-sprite.mjs",
    ],
    load: () => import("./examples/sprite/index").then(module => module.default),
    code: () => import("./examples/sprite/index.ts?raw").then(module => module.default),
  },
  {
    id: "layers",
    group: "drawing",
    ...layersCopy,
    thumbnail: "thumbs/example-layers.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/layers/index.ts",
      "examples/site/src/examples/layers/scene.json",
      "examples/site/src/examples/layers/messages.ts",
      "scripts/assets/build-example-layers.mjs",
    ],
    load: () => import("./examples/layers/index").then(module => module.default),
    code: () => import("./examples/layers/index.ts?raw").then(module => module.default),
  },
  {
    id: "tilemap",
    group: "drawing",
    ...tilemapCopy,
    // Captured from this example at 402 × 241 (the starting map with grid lines on).
    thumbnail: "thumbs/example-tilemap.jpg",
    world: { width: 640, height: 384 },
    sources: [
      "examples/site/src/examples/tilemap/index.ts",
      "examples/site/src/examples/tilemap/scene.json",
      "examples/site/src/examples/tilemap/messages.ts",
      "scripts/assets/build-example-tilemap.mjs",
    ],
    load: () => import("./examples/tilemap/index").then(module => module.default),
    code: () => import("./examples/tilemap/index.ts?raw").then(module => module.default),
  },
  {
    id: "animation",
    group: "drawing",
    ...animationCopy,
    thumbnail: "thumbs/example-animation.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/animation/index.ts",
      "examples/site/src/examples/animation/scene.json",
      "examples/site/src/examples/animation/messages.ts",
      "scripts/assets/build-example-animation.mjs",
    ],
    load: () => import("./examples/animation/index").then(module => module.default),
    code: () => import("./examples/animation/index.ts?raw").then(module => module.default),
  },
  {
    id: "text",
    group: "drawing",
    ...textCopy,
    thumbnail: "thumbs/example-text.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/text/index.ts",
      "examples/site/src/examples/text/scene.json",
      "examples/site/src/examples/text/messages.ts",
      "scripts/assets/build-example-text.mjs",
    ],
    load: () => import("./examples/text/index").then(module => module.default),
    code: () => import("./examples/text/index.ts?raw").then(module => module.default),
  },
  {
    id: "mass-draw",
    group: "drawing",
    ...massDrawCopy,
    thumbnail: "thumbs/example-mass-draw.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/mass-draw/index.ts",
      "examples/site/src/examples/mass-draw/scene.json",
      "examples/site/src/examples/mass-draw/messages.ts",
      "scripts/assets/build-example-mass-draw.mjs",
    ],
    load: () => import("./examples/mass-draw/index").then(module => module.default),
    code: () => import("./examples/mass-draw/index.ts?raw").then(module => module.default),
  },
  {
    id: "sprite-materials",
    group: "drawing",
    ...spriteMaterialsCopy,
    thumbnail: "thumbs/example-sprite-materials.jpg",
    world: { width: 640, height: 384 },
    sources: [
      "examples/site/src/examples/sprite-materials/index.ts",
      "examples/site/src/examples/sprite-materials/scene.json",
      "examples/site/src/examples/sprite-materials/messages.ts",
      "scripts/assets/build-example-sprite-materials.mjs",
    ],
    load: () => import("./examples/sprite-materials/index").then(module => module.default),
    code: () => import("./examples/sprite-materials/index.ts?raw").then(module => module.default),
  },
  {
    id: "pixel-postprocess",
    group: "drawing",
    ...pixelPostprocessCopy,
    thumbnail: "thumbs/example-pixel-postprocess.jpg",
    world: { width: 640, height: 384 },
    sources: [
      "examples/site/src/examples/pixel-postprocess/index.ts",
      "examples/site/src/examples/pixel-postprocess/scene.json",
      "examples/site/src/examples/pixel-postprocess/messages.ts",
      "examples/site/src/examples/pixel-postprocess/palette.json",
      "scripts/assets/build-example-pixel-postprocess.mjs",
    ],
    load: () => import("./examples/pixel-postprocess/index").then(module => module.default),
    code: () => import("./examples/pixel-postprocess/index.ts?raw").then(module => module.default),
  },
  {
    id: "input",
    group: "motion",
    ...inputCopy,
    // Captured from this example at 402 × 241 (the robot walking right with marks behind it).
    thumbnail: "thumbs/example-input.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/input/index.ts",
      "examples/site/src/examples/input/scene.json",
      "examples/site/src/examples/input/messages.ts",
      "scripts/assets/build-example-input.mjs",
      "scripts/assets/site-walker.mjs",
    ],
    load: () => import("./examples/input/index").then(module => module.default),
    code: () => import("./examples/input/index.ts?raw").then(module => module.default),
  },
  {
    id: "camera",
    group: "motion",
    ...cameraCopy,
    // Captured from this example at 402 × 241 (the robot by the lake, with the minimap).
    thumbnail: "thumbs/example-camera.jpg",
    world: { width: 1280, height: 768 },
    events: false,
    sources: [
      "examples/site/src/examples/camera/index.ts",
      "examples/site/src/examples/camera/scene.json",
      "examples/site/src/examples/camera/messages.ts",
      "examples/site/src/examples/camera/town-blocks.json",
      "scripts/assets/build-example-camera.mjs",
      "scripts/assets/site-walker.mjs",
    ],
    load: () => import("./examples/camera/index").then(module => module.default),
    code: () => import("./examples/camera/index.ts?raw").then(module => module.default),
  },
  {
    id: "pixel-perfect",
    group: "motion",
    ...pixelPerfectCopy,
    thumbnail: "thumbs/example-pixel-perfect.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/pixel-perfect/index.ts",
      "examples/site/src/examples/pixel-perfect/scene.json",
      "examples/site/src/examples/pixel-perfect/messages.ts",
      "scripts/assets/build-example-pixel-perfect.mjs",
    ],
    load: () => import("./examples/pixel-perfect/index").then(module => module.default),
    code: () => import("./examples/pixel-perfect/index.ts?raw").then(module => module.default),
  },
  {
    id: "collision",
    group: "physics",
    ...collisionCopy,
    // Captured from this example at 402 × 241 (the robot inside the trigger zone, collision shapes on).
    thumbnail: "thumbs/example-collision.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/collision/index.ts",
      "examples/site/src/examples/collision/scene.json",
      "examples/site/src/examples/collision/messages.ts",
      "scripts/assets/build-example-collision.mjs",
      "scripts/assets/site-walker.mjs",
    ],
    load: () => import("./examples/collision/index").then(module => module.default),
    code: () => import("./examples/collision/index.ts?raw").then(module => module.default),
  },
  {
    id: "movement",
    group: "physics",
    ...movementCopy,
    // Captured from this example at 402 × 241 (the robot riding the moving platform).
    thumbnail: "thumbs/example-movement.jpg",
    world: { width: 800, height: 480 },
    events: true,
    sources: [
      "examples/site/src/examples/movement/index.ts",
      "examples/site/src/examples/movement/scene.json",
      "examples/site/src/examples/movement/messages.ts",
      "scripts/assets/build-example-movement.mjs",
    ],
    load: () => import("./examples/movement/index").then(module => module.default),
    code: () => import("./examples/movement/index.ts?raw").then(module => module.default),
  },
  {
    id: "rigid-bodies",
    group: "physics",
    ...rigidBodiesCopy,
    thumbnail: "thumbs/example-rigid-bodies.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/rigid-bodies/index.ts",
      "examples/site/src/examples/rigid-bodies/scene.json",
      "examples/site/src/examples/rigid-bodies/messages.ts",
      "scripts/assets/build-example-rigid-bodies.mjs",
    ],
    load: () => import("./examples/rigid-bodies/index").then(module => module.default),
    code: () => import("./examples/rigid-bodies/index.ts?raw").then(module => module.default),
  },
  {
    id: "stacking",
    group: "physics",
    ...stackingCopy,
    thumbnail: "thumbs/example-stacking.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/stacking/index.ts",
      "examples/site/src/examples/stacking/scene.json",
      "examples/site/src/examples/stacking/messages.ts",
      "scripts/assets/build-example-stacking.mjs",
    ],
    load: () => import("./examples/stacking/index").then(module => module.default),
    code: () => import("./examples/stacking/index.ts?raw").then(module => module.default),
  },
  {
    id: "collision-filters",
    group: "physics",
    ...collisionFiltersCopy,
    thumbnail: "thumbs/example-collision-filters.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/collision-filters/index.ts",
      "examples/site/src/examples/collision-filters/scene.json",
      "examples/site/src/examples/collision-filters/messages.ts",
      "scripts/assets/build-example-collision-filters.mjs",
    ],
    load: () => import("./examples/collision-filters/index").then(module => module.default),
    code: () => import("./examples/collision-filters/index.ts?raw").then(module => module.default),
  },
  {
    id: "impacts",
    group: "physics",
    ...impactsCopy,
    thumbnail: "thumbs/example-impacts.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/impacts/index.ts",
      "examples/site/src/examples/impacts/scene.json",
      "examples/site/src/examples/impacts/messages.ts",
      "scripts/assets/build-example-impacts.mjs",
    ],
    load: () => import("./examples/impacts/index").then(module => module.default),
    code: () => import("./examples/impacts/index.ts?raw").then(module => module.default),
  },
  {
    id: "physics-queries",
    group: "physics",
    ...physicsQueriesCopy,
    thumbnail: "thumbs/example-physics-queries.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/physics-queries/index.ts",
      "examples/site/src/examples/physics-queries/scene.json",
      "examples/site/src/examples/physics-queries/messages.ts",
      "scripts/assets/build-example-physics-queries.mjs",
    ],
    load: () => import("./examples/physics-queries/index").then(module => module.default),
    code: () => import("./examples/physics-queries/index.ts?raw").then(module => module.default),
  },
  {
    id: "fast-collisions",
    group: "physics",
    ...fastCollisionsCopy,
    thumbnail: "thumbs/example-fast-collisions.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/fast-collisions/index.ts",
      "examples/site/src/examples/fast-collisions/scene.json",
      "examples/site/src/examples/fast-collisions/messages.ts",
      "scripts/assets/build-example-fast-collisions.mjs",
    ],
    load: () => import("./examples/fast-collisions/index").then(module => module.default),
    code: () => import("./examples/fast-collisions/index.ts?raw").then(module => module.default),
  },
  {
    id: "physics-ticks",
    group: "physics",
    ...physicsTicksCopy,
    thumbnail: "thumbs/example-physics-ticks.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/physics-ticks/index.ts",
      "examples/site/src/examples/physics-ticks/scene.json",
      "examples/site/src/examples/physics-ticks/messages.ts",
      "scripts/assets/build-example-physics-ticks.mjs",
    ],
    load: () => import("./examples/physics-ticks/index").then(module => module.default),
    code: () => import("./examples/physics-ticks/index.ts?raw").then(module => module.default),
  },
  {
    id: "joints",
    group: "machines",
    ...jointsCopy,
    thumbnail: "thumbs/example-joints.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/joints/index.ts",
      "examples/site/src/examples/joints/scene.json",
      "examples/site/src/examples/joints/messages.ts",
      "scripts/assets/build-example-joints.mjs",
    ],
    load: () => import("./examples/joints/index").then(module => module.default),
    code: () => import("./examples/joints/index.ts?raw").then(module => module.default),
  },
  {
    id: "rope-bridge",
    group: "machines",
    ...ropeBridgeCopy,
    thumbnail: "thumbs/example-rope-bridge.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/rope-bridge/index.ts",
      "examples/site/src/examples/rope-bridge/scene.json",
      "examples/site/src/examples/rope-bridge/messages.ts",
      "scripts/assets/build-example-rope-bridge.mjs",
    ],
    load: () => import("./examples/rope-bridge/index").then(module => module.default),
    code: () => import("./examples/rope-bridge/index.ts?raw").then(module => module.default),
  },
  {
    id: "vehicle",
    group: "machines",
    ...vehicleCopy,
    thumbnail: "thumbs/example-vehicle.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/vehicle/index.ts",
      "examples/site/src/examples/vehicle/scene.json",
      "examples/site/src/examples/vehicle/messages.ts",
      "scripts/assets/build-example-vehicle.mjs",
    ],
    load: () => import("./examples/vehicle/index").then(module => module.default),
    code: () => import("./examples/vehicle/index.ts?raw").then(module => module.default),
  },
  {
    id: "buoyancy",
    group: "machines",
    ...buoyancyCopy,
    thumbnail: "thumbs/example-buoyancy.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/buoyancy/index.ts",
      "examples/site/src/examples/buoyancy/scene.json",
      "examples/site/src/examples/buoyancy/messages.ts",
      "scripts/assets/build-example-buoyancy.mjs",
    ],
    load: () => import("./examples/buoyancy/index").then(module => module.default),
    code: () => import("./examples/buoyancy/index.ts?raw").then(module => module.default),
  },
  {
    id: "center-of-mass",
    group: "machines",
    ...centerOfMassCopy,
    thumbnail: "thumbs/example-center-of-mass.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/center-of-mass/index.ts",
      "examples/site/src/examples/center-of-mass/scene.json",
      "examples/site/src/examples/center-of-mass/messages.ts",
      "scripts/assets/build-example-center-of-mass.mjs",
    ],
    load: () => import("./examples/center-of-mass/index").then(module => module.default),
    code: () => import("./examples/center-of-mass/index.ts?raw").then(module => module.default),
  },
  {
    id: "destructible-terrain",
    group: "machines",
    ...destructibleTerrainCopy,
    thumbnail: "thumbs/example-destructible-terrain.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/destructible-terrain/index.ts",
      "examples/site/src/examples/destructible-terrain/scene.json",
      "examples/site/src/examples/destructible-terrain/messages.ts",
      "scripts/assets/build-example-destructible-terrain.mjs",
    ],
    load: () => import("./examples/destructible-terrain/index").then(module => module.default),
    code: () => import("./examples/destructible-terrain/index.ts?raw").then(module => module.default),
  },
  {
    id: "rewind",
    group: "machines",
    ...rewindCopy,
    thumbnail: "thumbs/example-rewind.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/rewind/index.ts",
      "examples/site/src/examples/rewind/scene.json",
      "examples/site/src/examples/rewind/messages.ts",
      "scripts/assets/build-example-rewind.mjs",
    ],
    load: () => import("./examples/rewind/index").then(module => module.default),
    code: () => import("./examples/rewind/index.ts?raw").then(module => module.default),
  },
  {
    id: "particles",
    group: "effects",
    ...particlesCopy,
    thumbnail: "thumbs/example-particles.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/particles/index.ts",
      "examples/site/src/examples/particles/scene.json",
      "examples/site/src/examples/particles/messages.ts",
      "scripts/assets/build-example-particles.mjs",
    ],
    load: () => import("./examples/particles/index").then(module => module.default),
    code: () => import("./examples/particles/index.ts?raw").then(module => module.default),
  },
  {
    id: "lighting",
    group: "effects",
    ...lightingCopy,
    thumbnail: "thumbs/example-lighting.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/lighting/index.ts",
      "examples/site/src/examples/lighting/scene.json",
      "examples/site/src/examples/lighting/messages.ts",
      "scripts/assets/build-example-lighting.mjs",
    ],
    load: () => import("./examples/lighting/index").then(module => module.default),
    code: () => import("./examples/lighting/index.ts?raw").then(module => module.default),
  },
  {
    id: "postprocess",
    group: "effects",
    ...postprocessCopy,
    thumbnail: "thumbs/example-postprocess.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/postprocess/index.ts",
      "examples/site/src/examples/postprocess/scene.json",
      "examples/site/src/examples/postprocess/messages.ts",
      "scripts/assets/build-example-postprocess.mjs",
    ],
    load: () => import("./examples/postprocess/index").then(module => module.default),
    code: () => import("./examples/postprocess/index.ts?raw").then(module => module.default),
  },
  {
    id: "audio",
    group: "effects",
    ...audioCopy,
    thumbnail: "thumbs/example-audio.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/audio/index.ts",
      "examples/site/src/examples/audio/scene.json",
      "examples/site/src/examples/audio/messages.ts",
      "scripts/assets/build-example-audio.mjs",
    ],
    load: () => import("./examples/audio/index").then(module => module.default),
    code: () => import("./examples/audio/index.ts?raw").then(module => module.default),
  },
  {
    id: "interaction",
    group: "gameplay",
    ...interactionCopy,
    thumbnail: "thumbs/example-interaction.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/interaction/index.ts",
      "examples/site/src/examples/interaction/scene.json",
      "examples/site/src/examples/interaction/messages.ts",
      "scripts/assets/build-example-interaction.mjs",
    ],
    load: () => import("./examples/interaction/index").then(module => module.default),
    code: () => import("./examples/interaction/index.ts?raw").then(module => module.default),
  },
  {
    id: "navigation",
    group: "gameplay",
    ...navigationCopy,
    thumbnail: "thumbs/example-navigation.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/navigation/index.ts",
      "examples/site/src/examples/navigation/scene.json",
      "examples/site/src/examples/navigation/messages.ts",
      "scripts/assets/build-example-navigation.mjs",
    ],
    load: () => import("./examples/navigation/index").then(module => module.default),
    code: () => import("./examples/navigation/index.ts?raw").then(module => module.default),
  },
  {
    id: "dialogue",
    group: "gameplay",
    ...dialogueCopy,
    thumbnail: "thumbs/example-dialogue.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/dialogue/index.ts",
      "examples/site/src/examples/dialogue/scene.json",
      "examples/site/src/examples/dialogue/messages.ts",
      "scripts/assets/build-example-dialogue.mjs",
    ],
    load: () => import("./examples/dialogue/index").then(module => module.default),
    code: () => import("./examples/dialogue/index.ts?raw").then(module => module.default),
  },
  {
    id: "cutscene",
    group: "gameplay",
    ...cutsceneCopy,
    thumbnail: "thumbs/example-cutscene.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/cutscene/index.ts",
      "examples/site/src/examples/cutscene/scene.json",
      "examples/site/src/examples/cutscene/messages.ts",
      "scripts/assets/build-example-cutscene.mjs",
    ],
    load: () => import("./examples/cutscene/index").then(module => module.default),
    code: () => import("./examples/cutscene/index.ts?raw").then(module => module.default),
  },
  {
    id: "projectiles",
    group: "gameplay",
    ...projectilesCopy,
    thumbnail: "thumbs/example-projectiles.jpg",
    world: { width: 640, height: 384 },
    sources: [
      "examples/site/src/examples/projectiles/index.ts",
      "examples/site/src/examples/projectiles/scene.json",
      "examples/site/src/examples/projectiles/messages.ts",
      "scripts/assets/build-example-projectiles.mjs",
    ],
    load: () => import("./examples/projectiles/index").then(module => module.default),
    code: () => import("./examples/projectiles/index.ts?raw").then(module => module.default),
  },
  {
    id: "behavior-fsm",
    group: "gameplay",
    ...behaviorFsmCopy,
    thumbnail: "thumbs/example-behavior-fsm.jpg",
    world: { width: 640, height: 384 },
    sources: [
      "examples/site/src/examples/behavior-fsm/index.ts",
      "examples/site/src/examples/behavior-fsm/scene.json",
      "examples/site/src/examples/behavior-fsm/messages.ts",
      "scripts/assets/build-example-behavior-fsm.mjs",
    ],
    load: () => import("./examples/behavior-fsm/index").then(module => module.default),
    code: () => import("./examples/behavior-fsm/index.ts?raw").then(module => module.default),
  },
  {
    id: "game-ui",
    group: "systems",
    ...gameUiCopy,
    thumbnail: "thumbs/example-game-ui.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/game-ui/index.ts",
      "examples/site/src/examples/game-ui/scene.json",
      "examples/site/src/examples/game-ui/messages.ts",
      "scripts/assets/build-example-game-ui.mjs",
    ],
    load: () => import("./examples/game-ui/index").then(module => module.default),
    code: () => import("./examples/game-ui/index.ts?raw").then(module => module.default),
  },
  {
    id: "scene-transition",
    group: "systems",
    ...sceneTransitionCopy,
    thumbnail: "thumbs/example-scene-transition.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/scene-transition/index.ts",
      "examples/site/src/examples/scene-transition/scene.json",
      "examples/site/src/examples/scene-transition/messages.ts",
      "scripts/assets/build-example-scene-transition.mjs",
    ],
    load: () => import("./examples/scene-transition/index").then(module => module.default),
    code: () => import("./examples/scene-transition/index.ts?raw").then(module => module.default),
  },
  {
    id: "save-load",
    group: "systems",
    ...saveLoadCopy,
    thumbnail: "thumbs/example-save-load.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/save-load/index.ts",
      "examples/site/src/examples/save-load/scene.json",
      "examples/site/src/examples/save-load/messages.ts",
      "examples/site/src/examples/save-load/platform.ts",
      "scripts/assets/build-example-save-load.mjs",
    ],
    load: () => import("./examples/save-load/index").then(module => module.default),
    code: () => import("./examples/save-load/index.ts?raw").then(module => module.default),
  },
  {
    id: "hud",
    group: "systems",
    ...hudCopy,
    thumbnail: "thumbs/example-hud.jpg",
    world: { width: 640, height: 384 },
    events: false,
    sources: [
      "examples/site/src/examples/hud/index.ts",
      "examples/site/src/examples/hud/scene.json",
      "examples/site/src/examples/hud/messages.ts",
      "scripts/assets/build-example-hud.mjs",
    ],
    load: () => import("./examples/hud/index").then(module => module.default),
    code: () => import("./examples/hud/index.ts?raw").then(module => module.default),
  },
  {
    id: "asset-loading",
    group: "systems",
    ...assetLoadingCopy,
    thumbnail: "thumbs/example-asset-loading.jpg",
    events: true,
    world: { width: 640, height: 384 },
    sources: [
      "examples/site/src/examples/asset-loading/index.ts",
      "examples/site/src/examples/asset-loading/scene.json",
      "examples/site/src/examples/asset-loading/messages.ts",
      "scripts/assets/build-example-asset-loading.mjs",
    ],
    load: () => import("./examples/asset-loading/index").then(module => module.default),
    code: () => import("./examples/asset-loading/index.ts?raw").then(module => module.default),
  },
  {
    id: "level-streaming",
    group: "systems",
    ...levelStreamingCopy,
    thumbnail: "thumbs/example-level-streaming.jpg",
    events: true,
    world: { width: 640, height: 384 },
    sources: [
      "examples/site/src/examples/level-streaming/index.ts",
      "examples/site/src/examples/level-streaming/scene.json",
      "examples/site/src/examples/level-streaming/messages.ts",
      "scripts/assets/build-example-level-streaming.mjs",
    ],
    load: () => import("./examples/level-streaming/index").then(module => module.default),
    code: () => import("./examples/level-streaming/index.ts?raw").then(module => module.default),
  },
  {
    id: "hd2d-movement",
    group: "hd2d",
    ...hd2dMovementCopy,
    thumbnail: "thumbs/example-hd2d-movement.jpg",
    events: false,
    viewport: { width: 16, height: 9 },
    sources: [
      "examples/site/src/examples/hd2d-movement/index.ts",
      "examples/site/src/examples/hd2d-movement/scene.json",
      "examples/site/src/examples/hd2d-movement/messages.ts",
      "examples/site/src/spatialExample.ts",
      "scripts/assets/build-example-hd2d-movement.mjs",
    ],
    load: () => import("./examples/hd2d-movement/index").then(module => module.default),
    code: () => import("./examples/hd2d-movement/index.ts?raw").then(module => module.default),
  },
  {
    id: "attachments",
    group: "hd2d",
    ...attachmentsCopy,
    thumbnail: "thumbs/example-attachments.jpg",
    events: false,
    viewport: { width: 16, height: 9 },
    sources: [
      "examples/site/src/examples/attachments/index.ts",
      "examples/site/src/examples/attachments/scene.json",
      "examples/site/src/examples/attachments/messages.ts",
      "examples/site/src/spatialExample.ts",
      "scripts/assets/build-example-attachments.mjs",
    ],
    load: () => import("./examples/attachments/index").then(module => module.default),
    code: () => import("./examples/attachments/index.ts?raw").then(module => module.default),
  },
  {
    id: "hd2d-shadows",
    group: "hd2d",
    ...shadowsCopy,
    thumbnail: "thumbs/example-hd2d-shadows.jpg",
    events: false,
    viewport: { width: 16, height: 9 },
    sources: [
      "examples/site/src/examples/hd2d-shadows/index.ts",
      "examples/site/src/examples/hd2d-shadows/scene.json",
      "examples/site/src/examples/hd2d-shadows/messages.ts",
      "examples/site/src/spatialExample.ts",
      "examples/site/src/spatialEnvironmentExample.ts",
      "scripts/assets/build-example-hd2d-shadows.mjs",
    ],
    load: () => import("./examples/hd2d-shadows/index").then(module => module.default),
    code: () => import("./examples/hd2d-shadows/index.ts?raw").then(module => module.default),
  },
  {
    id: "hd2d-effects",
    group: "hd2d",
    ...effectsCopy,
    thumbnail: "thumbs/example-hd2d-effects.jpg",
    events: false,
    viewport: { width: 16, height: 9 },
    sources: [
      "examples/site/src/examples/hd2d-effects/index.ts",
      "examples/site/src/examples/hd2d-effects/scene.json",
      "examples/site/src/examples/hd2d-effects/messages.ts",
      "examples/site/src/spatialExample.ts",
      "examples/site/src/spatialEnvironmentExample.ts",
      "scripts/assets/build-example-hd2d-effects.mjs",
    ],
    load: () => import("./examples/hd2d-effects/index").then(module => module.default),
    code: () => import("./examples/hd2d-effects/index.ts?raw").then(module => module.default),
  },
  {
    id: "breakout",
    group: "games",
    ...breakoutCopy,
    // Captured from this example at 402 × 241 (the sparks from the first brick).
    thumbnail: "thumbs/example-breakout.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/breakout/index.ts",
      "examples/site/src/examples/breakout/scene.json",
      "examples/site/src/examples/breakout/messages.ts",
      "scripts/assets/build-example-breakout.mjs",
    ],
    load: () => import("./examples/breakout/index").then(module => module.default),
    code: () => import("./examples/breakout/index.ts?raw").then(module => module.default),
  },
  {
    id: "pinball",
    group: "games",
    ...pinballCopy,
    thumbnail: "thumbs/example-pinball.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/pinball/index.ts",
      "examples/site/src/examples/pinball/scene.json",
      "examples/site/src/examples/pinball/messages.ts",
      "scripts/assets/build-example-pinball.mjs",
    ],
    load: () => import("./examples/pinball/index").then(module => module.default),
    code: () => import("./examples/pinball/index.ts?raw").then(module => module.default),
  },
  {
    id: "catapult",
    group: "games",
    ...catapultCopy,
    thumbnail: "thumbs/example-catapult.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/catapult/index.ts",
      "examples/site/src/examples/catapult/scene.json",
      "examples/site/src/examples/catapult/messages.ts",
      "scripts/assets/build-example-catapult.mjs",
    ],
    load: () => import("./examples/catapult/index").then(module => module.default),
    code: () => import("./examples/catapult/index.ts?raw").then(module => module.default),
  },
  {
    id: "platformer",
    group: "games",
    ...platformerCopy,
    thumbnail: "thumbs/example-platformer.jpg",
    world: { width: 640, height: 384 },
    events: true,
    sources: [
      "examples/site/src/examples/platformer/index.ts",
      "examples/site/src/examples/platformer/scene.json",
      "examples/site/src/examples/platformer/messages.ts",
      "scripts/assets/build-example-platformer.mjs",
    ],
    load: () => import("./examples/platformer/index").then(module => module.default),
    code: () => import("./examples/platformer/index.ts?raw").then(module => module.default),
  },
  {
    id: "topdown-shooter",
    group: "games",
    ...topdownShooterCopy,
    thumbnail: "thumbs/example-topdown-shooter.jpg",
    world: { width: 960, height: 576 },
    gameSpec: true,
    sources: [
      "examples/site/src/examples/topdown-shooter/index.ts",
      "examples/site/src/examples/topdown-shooter/scene.json",
      "examples/site/src/examples/topdown-shooter/messages.ts",
      "scripts/assets/build-example-topdown-shooter.mjs",
      "examples/topdown-shooter/public/game.json",
    ],
    load: () => import("./examples/topdown-shooter/index").then(module => module.default),
    code: () => import("./examples/topdown-shooter/index.ts?raw").then(module => module.default),
  },
];

/** Tools are their own apps or pages, so the list links to them instead of running them here. They open in a
 * new window to keep the example site where it was. */
export interface SiteLink {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  href: string;
  thumbnail?: string;
}

export const tools: readonly SiteLink[] = [
  { id: "studio", title: { ko: "Ferrum2D Studio", en: "Ferrum2D Studio" }, summary: {
    ko: "씬과 에셋을 만들고 오브젝트를 배치하는 제작 도구입니다.", en: "Create scenes and assets and place objects.",
  }, href: "studio/", thumbnail: "thumbs/tool-studio.jpg" },
  { id: "recipes", title: { ko: "코드 레시피 · Data Scene", en: "Code Recipes · Data Scene" }, summary: {
    ko: "HD-2D 공간, 이동 발판, 화면 표현을 코드만으로 구성하는 예제 파일입니다.",
    en: "Browse code examples for HD-2D scenes, moving platforms, and rendering.",
  },
    href: "https://github.com/silbaram/ferrum2d/tree/main/examples/data-scene-native" },
];

const REPOSITORY = "https://github.com/silbaram/ferrum2d";
export const links = {
  repository: REPOSITORY,
  /** Source files on the default branch. */
  source: (path: string) => `${REPOSITORY}/blob/main/${path}`,
  /** The last published state of the previous examples (PR #112). */
  previousExamples: `${REPOSITORY}/tree/845cc29eaa9f6bde0ac2ab493965647f0eef99db/examples`,
};
