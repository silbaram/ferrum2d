export {
  FerrumDiagnosticError,
  diagnosticReport,
  formatDiagnosticReport,
  isFerrumDiagnosticError,
} from "./public/physicsAuthoringExports.js";
export {
  DebugOverlay,
  SCREENSHOT_CAPTURE_SUMMARY_FORMAT,
  SCREENSHOT_CAPTURE_SUMMARY_VERSION,
  DEBUG_GIZMO_MAX_LINES,
  DebugGizmoLineBufferWriter,
  RuntimeProfiler,
  assertScreenshotCaptureSummary,
  buildDebugGizmoLineBuffer,
  buildDebugGizmoLines,
  compareScreenshotSummaries,
  debugGizmoLinesToBuffer,
  evaluateRuntimeDiagnosticsSample,
  evaluateRuntimeProfilerBudget,
  resolveScreenshotCaptureSpec,
  runtimeDiagnosticsFrameSample,
  summarizeScreenshotPixels,
} from "./public/platformExports.js";
export {
  GAMEPLAY_REPLAY_RUN_FORMAT,
  GAMEPLAY_REPLAY_RUN_VERSION,
  GAME_STATE_SNAPSHOT_FORMAT,
  GAME_STATE_SNAPSHOT_VERSION,
  compareBehaviorStateMachineReplay,
  compareGameplayReplayRuns,
  createGameplayReplayRun,
  gameplayActionDiagnosticReports,
  gameplaySpawnDiagnosticReports,
  hashGameStateSnapshot,
  hashGameplayReplayRun,
  suggestionForActionFailureReason,
  suggestionForSpawnDiagnosticMetric,
} from "./public/workflowExports.js";
export {
  PHYSICS_REPLAY_INPUT_STREAM_FORMAT,
  PHYSICS_REPLAY_INPUT_STREAM_VERSION,
  PHYSICS_REPLAY_WORKER_REQUEST_FORMAT,
  PHYSICS_REPLAY_WORKER_RESPONSE_FORMAT,
  PHYSICS_REPLAY_WORKER_VERSION,
  PHYSICS_WORLD_SNAPSHOT_FORMAT,
  PHYSICS_WORLD_SNAPSHOT_VERSION,
  PhysicsReplayWorkerClient,
  capturePhysicsWorldSnapshot,
  createPhysicsReplayInputStream,
  createPhysicsReplayWorkerClient,
  hashPhysicsWorldSnapshot,
  restorePhysicsWorldSnapshot,
  runPhysicsReplayInputStream,
  verifyPhysicsReplayInputStreamRollback,
  verifyPhysicsReplayRollback,
} from "./public/physicsAuthoringExports.js";
export type {
  DiagnosticCode,
  DiagnosticContext,
  DiagnosticKind,
  DiagnosticReport,
  PhysicsReplayInputRunResult,
  PhysicsReplayInputStream,
  PhysicsReplayRollbackResult,
  PhysicsReplayWorkerRunResult,
  PhysicsWorldSnapshot,
  PhysicsWorldSolverState,
} from "./public/physicsAuthoringExports.js";
export type {
  DebugGizmoArrowOptions,
  DebugGizmoLine,
  DebugGizmoLineBufferResult,
  DebugGizmoSceneSpec,
  ResolvedScreenshotCaptureSpec,
  RuntimeDiagnosticsBudget,
  RuntimeDiagnosticsFrameSample,
  RuntimeDiagnosticsReport,
  RuntimeDiagnosticsViolation,
  RuntimeProfilerOptions,
  RuntimeProfilerSnapshot,
  ScreenshotCaptureSpec,
  ScreenshotColorSummary,
  ScreenshotComparisonReport,
  ScreenshotComparisonThreshold,
  ScreenshotPixelSummary,
} from "./public/platformExports.js";
export type {
  BehaviorStateMachineReplayComparison,
  CreateGameplayReplayRunOptions,
  GameStateSnapshot,
  GameplayActionDiagnosticReport,
  GameplayReplayComparison,
  GameplayReplayFrameSnapshot,
  GameplayReplayRun,
  GameplayReplaySnapshotDiff,
  GameplaySpawnDiagnosticReport,
} from "./public/workflowExports.js";

export type { RuntimeFrameTraceOptions, RuntimeFrameTraceSample, RuntimeFrameTraceCapture, RuntimeFrameTraceSnapshot } from "./runtimeFrameTrace.js";
export { createPlayCheck } from "./playCheck.js";
export type { PlayCheck, PlayCheckOptions, PlayCheckRuntime } from "./playCheck.js";

// Names that were reachable only through the root aggregate before 1.0.
export type {
  DebugGizmoBoundsSpec,
  DebugGizmoCategory,
  DebugGizmoColor,
  DebugGizmoOptions,
  DebugGizmoPathSpec,
  DebugGizmoPoint,
  DebugGizmoSpawnSpec,
  ResolvedDebugGizmoColor,
} from "./debugGizmos.js";
export type {
  DebugOverlayMetrics,
  DebugOverlayOptions,
} from "./debugOverlay.js";
export type {
  GameplayActionDiagnosticCode,
  GameplayActionDiagnosticReportOptions,
  GameplayActionDiagnosticValue,
} from "./gameplayActionDiagnostics.js";
export type {
  GameplaySpawnDiagnosticCode,
  GameplaySpawnDiagnosticExpectation,
  GameplaySpawnDiagnosticMetric,
  GameplaySpawnDiagnosticReportOptions,
  GameplaySpawnDiagnosticValue,
} from "./gameplaySpawnDiagnostics.js";
export type {
  CreatePhysicsReplayWorkerClientOptions,
  PhysicsReplayWorkerError,
  PhysicsReplayWorkerPort,
  PhysicsReplayWorkerRequest,
  PhysicsReplayWorkerResponse,
  PhysicsReplayWorkerRunOptions,
  PhysicsReplayWorkerTransferBenchmarkOptions,
  PhysicsReplayWorkerTransferBenchmarkResult,
  PhysicsReplayWorkerTransferBenchmarkSample,
} from "./physicsReplayWorker.js";
export type {
  CapturePhysicsWorldSnapshotOptions,
  PhysicsReplayApplyForceEvent,
  PhysicsReplayApplyImpulseEvent,
  PhysicsReplayFrameSnapshot,
  PhysicsReplayInputEvent,
  PhysicsReplayInputEventBase,
  PhysicsReplayInputRollbackOptions,
  PhysicsReplayInputRollbackResult,
  PhysicsReplayInputRunOptions,
  PhysicsReplayRollbackOptions,
  PhysicsReplaySetEnabledEvent,
  PhysicsReplaySetPositionEvent,
  PhysicsReplaySetVelocityEvent,
  PhysicsWorldRestoreResult,
  PhysicsWorldSnapshotBody,
  PhysicsWorldSnapshotCollider,
  PhysicsWorldSnapshotHashOptions,
  PhysicsWorldSnapshotJoint,
  RestorePhysicsWorldSnapshotOptions,
} from "./physicsSnapshotTypes.js";
export type {
  RuntimeAssetLoadSample,
  RuntimeDiagnosticsUnit,
} from "./runtimeProfiler.js";
