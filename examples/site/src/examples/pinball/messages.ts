export const pinballCopy = {
  title: { ko: "핀볼", en: "Pinball" },
  summary: {
    ko: "밤바다 등대 만을 꾸민 작은 핀볼 테이블입니다. 플리퍼는 관절 모터로 움직이고, 부표 범퍼와 새총이 공을 튕기며, 레인 불을 다 켜면 보너스가 붙습니다.",
    en: "A small pinball table set in a lighthouse cove at night. Joint motors swing the flippers, buoy bumpers and slingshots kick the ball, and lighting every lane lamp earns a bonus.",
  },
  observe: [
    {
      ko: "플리퍼는 회전 관절에 달린 몸체입니다. 키를 누르면 모터가 위로 돌리고, 관절 각도 제한에서 멈춥니다. 상태 막대에서 두 플리퍼의 각도를 보세요.",
      en: "Each flipper is a body on a revolute joint. A key press makes the motor swing it up until the joint's angle limit stops it. Watch both flipper angles in the status bar.",
    },
    {
      ko: "공이 부표 범퍼에 닿으면 엔진은 튕김으로 되돌리고, 예제는 충돌 시작 이벤트를 받아 바깥쪽으로 한 번 더 밀어 줍니다. 범퍼 튕김을 0으로 두면 차이가 보입니다.",
      en: "When the ball touches a buoy bumper, the engine bounces it back, and the example pushes it out once more on the contact-start event. Set Bumper Kick to 0 to see the difference.",
    },
    {
      ko: "위쪽 세 레인은 센서입니다. 공이 지나가면 불이 켜지고, 셋 다 켜지면 보너스 500점이 붙은 뒤 불이 꺼집니다.",
      en: "The three top lanes are sensors. A lamp lights when the ball passes, and when all three are lit, a 500-point bonus is added and the lamps go out.",
    },
  ],
  about: {
    useCase: {
      ko: "관절 모터로 움직이는 장치와 센서, 충돌 이벤트 위에 점수와 공 개수 같은 게임 규칙을 얹을 때",
      en: "Build game rules such as score and balls left on top of joint motors, sensors, and collision events.",
    },
    steps: [
      { ko: "Space를 누르고 있다가 떼면 플런저가 공을 쏩니다. 1초를 채우면 가장 세게 나갑니다.", en: "Hold Space and let go to fire the ball with the plunger. A full second gives the strongest shot." },
      { ko: "←/→ 또는 A/D로 플리퍼를 들어 공을 받아 치세요. 터치 화면에서는 테이블의 왼쪽·오른쪽 절반을 누릅니다.", en: "Raise the flippers with ←/→ or A/D to hit the ball back. On a touch screen, press the left or right half of the table." },
      { ko: "'이벤트' 탭에서 범퍼·새총·레인·빠짐 줄을 보고, 범퍼 튕김과 플리퍼 속도를 바꿔 비교하세요.", en: "Watch the bumper, slingshot, lane, and drain lines in the Events tab, and compare different Bumper Kick and Flipper Speed values." },
      { ko: "'표시'에서 충돌체를 켜면 레일·새총·플리퍼의 실제 충돌 모양이 그림 위에 보입니다. 재생 막대에서 일시정지하면 공과 플리퍼가 그 자리에 멈춥니다.", en: "Turn on Colliders under Show to see the real collision shapes of the rails, slingshots, and flippers over the art. Pause from the play bar and the ball and flippers stop where they are." },
    ],
    reading: {
      ko: "플리퍼는 dynamic body이고, 고정된 축과 revolute 관절로 이어집니다. 관절의 각도 제한이 내려간 자리와 올라간 자리를 정하고, 키를 누르고 뗄 때 예제가 모터의 목표 속도(플리퍼 속도, 초당 라디안)만 바꿉니다. "
        + "플리퍼 충돌체는 공(분류 1)하고만 부딪혀 옆 레일에 걸리지 않습니다. 공은 연속 충돌(CCD)을 켜 빠르게 움직여도 얇은 레일을 뚫지 않습니다. "
        + "플리퍼 충돌체는 축의 구, 얇은 막대 상자, 끝의 구를 합친 모양입니다. 평면 물리도 3D로 풀기 때문에 막대의 Z 두께(2)를 Y 두께(4.4)보다 얇게 해, 도는 축(Z)의 관성을 가장 크게 둡니다. 그래야 빠르게 돌아도 판 밖으로 기울지 않습니다. "
        + "범퍼·새총·레인·빠짐 구멍과의 충돌은 엔진의 충돌 이벤트로 받고, 점수·불·보너스·공 개수·게임 끝은 예제 코드가 정합니다. "
        + "소리와 불꽃은 충돌 분류마다 정한 충격 효과 프로필로 엔진이 냅니다. 범퍼 2, 플리퍼 4, 레일 8, 새총 16입니다. "
        + "한 프레임에 물리 틱을 하나만 돌리고 플런저를 1초 채우면 늘 같은 세기로 나가므로, 같은 발사는 늘 같은 길로 갑니다.",
      en: "Each flipper is a dynamic body tied to a fixed pivot by a revolute joint. The joint's angle limits set the down and up positions, and the example changes only the motor's target speed (Flipper Speed, in radians per second) when a key goes down or up. "
        + "The flipper colliders touch only the ball (category 1), so they never catch on the rails beside them. The ball uses continuous collision (CCD), so it does not pass through thin rails even when fast. "
        + "Each flipper collider joins a sphere at the pivot, a thin bar box, and a sphere at the tip. Planar physics still solves in 3D, so the bar is thinner in Z (2) than in Y (4.4), which gives the turning axis (Z) the most inertia; that keeps a fast swing from tipping the flipper out of the plane. "
        + "Hits on bumpers, slingshots, lanes, and the drain arrive as the engine's collision events; the example code keeps the score, lamps, bonus, balls left, and the game's end. "
        + "The engine plays the sounds and sparks from impact profiles set per collision category: bumpers 2, flippers 4, rails 8, slingshots 16. "
        + "With one physics tick per frame and a plunger pulled for the full second, every launch has the same strength, so the same launch always takes the same path.",
    },
  },
  api: [
    { name: "physics.joints · revolute (limits, motor)", text: {
      ko: "플리퍼를 축에 달고, 올라가고 내려가는 각도를 제한으로 정합니다.",
      en: "Hangs each flipper on its pivot, with the up and down angles set as limits.",
    } },
    { name: "engine.updateUnifiedPhysicsJoint", text: {
      ko: "키를 누르고 뗄 때 모터의 목표 속도를 바꿔 플리퍼를 올리고 내립니다.",
      en: "Changes the motor's target speed when a key goes down or up, raising and lowering the flipper.",
    } },
    { name: "engine.drainUnifiedPhysicsCollisionEvents", text: {
      ko: "공과 범퍼·새총·레인 센서·빠짐 구멍의 충돌 시작을 읽어 점수와 규칙을 실행합니다.",
      en: "Reads the ball's contact starts with bumpers, slingshots, lane sensors, and the drain to run the score and rules.",
    } },
    { name: "engine.applyUnifiedPhysicsImpulses", text: {
      ko: "범퍼와 새총에 맞은 공을 바깥쪽으로 밀어 줍니다.",
      en: "Pushes the ball away from a bumper or slingshot it hit.",
    } },
    { name: "engine.configurePhysicsImpactFeedback", text: {
      ko: "범퍼·새총·플리퍼·레일에 부딪힐 때의 소리와 불꽃을 분류 비트마다 정합니다.",
      en: "Sets the sound and sparks for hits on bumpers, slingshots, flippers, and rails, per category bit.",
    } },
    { name: "engine.setUnifiedPhysicsPoses / setUnifiedPhysicsVelocities", text: {
      ko: "플런저 끝을 당기고, 공을 쏘고, 빠진 공을 플런저 위에 다시 올립니다.",
      en: "Pulls the plunger tip, fires the ball, and puts a drained ball back on the plunger.",
    } },
    { name: "engine.updateDataSceneSpriteAnimations", text: {
      ko: "맞은 범퍼와 새총을 잠깐 밝히고, 지나간 레인의 불을 켭니다.",
      en: "Flashes a bumper or slingshot that was hit, and lights a lane's lamp.",
    } },
  ],
};

export const pinballControls = {
  kick: { ko: "범퍼 튕김", en: "Bumper Kick" },
  flipSpeed: { ko: "플리퍼 속도", en: "Flipper Speed" },
  sound: { ko: "소리", en: "Sound" },
  hint: {
    ko: "Space를 누르고 있다가 떼면 공이 나가고, ←/→ 또는 A/D로 플리퍼를 듭니다. 터치 화면은 왼쪽·오른쪽 절반을 누르세요.",
    en: "Hold Space and let go to launch; ←/→ or A/D raise the flippers. On a touch screen, press the left or right half.",
  },
  score: { ko: "점수", en: "Score" },
  ball: { ko: "공", en: "Ball" },
  plunger: { ko: "플런저", en: "Plunger" },
  leftFlipper: { ko: "왼쪽 플리퍼", en: "Left Flipper" },
  rightFlipper: { ko: "오른쪽 플리퍼", en: "Right Flipper" },
  bumperHits: { ko: "범퍼 맞힘", en: "Bumper Hits" },
  speed: { ko: "공 속도", en: "Ball Speed" },
  colliders: { ko: "충돌체", en: "Colliders" },
  messages: {
    ready: { ko: "Space를 누르고 있다가 떼면 공이 나갑니다", en: "Hold Space and let go to launch" },
    paused: { ko: "일시정지", en: "Paused" },
    over: { ko: "게임 끝 · Space나 누르기로 새 게임", en: "Game over · Space or press for a new game" },
  },
  events: {
    launch: { ko: "발사", en: "Launch" },
    bumper: { ko: "범퍼", en: "Bumper" },
    sling: { ko: "새총", en: "Slingshot" },
    lane: { ko: "레인 불", en: "Lane lamp" },
    bonus: { ko: "등대 보너스", en: "Lighthouse bonus" },
    drain: { ko: "공 빠짐", en: "Drain" },
    over: { ko: "게임 끝", en: "Game over" },
  },
};
