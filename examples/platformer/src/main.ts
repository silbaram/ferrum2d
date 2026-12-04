import {
  createFerrumRuntime,
  VirtualControls,
  type FerrumEngine,
  type FerrumRuntimeOptions,
} from "@ferrum2d/ferrum-web/core";
import { diagnosticReport } from "@ferrum2d/ferrum-web/quality";

import {
  createRuntimeDemoShell,
  renderRuntimeDemoError,
} from "../../shared/runtimeDemoShell";
import "../../shared/runtimeDemoShell.css";
import "./styles.css";
import { createGuidedGameSurface } from "../../shared/guidedGameSurface";
import { createGameDetail, mountShellGameDetail } from "../../shared/gameDetail";
import { createExampleLifetime } from "../../shared/exampleLifetime";
import { loadProfiledTexture } from "../../shared/profiledTexture";

function gameStateLabel(code: number): string {
  if (code === 0) return "Title";
  if (code === 1) return "Playing";
  if (code === 2) return "GameOver";
  return `State ${code}`;
}

async function bootstrap(): Promise<void> {
  const lifetime = createExampleLifetime();
  const shell = createRuntimeDemoShell({
    exampleId: "platformer",
    title: "Ferrum2D · 플랫폼 이동 실험",
    gameStateLabel,
    locale: "ko",
    metrics: [
      { key: "state", label: "상태" },
      { key: "score", label: "점수" },
      { key: "entityCount", label: "객체" },
      { key: "renderCommandCount", label: "렌더 명령" },
      { key: "particles", label: "파티클" },
      { key: "kinematic", label: "이동 / 충돌" },
      { key: "fps", label: "FPS" },
    ],
  });
  lifetime.own(() => shell.destroy());
  let runtimeEngine: FerrumEngine | undefined;
  const jumpTo = (x: number, y: number) => {
    const player = runtimeEngine?.builtInPlatformerPlayerHandle();
    if (player) runtimeEngine!.setBuiltInSceneEntityPosition(player, x, y);
  };
  const root = shell.stage.closest<HTMLElement>(".demo-shell")!;
  root.classList.add("example-guided");
  const detail = createGameDetail({
    id: "platformer",
    canvas: shell.canvas,
    topics: [
      { id: "jump", title: "점프 · 착지", summary: "엔진의 캐릭터 이동이 점프·낙하·착지를 처리합니다.",
        action: "A/D 또는 방향키로 이동하고 Space로 점프하세요. P나 Esc로 멈춥니다.", observe: "분홍색 플레이어가 파란 발판에 착지합니다. 착지 순간 파티클이 늘어납니다.", start: () => jumpTo(260, 420) },
      { id: "one-way", title: "단방향 발판", summary: "아래에서는 지나가고 위에서는 밟히는 발판입니다.",
        action: "노란 발판 위에서 내려온 뒤 아래쪽에서 점프해 보세요.", observe: "노란 발판은 아래에서 통과할 수 있고 위에서는 밟을 수 있습니다.", start: () => jumpTo(610, 272) },
      { id: "moving-platform", title: "이동 발판", summary: "움직이는 발판 위에 서면 발판의 이동이 캐릭터에게 전해집니다.",
        action: "청록색 발판 위에 올라가 이동 입력을 멈추세요.", observe: "입력을 멈춰도 플레이어가 발판과 함께 움직입니다.", start: () => jumpTo(760, 440) },
    ],
    engine: shell.metrics,
    code: {
      api: "createFerrumRuntime · usePlatformerGame · setPixelPerfect · setBuiltInSceneEntityPosition · builtInPlatformerPlayerHandle · VirtualControls",
      sources: ["examples/platformer/src/main.ts", "examples/shared/guidedGameSurface.ts"],
    },
  });
  lifetime.own(() => detail.destroy());
  mountShellGameDetail(detail, shell.stage);

  const surface = createGuidedGameSurface(shell.stage, "platformer", (parent, buttons) => new VirtualControls(parent, { joystick: false, buttons }));
  lifetime.own(() => surface.destroy());

  try {
    const searchParams = new URLSearchParams(window.location.search);
    const debugParam = searchParams.get("debug");
    const environment: FerrumRuntimeOptions["environment"] = searchParams.get("environment") === "production"
      ? "production"
      : "development";
    const preserveDrawingBuffer = searchParams.get("preserveDrawingBuffer") === "true";
    const physicsDebugLines = searchParams.get("physicsDebugLines") === "true";
    const profilerSmokeEnabled = searchParams.get("profilerSmoke") === "true";
    const runtime = await createFerrumRuntime({
      autostart: false,
      canvas: shell.canvas,
      debugParent: shell.debugRoot,
      debug: { enabled: debugParam === "true", layout: "inline" },
      physicsDebugLines,
      environment,
      profiler: profilerSmokeEnabled,
      webgl2: { clearColor: [0.08, 0.1, 0.12, 1], preserveDrawingBuffer },
      inputOptions: { virtualControls: surface.controls, pointerGestures: false },
      inputTransform: (snapshot) => shell.inputTransform(snapshot),
      gameStateLabel,
      onFrame: ({ frame, rendererStats, fps }) => {
        shell.updateFrame({ frame, rendererStats, fps });
        shell.setMetric("score", frame.score);
        shell.setMetric("particles", runtimeEngine?.particleCount() ?? 0);
        shell.setMetric("kinematic", `${frame.physics.kinematicMoves}/${frame.physics.kinematicHits}`);
      },
    });
    lifetime.own(() => runtime.destroy());

    if (!runtime.renderer.setPixelPerfect) throw new Error("This demo requires a fixed logical viewport.");
    runtime.renderer.setPixelPerfect({ width: 800, height: 480, snap: false });
    runtime.engine.setViewportSize(800, 480);
    shell.attachRuntime(runtime);
    // Native fixtures supply their own tint; a white texel preserves those colors.
    await loadProfiledTexture(runtime, 0, new URL("../../shared/solid-white.png", import.meta.url).href, "solid-white", lifetime.signal);
    lifetime.check();
    runtime.engine.usePlatformerGame();
    runtimeEngine = runtime.engine;
    lifetime.ready();
    runtime.start();
    shell.queueStart();
  } catch (error) {
    const cancelled = lifetime.disposed;
    lifetime.dispose();
    if (!cancelled) throw error;
  }
}

void bootstrap().catch((error) => renderRuntimeDemoError(error, {
  title: "Ferrum2D Platformer",
  summary: "Startup failed.",
  diagnosticReport,
}));
