# 첫 게임 레시피: 입력부터 플레이 검증까지

템플릿 없이 `@ferrum2d/ferrum-web`으로 처음 게임을 만들 때 따라 하는 한 장짜리 예다.
캐릭터를 키로 움직이고, 씨앗을 주우면 사라지게 하고, 깃발에 닿으면 다음 스테이지로 넘어간다.
마지막에는 브라우저에서 같은 게임을 프레임 단위로 플레이시켜 결과를 확인한다.
`1.0.0-beta.1`부터 이 문서의 API를 모두 쓸 수 있다.

각 단계의 자세한 규칙은 [Data Scene 문서](data-scene-authoring.md), [Core API](public-api/core.md),
[입력 action](input-actions.md), [Quality API](public-api/quality.md)에 있다.
아래 씬 JSON은 엔진 테스트가 실제 Wasm에서 그대로 플레이해 본다.

## 1. 씬 파일

`public/stage-1.scene-authoring.json`에 둔다. 좌표는 화면처럼 y가 아래로 커지며,
그래서 중력이 `+y`이고 캐릭터의 `up`은 `[0, -1, 0]`이다. 그림 파일 없이 `primitive` 도형으로 그린다.

```json
{
  "format": "ferrum2d.consumer.scene-authoring",
  "version": 1,
  "physics": { "space": "planar-xy", "gravity": [0, 1600, 0], "lengthUnit": 32, "collisionEvents": true },
  "sceneComposition": {
    "initialFragment": "main",
    "prefabs": {
      "player": { "props": { "components": {
        "visual": { "kind": "primitive", "shape": "rect", "width": 22, "height": 38, "color": "#7bc96f" },
        "collider": "none", "layer": "player",
        "body": { "kind": "kinematic-position",
          "collider": { "shape": { "type": "capsule", "halfHeight": 8, "radius": 11 } },
          "character": { "up": [0, -1, 0], "skinWidth": 0.1, "stepHeight": 8, "stepMinWidth": 8,
            "snapDistance": 6, "maxVerticalSpeed": 1200 } } } } },
      "ground": { "props": { "components": {
        "visual": { "kind": "primitive", "shape": "rect", "width": 640, "height": 40, "color": "#6b4f3a" },
        "collider": "none", "layer": "wall",
        "body": { "kind": "fixed", "collider": { "shape": { "type": "box", "halfExtents": [320, 20, 16] } } } } } },
      "lift": { "props": { "components": {
        "visual": { "kind": "primitive", "shape": "rect", "width": 96, "height": 16, "color": "#4f8a8b" },
        "collider": "none", "layer": "wall",
        "body": { "kind": "kinematic-position", "collider": { "shape": { "type": "box", "halfExtents": [48, 8, 16] } } } } } },
      "seed": { "props": { "components": {
        "visual": { "kind": "primitive", "shape": "circle", "radius": 8, "color": "#ffd166" },
        "collider": "none", "layer": "pickup",
        "body": { "kind": "fixed", "collider": { "shape": { "type": "sphere", "radius": 8 }, "sensor": true } } } } },
      "goal": { "props": { "components": {
        "visual": { "kind": "primitive", "shape": "rect", "width": 32, "height": 48, "color": "#ef476f" },
        "collider": "none", "layer": "pickup",
        "body": { "kind": "fixed", "collider": { "shape": { "type": "box", "halfExtents": [16, 24, 16] }, "sensor": true } } } } }
    },
    "fragments": { "main": { "instances": [
      { "id": "ground", "prefab": "ground", "x": 320, "y": 340 },
      { "id": "player", "prefab": "player", "x": 60, "y": 300 },
      { "id": "seed-1", "prefab": "seed", "x": 220, "y": 300 },
      { "id": "lift", "prefab": "lift", "x": 400, "y": 200 },
      { "id": "goal", "prefab": "goal", "x": 600, "y": 296 }
    ] } }
  },
  "behaviorRecipes": { "entities": {} }
}
```

- 캐릭터는 `kinematic-position` body에 `character`를 붙인다. 픽셀 단위 월드에서는 `skinWidth`·`stepHeight`·
  `snapDistance`의 기본값(0.01·0.3·0.2)이 너무 작으므로 위처럼 픽셀 값으로 준다.
- 씨앗과 깃발은 `"sensor": true`라 캐릭터가 통과하며, 닿은 순간이 충돌 이벤트로 온다.
- `"collisionEvents": true`는 씬을 적용할 때마다 충돌 이벤트 수집을 켠다. 없으면 새 물리 월드마다 꺼져 있어서,
  다음 스테이지로 넘어간 뒤 오류 없이 이벤트만 오지 않는다.
- `lift`는 코드가 매 프레임 위치를 정하는 움직이는 발판이다.
- 화면 크기에 맞추려면 `"display": { "fit": { "width": 640, "height": 360 } }`를 더한다.

다음 스테이지 파일도 같은 형식으로 만든다. `loadSceneAuthoringDocument(url)`(`/authoring`)로 읽어 배열로 넘긴다.

## 2. 게임 코드

```ts
import {
  createFerrumRuntime, encodePhysicsEntityHandles, encodeUnifiedPhysicsPlanarPoses, readUnifiedPhysicsBodyStates,
  readUnifiedPhysicsCharacterStates, readUnifiedPhysicsCollisionEvents, resolveInputActionProfile,
  unifiedPhysicsCollisionPartner, type PhysicsEntityHandle, type UnifiedPhysicsVector3,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";

const SPEED = 180, JUMP = 520, FALL_LIMIT = 420;

export async function startGame(canvas: HTMLCanvasElement, stages: readonly SceneAuthoringDocumentSpec[]) {
  let stage = 0, seeds = 0;
  let phase: "playing" | "loading" | "clear" = "playing";
  let ids = new Map<number, string>(); // entityId -> instance id
  let player: PhysicsEntityHandle;
  let playerHandles = new Uint32Array(0), liftHandles = new Uint32Array(0);
  let liftStart: UnifiedPhysicsVector3 = [0, 0, 0];
  const liftPose = new Float32Array(7);

  const runtime = await createFerrumRuntime({
    canvas, ui: false,
    dataScene: { document: stages[0]! },
    inputOptions: {
      keyBindings: { a: ["KeyA", "ArrowLeft"], d: ["KeyD", "ArrowRight"], space: ["Space", "ArrowUp"] },
      actionProfile: resolveInputActionProfile({
        actions: { left: [{ control: "a" }], right: [{ control: "d" }], jump: [{ control: "space" }] },
        axes: { moveX: { negative: "left", positive: "right" } },
      }),
    },
    onFrame: ({ frame }) => update(frame.timeSeconds),
  });
  const { engine, input } = runtime;

  // Entity handles change on every apply, transition and reapply.
  function bind(): void {
    const handles = runtime.dataScene!.result.entityHandles;
    ids = new Map(Object.entries(handles).map(([id, handle]) => [handle!.entityId, id]));
    player = handles.player!;
    playerHandles = encodePhysicsEntityHandles([player]);
    liftHandles = encodePhysicsEntityHandles(handles.lift ? [handles.lift] : []);
    if (handles.lift) liftStart = readUnifiedPhysicsBodyStates(engine.queryUnifiedPhysicsBodyStates(liftHandles))[0]!.position;
  }

  // A scene change cannot run inside onFrame, so it runs right after the frame.
  function change(apply: () => void): void {
    phase = "loading";
    queueMicrotask(() => { apply(); bind(); phase = "playing"; });
  }

  function update(time: number): void {
    if (phase !== "playing") return;
    const actions = input.actionSnapshot(); // once per frame
    const [body] = readUnifiedPhysicsBodyStates(engine.queryUnifiedPhysicsBodyStates(playerHandles));
    const [character] = readUnifiedPhysicsCharacterStates(engine.queryUnifiedPhysicsCharacterStates(playerHandles));
    if (body!.position[1] > FALL_LIMIT) return change(() => runtime.dataScene!.reapply());

    // A jump goes in only on the frame it starts; a velocity change keeps a jump not yet used.
    const vx = (actions.axes.moveX ?? 0) * SPEED;
    if (character!.grounded && actions.justPressedActions.includes("jump")) {
      engine.setUnifiedPhysicsCharacterInputs(playerHandles, new Float32Array([vx, 0, 0, JUMP]));
    } else {
      engine.setUnifiedPhysicsCharacterVelocities(playerHandles, new Float32Array([vx, 0, 0]));
    }

    if (liftHandles.length > 0) {
      const x = liftStart[0] + Math.sin(time) * 80;
      engine.setUnifiedPhysicsKinematicTargets(liftHandles, encodeUnifiedPhysicsPlanarPoses([{ x, y: liftStart[1] }], liftPose));
    }

    for (const event of readUnifiedPhysicsCollisionEvents(engine.drainUnifiedPhysicsCollisionEvents())) {
      const other = event.phase === "enter" ? unifiedPhysicsCollisionPartner(event, player)?.entity : undefined;
      const id = other && ids.get(other.entityId);
      if (other && id?.startsWith("seed")) {
        engine.despawnPhysicsEntity(other);
        seeds++;
      } else if (id === "goal") {
        if (stage + 1 === stages.length) { phase = "clear"; return; }
        stage++;
        return change(() => runtime.dataScene!.transition(stages[stage]!));
      }
    }
  }

  const state = () => ({
    stage, seeds, phase,
    position: readUnifiedPhysicsBodyStates(engine.queryUnifiedPhysicsBodyStates(playerHandles))[0]!.position,
  });
  bind();
  runtime.start();
  return { runtime, state };
}
```

- **입력:** `actionSnapshot()`은 한 프레임에 한 번 읽는다. 같은 프레임의 두 번째 호출에는 방금 누른 키가 없다.
  action을 키 코드가 아닌 `control`에 묶어 두면 아래 플레이 검증이 같은 control을 누를 수 있다.
- **캐릭터:** 점프는 `setUnifiedPhysicsCharacterInputs`로 시작하는 프레임에만 넣는다. 다른 프레임은
  `setUnifiedPhysicsCharacterVelocities`로 속도만 바꾼다. 매 프레임 입력을 다시 넣으면 아직 물리 틱이 돌지 않은
  점프가 지워질 수 있다. 땅에 있는지는 `readUnifiedPhysicsCharacterStates(...)[0].grounded`로 본다.
- **읽기 helper:** `read...` 함수는 엔진이 빌려준 buffer를 객체 배열로 복사한다. 칸 번호
  (`UNIFIED_PHYSICS_*_LAYOUT`)를 직접 다루지 않아도 된다. 개체가 많아 매 프레임 할당이 부담되면 buffer를 직접 읽는다.
- **센서:** 충돌 이벤트의 두 참가자 중 내 캐릭터가 아닌 쪽을 `unifiedPhysicsCollisionPartner`가 돌려준다.
  씨앗은 `despawnPhysicsEntity`로 없앤다. 다시 적용(`reapply`)하면 문서대로 되살아난다.
- **움직이는 발판:** `encodeUnifiedPhysicsPlanarPoses`는 평면 `(x, y, rotationRadians)`를 엔진이 받는
  7칸 자세로 바꾼다. 같은 배열을 `into`로 넘기면 매 프레임 새로 만들지 않는다.
- **씬 전환:** `transition`·`reapply`는 `onFrame` 안에서 부르면 오류다. `queueMicrotask`로 프레임 직후에
  실행하고, 새 씬의 handle을 다시 읽는다.

## 3. 플레이 검증

개발 빌드에서만 검증 hook을 연다. `createPlayCheck`(`/quality`)는 루프를 멈추고, 정한 control을 누른 채
프레임을 하나씩 진행한 뒤 게임이 알려 준 상태를 돌려준다.

```ts
import { createPlayCheck } from "@ferrum2d/ferrum-web/quality";

const game = await startGame(canvas, stages);
if (import.meta.env.DEV) Object.assign(globalThis, { ferrumPlayCheck: createPlayCheck(game.runtime, game.state) });
```

Playwright에서는 개발 서버의 페이지를 열고 한 번의 `page.evaluate`로 장면을 플레이한다.

```ts
const result = await page.evaluate(async () => {
  const check = (globalThis as any).ferrumPlayCheck;
  check.hold();                                  // 이제 step만 게임을 진행한다
  check.press({ controls: { d: true } });       // 오른쪽을 누른 채로
  await check.step(90);                          // 90프레임(1.5초)
  check.press({ controls: { d: true, space: true } });
  await check.step(1);                           // 점프 시작
  check.press({ controls: { d: true } });
  return check.step(120);                        // 씨앗을 줍고 깃발에 닿을 때까지
});
expect(result.seeds).toBe(1);
expect(result.stage).toBe(1);                    // 두 번째 스테이지로 넘어갔다
```

- `step(frames)`는 프레임 사이에 microtask를 실행한다. 그래서 `queueMicrotask`로 미룬 씬 전환도 실제 루프처럼 일어난다.
  `setTimeout`이나 네트워크를 기다리는 일은 기다리지 않는다.
- 프레임 간격은 기본 1/60초로 고정이다. 같은 입력이면 같은 결과가 나오므로 키를 실시간으로 누르는 봇보다 안정적이다.
- 검증은 실제 시간보다 빨리 프레임을 진행한다. 게임 타이머(넘어진 뒤 대기, 스테이지 사이 연출)는 `performance.now()`나
  `setTimeout`이 아니라 프레임 시간(`frame.frameTimeMs`를 더한 값이나 `frame.timeSeconds`)으로 잰다.
- `release()`는 누른 control을 놓고 루프를 다시 돌린다. 화면 확인이 필요하면 그다음에 스크린샷을 찍는다.
- 배포 빌드에는 hook이 없다. 배포본은 `npm run build` 뒤 정적 서버로 열어 시작 화면과 오류 없음을 확인한다.

엔진의 `engine.stepFrame(deltaSeconds)`와 `runtime.stepFrame(deltaSeconds)`가 이 검증의 바탕이다.
루프가 멈춘 상태(`start()` 전, `pause()`·`stop()` 뒤)에서 실제 루프와 같은 한 프레임을 바로 실행한다.
