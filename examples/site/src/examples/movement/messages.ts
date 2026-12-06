export const movementCopy = {
  title: { ko: "캐릭터 이동", en: "Character Movement" },
  summary: {
    ko: "공사장 옆모습에서 캐릭터가 계단과 경사를 오르고, 크레인 빔에 실려 가고, 점프대·컨베이어·송풍기 바람을 탑니다.",
    en: "On a construction site seen from the side, a character climbs steps and slopes, rides a crane's beam, and uses a spring pad, a conveyor, and a fan's wind.",
  },
  observe: [
    {
      ko: "계단 한도 12에서는 높이 8인 계단만 걸어서 오르고, 경사 한도 55°에서는 30° 경사만 오릅니다. 한도를 올리면 16·24 계단과 65° 경사도 걸어서 넘어갑니다.",
      en: "With a step limit of 12 the robot walks up only the 8-unit step, and with a slope limit of 55° only the 30° slope. Raise the limits and it walks over the 16 and 24 steps and the 65° slope too.",
    },
    {
      ko: "컨베이어 위 상자는 엔진이 벨트의 표면 속도로 옮겨 끝에서 떨어뜨립니다. 로봇은 벨트에 저절로 실리지 않아서 예제가 벨트 속도를 로봇 속도에 더합니다.",
      en: "The engine moves the crates on the conveyor with the belt's surface velocity and drops them off the end. The robot is not carried by the belt on its own, so the example adds the belt speed to the robot's.",
    },
    {
      ko: "점프대에서 뛰면 140 더 높이 오르고, 송풍기 바람에 들어가면 위로 미는 힘이 걸려 갑판까지 떠오릅니다. 크레인 빔 위에서는 엔진이 로봇을 함께 옮기고 상태에 '발판'이 붙습니다.",
      en: "Jumping from the spring pad rises 140 higher, and the fan's wind pushes the robot up to the deck. On the crane's beam the engine carries the robot, and the state adds \"platform\".",
    },
  ],
  about: {
    useCase: {
      ko: "플랫포머처럼 옆에서 보는 게임에서 주인공이 계단·경사·움직이는 발판을 걷고, 점프대·컨베이어·바람 같은 장치를 타게 할 때",
      en: "Let the main character walk over steps, slopes, and moving platforms, and use devices such as spring pads, conveyors, and wind, in a side-view game such as a platformer.",
    },
    steps: [
      { ko: "실행 화면을 누른 뒤 A·D나 ←·→로 걷고, Space·W·↑로 점프하세요.", en: "Click the live view, walk with A and D or the arrow keys, and jump with Space, W, or ↑." },
      { ko: "오른쪽으로 걸어 세 계단 중 어디서 멈추는지 보고, 계단 한도를 올려 다시 걸어 보세요.", en: "Walk right, see which of the three steps stops the robot, then raise the step limit and walk again." },
      { ko: "오른쪽 끝 가파른 경사 앞에서 경사 한도를 70°로 올리고, 송풍기 위로 뛰어 바람을 타고 갑판에 내려 보세요. 송풍기 세기를 0으로 바꿔 비교해 보세요.", en: "At the steep slope on the right end, raise the slope limit to 70°, then jump over the fan, ride its wind, and land on the deck. Set the fan strength to 0 and compare." },
      { ko: "점프대에서 왼쪽으로 뛰어 컨베이어에 올라가 보고, 컨베이어 속도를 음수로 바꿔 상자가 반대로 가는지 보세요.", en: "Jump left from the spring pad onto the conveyor, then make the conveyor speed negative and watch the crates go the other way." },
      { ko: "고원에서 크레인 빔으로 뛰어올라 빔을 타 보세요.", en: "Jump from the plateau onto the crane's beam and ride it." },
    ],
    reading: {
      ko: "로봇은 캡슐 몸체에 단 캐릭터 컨트롤러입니다. 게임은 좌우 속도와 점프 속도만 넘기고, 계단 오르기·경사 판정·땅에 붙어 내려가기·빔에 실려 가기는 엔진이 맡습니다. "
        + "상태 막대의 '상태'는 땅·공중·미끄러짐이고, 빔 위에서는 '발판', 장치 위에서는 '컨베이어'나 '바람'이 붙습니다. '수직 속도'는 위쪽이 양수이고, '위치'는 몸체 중심의 월드 좌표입니다. "
        + "점프 높이는 그 높이까지 오르는 점프 속도 √(2 × 중력 1600 × 높이)로 바꿔 넘기고, 점프대 위에서는 높이에 140을 더합니다. "
        + "송풍기 세기는 질량 1인 컨트롤러에 거는 위쪽 힘이라 1600(중력)보다 커야 떠오릅니다. 캐릭터 힘을 쓰려면 pushMass가 0보다 커야 합니다. "
        + "상자는 로봇과 부딪히지 않도록 충돌 마스크에서 로봇의 분류(2)를 뺐고, 벨트에서 떨어지면 잠시 뒤 벨트 처음으로 돌아갑니다.",
      en: "The robot is a character controller on a capsule body. The game passes only the sideways speed and the jump speed; the engine climbs steps, judges slopes, keeps the robot on the ground going down, and carries it on the beam. "
        + "The status bar shows the state as ground, air, or sliding, with \"platform\" added on the beam and \"conveyor\" or \"wind\" on a device. Vertical speed is positive upward, and the position is the body center in world coordinates. "
        + "Jump height becomes the jump speed that reaches it, √(2 × gravity 1600 × height), and the spring pad adds 140 to the height. "
        + "Fan strength is an upward force on a controller of mass 1, so it lifts only above 1600 (gravity). Character forces need a positive pushMass. "
        + "The crates' collision mask leaves out the robot's category (2) so they never hit it, and a crate that drops off the belt goes back to its start after a moment.",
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
      ko: "크레인 빔과 고리가 다음 틱에 갈 위치입니다. 빔 위의 로봇은 엔진이 함께 옮깁니다.",
      en: "Where the crane's beam and hook go on the next tick. The engine carries the robot standing on the beam.",
    } },
    { name: "collider.surfaceVelocity", text: {
      ko: "컨베이어 충돌체의 표면 속도입니다. 위에 놓인 동적 상자는 엔진이 옮깁니다. 씬 문서 값이라 속도를 바꾸면 씬을 다시 적용하고, 로봇과 상자는 있던 자리에서 이어 갑니다.",
      en: "The conveyor collider's surface velocity. The engine moves the dynamic crates on it. It is a scene document value, so a new speed applies the scene again, and the robot and the crates continue from where they were.",
    } },
    { name: "addUnifiedPhysicsCharacterForces / clearUnifiedPhysicsCharacterForces", text: {
      ko: "로봇이 바람 기둥에 들어가면 위로 미는 힘을 걸고, 나오면 지웁니다. 힘은 지울 때까지 매 틱 적용됩니다.",
      en: "Adds an upward force when the robot enters the wind column and clears it when it leaves. The force applies every tick until cleared.",
    } },
    { name: "setUnifiedPhysicsPoses / setUnifiedPhysicsVelocities", text: {
      ko: "벨트에서 떨어진 상자를 벨트 처음으로 옮기고 멈춰 세웁니다.",
      en: "Moves a crate that dropped off the belt back to the belt's start and stops it.",
    } },
    { name: "updateDataSceneSpriteAnimations", text: {
      ko: "벨트 방향에 맞춰 컨베이어 클립을 바꾸거나 멈추고, 점프대가 눌리는 클립과 송풍기 회전을 켜고 끕니다.",
      en: "Switches or pauses the conveyor clip with the belt direction, shows the pressed spring clip, and turns the fan's spin on and off.",
    } },
  ],
};

export const movementControls = {
  step: { ko: "계단 한도", en: "Step Limit" },
  slope: { ko: "경사 한도", en: "Slope Limit" },
  jump: { ko: "점프 높이", en: "Jump Height" },
  conveyor: { ko: "컨베이어 속도", en: "Conveyor Speed" },
  fan: { ko: "송풍기 세기", en: "Fan Strength" },
  playHint: { ko: "실행 화면을 누른 뒤 A·D나 ←·→로 걷고 Space·W·↑로 점프합니다.", en: "Click the live view, walk with A and D or the arrow keys, and jump with Space, W, or ↑." },
  state: { ko: "상태", en: "State" },
  vertical: { ko: "수직 속도", en: "Vertical Speed" },
  position: { ko: "위치", en: "Position" },
  drops: { ko: "떨어진 상자", en: "Crates Dropped" },
  machines: {
    conveyor: { ko: "컨베이어", en: "conveyor" },
    wind: { ko: "바람", en: "wind" },
  },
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
    spring: { ko: "점프대", en: "Spring pad" },
    windIn: { ko: "바람 들어감", en: "Wind in" },
    windOut: { ko: "바람 나감", en: "Wind out" },
    crate: { ko: "상자 떨어짐", en: "Crate falls" },
  },
};
