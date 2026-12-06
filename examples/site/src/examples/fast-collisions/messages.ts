export const fastCollisionsCopy = {
  title: { ko: "고속 충돌", en: "High-speed Collision" },
  summary: {
    ko: "유리 시험실의 세 발사기가 같은 속도로 공을 쏘아 두께 4·16·40인 유리판을 건너뛰는지, 연속 충돌을 켜면 막히는지 비교합니다.",
    en: "In a glass test lab, three launchers fire balls at the same speed at panes 4, 16, and 40 thick: see which panes a ball skips, and how continuous collision stops them all.",
  },
  observe: [
    {
      ko: "노란 고리는 공이 물리 스텝마다 있던 자리입니다. 연속 충돌이 꺼져 있으면 엔진은 이 자리에서만 겹침을 보므로, 고리가 판을 건너뛴 레인은 판이 멀쩡한 채 공이 지나갑니다.",
      en: "The yellow rings are where each ball was after each physics step. With continuous collision off, the engine checks for overlaps only there, so where the rings jump over a pane the ball passes and the pane stays whole.",
    },
    {
      ko: "한 스텝 이동이 판 두께에 공 지름(12)을 더한 값보다 길면 판을 건너뜁니다. 속도 2400(한 스텝 40)에서는 두께 4와 16인 판을 건너뛰고 40인 판에 막히며, 3300(한 스텝 55)부터는 셋 다 건너뜁니다.",
      en: "A ball skips a pane when one step is longer than the pane's thickness plus the ball's diameter (12). At 2400 (40 per step) it skips the panes 4 and 16 thick and is stopped by the 40 one; from 3300 (55 per step) it skips all three.",
    },
    {
      ko: "연속 충돌을 켜면 같은 속도에서도 세 판 모두 공을 막고 금이 갑니다.",
      en: "With continuous collision on, every pane stops its ball and cracks at the same speed.",
    },
  ],
  about: {
    useCase: {
      ko: "총알이나 투사체처럼 한 스텝에 멀리 움직이는 물체가 얇은 벽을 건너뛰지 않게 할 때",
      en: "Keep objects that travel far in one step, such as bullets and projectiles, from skipping thin walls.",
    },
    steps: [
      { ko: "발사를 누르거나 화면을 눌러 세 공을 같은 속도로 쏘세요.", en: "Press Launch or tap the view to fire all three balls at the same speed." },
      { ko: "고리 간격(한 스텝 이동)과 판 두께를 비교하고, 통과한 공과 막힌 공의 수를 읽으세요.", en: "Compare the ring spacing (distance per step) with each pane's thickness, and read the passed and stopped counts." },
      { ko: "속도를 바꾸거나 연속 충돌을 켜고 다시 쏘세요. 이벤트 탭에 레인마다 결과가 남습니다.", en: "Change the speed or turn on continuous collision and fire again. The Events tab records each lane's result." },
    ],
    reading: {
      ko: "한 스텝 이동은 발사 속도 × 1/60초입니다. 발사할 때 예제는 판 가운데가 두 스텝 자리의 한가운데에 오도록 공의 출발 위치를 맞춥니다. 스텝 검사가 판을 가장 놓치기 쉬운 자리입니다. "
        + "연속 충돌이 없으면 엔진은 스텝이 끝난 자리에서만 겹침을 찾습니다. 한 스텝 이동이 판 두께 + 공 지름(12)보다 길면 판 앞뒤의 두 자리 모두 판에 닿지 않아 공이 지나가고, 짧으면 판 앞쪽 자리에서 겹침이 잡혀 공이 뒤로 밀려납니다. "
        + "그래서 두께 4·16·40인 판은 발사 속도가 960·1680·3120을 넘으면 건너뜁니다. 실제 게임에서는 스텝 자리가 운 좋게 판 안에 떨어질 수도 있지만, 이 속도를 넘으면 언제든 놓칠 수 있습니다. "
        + "평면 물리도 3D로 풀기 때문에 판의 충돌 상자는 화면 안쪽(Z)으로도 두껍게(반두께 40) 만들었습니다. Z 두께가 얇으면 깊이 박힌 공을 엔진이 Z축으로 밀어내려 하고, 평면에서는 Z 움직임이 막혀 있어 공이 그대로 지나갑니다. "
        + "연속 충돌은 월드의 continuous와 공의 ccd를 함께 켜서 스텝 사이의 이동 경로를 검사합니다. 판을 지난 공은 오른쪽 완충벽 앞에서 예제가 멈춥니다. "
        + "엔진은 동적 몸체의 속도를 400 × lengthUnit(이 씬은 16이라 6400)으로 제한하므로 발사 속도는 6000까지입니다.",
      en: "Distance per step is the launch speed × 1/60 s. On each launch the example places the balls so that the middle of each pane falls halfway between two step positions, the spot where a step check misses a pane most easily. "
        + "Without continuous collision the engine looks for overlaps only where each step ends. When one step is longer than the pane's thickness plus the ball's diameter (12), neither the position before the pane nor the one after it touches the pane, and the ball goes through; when it is shorter, the position before the pane overlaps it and the ball is pushed back. "
        + "So the panes 4, 16, and 40 thick are skipped above launch speeds of 960, 1680, and 3120. In a real game a step can happen to land inside a pane, but above these speeds a pane can always be missed. "
        + "Planar physics is still solved in 3D, so the panes' collision boxes are also deep into the screen (Z half-depth 40). With a thin Z depth the engine would push a deeply stuck ball out along Z, which a planar world locks, and the ball would carry on through. "
        + "Continuous collision turns on the world's continuous setting and each ball's ccd, and checks the path between steps. The example stops a ball that got past its pane at the buffer wall on the right. "
        + "The engine caps a dynamic body's speed at 400 × lengthUnit (6400 with this scene's 16), so the launch speed goes up to 6000.",
    },
  },
  api: [
    { name: "physics.continuous", text: { ko: "물리 월드의 연속 충돌을 켭니다.", en: "Enables continuous collision for the physics world." } },
    { name: "body.ccd", text: { ko: "연속 충돌을 적용할 공을 고릅니다.", en: "Marks the balls for continuous collision detection." } },
    { name: "engine.queryUnifiedPhysicsBodyStates", text: {
      ko: "스텝마다 각 공의 위치와 속도를 읽어 고리를 찍고 통과·막힘을 가립니다.",
      en: "Reads each ball's position and velocity after every step to place the rings and tell passing from stopping.",
    } },
    { name: "engine.updateDataSceneSpriteAnimations", text: {
      ko: "공을 막은 판을 금 간 그림으로, 발사 순간의 발사기를 섬광 그림으로 바꿉니다.",
      en: "Switches a pane that stopped its ball to the cracked picture, and the launchers to the flash picture as they fire.",
    } },
  ],
};
export const fastCollisionsControls = {
  ccd: { ko: "연속 충돌", en: "Continuous Collision" }, speed: { ko: "발사 속도", en: "Launch Speed" },
  run: { ko: "비교", en: "Trial" }, launch: { ko: "발사", en: "Launch" },
  through: { ko: "통과한 공", en: "Passed" }, blocked: { ko: "막힌 공", en: "Stopped" },
  stride: { ko: "한 스텝 이동", en: "Per Step" }, ready: { ko: "대기", en: "Ready" },
  moving: { ko: "진행 중", en: "Running" }, done: { ko: "완료", en: "Complete" },
  thickness: { ko: "두께", en: "Thickness" }, lane: { ko: "레인", en: "Lane" },
  skips: { ko: "한 스텝 {step} 넘으면 통과", en: "passes above {step} per step" },
  on: { ko: "연속 충돌 켬", en: "CCD on" }, off: { ko: "연속 충돌 끔", en: "CCD off" },
  stepMarks: { ko: "스텝 자리", en: "Step Marks" }, trails: { ko: "잔상", en: "Trails" },
  hint: { ko: "발사를 누르거나 실행 화면을 눌러 같은 자리에서 다시 쏩니다.", en: "Use Launch or tap the view to fire again from the same spots." },
  events: {
    launch: { ko: "발사", en: "Launch" },
    passed: { ko: "통과", en: "Passed" },
    stopped: { ko: "막힘", en: "Stopped" },
  },
};
