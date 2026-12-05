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
      ko: "속도 2400(한 스텝 40)에서는 얇은 판만 건너뛰고, 6000(한 스텝 100)에서는 셋 다 건너뜁니다. 연속 충돌을 켜면 같은 속도에서도 세 판 모두 공을 막고 금이 갑니다.",
      en: "At 2400 (40 per step) only the thin pane is skipped; at 6000 (100 per step) all three are. With continuous collision on, every pane stops its ball and cracks at the same speed.",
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
      ko: "한 스텝 이동은 발사 속도 × 1/60초입니다. 연속 충돌이 없으면 엔진은 스텝이 끝난 자리에서 겹침을 찾고, 겹침이 판 중심 앞에서 잡히면 공을 뒤로, 중심을 지난 뒤에 잡히면 앞으로 밀어냅니다. "
        + "그래서 공이 걸리는지는 속도뿐 아니라 스텝 자리가 판에 어떻게 떨어지는지에 달려 있고, 한 스텝 이동이 판 두께의 반과 공 반지름(6)의 합보다 작으면 언제나 막힙니다. "
        + "연속 충돌은 월드의 continuous와 공의 ccd를 함께 켜서 스텝 사이의 이동 경로를 검사합니다. 판을 지난 공은 오른쪽 완충벽 앞에서 예제가 멈춥니다. "
        + "엔진은 동적 몸체의 속도를 400 × lengthUnit(이 씬은 16이라 6400)으로 제한하므로 발사 속도는 6000까지입니다.",
      en: "Distance per step is the launch speed × 1/60 s. Without continuous collision the engine looks for overlaps where each step ends: an overlap found before the pane's center pushes the ball back, and one found past the center pushes it on. "
        + "So whether a pane catches a ball depends not only on speed but on where the steps happen to land, and a ball is always stopped when it moves less per step than half the pane's thickness plus its radius (6). "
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
  on: { ko: "연속 충돌 켬", en: "CCD on" }, off: { ko: "연속 충돌 끔", en: "CCD off" },
  stepMarks: { ko: "스텝 자리", en: "Step Marks" }, trails: { ko: "잔상", en: "Trails" },
  hint: { ko: "발사를 누르거나 실행 화면을 눌러 같은 자리에서 다시 쏩니다.", en: "Use Launch or tap the view to fire again from the same spots." },
  events: {
    launch: { ko: "발사", en: "Launch" },
    passed: { ko: "통과", en: "Passed" },
    stopped: { ko: "막힘", en: "Stopped" },
  },
};
