export const platformerCopy = {
  title: { ko: "플랫포머", en: "Platformer" },
  summary: { ko: "골짜기를 건너 산등성이의 관측소까지 가세요. 가는 길에 별 조각 여덟 개, 체크포인트 깃발, 높은 발판을 지키는 딱정벌레가 있습니다.", en: "Cross the ravine to reach the ridge weather station. On the way are eight star shards, a checkpoint flag, and a beetle guarding the high ledge." },
  observe: [
    { ko: "로봇을 따라가면 처음에 보이지 않던 지형이 나타나고, 발판에 내려서면 로봇도 발판과 함께 움직입니다.", en: "The camera follows the robot and reveals more of the level. Land on the lift to ride with it." },
    { ko: "깃발을 지나면 깃발이 올라가고, 그 뒤로 떨어지면 출발점 대신 깃발에서 다시 시작합니다. 주운 별 조각은 그대로 남습니다.", en: "Passing the flag raises it. After that, a fall restarts at the flag instead of the start, and the shards you took stay taken." },
    { ko: "출발점 왼쪽의 점프대는 로봇을 높이 띄웁니다. 딱정벌레는 위에서 밟으면 사라지고, 옆에서 부딪히면 다시 시작합니다.", en: "The spring pad left of the start throws the robot high. Stomp the beetle from above; touching it from the side restarts the run." },
  ],
  about: {
    useCase: { ko: "화면보다 넓은 옆보기 레벨에서 점프와 카메라 추적을 엮을 때", en: "Combine jumping and camera tracking in a side-view level that extends beyond the screen." },
    steps: [
      { ko: "화면을 누른 뒤 방향키나 A/D로 걷고 Space로 점프하세요. 터치 화면에서는 조이스틱과 점프 버튼을 쓰세요.", en: "Click the live view, then use the arrow keys or A/D to move and Space to jump. On touch screens use the joystick and jump button." },
      { ko: "첫 골짜기를 넘고 노란 승강기를 타세요. 건너편 관측소 앞에 착지하면 도착입니다.", en: "Jump the first gap and ride the yellow lift. Land at the weather station to finish." },
      { ko: "점프대로 하늘의 별 조각을 줍고, 관측소 앞 높은 발판에 올라 딱정벌레를 밟아 보세요. 왼쪽 위에 모은 수가 보입니다.", en: "Take the sky shard with the spring pad, then climb the high ledge before the station and stomp the beetle. The top left shows how many you have." },
      { ko: "재생 막대에서 일시정지하거나 리셋할 수 있습니다.", en: "Pause or reset from the play bar." },
    ],
    reading: {
      ko: "진행은 현재 X 좌표를 기준으로 합니다. 탑승과 접지는 엔진에서 읽습니다. 별 조각·깃발·점프대·딱정벌레는 로봇 중심과의 거리로 예제 코드가 판정합니다. "
        + "딱정벌레는 감지 전용(sensor) 충돌체라 로봇을 막지 않고, 목표 위치로 움직입니다. 떨어지거나 부딪히면 주운 별 조각과 밟은 딱정벌레를 뺀 씬을 다시 적용하므로, 진행이 씬 파일에 그대로 보입니다.",
      en: "Progress is based on the robot's current X coordinate. Riding and grounding come from the physics engine. The example code checks shards, the flag, the spring pad, and the beetle by distance from the robot's center. "
        + "The beetle's collider is a sensor, so it never blocks the robot, and it moves by kinematic targets. A fall or a hurt applies the scene again without the shards taken or a stomped beetle, so the progress shows in the scene file.",
    },
  },
  api: [
    { name: "engine.setUnifiedPhysicsCharacterInputs", text: { ko: "땅에서 점프를 누른 프레임에 좌우 속도와 점프 속력을 한 번 보냅니다.", en: "Sends horizontal velocity and jump speed once, on the frame you press jump while grounded." } },
    { name: "engine.setUnifiedPhysicsCharacterVelocities", text: { ko: "좌우 입력이 바뀌면 이동 속도만 보냅니다. 대기 중인 점프는 그대로 실행됩니다.", en: "Updates horizontal velocity when the movement input changes. A queued jump is preserved." } },
    { name: "engine.setUnifiedPhysicsKinematicTargets", text: { ko: "움직이는 발판의 목표 위치를 전달합니다.", en: "Sends the moving lift its target position." } },
    { name: "engine.despawnPhysicsEntity", text: { ko: "주운 별 조각과 밟은 딱정벌레를 씬에서 지웁니다.", en: "Removes a shard you took and a beetle you stomped from the scene." } },
    { name: "engine.updateDataSceneSpriteAnimations", text: { ko: "깃발을 올리고, 점프대를 튀어 오른 그림으로 바꾸고, 딱정벌레가 걷는 쪽으로 뒤집습니다.", en: "Raises the flag, shows the spring pad sprung, and flips the beetle to face where it walks." } },
    { name: "runtime.dataScene.reapply", text: { ko: "떨어지거나 부딪히면 진행을 적은 씬을 다시 적용합니다.", en: "After a fall or a hurt, applies the scene again with the progress written into it." } },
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
  toCheckpoint: { ko: "깃발로 복귀", en: "Returned to the flag" },
  gems: { ko: "별 조각", en: "Star Shards" },
  gem: { ko: "별 조각", en: "Star shard" },
  checkpoint: { ko: "체크포인트", en: "Checkpoint" },
  passed: { ko: "지남", en: "Passed" }, notYet: { ko: "아직", en: "Not yet" },
  flag: { ko: "깃발 올림", en: "Flag raised" },
  spring: { ko: "점프대", en: "Spring pad" },
  stomp: { ko: "밟음", en: "Stomped" },
  hurt: { ko: "부딪힘", en: "Hurt" },
  boarded: { ko: "발판 탑승", en: "Boarded lift" },
};
