export const platformerCopy = {
  title: { ko: "플랫포머", en: "Platformer" },
  summary: { ko: "골짜기를 건너 산등성이의 관측소까지 가세요.", en: "Cross the ravine to reach the ridge weather station." },
  observe: [
    { ko: "로봇을 따라가면 처음에 보이지 않던 지형이 나타납니다.", en: "The camera follows the robot and reveals more of the level." },
    { ko: "발판에 내려서면 로봇도 발판과 함께 움직입니다.", en: "Land on the lift to ride with it." },
    { ko: "골짜기로 떨어지면 출발점으로 돌아옵니다.", en: "Falling into the ravine sends you back to the start." },
  ],
  about: {
    useCase: { ko: "화면보다 넓은 옆보기 레벨에서 점프와 카메라 추적을 엮을 때", en: "Combine jumping and camera tracking in a side-view level that extends beyond the screen." },
    steps: [
      { ko: "화면을 누른 뒤 방향키나 A/D로 걷고 Space로 점프하세요. 터치 화면에서는 조이스틱과 점프 버튼을 쓰세요.", en: "Click the live view, then use the arrow keys or A/D to move and Space to jump. On touch screens use the joystick and jump button." },
      { ko: "첫 골짜기를 넘고 노란 승강기를 타세요. 건너편 관측소 앞에 착지하면 도착입니다.", en: "Jump the first gap and ride the yellow lift. Land at the weather station to finish." },
      { ko: "재생 막대에서 일시정지하거나 리셋할 수 있습니다.", en: "Pause or reset from the play bar." },
    ],
    reading: { ko: "진행은 현재 X 좌표를 기준으로 합니다. 탑승과 접지는 엔진에서 읽습니다.", en: "Progress is based on the robot's current X coordinate. Riding and grounding come from the physics engine." },
  },
  api: [
    { name: "engine.setUnifiedPhysicsCharacterInputs", text: { ko: "땅에서 점프를 누른 프레임에 좌우 속도와 점프 속력을 한 번 보냅니다.", en: "Sends horizontal velocity and jump speed once, on the frame you press jump while grounded." } },
    { name: "engine.setUnifiedPhysicsCharacterVelocities", text: { ko: "좌우 입력이 바뀌면 이동 속도만 보냅니다. 대기 중인 점프는 그대로 실행됩니다.", en: "Updates horizontal velocity when the movement input changes. A queued jump is preserved." } },
    { name: "engine.setUnifiedPhysicsKinematicTargets", text: { ko: "움직이는 발판의 목표 위치를 전달합니다.", en: "Sends the moving lift its target position." } },
    { name: "runtime.dataScene.view.setCamera", text: { ko: "씬 경계 안에서 로봇을 따라갑니다.", en: "Follows the robot within the level bounds." } },
  ],
};

export const platformerControls = {
  gravity: { ko: "중력", en: "Gravity" },
  hint: { ko: "화면을 누른 뒤 ←/→ 또는 A/D로 이동하고 Space로 점프하세요.", en: "Click the live view, then move with ←/→ or A/D and jump with Space." },
  progress: { ko: "진행", en: "Progress" },
  position: { ko: "위치", en: "Position" },
  camera: { ko: "카메라 X", en: "Camera X" },
  state: { ko: "상태", en: "State" },
  ground: { ko: "땅", en: "Grounded" },
  air: { ko: "공중", en: "Airborne" },
  riding: { ko: "발판", en: "Riding" },
  arrived: { ko: "도착", en: "Arrived" },
  falls: { ko: "낙하", en: "Falls" },
  fell: { ko: "출발점으로 복귀", en: "Returned to start" },
  boarded: { ko: "발판 탑승", en: "Boarded lift" },
};
