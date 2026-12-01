export const fastCollisionsCopy = {
  title: { ko: "고속 충돌", en: "High-speed Collision" },
  summary: { ko: "같은 속도로 공을 발사해 얇은 벽을 통과하는지 비교합니다.", en: "Launch balls at the same speed and compare what happens at a thin wall." },
  observe: [
    { ko: "연속 충돌을 끄면 빠른 공이 얇은 벽을 건너뛸 수 있습니다.", en: "Without continuous collision detection, a fast ball can skip over a thin wall." },
    { ko: "연속 충돌을 켜면 같은 공이 벽에 막힙니다.", en: "Continuous collision detection stops the same balls at the wall." },
    { ko: "상태 막대에서 벽을 지난 공과 멈춘 공의 수를 봅니다.", en: "The status bar counts balls beyond the wall and balls stopped by it." },
  ],
  about: {
    useCase: { ko: "총알이나 투사체처럼 한 스텝에 멀리 이동하는 물체의 충돌", en: "Detect collisions for objects that travel far in one step." },
    steps: [
      { ko: "발사하고 통과 수를 확인합니다.", en: "Launch the balls and check how many pass through." },
      { ko: "연속 충돌을 켜고 같은 속도로 다시 발사합니다.", en: "Enable continuous collision and launch at the same speed." },
      { ko: "연속 충돌을 끄고 속도를 300으로 낮춰 발사합니다. 한 스텝에 5만 움직여 벽 중심에 닿기 전에 겹침이 잡히므로 벽에 막힙니다.", en: "Turn continuous collision off and launch at 300. Each step moves only 5, so the overlap is caught before the ball reaches the wall's center and the wall stops it." },
    ],
    reading: { ko: "공의 위치와 속도는 물리 엔진의 결과입니다. 발사할 때마다 처음 위치에서 시작합니다.", en: "The engine supplies the ball positions and velocities. Every launch starts from the same positions." },
  },
  api: [
    { name: "physics.continuous", text: { ko: "물리 월드의 연속 충돌을 켭니다.", en: "Enables continuous collision for the physics world." } },
    { name: "body.ccd", text: { ko: "연속 충돌을 적용할 공을 고릅니다.", en: "Marks the balls for continuous collision detection." } },
    { name: "engine.queryUnifiedPhysicsBodyStates", text: { ko: "각 공의 실제 위치와 속도를 읽습니다.", en: "Reads each ball’s actual position and velocity." } },
  ],
};
export const fastCollisionsControls = {
  ccd: { ko: "연속 충돌", en: "Continuous Collision" }, speed: { ko: "발사 속도", en: "Launch Speed" },
  run: { ko: "비교", en: "Trial" }, launch: { ko: "발사", en: "Launch" },
  through: { ko: "통과한 공", en: "Passed" }, blocked: { ko: "막힌 공", en: "Stopped" },
  x: { ko: "공 X", en: "Ball X" }, ready: { ko: "대기", en: "Ready" },
  moving: { ko: "진행 중", en: "Running" }, done: { ko: "완료", en: "Complete" },
  hint: { ko: "발사를 누르거나 실행 화면을 눌러 같은 배치로 시작합니다.", en: "Use Launch or tap the view to start from the same layout." },
};
