export const movementCopy = {
  title: { ko: "캐릭터 이동", en: "Character Movement" },
  summary: {
    ko: "옆에서 본 지형에서 캐릭터가 계단을 오르고, 가파른 경사 앞에서 멈추고, 점프해 움직이는 발판에 탑니다.",
    en: "In a side view, a character climbs steps, stops at steep slopes, and jumps onto a moving platform.",
  },
  observe: [
    {
      ko: "계단 한도 12에서는 높이 8인 계단만 걸어서 오르고, 16과 24 앞에서는 멈춥니다. 한도를 올리면 더 높은 계단도 걸어서 오릅니다.",
      en: "With a step limit of 12, the robot walks up the 8-unit step and stops at the 16 and 24 steps. Raise the limit and it walks up taller steps.",
    },
    {
      ko: "경사 한도 55°에서는 30° 경사는 걸어서 오르지만 65° 경사 앞에서는 멈춥니다. 한도를 65°보다 높이면 그 경사도 걸어서 오릅니다.",
      en: "With a slope limit of 55°, the robot walks up the 30° slope but stops at the 65° one. Raise the limit above 65° and it walks up that one too.",
    },
    {
      ko: "움직이는 발판에 올라서면 로봇이 발판과 함께 옮겨지고, 상태 막대의 상태에 '발판'이 붙습니다.",
      en: "Standing on the moving platform carries the robot along, and the status bar adds \"platform\" to its state.",
    },
  ],
  about: {
    useCase: {
      ko: "플랫포머처럼 옆에서 보는 게임에서 주인공이 계단·경사·발판 위를 걷고 뛰게 할 때",
      en: "Let the main character walk and jump over steps, slopes, and platforms in a side-view game such as a platformer.",
    },
    steps: [
      { ko: "실행 화면을 누른 뒤 A·D나 ←·→로 걷고, Space·W·↑로 점프하세요.", en: "Click the live view, walk with A and D or the arrow keys, and jump with Space, W, or ↑." },
      { ko: "오른쪽으로 걸어 세 계단 중 어디서 멈추는지 보고, 계단 한도를 올려 다시 걸어 보세요.", en: "Walk right, see which of the three steps stops the robot, then raise the step limit and walk again." },
      { ko: "오른쪽 끝의 가파른 경사 앞에서 경사 한도를 70°로 올려 보세요.", en: "At the steep slope on the right end, raise the slope limit to 70°." },
      { ko: "고원에서 발판으로 뛰어오른 뒤, 발판을 타고 가서 왼쪽 위 선반으로 건너가 보세요.", en: "Jump from the plateau onto the platform, ride it, and cross to the shelf at the top left." },
    ],
    reading: {
      ko: "로봇은 캡슐 몸체에 단 캐릭터 컨트롤러입니다. 게임은 좌우 속도와 점프 속도만 넘기고, 계단 오르기·경사 판정·땅에 붙어 내려가기·발판에 실려 가기는 엔진이 맡습니다. "
        + "상태 막대의 '상태'는 땅·공중·미끄러짐이고, 발판 위에서는 '발판'이 붙습니다. '수직 속도'는 위쪽이 양수이고, '위치'는 몸체 중심의 월드 좌표입니다. "
        + "점프 높이는 그 높이까지 오르는 점프 속도 √(2 × 중력 1600 × 높이)로 바꿔 넘깁니다. 계단 높이는 8·16·24, 경사는 30°·65°입니다.",
      en: "The robot is a character controller on a capsule body. The game passes only the sideways speed and the jump speed; the engine climbs steps, judges slopes, keeps the robot on the ground going down, and carries it on the platform. "
        + "The status bar shows the state as ground, air, or sliding, with \"platform\" added while carried. Vertical speed is positive upward, and the position is the body center in world coordinates. "
        + "Jump height becomes the jump speed that reaches it, √(2 × gravity 1600 × height). The steps are 8, 16, and 24 high, and the slopes are 30° and 65°.",
    },
  },
  api: [
    { name: "components.body.character", text: {
      ko: "씬 문서에서 캡슐 몸체에 캐릭터 컨트롤러를 답니다. up은 화면 위쪽인 [0, -1, 0]이고, stepHeight·maxSlopeAngle·snapDistance가 계단·경사·내리막을 정합니다.",
      en: "Adds a character controller to a capsule body in the scene document. up is screen-up, [0, -1, 0], and stepHeight, maxSlopeAngle, and snapDistance set steps, slopes, and walking down.",
    } },
    { name: "setUnifiedPhysicsCharacterInputs", text: {
      ko: "땅에서 점프를 누른 프레임에 좌우 속도와 점프 속도를 한 번 보냅니다.",
      en: "Sends the sideways speed and jump speed once, when you press jump on the ground.",
    } },
    { name: "setUnifiedPhysicsCharacterVelocities", text: {
      ko: "좌우 입력이 바뀌면 이동 속도만 보냅니다. 아직 실행되지 않은 점프는 그대로 남습니다.",
      en: "Updates just the sideways speed when the movement input changes. A queued jump is preserved.",
    } },
    { name: "queryUnifiedPhysicsCharacterStates", text: {
      ko: "지난 틱의 땅·미끄러짐·천장·발판 플래그와 수직 속도를 읽습니다. 상태 막대와 이벤트 탭이 이 값을 씁니다.",
      en: "Reads the last tick's ground, sliding, ceiling, and carried flags and the vertical speed. The status bar and the Events tab use them.",
    } },
    { name: "encodeUnifiedPhysicsCharacter / updateUnifiedPhysicsCharacterLimits", text: {
      ko: "계단·경사 슬라이더의 새 설정을 한 줄로 변환해 적용합니다. 로봇이 발판에 타 있거나 점프 중이어도 접지와 수직 속도를 유지합니다.",
      en: "Encodes the step and slope settings into one row and applies it. The robot keeps its support and vertical speed, even while riding or jumping.",
    } },
    { name: "setUnifiedPhysicsKinematicTargets", text: {
      ko: "발판이 다음 틱에 갈 위치입니다. 발판 위의 로봇은 엔진이 함께 옮깁니다.",
      en: "Where the platform goes on the next tick. The engine carries the robot standing on it.",
    } },
  ],
};

export const movementControls = {
  step: { ko: "계단 한도", en: "Step Limit" },
  slope: { ko: "경사 한도", en: "Slope Limit" },
  jump: { ko: "점프 높이", en: "Jump Height" },
  playHint: { ko: "실행 화면을 누른 뒤 A·D나 ←·→로 걷고 Space·W·↑로 점프합니다.", en: "Click the live view, walk with A and D or the arrow keys, and jump with Space, W, or ↑." },
  state: { ko: "상태", en: "State" },
  vertical: { ko: "수직 속도", en: "Vertical Speed" },
  position: { ko: "위치", en: "Position" },
  ground: { ko: "땅", en: "ground" },
  air: { ko: "공중", en: "air" },
  sliding: { ko: "미끄러짐", en: "sliding" },
  carried: { ko: "발판", en: "platform" },
  events: {
    jump: { ko: "점프", en: "Jump" },
    fall: { ko: "떨어짐", en: "Fall" },
    land: { ko: "착지", en: "Land" },
    board: { ko: "발판에 탐", en: "Board" },
    leave: { ko: "발판에서 내림", en: "Leave" },
  },
};
