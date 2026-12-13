import { resolveShooterGameSpec } from "@ferrum2d/ferrum-web/starter-scenes";
import { createGameDetail, mountGameDetail } from "../../shared/gameDetail";
import { createExampleLifetime } from "../../shared/exampleLifetime";
import "./styles.css";
import { createShooterShowcase, type ShowcaseWave } from "./showcase";
import { createShooterPlatformScope, type ShooterPlatformScope } from "./platformScope";
import { applyOutpostLighting } from "./presentation";
import {
  type BrowserPlatformHost,
  VirtualControls,
  LoadingOverlay,
  createEngine,
  createNativeGameFileSession,
  type NativeGameFileSession,
  type NativeGameFileReady,
  type FrameHandler,
  type WebGL2Renderer,
  GAMEPLAY_PRESENTATION_EFFECT_TYPE_PARTICLE,
  GAMEPLAY_PRESENTATION_EFFECT_TYPE_CAMERA_SHAKE,
  GAMEPLAY_PRESENTATION_EFFECT_TYPE_SOUND,
  AUDIO_CHANNEL_SFX,
  createAssetPreloadCachePolicy,
  type AudioEventView,
  preloadAssetManifest,
  type AssetLoadProgress,
  type AssetManifest,
  type BuiltInShooterStateAccessor,
  type FerrumEngine,
  type GameplayEventView,
  type LoadedAssets,
  type PhysicsEntityHandle,
  type RendererStats,
  type RenderCommandAccessor,
} from "@ferrum2d/ferrum-web/core";
import {
  createBehaviorStateMachineRuntimeInstallPlan,
  dryRunSceneBehaviorRecipes,
  gameplayActionsForEvents,
  resolveBehaviorRecipeDocument,
  resolveBehaviorStateMachineDocument,
  resolveGameplayBehaviorRuntimeIds,
  resolveSceneCompositionSpec,
  type BehaviorRecipeDocumentSpec,
  type BehaviorStateMachineRuntimeInstallPlan,
  type BehaviorStateMachineDocumentSpec,
  type GameplayBehaviorRuntimeIds,
  type GameplayEntityHandle,
  type SceneCompositionSpec,
  type ResolvedBehaviorRecipeDocument,
  type ResolvedBehaviorStateMachineDocument,
  type ResolvedSceneCompositionSpec,
} from "@ferrum2d/ferrum-web/authoring";
import {
  IndexedDbAssetCache,
} from "@ferrum2d/ferrum-web/labs";
import {
  DebugOverlay,
  RuntimeProfiler,
  diagnosticReport,
} from "@ferrum2d/ferrum-web/quality";
import {
  renderRuntimeDemoError,
} from "../../shared/runtimeDemoShell";

type ShooterGameSpec = Parameters<FerrumEngine["setGameSpec"]>[0];
type PhysicsCollisionLayer = NonNullable<Parameters<FerrumEngine["spawnRigidBody"]>[0]["layer"]>;
type ParticlePresetConfig = Parameters<FerrumEngine["setParticlePreset"]>[1];
type SceneBehaviorBindingPlan = NonNullable<ReturnType<typeof dryRunSceneBehaviorRecipes>["plan"]>;
type BehaviorStateMachineStateCommandApplyMode = NonNullable<NonNullable<Parameters<FerrumEngine["applyBehaviorStateMachineStateCommands"]>[2]>["mode"]>;

const TOPDOWN_HIT_PARTICLE_PRESET_ID = 0;
const TOPDOWN_AUTHORED_RUNTIME_ENTITY_BUILTIN_PLAYER = "builtinShooterPlayer";
const TOPDOWN_MASS_OBJECTS_SMOKE_COMMAND_COUNT = 1024;
const TOPDOWN_MASS_OBJECTS_SMOKE_COLUMNS = 32;
const TOPDOWN_MASS_OBJECTS_SMOKE_SPAWN_INTERVAL_SECONDS = 999;
const TOPDOWN_MASS_OBJECTS_SMOKE_COLLISION_PAIR_BUDGET = 2_000;
const TOPDOWN_ASSET_CACHE_SALT = "topdown-shooter-outpost-v2";
const TOPDOWN_ASSET_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const TOPDOWN_CAMERA_SHAKE_DURATION_MS = 220;
const TOPDOWN_CAMERA_SHAKE_AMPLITUDE = 8;
const TOPDOWN_CAMERA_SHAKE_FREQUENCY = 24;
const TWO_PI = Math.PI * 2;
const TOPDOWN_AUTHORED_PHYSICS_LAYER_NAMES: Record<number, PhysicsCollisionLayer> = Object.freeze({
  0: "player",
  1: "enemy",
  2: "bullet",
  3: "wall",
  4: "pickup",
});
const TOPDOWN_MASS_OBJECTS_SMOKE_SPEC: ShooterGameSpec = {
  world: { width: 800, height: 480 },
  player: { speed: 1 },
  enemies: {
    speed: 1,
    spawnInterval: TOPDOWN_MASS_OBJECTS_SMOKE_SPAWN_INTERVAL_SECONDS,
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
  camera: { preset: "follow" },
};

interface TopdownTextureIds {
  player: number;
  enemy: number;
  bullet: number;
}

interface TopdownSmokeFrame {
  renderCommandCount: number;
  particleCount: number;
  enemyFlashCommandCount: number;
  maxEnemyFlashCommandCount: number;
  maxParticleCount: number;
  enemyTextureId: number;
  bulletTextureId: number;
  gameState: number;
  score: number;
}

interface TopdownMassObjectsSmokeFrame {
  requestedRenderCommandCount: number;
  restored: boolean;
  enemyCount: number;
  baseEntityCount: number;
  snapshotEntityCount: number;
  restoredEntityCount: number;
  renderCommandCount: number;
  maxRenderCommandCount: number;
  spriteCount: number;
  drawCalls: number;
  batchCount: number;
  textureBindCount: number;
  textureSwitchCount: number;
  collisionPairCount: number;
  maxCollisionPairCount: number;
  renderTimeMs: number;
  maxRenderTimeMs: number;
  entityCount: number;
  engineSpriteCount: number;
  gameState: number;
  rendererStats: RendererStats;
}

interface TopdownMassObjectsSnapshotApplySummary {
  restored: boolean;
  enemyCount: number;
  baseEntityCount: number;
  snapshotEntityCount: number;
  restoredEntityCount: number;
  floatsPerEntity: number;
  u32sPerEntity: number;
}

interface TopdownCameraShakeState {
  remainingMs: number;
  phaseRadians: number;
}

interface TopdownAuthoredBehaviorVariantSpec {
  format: string;
  version: number;
  replayScenario: string;
  semantics: TopdownAuthoredBehaviorVariantSemanticsSpec;
  ids: GameplayBehaviorRuntimeIds;
  sceneComposition: SceneCompositionSpec;
  behaviorRecipes: BehaviorRecipeDocumentSpec;
  behaviorStateMachines: BehaviorStateMachineDocumentSpec;
  expected?: {
    replayHash?: string;
    states?: Record<string, string>;
  };
}

interface TopdownAuthoredBehaviorVariantSemanticsSpec {
  fsmStateEntryMode: "manualReplaceSupported";
  browserPlacement: TopdownAuthoredBehaviorBrowserPlacementSpec;
}

interface TopdownAuthoredBehaviorBrowserPlacementSpec {
  anchorReplayBody: string;
  target: "worldCenter";
  scale: number;
}

interface TopdownAuthoredBehaviorVariantSummary {
  format: string;
  version: number;
  replayScenario: string;
  commandCount: number;
  instanceCount: number;
  machines: string[];
  ids: GameplayBehaviorRuntimeIds;
  expectedReplayHash?: string;
  expectedStateIds: Record<string, number>;
  runtimeApply?: TopdownAuthoredBehaviorVariantApplySummary;
}

interface TopdownAuthoredBehaviorVariantPrepared {
  variant: TopdownAuthoredBehaviorVariantSpec;
  recipes: ResolvedBehaviorRecipeDocument;
  composition: ResolvedSceneCompositionSpec;
  behaviorStateMachines: ResolvedBehaviorStateMachineDocument;
  ids: GameplayBehaviorRuntimeIds;
  bindingPlan: SceneBehaviorBindingPlan;
  summary: TopdownAuthoredBehaviorVariantSummary;
}

interface TopdownAuthoredBehaviorVariantApplySummary {
  applyId: number;
  instanceCount: number;
  commandCount: number;
  machineCount: number;
  handles: Record<string, GameplayEntityHandle>;
  builtInPlayerHandle?: GameplayEntityHandle;
  builtInPlayerAction?: TopdownAuthoredBehaviorPlayerActionSummary;
  builtInPlayerDashAction?: TopdownAuthoredBehaviorPlayerDashActionSummary;
  installPlans: Record<string, BehaviorStateMachineRuntimeInstallPlan>;
  placementAnchorReplayBody: string;
  placementTarget: "worldCenter";
  placementOffsetX: number;
  placementOffsetY: number;
  placementScale: number;
  initialStateIds: Record<string, number>;
  currentStateIds: Record<string, number>;
}

interface TopdownAuthoredBehaviorPlayerActionSummary {
  actionId: number;
  cooldownSeconds: number;
  remainingCooldownSeconds: number;
  speed: number;
  damage: number;
  lifetimeSeconds: number;
}

interface TopdownAuthoredBehaviorPlayerDashActionSummary {
  actionId: number;
  cooldownSeconds: number;
  remainingCooldownSeconds: number;
  distance: number;
}

interface TopdownAuthoredBehaviorStateCommandApplySummary {
  applyId: number;
  mode: BehaviorStateMachineStateCommandApplyMode;
  machineCount: number;
  states: Record<string, string>;
  stateIds: Record<string, number>;
  targetEntities: Record<string, string>;
  commandCounts: Record<string, number>;
  commandTypes: Record<string, string[]>;
  resultCounts: Record<string, number>;
}

interface TopdownAuthoredBehaviorFrameSummary {
  applyId: number;
  gameState: number;
  score: number;
  maxScore: number;
  entityCount: number;
  eventKinds: string[];
  observedEventKinds: string[];
  interactionEventCount: number;
  collisionDamageEventCount: number;
  behaviorStateChangedEventCount: number;
  interactionEvents: TopdownAuthoredBehaviorEventSummary[];
  collisionDamageEvents: TopdownAuthoredBehaviorEventSummary[];
  behaviorStateChangedEvents: TopdownAuthoredBehaviorEventSummary[];
  currentStateIds: Record<string, number>;
}

type TopdownAuthoredBehaviorEventSummary = Pick<
  GameplayEventView,
  | "kind"
  | "kindCode"
  | "actorId"
  | "actorGeneration"
  | "sourceId"
  | "sourceGeneration"
  | "tokenId"
  | "flags"
  | "payloadBits"
  | "once"
  | "consumedThisFrame"
  | "targetRemoved"
>;

interface TopdownPresentationEffectAudioEvent {
  volume: number;
  pitch: number;
}

type TopdownSmokeWindow = Window & {
  ferrumEngine?: FerrumEngine;
  ferrumRuntime?: { engine: FerrumEngine; renderer: WebGL2Renderer; profiler?: RuntimeProfiler };
  ferrumTopdownSmokeFrame?: TopdownSmokeFrame;
  ferrumTopdownAuthoredBehaviorVariant?: TopdownAuthoredBehaviorVariantSummary;
  ferrumTopdownAuthoredBehaviorFrame?: TopdownAuthoredBehaviorFrameSummary;
  ferrumTopdownAuthoredBehaviorStateCommandApply?: TopdownAuthoredBehaviorStateCommandApplySummary;
  ferrumTopdownMassObjectsSmokeFrame?: TopdownMassObjectsSmokeFrame;
  ferrumTopdownAuthoredBehaviorStart?: () => void;
  ferrumTopdownAuthoredBehaviorApplyCurrentStateCommands?: () => TopdownAuthoredBehaviorStateCommandApplySummary;
  ferrumTopdownAuthoredBehaviorResetAndReapply?: () => TopdownAuthoredBehaviorVariantApplySummary;
  ferrumTopdownSmokeStart?: () => void;
  ferrumTopdownSmokeFireAt?: (mouseX: number, mouseY: number) => void;
};

function gameStateText(code: number): string {
  if (code === 0) return "Title";
  if (code === 1) return "Playing";
  return "GameOver";
}

function assetApplyError(kind: "texture" | "sound" | "json", name: string, detail: string): Error {
  return new Error(`Asset apply error: kind=${kind} name='${name}' detail='${detail}'.`);
}

function publicAssetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path}`;
}

function topdownAssetManifest(): AssetManifest {
  return {
    textures: {
      player: publicAssetUrl("assets/outpost/operator.png"),
      enemy: publicAssetUrl("assets/outpost/sentinel.png"),
      bullet: publicAssetUrl("assets/outpost/pulse.png"),
      arena: publicAssetUrl("assets/outpost/arena.png"),
    },
    sounds: {
      shoot: publicAssetUrl("assets/shoot.wav"),
      hit: publicAssetUrl("assets/hit.wav"),
      gameOver: publicAssetUrl("assets/game-over.wav"),
    },
    json: {
      game: publicAssetUrl("game.json"),
      authoredBehaviorVariant: publicAssetUrl("authored-behavior.variant.json"),
    },
  };
}

function assetProgressLabel(prefix: string, progress: AssetLoadProgress): string {
  const name = progress.name ? ` ${progress.name}` : "";
  const cached = progress.cached === true ? " cached" : "";
  return `${prefix}: ${progress.loaded}/${progress.total}${name}${cached}`;
}

async function preloadTopdownAssets(
  manifest: AssetManifest,
  overlay: LoadingOverlay,
  onProgressText: (text: string) => void,
  signal: AbortSignal,
): Promise<void> {
  const cache = new IndexedDbAssetCache({
    databaseName: "ferrum2d-topdown-shooter-assets",
    storeName: "json",
    binaryStoreName: "binary",
  });
  const cachePolicy = createAssetPreloadCachePolicy(manifest, {
    versionSalt: TOPDOWN_ASSET_CACHE_SALT,
    ttlMs: TOPDOWN_ASSET_CACHE_TTL_MS,
  });

  await preloadAssetManifest(manifest, {
    signal,
    cache,
    cachePolicy,
    onProgress: (progress) => {
      onProgressText(assetProgressLabel("preload", progress));
      overlay.update(progress);
    },
  });
}

function requireTextureId(assets: LoadedAssets, name: "player" | "enemy" | "bullet"): number {
  const textureId = assets.textures.tryTextureId(name);
  if (textureId === undefined) {
    throw assetApplyError("texture", name, "Required texture is missing from loaded assets. Check textures manifest key.");
  }
  return textureId;
}

function requireSoundId(assets: LoadedAssets, name: "shoot" | "hit" | "gameOver" | "game_over"): number {
  const soundId = assets.sounds.trySoundId(name);
  if (soundId === undefined) {
    throw assetApplyError("sound", name, "Required sound is missing from loaded assets. Check sounds manifest key.");
  }
  return soundId;
}

function applyTopdownShooterAssets(engine: FerrumEngine, assets: LoadedAssets): TopdownTextureIds {
  const player = requireTextureId(assets, "player");
  const enemy = requireTextureId(assets, "enemy");
  const bullet = requireTextureId(assets, "bullet");
  engine.setTextureIds({ player, enemy, bullet });

  const shoot = requireSoundId(assets, "shoot");
  const hit = requireSoundId(assets, "hit");
  const gameOver = assets.sounds.trySoundId("gameOver") ?? assets.sounds.trySoundId("game_over");
  if (gameOver === undefined) {
    throw assetApplyError("sound", "gameOver", "Required sound is missing from loaded assets. Check sounds manifest key.");
  }
  engine.setSoundIds({ shoot, hit, gameOver });

  if (assets.json.game === undefined) {
    throw assetApplyError("json", "game", "Required Game Spec JSON is missing from loaded assets. Check json manifest key.");
  }
  engine.setGameSpec(assets.json.game as ShooterGameSpec);
  applyTopdownHitParticles(engine, bullet);
  return { player, enemy, bullet };
}

function prepareTopdownAuthoredBehaviorVariant(raw: unknown): TopdownAuthoredBehaviorVariantPrepared {
  if (!isRecord(raw)) {
    throw assetApplyError("json", "authoredBehaviorVariant", "Authored behavior variant must be an object.");
  }
  if (raw.format !== "ferrum2d.topdown-shooter.authored-behavior-variant") {
    throw assetApplyError("json", "authoredBehaviorVariant", "Unexpected authored behavior variant format.");
  }
  const variant = raw as unknown as TopdownAuthoredBehaviorVariantSpec;
  variant.semantics = authoredBehaviorSemantics(variant.semantics, "topdownAuthoredBehaviorVariant.semantics");
  const ids = resolveGameplayBehaviorRuntimeIds(variant.ids, {
    path: "topdownAuthoredBehaviorVariant.ids",
    requiredItems: ["score"],
    requiredActions: ["primary", "dash", "collect-score", "summon-enemy"],
  });
  const recipes = resolveBehaviorRecipeDocument(variant.behaviorRecipes, {
    path: "topdownAuthoredBehaviorVariant.behaviorRecipes",
  });
  const composition = resolveSceneCompositionSpec(variant.sceneComposition, {
    path: "topdownAuthoredBehaviorVariant.sceneComposition",
  });
  const dryRun = dryRunSceneBehaviorRecipes(composition, recipes, {
    path: "topdownAuthoredBehaviorVariant.gameplayAuthoring",
    missingBehavior: "error",
  });
  if (!dryRun.ok) {
    throw assetApplyError("json", "authoredBehaviorVariant", dryRun.diagnostics[0]?.message ?? "Gameplay authoring dry-run failed.");
  }
  const behaviorStateMachines = resolveBehaviorStateMachineDocument(variant.behaviorStateMachines, {
    path: "topdownAuthoredBehaviorVariant.behaviorStateMachines",
    behaviorRecipes: recipes,
  });
  const expectedStateIds: Record<string, number> = {};
  for (const [machineId, state] of Object.entries(variant.expected?.states ?? {})) {
    const plan = createBehaviorStateMachineRuntimeInstallPlan(behaviorStateMachines, machineId, {
      path: `topdownAuthoredBehaviorVariant.behaviorStateMachines.machines.${machineId}`,
      behaviorRecipes: recipes,
      ids,
    });
    const expectedState = plan.states.find((entry) => entry.state === state);
    if (expectedState === undefined) {
      throw assetApplyError(
        "json",
        "authoredBehaviorVariant",
        `Expected FSM state '${state}' is not defined for machine '${machineId}'.`,
      );
    }
    expectedStateIds[machineId] = expectedState.stateId;
  }

  const summary: TopdownAuthoredBehaviorVariantSummary = {
    format: variant.format,
    version: variant.version,
    replayScenario: variant.replayScenario,
    commandCount: dryRun.plan.commands.length,
    instanceCount: dryRun.plan.instances.length,
    machines: Object.keys(behaviorStateMachines.machines),
    ids,
    ...(variant.expected?.replayHash === undefined ? {} : { expectedReplayHash: variant.expected.replayHash }),
    expectedStateIds,
  };

  return {
    variant,
    recipes,
    composition,
    behaviorStateMachines,
    ids,
    bindingPlan: dryRun.plan,
    summary,
  };
}

function applyTopdownAuthoredBehaviorVariant(
  engine: FerrumEngine,
  prepared: TopdownAuthoredBehaviorVariantPrepared,
  baseGameSpec: ShooterGameSpec,
  applyId: number,
): TopdownAuthoredBehaviorVariantApplySummary {
  const handles: Record<string, GameplayEntityHandle> = {};
  const installPlans: Record<string, BehaviorStateMachineRuntimeInstallPlan> = {};
  const placement = authoredBehaviorPlacement(prepared, baseGameSpec);
  for (const instance of prepared.bindingPlan.instances) {
    handles[instance.id] = runtimeHandleForTopdownAuthoredBehaviorInstance(engine, instance, placement);
  }

  const applyResult = engine.applyGameplayBehaviorCommands(prepared.bindingPlan.commands, handles, {
    path: "topdownAuthoredBehaviorVariant.runtimeApply.behaviorCommands",
    ids: prepared.ids,
  });
  const initialStateIds: Record<string, number> = {};
  const currentStateIds: Record<string, number> = {};
  for (const instance of prepared.bindingPlan.instances) {
    const machineId = optionalStringProp(instance.props.behaviorStateMachine);
    if (machineId === undefined) {
      continue;
    }
    const handle = handles[instance.id];
    if (handle === undefined) {
      throw assetApplyError("json", "authoredBehaviorVariant", `Missing runtime handle for instance '${instance.id}'.`);
    }
    const install = engine.installBehaviorStateMachineRuntime(
      prepared.behaviorStateMachines,
      machineId,
      handle,
      {
        path: `topdownAuthoredBehaviorVariant.runtimeApply.behaviorStateMachines.${machineId}`,
        behaviorRecipes: prepared.recipes,
        ids: prepared.ids,
      },
    );
    installPlans[machineId] = install.plan;
    initialStateIds[machineId] = install.plan.initialStateId;
    currentStateIds[machineId] = engine.gameplayBehaviorState(handle);
  }

  return {
    applyId,
    instanceCount: prepared.bindingPlan.instances.length,
    commandCount: applyResult.results.length,
    machineCount: Object.keys(initialStateIds).length,
    handles,
    ...builtInPlayerRuntimeSummary(engine, prepared, handles),
    installPlans,
    placementAnchorReplayBody: placement.anchorReplayBody,
    placementTarget: placement.target,
    placementOffsetX: placement.offsetX,
    placementOffsetY: placement.offsetY,
    placementScale: placement.scale,
    initialStateIds,
    currentStateIds,
  };
}

function builtInPlayerRuntimeSummary(
  engine: FerrumEngine,
  prepared: TopdownAuthoredBehaviorVariantPrepared,
  handles: Record<string, GameplayEntityHandle>,
): Pick<TopdownAuthoredBehaviorVariantApplySummary, "builtInPlayerHandle" | "builtInPlayerAction" | "builtInPlayerDashAction"> {
  const instance = prepared.bindingPlan.instances.find(
    (candidate) => candidate.props.runtimeEntity === TOPDOWN_AUTHORED_RUNTIME_ENTITY_BUILTIN_PLAYER,
  );
  if (instance === undefined) {
    return {};
  }
  const actions = engine.builtInShooterPlayerActions();
  return {
    builtInPlayerHandle: handles[instance.id],
    builtInPlayerAction: actions?.primaryAction,
    builtInPlayerDashAction: actions?.dashAction,
  };
}

function applyTopdownAuthoredBehaviorCurrentStateCommands(
  engine: FerrumEngine,
  prepared: TopdownAuthoredBehaviorVariantPrepared,
  apply: TopdownAuthoredBehaviorVariantApplySummary,
  mode: BehaviorStateMachineStateCommandApplyMode,
): TopdownAuthoredBehaviorStateCommandApplySummary {
  const states: Record<string, string> = {};
  const stateIds: Record<string, number> = {};
  const targetEntities: Record<string, string> = {};
  const commandCounts: Record<string, number> = {};
  const commandTypes: Record<string, string[]> = {};
  const resultCounts: Record<string, number> = {};
  for (const [machineId, handle] of Object.entries(authoredBehaviorMachineHandles(apply))) {
    const installPlan = apply.installPlans[machineId];
    if (installPlan === undefined) {
      throw assetApplyError("json", "authoredBehaviorVariant", `Missing FSM install plan for machine '${machineId}'.`);
    }
    const plan = engine.createBehaviorStateMachineCurrentStateCommandPlan(
      prepared.behaviorStateMachines,
      prepared.recipes,
      installPlan,
      handle,
      {
        path: `topdownAuthoredBehaviorVariant.runtimeApply.stateCommands.${machineId}`,
        entity: machineId,
      },
    );
    const result = engine.applyBehaviorStateMachineStateCommands(plan, handle, {
      path: `topdownAuthoredBehaviorVariant.runtimeApply.stateCommands.${machineId}`,
      entity: machineId,
      mode,
      ids: prepared.ids,
    });
    states[machineId] = result.plan.state;
    stateIds[machineId] = result.plan.stateId;
    targetEntities[machineId] = result.plan.targetEntity ?? machineId;
    commandCounts[machineId] = result.commands.length;
    commandTypes[machineId] = result.commands.map((command) => command.type);
    resultCounts[machineId] = result.results.length;
  }
  return {
    applyId: apply.applyId,
    mode,
    machineCount: Object.keys(states).length,
    states,
    stateIds,
    targetEntities,
    commandCounts,
    commandTypes,
    resultCounts,
  };
}

function spawnTopdownAuthoredBehaviorInstance(
  engine: FerrumEngine,
  instance: SceneBehaviorBindingPlan["instances"][number],
  placement: { anchorX: number; anchorY: number; offsetX: number; offsetY: number; scale: number },
): PhysicsEntityHandle {
  const body = authoredPhysicsBody(instance.props.physicsBody, `topdownAuthoredBehaviorVariant.sceneComposition.instances.${instance.id}.props.physicsBody`);
  return engine.spawnRigidBody({
    x: placement.anchorX + (instance.x - placement.anchorX) * placement.scale + placement.offsetX,
    y: placement.anchorY + (instance.y - placement.anchorY) * placement.scale + placement.offsetY,
    bodyType: "static",
    layer: body.layer,
    isTrigger: body.isTrigger,
    collider: {
      type: "aabb",
      halfWidth: body.halfWidth,
      halfHeight: body.halfHeight,
    },
  });
}

function runtimeHandleForTopdownAuthoredBehaviorInstance(
  engine: FerrumEngine,
  instance: SceneBehaviorBindingPlan["instances"][number],
  placement: { anchorX: number; anchorY: number; offsetX: number; offsetY: number; scale: number },
): GameplayEntityHandle {
  const runtimeEntity = optionalStringProp(instance.props.runtimeEntity);
  if (runtimeEntity === TOPDOWN_AUTHORED_RUNTIME_ENTITY_BUILTIN_PLAYER) {
    const handle = engine.builtInShooterPlayerHandle();
    if (handle === undefined) {
      throw assetApplyError("json", "authoredBehaviorVariant", `Runtime entity '${runtimeEntity}' is not available.`);
    }
    return handle;
  }
  if (runtimeEntity !== undefined) {
    throw assetApplyError("json", "authoredBehaviorVariant", `Unsupported runtime entity '${runtimeEntity}'.`);
  }
  return spawnTopdownAuthoredBehaviorInstance(engine, instance, placement);
}

function recordTopdownAuthoredBehaviorFrame(
  frame: { gameState: number; score: number; entityCount: number; gameplayEvents: readonly GameplayEventView[] },
  summary: TopdownAuthoredBehaviorVariantSummary | undefined,
  engine: FerrumEngine | undefined,
): void {
  const apply = summary?.runtimeApply;
  if (apply === undefined || engine === undefined) {
    return;
  }
  const currentStateIds: Record<string, number> = {};
  for (const [machineId, handle] of Object.entries(authoredBehaviorMachineHandles(apply))) {
    currentStateIds[machineId] = engine.gameplayBehaviorState(handle);
  }
  const eventKinds = frame.gameplayEvents.map((event) => event.kind);
  const previous = (window as TopdownSmokeWindow).ferrumTopdownAuthoredBehaviorFrame;
  const copiedEvents = frame.gameplayEvents.map(copyGameplayEventSummary);
  const interactionEvents = [
    ...(previous?.interactionEvents ?? []),
    ...copiedEvents.filter((event) => event.kind === "interaction"),
  ];
  const collisionDamageEvents = [
    ...(previous?.collisionDamageEvents ?? []),
    ...copiedEvents.filter((event) => event.kind === "collisionDamage"),
  ];
  const behaviorStateChangedEvents = [
    ...(previous?.behaviorStateChangedEvents ?? []),
    ...copiedEvents.filter((event) => event.kind === "behaviorStateChanged"),
  ];
  const observedEventKinds = Array.from(new Set([
    ...(previous?.observedEventKinds ?? []),
    ...eventKinds,
  ])).sort();
  (window as TopdownSmokeWindow).ferrumTopdownAuthoredBehaviorFrame = {
    applyId: apply.applyId,
    gameState: frame.gameState,
    score: frame.score,
    maxScore: Math.max(previous?.maxScore ?? 0, frame.score),
    entityCount: frame.entityCount,
    eventKinds,
    observedEventKinds,
    interactionEventCount: interactionEvents.length,
    collisionDamageEventCount: collisionDamageEvents.length,
    behaviorStateChangedEventCount: behaviorStateChangedEvents.length,
    interactionEvents,
    collisionDamageEvents,
    behaviorStateChangedEvents,
    currentStateIds,
  };
}

function copyGameplayEventSummary(event: GameplayEventView): TopdownAuthoredBehaviorEventSummary {
  return {
    kind: event.kind,
    kindCode: event.kindCode,
    actorId: event.actorId,
    actorGeneration: event.actorGeneration,
    sourceId: event.sourceId,
    sourceGeneration: event.sourceGeneration,
    tokenId: event.tokenId,
    flags: event.flags,
    payloadBits: event.payloadBits,
    once: event.once,
    consumedThisFrame: event.consumedThisFrame,
    targetRemoved: event.targetRemoved,
  };
}

function applyTopdownPresentationEffects(
  frame: { gameplayEvents: readonly GameplayEventView[]; audioEvents: readonly AudioEventView[] },
  runtimeEngine: FerrumEngine | undefined,
  platformHost: BrowserPlatformHost,
  cameraShakeState: TopdownCameraShakeState,
): void {
  if (runtimeEngine === undefined) {
    return;
  }

  const actions = gameplayActionsForEvents(frame.gameplayEvents, { path: "frame.gameplayEvents" });
  const particleHandles: GameplayEntityHandle[] = [];
  for (const action of actions) {
    if (action.type === "presentationEffect" && action.effectType === GAMEPLAY_PRESENTATION_EFFECT_TYPE_PARTICLE) {
      particleHandles.push(action.actor, action.source);
    }
  }
  const audioEventBudget = new Map<number, TopdownPresentationEffectAudioEvent[]>();
  for (const event of frame.audioEvents) {
    const soundId = Math.trunc(event.soundId);
    if (soundId <= 0 || !Number.isFinite(soundId)) {
      continue;
    }
    const bucket = audioEventBudget.get(soundId) ?? [];
    bucket.push({
      volume: Number.isFinite(event.volume) ? event.volume : 1,
      pitch: Number.isFinite(event.pitch) ? event.pitch : 1,
    });
    audioEventBudget.set(soundId, bucket);
  }

  // Consume frame event views before any native allocation can grow memory.
  // One authoritative bulk read covers every particle actor/source in this frame.
  const particlePositions = particleHandles.length ? runtimeEngine.queryGameplayPositions(particleHandles) : [];
  let particlePositionIndex = 0;
  for (const action of actions) {
    if (action.type === "presentationEffect" && action.effectType === GAMEPLAY_PRESENTATION_EFFECT_TYPE_PARTICLE) {
      const actorPosition = particlePositions[particlePositionIndex++];
      const sourcePosition = particlePositions[particlePositionIndex++];
      const spawnTarget = actorPosition ?? sourcePosition;
      if (spawnTarget !== undefined) {
        runtimeEngine.spawnParticleBurst(action.effectId, spawnTarget.x, spawnTarget.y);
      }
      continue;
    }

    if (
      action.type === "presentationEffect" &&
      (action.effectKind === "cameraShake" || action.effectType === GAMEPLAY_PRESENTATION_EFFECT_TYPE_CAMERA_SHAKE)
    ) {
      cameraShakeState.remainingMs = Math.max(
        cameraShakeState.remainingMs,
        TOPDOWN_CAMERA_SHAKE_DURATION_MS,
      );
      cameraShakeState.phaseRadians += (action.actor.entityId + action.source.entityId) * 0.17;
      continue;
    }

    if (action.type !== "presentationEffect" || action.effectType !== GAMEPLAY_PRESENTATION_EFFECT_TYPE_SOUND) {
      continue;
    }

    const soundEventBudget = audioEventBudget.get(action.effectId);
    if (soundEventBudget !== undefined && soundEventBudget.length > 0) {
      soundEventBudget.shift();
      continue;
    }

    platformHost.playAudioEvents([{
      soundId: action.effectId,
      volume: 1,
      pitch: 1,
      channelId: AUDIO_CHANNEL_SFX,
    }]);
  }
}

function consumeTopdownCameraShake(
  frameMs: number,
  state: TopdownCameraShakeState,
): { x: number; y: number } {
  if (state.remainingMs <= 0) {
    state.remainingMs = 0;
    return { x: 0, y: 0 };
  }

  const deltaSeconds = Math.max(0, frameMs) / 1000;
  state.phaseRadians = (state.phaseRadians + deltaSeconds * TOPDOWN_CAMERA_SHAKE_FREQUENCY * TWO_PI) % TWO_PI;
  const intensity = (state.remainingMs / TOPDOWN_CAMERA_SHAKE_DURATION_MS);
  state.remainingMs = Math.max(0, state.remainingMs - frameMs);

  const amp = TOPDOWN_CAMERA_SHAKE_AMPLITUDE * intensity;
  return {
    x: Math.sin(state.phaseRadians) * amp,
    y: Math.cos(state.phaseRadians) * amp,
  };
}

function authoredBehaviorMachineHandles(
  apply: TopdownAuthoredBehaviorVariantApplySummary,
): Record<string, GameplayEntityHandle> {
  const handles: Record<string, GameplayEntityHandle> = {};
  for (const machineId of Object.keys(apply.initialStateIds)) {
    const handle = apply.handles[machineId];
    if (handle !== undefined) {
      handles[machineId] = handle;
    }
  }
  return handles;
}

function authoredBehaviorPlacement(
  prepared: TopdownAuthoredBehaviorVariantPrepared,
  baseGameSpec: ShooterGameSpec,
): {
  anchorReplayBody: string;
  target: "worldCenter";
  anchorX: number;
  anchorY: number;
  offsetX: number;
  offsetY: number;
  scale: number;
} {
  const placement = prepared.variant.semantics.browserPlacement;
  const anchor = prepared.bindingPlan.instances.find((instance) => instance.props.replayBody === placement.anchorReplayBody);
  if (anchor === undefined) {
    throw assetApplyError(
      "json",
      "authoredBehaviorVariant",
      `Browser placement anchor replayBody '${placement.anchorReplayBody}' does not match any scene instance.`,
    );
  }
  const worldWidth = baseGameSpec.world?.width ?? 800;
  const worldHeight = baseGameSpec.world?.height ?? 480;
  return {
    anchorReplayBody: placement.anchorReplayBody,
    target: placement.target,
    anchorX: anchor.x,
    anchorY: anchor.y,
    offsetX: worldWidth * 0.5 - anchor.x,
    offsetY: worldHeight * 0.5 - anchor.y,
    scale: placement.scale,
  };
}

function authoredBehaviorSemantics(value: unknown, path: string): TopdownAuthoredBehaviorVariantSemanticsSpec {
  const semantics = recordProp(value, path);
  if (semantics.fsmStateEntryMode !== "manualReplaceSupported") {
    throw assetApplyError("json", "authoredBehaviorVariant", `${path}.fsmStateEntryMode must be 'manualReplaceSupported'.`);
  }
  return {
    fsmStateEntryMode: "manualReplaceSupported",
    browserPlacement: authoredBehaviorBrowserPlacement(semantics.browserPlacement, `${path}.browserPlacement`),
  };
}

function authoredBehaviorBrowserPlacement(value: unknown, path: string): TopdownAuthoredBehaviorBrowserPlacementSpec {
  const placement = recordProp(value, path);
  const anchorReplayBody = nonEmptyStringProp(placement.anchorReplayBody, `${path}.anchorReplayBody`);
  if (placement.target !== "worldCenter") {
    throw assetApplyError("json", "authoredBehaviorVariant", `${path}.target must be 'worldCenter'.`);
  }
  return {
    anchorReplayBody,
    target: "worldCenter",
    scale: positiveFiniteNumberProp(placement.scale, `${path}.scale`),
  };
}

function authoredPhysicsBody(value: unknown, path: string): {
  halfWidth: number;
  halfHeight: number;
  layer: PhysicsCollisionLayer;
  isTrigger: boolean;
} {
  const body = recordProp(value, path);
  const halfWidth = positiveFiniteNumberProp(body.halfWidth, `${path}.halfWidth`);
  const halfHeight = positiveFiniteNumberProp(body.halfHeight, `${path}.halfHeight`);
  const layer = authoredPhysicsLayer(body.layer, `${path}.layer`);
  const isTrigger = body.isTrigger === undefined ? false : booleanProp(body.isTrigger, `${path}.isTrigger`);
  return { halfWidth, halfHeight, layer, isTrigger };
}

function authoredPhysicsLayer(value: unknown, path: string): PhysicsCollisionLayer {
  if (typeof value === "string" && Object.values(TOPDOWN_AUTHORED_PHYSICS_LAYER_NAMES).includes(value as PhysicsCollisionLayer)) {
    return value as PhysicsCollisionLayer;
  }
  if (typeof value === "number" && Number.isInteger(value)) {
    const layer = TOPDOWN_AUTHORED_PHYSICS_LAYER_NAMES[value];
    if (layer !== undefined) {
      return layer;
    }
  }
  throw assetApplyError("json", "authoredBehaviorVariant", `${path} must be a known physics collision layer.`);
}

function optionalStringProp(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function nonEmptyStringProp(value: unknown, path: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw assetApplyError("json", "authoredBehaviorVariant", `${path} must be a non-empty string.`);
  }
  return value;
}

function recordProp(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw assetApplyError("json", "authoredBehaviorVariant", `${path} must be an object.`);
  }
  return value;
}

function positiveFiniteNumberProp(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw assetApplyError("json", "authoredBehaviorVariant", `${path} must be a positive finite number.`);
  }
  return value;
}

function booleanProp(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") {
    throw assetApplyError("json", "authoredBehaviorVariant", `${path} must be a boolean.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function applyTopdownHitParticles(engine: FerrumEngine, bulletTextureId: number): void {
  const hitParticles: ParticlePresetConfig = {
    texture: bulletTextureId,
    burstCount: 10,
    lifetime: [0.16, 0.34],
    speed: [45, 155],
    startSize: [5, 9],
    endSize: 1.5,
    startColor: [1, 0.82, 0.28, 1],
    endColor: [1, 0.18, 0.05, 0],
    damping: 1.8,
  };

  engine.setParticlePreset(TOPDOWN_HIT_PARTICLE_PRESET_ID, hitParticles);
  engine.setShooterHitParticlePreset(TOPDOWN_HIT_PARTICLE_PRESET_ID);
}

function recordTopdownSmokeFrame(
  engine: FerrumEngine,
  accessor: RenderCommandAccessor,
  renderCommandBuffer: { buffer: Float32Array; commandCount: number; floatsPerCommand: number },
  textureIds: TopdownTextureIds,
  gameState: number,
  score: number,
): void {
  let enemyFlashCommandCount = 0;
  accessor.bind(renderCommandBuffer);
  for (let commandIndex = 0; commandIndex < renderCommandBuffer.commandCount; commandIndex += 1) {
    accessor.select(commandIndex);
    if (accessor.textureId !== textureIds.enemy) {
      continue;
    }

    if (accessor.r >= 0.95 && accessor.g > 0.6 && accessor.b > 0.32 && accessor.a >= 0.95) {
      enemyFlashCommandCount += 1;
    }
  }

  const smokeWindow = window as TopdownSmokeWindow;
  const previous = smokeWindow.ferrumTopdownSmokeFrame;
  const particleCount = engine.particleCount();
  smokeWindow.ferrumTopdownSmokeFrame = {
    renderCommandCount: renderCommandBuffer.commandCount,
    particleCount,
    enemyFlashCommandCount,
    maxEnemyFlashCommandCount: Math.max(previous?.maxEnemyFlashCommandCount ?? 0, enemyFlashCommandCount),
    maxParticleCount: Math.max(previous?.maxParticleCount ?? 0, particleCount),
    enemyTextureId: textureIds.enemy,
    bulletTextureId: textureIds.bullet,
    gameState,
    score,
  };
}

function restoreTopdownMassObjectsSnapshot(
  engine: FerrumEngine,
  accessor: BuiltInShooterStateAccessor,
  viewport: { width: number; height: number },
): TopdownMassObjectsSnapshotApplySummary {
  const baseSnapshot = engine.captureShooterStateSnapshot?.();
  if (baseSnapshot === undefined) {
    throw assetApplyError("json", "massObjectsSmoke", "Base shooter snapshot capture is unavailable.");
  }
  accessor.bind(baseSnapshot);
  if (!accessor.selectFirst("player")) {
    throw assetApplyError("json", "massObjectsSmoke", "Base shooter snapshot does not include a player entity.");
  }
  const playerSlot = accessor.entityIndex;
  const placementViewport = {
    ...viewport,
    x: accessor.cameraX - viewport.width / 2,
    y: accessor.cameraY - viewport.height / 2,
  };

  const enemyCount = TOPDOWN_MASS_OBJECTS_SMOKE_COMMAND_COUNT;
  const entityCount = enemyCount + 1;
  const floatsPerEntity = baseSnapshot.floatsPerEntity;
  const u32sPerEntity = baseSnapshot.u32sPerEntity;
  const headerFloats = [...baseSnapshot.headerFloats];
  const headerU32s = [...baseSnapshot.headerU32s];
  const entityFloats = new Array(entityCount * floatsPerEntity).fill(0);
  const entityU32s = new Array(entityCount * u32sPerEntity).fill(0);
  accessor.bindMutable({
    headerFloats,
    headerU32s,
    entityFloats,
    entityU32s,
    entityCount,
    floatsPerEntity,
    u32sPerEntity,
  });
  accessor.gameState = "playing";
  accessor.enemySpawnTimer = TOPDOWN_MASS_OBJECTS_SMOKE_SPAWN_INTERVAL_SECONDS;
  copySnapshotEntity(
    baseSnapshot.entityFloats,
    entityFloats,
    playerSlot,
    0,
    floatsPerEntity,
  );
  copySnapshotEntity(
    baseSnapshot.entityU32s,
    entityU32s,
    playerSlot,
    0,
    u32sPerEntity,
  );

  for (let enemyIndex = 0; enemyIndex < enemyCount; enemyIndex += 1) {
    writeTopdownMassObjectsEnemySnapshot(
      accessor,
      enemyIndex + 1,
      enemyIndex,
      placementViewport,
    );
  }

  const restored = engine.restoreShooterStateSnapshot?.({
    ...baseSnapshot,
    headerFloats,
    headerU32s,
    entityFloats,
    entityU32s,
    entityCount,
  }) === true;
  if (!restored) {
    throw assetApplyError("json", "massObjectsSmoke", "Mass object shooter snapshot restore returned false.");
  }
  const restoredSnapshot = engine.captureShooterStateSnapshot?.();
  return {
    restored,
    enemyCount,
    baseEntityCount: baseSnapshot.entityCount,
    snapshotEntityCount: restoredSnapshot?.entityCount ?? entityCount,
    restoredEntityCount: engine.entityCount(),
    floatsPerEntity,
    u32sPerEntity,
  };
}

function copySnapshotEntity(
  source: readonly number[],
  target: number[],
  sourceSlot: number,
  targetSlot: number,
  stride: number,
): void {
  const sourceBase = sourceSlot * stride;
  const targetBase = targetSlot * stride;
  for (let field = 0; field < stride; field += 1) {
    target[targetBase + field] = source[sourceBase + field] ?? 0;
  }
}

function writeTopdownMassObjectsEnemySnapshot(
  accessor: BuiltInShooterStateAccessor,
  slot: number,
  enemyIndex: number,
  viewport: { x: number; y: number; width: number; height: number },
): void {
  const columns = TOPDOWN_MASS_OBJECTS_SMOKE_COLUMNS;
  const rows = Math.ceil(TOPDOWN_MASS_OBJECTS_SMOKE_COMMAND_COUNT / columns);
  const cellWidth = Math.max(1, viewport.width / columns);
  const cellHeight = Math.max(1, viewport.height / rows);
  const column = enemyIndex % columns;
  const row = Math.floor(enemyIndex / columns);
  accessor.select(slot);
  accessor.x = viewport.x + column * cellWidth + cellWidth * 0.5;
  accessor.y = viewport.y + row * cellHeight + cellHeight * 0.5;
  accessor.health = 1;
  accessor.kind = "enemy";
  accessor.scoreReward = 1;
}

function recordTopdownMassObjectsSmokeFrame(
  engine: FerrumEngine,
  snapshotApply: TopdownMassObjectsSnapshotApplySummary,
  rendererStats: RendererStats,
  renderTimeMs: number,
  gameState: number,
  collisionPairCount: number,
): void {
  const smokeWindow = window as TopdownSmokeWindow;
  const previous = smokeWindow.ferrumTopdownMassObjectsSmokeFrame;
  const renderCommandCount = rendererStats.renderCommandCount;
  smokeWindow.ferrumTopdownMassObjectsSmokeFrame = {
    requestedRenderCommandCount: TOPDOWN_MASS_OBJECTS_SMOKE_COMMAND_COUNT,
    restored: snapshotApply.restored,
    enemyCount: snapshotApply.enemyCount,
    baseEntityCount: snapshotApply.baseEntityCount,
    snapshotEntityCount: snapshotApply.snapshotEntityCount,
    restoredEntityCount: snapshotApply.restoredEntityCount,
    renderCommandCount,
    maxRenderCommandCount: Math.max(previous?.maxRenderCommandCount ?? 0, renderCommandCount),
    spriteCount: rendererStats.spriteCount,
    drawCalls: rendererStats.drawCalls,
    batchCount: rendererStats.batchCount,
    textureBindCount: rendererStats.textureBindCount,
    textureSwitchCount: rendererStats.textureSwitchCount,
    collisionPairCount,
    maxCollisionPairCount: Math.max(previous?.maxCollisionPairCount ?? 0, collisionPairCount),
    renderTimeMs,
    maxRenderTimeMs: Math.max(previous?.maxRenderTimeMs ?? 0, renderTimeMs),
    entityCount: engine.entityCount(),
    engineSpriteCount: engine.spriteCount(),
    gameState,
    rendererStats: { ...rendererStats },
  };
}

function reportBootstrapError(error: unknown): void {
  renderRuntimeDemoError(error, {
    title: "Neon Outpost · Top-down Shooter",
    summary: "게임을 시작하지 못했습니다. 아래 진단 정보를 확인하세요.",
    diagnosticReport,
  });
}

async function bootstrap(): Promise<void> {
  // This showcase owns a direct renderer/platform bootstrap and inline debug panel, so it shares
  // lifecycle and diagnostic primitives without forcing those controls into RuntimeDemoShell.
  const app = document.querySelector<HTMLDivElement>("#app");
  if (!app) return;
  const lifetime = createExampleLifetime();
  const own = lifetime.own;

  try {
    const searchParams = new URLSearchParams(window.location.search);
    const preserveDrawingBuffer = searchParams.get("preserveDrawingBuffer") === "true";
    const effectSmokeEnabled = searchParams.get("effectSmoke") === "true";
    const massObjectsSmokeEnabled = searchParams.get("massObjectsSmoke") === "true";
    const profilerSmokeEnabled = searchParams.get("profilerSmoke") === "true";
    const nativeFilesEnabled = searchParams.get("nativeFiles") === "true";
    // The legacy JSON shooter snapshot exists only with compatibility physics; the default unified Engine refuses it.
    const legacyPhysicsEnabled = massObjectsSmokeEnabled || searchParams.get("legacyPhysics") === "true";
    if (nativeFilesEnabled && legacyPhysicsEnabled) throw new Error("파일 모드에서는 legacy snapshot 기반 massObjectsSmoke·legacyPhysics를 사용할 수 없습니다.");
    const authoredBehaviorVariantApplyEnabled = searchParams.get("authoredBehaviorVariantApply") === "true";

    let canvas = document.createElement("canvas");
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", "Neon Outpost 게임 화면. WASD 이동, 마우스 조준, 클릭 또는 Space 발사, P 일시정지");
    const showcase = createShooterShowcase(canvas);
    own(() => showcase.destroy());
    const detail = createGameDetail({
      id: "topdown-shooter",
      canvas,
      topics: [
        { id: "game-spec", title: "Game Spec · 웨이브", summary: "드론의 종류·속도·등장 순서를 코드 대신 Game Spec JSON으로 정합니다.",
          action: "출격하기 또는 Enter로 시작하세요. WASD로 이동하고 마우스로 조준해 클릭이나 Space로 쏩니다.", observe: "웨이브마다 움직임이 다른 드론이 나옵니다. 점수판은 게임 안 상태를 그대로 읽습니다." },
        { id: "tile-collision", title: "타일 충돌 · 피격 효과", summary: "벽 타일이 이동과 탄환을 막고, 맞으면 파티클·소리·화면 흔들림이 납니다.",
          action: "금속 엄폐물을 돌아 이동하고 적을 향해 사격하세요.", observe: "엄폐물에 막혀 탄환과 드론이 지나가지 못합니다. 맞힐 때마다 파티클과 소리, 화면 흔들림이 납니다." },
      ],
      about: [showcase.briefing],
      engine: showcase.telemetry,
      code: {
        data: { label: "Game Spec", path: "examples/topdown-shooter/public/game.json", url: "./game.json" },
        api: "createEngine · WebGL2Renderer · setGameSpec · builtInShooterProgress · setShooterHitParticlePreset · setLighting · renderPostProcess · BrowserPlatformHost · VirtualControls",
        sources: ["examples/topdown-shooter/src/main.ts", "examples/topdown-shooter/src/showcase.ts", "examples/topdown-shooter/src/presentation.ts", "examples/topdown-shooter/src/platformScope.ts"],
      },
    });
    own(() => detail.destroy());
    mountGameDetail(detail, { root: showcase.root, heading: showcase.heading, layout: showcase.layout, stage: showcase.column, panel: showcase.sidebar });
    detail.tryHost.append(showcase.presentation);
    const debugEnabled = searchParams.get("debug") === "true";
    const debugPanel = document.createElement("aside");
    debugPanel.className = "shooter-debug-panel";
    debugPanel.dataset.testid = "topdown-debug-panel";
    debugPanel.setAttribute("aria-label", "Runtime debug metrics");
    if (debugEnabled) showcase.root.append(debugPanel);
    app.replaceChildren(showcase.root);

    const initialScope = createShooterPlatformScope(canvas, preserveDrawingBuffer);
    let currentScope = initialScope;
    let renderer = initialScope.renderer;
    let platformHost = initialScope.host;
    let input = initialScope.input;
    const disposeInitialScope = (): void => {
      if (initialScope.disposed) return;
      try { initialScope.engine?.destroy(); } finally { initialScope.dispose(); }
    };
    own(disposeInitialScope);
    await renderer.loadTexture(0, new URL("../../shared/solid-white.png", import.meta.url).href, { signal: lifetime.signal });
    lifetime.check();
    const unlockAudio = (): void => currentScope.unlockAudio();
    const virtualControls = new VirtualControls(showcase.stage, {
      joystick: { label: "이동" },
      buttons: [{ id: "fire", label: "발사", controls: ["space"] }],
    });
    own(() => virtualControls.destroy());
    const physicsDebugLines = searchParams.get("physicsDebugLines") === "true";
    const debugOverlay = new DebugOverlay(debugPanel, { enabled: debugEnabled, layout: "inline" });
    own(() => debugOverlay.destroy());
    const runtimeProfiler = profilerSmokeEnabled ? new RuntimeProfiler() : undefined;
    const loadingOverlay = new LoadingOverlay(app, {
      title: "전초기지 에셋 준비 중",
      completeTitle: "출격 준비 완료",
      autoHideOnComplete: true,
    });
    own(() => loadingOverlay.destroy());
    const showAssetProgress = (text: string): void => { showcase.hint.textContent = text; };
    let nextHudSampleMs = 0;
    let hudWave: ShowcaseWave | undefined;
    let previousGameState = -1;
    let presentation = showcase.settings();
    let gameSpec: ShooterGameSpec;
    let audioEventRateWindowStartMs = performance.now();
    let audioEventRateCount = 0;
    let audioEventsPerSecond = 0;
    let smokeTextureIds: TopdownTextureIds | undefined;
    let massObjectsSmokeApply: TopdownMassObjectsSnapshotApplySummary | undefined;
    let authoredBehaviorVariantSummary: TopdownAuthoredBehaviorVariantSummary | undefined;
    let authoredBehaviorVariantApplyId = 0;
    let smokeStartQueued = false;
    let smokeFireQueued: { mouseX: number; mouseY: number } | undefined;
    const topdownCameraShakeState: TopdownCameraShakeState = {
      remainingMs: 0,
      phaseRadians: 0,
    };
    const inputSnapshot = (scope: ShooterPlatformScope) => {
      const snapshot = virtualControls.applyToSnapshot(scope.input.snapshot());
      if (smokeStartQueued) {
        smokeStartQueued = false;
        return { ...snapshot, enter: true };
      }
      if (smokeFireQueued) {
        const fire = smokeFireQueued;
        smokeFireQueued = undefined;
        return { ...snapshot, mouseLeft: true, mouseX: fire.mouseX, mouseY: fire.mouseY };
      }
      return snapshot;
    };

    const makeCallbacks = (scope: ShooterPlatformScope) => ({
      "frame.onFrame": ((frame) => {
        if (scope.disposed) return;

        const shake = consumeTopdownCameraShake(frame.frameTimeMs, topdownCameraShakeState);
        const cameraShakeOffset = presentation.reducedMotion ? { x: 0, y: 0 } : shake;
        const renderStartMs = performance.now();
        applyOutpostLighting(scope.renderer, presentation.lighting, frame.cameraX, frame.cameraY, cameraShakeOffset);
        scope.renderer.render();
        scope.renderer.setSpriteScreenOffset(cameraShakeOffset.x, cameraShakeOffset.y);
        try {
          scope.renderer.renderCommands(frame.renderCommandBuffer);
        } finally {
          scope.renderer.setSpriteScreenOffset(0, 0);
        }
        if (physicsDebugLines) {
          scope.renderer.renderPhysicsDebugLines(frame.physicsDebugLineBuffer, {
            x: frame.cameraX + cameraShakeOffset.x,
            y: frame.cameraY + cameraShakeOffset.y,
          });
        }
        const renderStats = scope.renderer.renderPostProcess();
        const renderTimeMs = performance.now() - renderStartMs;
        audioEventRateCount += frame.audioEvents.length;
        const audioEventRateElapsedMs = performance.now() - audioEventRateWindowStartMs;
        if (audioEventRateElapsedMs >= 1000) {
          audioEventsPerSecond = audioEventRateCount / (audioEventRateElapsedMs / 1000);
          audioEventRateWindowStartMs = performance.now();
          audioEventRateCount = 0;
        }

        if (effectSmokeEnabled && scope.engine && scope.renderAccessor && smokeTextureIds) {
          recordTopdownSmokeFrame(scope.engine, scope.renderAccessor, frame.renderCommandBuffer, smokeTextureIds, frame.gameState, frame.score);
        }
        if (massObjectsSmokeEnabled && scope.engine && massObjectsSmokeApply) {
          recordTopdownMassObjectsSmokeFrame(
            scope.engine,
            massObjectsSmokeApply,
            renderStats,
            renderTimeMs,
            frame.gameState,
            frame.physics.collisionPairs,
          );
        }
        if (authoredBehaviorVariantApplyEnabled) {
          recordTopdownAuthoredBehaviorFrame(frame, authoredBehaviorVariantSummary, scope.engine);
        }

        const debugMetrics = {
          fps: frame.frameTimeMs > 0 ? 1000 / frame.frameTimeMs : 0,
          frameTimeMs: frame.frameTimeMs,
          entityCount: frame.entityCount,
          spriteCount: frame.spriteCount,
          drawCalls: renderStats.drawCalls,
          batchCount: renderStats.batchCount,
          renderCommandCount: renderStats.renderCommandCount,
          textureBindCount: renderStats.textureBindCount,
          textureSwitchCount: renderStats.textureSwitchCount,
          physicsDebugLineCount: renderStats.physicsDebugLineCount,
          physicsFixedSteps: frame.physics.fixedSteps,
          physicsSolidCandidateChecks: frame.physics.solidCandidateChecks,
          physicsTileCandidateChecks: frame.physics.tileCandidateChecks,
          physicsCcdChecks: frame.physics.ccdChecks,
          physicsCcdHits: frame.physics.ccdHits,
          collisionPairCount: frame.physics.collisionPairs,
          collisionEventCount: frame.physics.collisionEventCount,
          audioEventsPerSecond,
          rustUpdateTimeMs: frame.rustUpdateTimeMs,
          renderTimeMs,
          mouseX: frame.mouseX,
          mouseY: frame.mouseY,
          cameraX: frame.cameraX,
          cameraY: frame.cameraY,
          gameState: gameStateText(frame.gameState),
          score: frame.score,
        };
        runtimeProfiler?.recordFrame(debugMetrics);
        debugOverlay.update(debugMetrics);
        applyTopdownPresentationEffects(
          { gameplayEvents: frame.gameplayEvents, audioEvents: frame.audioEvents },
          scope.engine,
          scope.host,
          topdownCameraShakeState,
        );
        const hudNow = performance.now();
        // Read three Rust-owned progress values at 4 Hz, after borrowed frame buffers.
        // No legacy world snapshot or independently simulated HUD timer is needed.
        if (scope.engine && (hudNow >= nextHudSampleMs || previousGameState !== frame.gameState)) {
          const progress = scope.engine.builtInShooterProgress();
          if (progress) {
            const wave = scope.gameSpec!.enemies?.waves?.[progress.activeWaveIndex];
            const labels: Record<string, string> = { runner: "추적 드론", bruiser: "중장갑 드론", orbiter: "선회 드론" };
            hudWave = {
              index: progress.activeWaveIndex,
              name: labels[wave?.enemy ?? ""] ?? "외곽 경계",
              elapsed: progress.waveElapsedSeconds,
              duration: wave?.duration ?? 0,
              spawned: progress.waveSpawnedCount,
            };
          }
          nextHudSampleMs = hudNow + 250;
        }
        previousGameState = frame.gameState;
        showcase.update({ ...frame, drawCalls: renderStats.drawCalls }, hudWave);

      }) as FrameHandler,
      "frame.inputProvider": () => inputSnapshot(scope),
      "frame.viewportProvider": () => scope.renderer.viewportSize(),
    });
    const sourceCallbacks = makeCallbacks(initialScope);
    let engine = await createEngine(sourceCallbacks["frame.onFrame"], sourceCallbacks["frame.inputProvider"], platformHost, sourceCallbacks["frame.viewportProvider"], {
      enablePhysicsDebugLines: physicsDebugLines,
      includePhysicsDebugLines: physicsDebugLines,
      ...(legacyPhysicsEnabled ? { physicsBackend: "legacy" as const } : nativeFilesEnabled ? { physicsBackend: "unified" as const, fixedTimestep: false } : {}),
    });
    initialScope.engine = engine;
    initialScope.renderAccessor = engine.createRenderCommandAccessor();

    const manifest = topdownAssetManifest();
    let assets: LoadedAssets;
    try {
      await preloadTopdownAssets(manifest, loadingOverlay, (text) => {
        showAssetProgress(text);
      }, lifetime.signal);
      lifetime.check();
      assets = await engine.loadAssets(manifest, (progress) => {
        runtimeProfiler?.recordAssetProgress(progress);
        showAssetProgress(assetProgressLabel("assets", progress));
        loadingOverlay.update(progress);
      }, { signal: lifetime.signal });
      lifetime.check();
      loadingOverlay.complete();
    } catch (error) {
      if (!lifetime.disposed) loadingOverlay.fail(error);
      throw error;
    }
    smokeTextureIds = applyTopdownShooterAssets(engine, assets);
    gameSpec = assets.json.game as ShooterGameSpec;
    initialScope.gameSpec = gameSpec;
    // Recreate the default actor at the configured world center, outside the cover tiles.
    engine.resetGame();
    if (massObjectsSmokeEnabled) {
      gameSpec = TOPDOWN_MASS_OBJECTS_SMOKE_SPEC;
      engine.setGameSpec(gameSpec);
      engine.resetGame();
      massObjectsSmokeApply = restoreTopdownMassObjectsSnapshot(
        engine,
        engine.createBuiltInShooterStateAccessor(),
        renderer.viewportSize(),
      );
    }
    // A native checkpoint returns GameOver to Title without synthesizing simulation state in TS.
    // resetGame() alone intentionally preserves the native phase.
    const restartCheckpoint = engine.physicsBackend() === "legacy" ? engine.captureShooterStateSnapshot() : undefined;
    if (engine.physicsBackend() === "unified-3d") initialScope.restartCheckpoint = engine.captureRuntimeCheckpoint();
    else if (!restartCheckpoint) throw new Error("Shooter restart checkpoint could not be captured.");
    const authoredBehaviorVariant = assets.json.authoredBehaviorVariant;
    if (authoredBehaviorVariant === undefined) {
      throw assetApplyError("json", "authoredBehaviorVariant", "Required authored behavior variant JSON is missing from loaded assets.");
    }
    const authoredBehaviorVariantPrepared = prepareTopdownAuthoredBehaviorVariant(authoredBehaviorVariant);
    authoredBehaviorVariantSummary = authoredBehaviorVariantPrepared.summary;
    if (authoredBehaviorVariantApplyEnabled) {
      authoredBehaviorVariantSummary.runtimeApply = applyTopdownAuthoredBehaviorVariant(
        engine,
        authoredBehaviorVariantPrepared,
        assets.json.game as ShooterGameSpec,
        (authoredBehaviorVariantApplyId += 1),
      );
    }
    // Loading progress used this line; the keys are in "해 보기".
    showcase.hint.textContent = "";

    lifetime.check();
    const smokeWindow = window as TopdownSmokeWindow;
    own(() => {
      if (smokeWindow.ferrumEngine !== currentScope.engine) return;
      delete smokeWindow.ferrumEngine;
      delete smokeWindow.ferrumRuntime;
      for (const key of Object.keys(smokeWindow)) if (key.startsWith("ferrumTopdown")) Reflect.deleteProperty(smokeWindow, key);
    });
    smokeWindow.ferrumEngine = engine;
    smokeWindow.ferrumRuntime = { engine, renderer, ...(runtimeProfiler === undefined ? {} : { profiler: runtimeProfiler }) };
    smokeWindow.ferrumTopdownAuthoredBehaviorVariant = authoredBehaviorVariantSummary;
    if (authoredBehaviorVariantApplyEnabled) {
      smokeWindow.ferrumTopdownAuthoredBehaviorStart = () => {
        if (engine.gameState() === 0) {
          smokeStartQueued = true;
        }
      };
      smokeWindow.ferrumTopdownAuthoredBehaviorApplyCurrentStateCommands = () => {
        if (authoredBehaviorVariantSummary?.runtimeApply === undefined) {
          throw assetApplyError("json", "authoredBehaviorVariant", "Authored behavior runtime apply summary is not initialized.");
        }
        const stateCommandApply = applyTopdownAuthoredBehaviorCurrentStateCommands(
          engine,
          authoredBehaviorVariantPrepared,
          authoredBehaviorVariantSummary.runtimeApply,
          "replaceSupported",
        );
        smokeWindow.ferrumTopdownAuthoredBehaviorStateCommandApply = stateCommandApply;
        return stateCommandApply;
      };
      smokeWindow.ferrumTopdownAuthoredBehaviorResetAndReapply = () => {
        if (authoredBehaviorVariantSummary === undefined) {
          throw assetApplyError("json", "authoredBehaviorVariant", "Authored behavior variant summary is not initialized.");
        }
        smokeWindow.ferrumTopdownAuthoredBehaviorFrame = undefined;
        engine.resetGame();
        const runtimeApply = applyTopdownAuthoredBehaviorVariant(
          engine,
          authoredBehaviorVariantPrepared,
          gameSpec,
          (authoredBehaviorVariantApplyId += 1),
        );
        authoredBehaviorVariantSummary.runtimeApply = runtimeApply;
        smokeWindow.ferrumTopdownAuthoredBehaviorVariant = authoredBehaviorVariantSummary;
        smokeWindow.ferrumTopdownAuthoredBehaviorStateCommandApply = undefined;
        return runtimeApply;
      };
    }
    if (effectSmokeEnabled) {
      smokeWindow.ferrumTopdownSmokeStart = () => {
        smokeStartQueued = true;
      };
      smokeWindow.ferrumTopdownSmokeFireAt = (mouseX: number, mouseY: number) => {
        smokeFireQueued = { mouseX, mouseY };
      };
    }
    const applySettings = (): void => {
      presentation = showcase.settings();
      platformHost.configureAudio({ masterVolume: presentation.mute ? 0 : gameSpec.audio?.masterVolume ?? 1 });
      platformHost.setPostProcess(presentation.effects ? gameSpec.postProcessing : undefined);
    };
    const releaseInput = (): void => { input.clear(); virtualControls.releaseAll(); };
    const restart = (): void => {
      releaseInput();
      smokeFireQueued = undefined;
      topdownCameraShakeState.remainingMs = 0;
      nextHudSampleMs = 0;
      if (currentScope.restartCheckpoint) {
        engine.stop();
        try { engine.restoreRuntimeCheckpoint(currentScope.restartCheckpoint!); } finally { engine.start(); }
      } else {
        engine.resetGame();
        if (!engine.restoreShooterStateSnapshot(restartCheckpoint!)) throw new Error("Shooter restart checkpoint could not be restored.");
      }
      if (smokeWindow.ferrumTopdownAuthoredBehaviorResetAndReapply) {
        smokeWindow.ferrumTopdownAuthoredBehaviorResetAndReapply();
      }
      engine.clearParticles();
      applySettings();
      smokeStartQueued = true;
    };
    showcase.connect({
      start() { unlockAudio(); if (engine.gameState() === 2) restart(); else smokeStartQueued = true; },
      restart() { unlockAudio(); restart(); },
      pause(paused) { releaseInput(); currentScope.paused = paused; if (paused) engine.pause(); else engine.resume(); },
      settings: applySettings,
    });
    applySettings();
    if (nativeFilesEnabled) {
      let pending: { scope: ShooterPlatformScope; mount: HTMLDivElement; source: ShooterPlatformScope; width: number; height: number } | undefined;
      let fileBusy = false;
      let activeFileOperation: Promise<void> | undefined;
      const controls = document.createElement("section");
      controls.className = "shooter-card shooter-native-files";
      controls.setAttribute("aria-label", "네이티브 게임 파일");
      controls.innerHTML = `<h2>게임 파일</h2><div><button type="button" data-native-file="save">파일 저장</button><button type="button" data-native-file="open">파일 열기</button></div><input type="file" accept=".f2d" hidden><p role="status" aria-live="polite">파일 기능 준비 중…</p><p class="shooter-small">현재 게임과 에셋을 .f2d 파일로 저장합니다. 이 옵션은 통합 물리 경로를 사용합니다.</p>`;
      detail.tryHost.append(controls);
      const saveButton = controls.querySelector<HTMLButtonElement>('[data-native-file="save"]')!;
      const openButton = controls.querySelector<HTMLButtonElement>('[data-native-file="open"]')!;
      const fileInput = controls.querySelector<HTMLInputElement>('input[type="file"]')!;
      const status = controls.querySelector<HTMLParagraphElement>('[role="status"]')!;
      saveButton.disabled = openButton.disabled = true;
      const observed = () => ({ time: engine.time(), score: engine.score(), gameState: engine.gameState(), entityCount: engine.entityCount(), backend: engine.physicsBackend() });
      const fileState: { busy: boolean; epoch: number; saves: number; opens: number; lastSaved?: ReturnType<typeof observed>; lastOpened?: ReturnType<typeof observed>; lastError?: string } = { busy: false, epoch: 0, saves: 0, opens: 0 };
      const session: NativeGameFileSession = await createNativeGameFileSession(engine, {
        initialCleanup: disposeInitialScope,
        preparePlatform(context) {
          lifetime.check();
          const source = currentScope, rect = source.canvas.getBoundingClientRect();
          const mount = document.createElement("div");
          mount.className = "shooter-native-staging";
          mount.style.width = `${rect.width}px`;
          mount.setAttribute("aria-hidden", "true");
          const nextCanvas = document.createElement("canvas");
          nextCanvas.tabIndex = 0;
          nextCanvas.setAttribute("aria-label", canvas.getAttribute("aria-label") ?? "Neon Outpost 게임 화면");
          nextCanvas.style.cssText = "display:block;width:100%;aspect-ratio:5/3;image-rendering:pixelated;touch-action:none";
          mount.append(nextCanvas);
          document.body.append(mount);
          let next: ShooterPlatformScope;
          try { next = createShooterPlatformScope(nextCanvas, preserveDrawingBuffer, true); }
          catch (error) { mount.remove(); throw error; }
          const plan = { scope: next, mount, source, width: rect.width, height: rect.height };
          pending = plan;
          const callbacks = makeCallbacks(next);
          for (const role of context.requiredRoles) if (!Object.prototype.hasOwnProperty.call(callbacks, role)) {
            next.dispose(); mount.remove(); pending = undefined;
            throw new Error(`이 예제는 ${role} 파일 콜백을 지원하지 않습니다.`);
          }
          return {
            assetHost: next.host,
            callbacks,
            validate(restored, budget) {
              budget.work(1);
              const restoredSpec = next.host.getJsonAsset("game");
              if (!isRecord(restoredSpec)) throw new Error("파일에 필요한 game JSON 에셋이 없습니다.");
              resolveShooterGameSpec(restoredSpec);
              next.gameSpec = restoredSpec as ShooterGameSpec;
              next.textureIds = { player: next.host.textureId("player"), enemy: next.host.textureId("enemy"), bullet: next.host.textureId("bullet") };
              next.engine = restored;
              next.renderAccessor = restored.createRenderCommandAccessor();
              // A fresh same-Engine checkpoint belongs to this restored scope.
              // Restart returns to this loaded point; file opening never restores it.
              next.restartCheckpoint = restored.captureRuntimeCheckpoint();
            },
            assertCurrent() {
              lifetime.check();
              const now = source.canvas.getBoundingClientRect();
              if (pending !== plan || currentScope !== source || source.disposed || next.disposed || now.width !== plan.width || now.height !== plan.height)
                throw new Error("파일 준비 중 게임 화면이 변경되었습니다. 다시 열어주세요.");
            },
            dispose() {
              try { next.dispose(); } finally { mount.remove(); if (pending === plan) pending = undefined; }
            },
          };
        },
      });
      own(() => {
        void (activeFileOperation ?? Promise.resolve()).then(() => session.dispose())
          .catch(error => console.warn("Game file session cleanup failed", error));
      });
      const setBusy = (busy: boolean) => {
        fileBusy = busy; fileState.busy = busy;
        saveButton.disabled = openButton.disabled = busy;
        showcase.setBusy(busy);
      };
      const stopped = (operation: () => Promise<void>): Promise<void> => {
        if (fileBusy || lifetime.disposed) return Promise.resolve();
        const work = (async () => {
        const old = currentScope, paused = old.paused;
        setBusy(true);
        old.engine!.stop();
        try { await operation(); }
        catch (error) {
          fileState.lastError = error instanceof Error ? error.message : String(error);
          if (!lifetime.disposed) status.textContent = "파일을 처리하지 못했습니다. 현재 게임은 유지됩니다.";
        }
        finally {
          if (!lifetime.disposed) {
            setBusy(false);
            currentScope.engine!.start();
            if (currentScope === old && paused) currentScope.engine!.pause();
          }
        }
        })();
        activeFileOperation = work;
        return work.finally(() => { if (activeFileOperation === work) activeFileOperation = undefined; });
      };
      const save = () => stopped(async () => {
        status.textContent = "게임 파일 저장 중…";
        const at = observed(), bytes = await session.capture();
        lifetime.check();
        const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/octet-stream" }));
        const link = document.createElement("a");
        link.href = url; link.download = "neon-outpost.f2d";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 0);
        fileState.lastSaved = at; fileState.saves++;
        status.textContent = "게임 파일을 저장했습니다.";
      });
      const open = (file: Blob) => stopped(async () => {
        status.textContent = "게임 파일 여는 중…";
        let ready: NativeGameFileReady | undefined;
        try {
          ready = await session.prepare(file);
          lifetime.check();
          const plan = pending;
          if (!plan) throw new Error("준비된 게임 화면이 없습니다.");
          const committing = ready; ready = undefined;
          const committed = await session.commit(committing);
          if (lifetime.disposed) return;
          // All domain validation and GPU/resource work finished before commit.
          // These assignments publish only the already prepared app scope.
          const next = plan.scope;
          currentScope = next; engine = next.engine!;
          const previousCanvas = canvas;
          canvas = next.canvas; renderer = next.renderer; platformHost = next.host; input = next.input;
          gameSpec = next.gameSpec!;
          smokeTextureIds = next.textureIds;
          previousCanvas.replaceWith(canvas);
          plan.mount.remove(); pending = undefined;
          showcase.setCanvas(canvas);
          showcase.setPaused(false);
          next.activate();
          smokeStartQueued = false; smokeFireQueued = undefined;
          hudWave = undefined; nextHudSampleMs = 0; previousGameState = -1;
          topdownCameraShakeState.remainingMs = 0;
          smokeWindow.ferrumEngine = engine;
          smokeWindow.ferrumRuntime = { engine, renderer, ...(runtimeProfiler === undefined ? {} : { profiler: runtimeProfiler }) };
          fileState.epoch = committed.epoch; fileState.lastOpened = observed(); fileState.opens++;
          const restartButton = showcase.root.querySelector<HTMLButtonElement>('[data-action="restart"]');
          if (restartButton) restartButton.textContent = "불러온 지점부터 다시 시작";
          status.textContent = committed.cleanupErrors.length ? "게임 파일을 열었습니다. 이전 화면 정리 기록을 확인하세요."
            : committed.audio?.waitingForGesture ? "게임 파일을 열었습니다. 화면을 클릭하면 소리를 재개합니다." : "게임 파일을 열었습니다.";
          for (const error of committed.cleanupErrors) console.warn("Previous game scope cleanup failed", error);
        } finally {
          if (ready) await session.discard(ready);
        }
      });
      saveButton.addEventListener("click", () => { void save(); }, { signal: lifetime.signal });
      openButton.addEventListener("click", () => { if (!fileBusy) fileInput.click(); }, { signal: lifetime.signal });
      fileInput.addEventListener("change", () => {
        const file = fileInput.files?.[0]; fileInput.value = "";
        if (file) void open(file);
      }, { signal: lifetime.signal });
      const debug = smokeWindow as TopdownSmokeWindow & { ferrumTopdownNativeFiles?: object };
      debug.ferrumTopdownNativeFiles = { state: fileState, host: () => currentScope.host };
      status.textContent = "게임 파일 저장·열기 준비 완료";
      saveButton.disabled = openButton.disabled = false;
    }
    engine.start();
    lifetime.ready();
  } catch (error) {
    const cancelled = lifetime.disposed;
    lifetime.dispose();
    if (!cancelled) throw error;
  }
}

void bootstrap().catch(reportBootstrapError);
