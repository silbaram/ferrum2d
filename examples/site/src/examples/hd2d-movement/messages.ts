export const hd2dMovementCopy = {
  title: { ko: "공간과 이동", en: "Spatial Movement" },
  summary: { ko: "경사로를 오르고 승강·수평 발판에 타 보세요.", en: "Walk up a ramp and ride a lift or a moving platform." },
  observe: [
    { ko: "경사로를 오르는 동안 높이가 변하고, 위층에 닿으면 층 번호가 바뀝니다.", en: "Height changes on the ramp, and the floor number changes at the upper landing." },
    { ko: "발판에 올라서면 캐릭터가 발판과 함께 움직입니다.", en: "The character moves along with the platform while aboard." },
    { ko: "카메라를 돌려도 캐릭터의 위치와 층은 그대로입니다.", en: "Orbiting the camera keeps the character at the same position and floor." },
  ],
  about: {
    useCase: { ko: "높이가 있는 지형에 2D 캐릭터를 배치할 때", en: "Place a 2D character on terrain with elevation." },
    steps: [
      { ko: "경사로에서 위층으로 이동을 눌러 층과 높이를 읽습니다.", en: "Choose Walk Upstairs at the ramp and read the floor and height." },
      { ko: "승강 발판이나 수평 발판을 고릅니다. 캐릭터는 발판 위에서 시작합니다.", en: "Select the lift or moving platform. The character starts aboard." },
      { ko: "카메라를 돌리거나 키·화면 조이스틱으로 이동합니다.", en: "Orbit the camera or move with the keyboard or on-screen joystick." },
    ],
    reading: {
      ko: "상태 막대는 엔진의 층 번호, 발 높이, 발판에 운반된 물체 수를 읽습니다. 지형과 빌보드는 공간 패스가 그리므로 평면 그리기 명령은 0입니다.",
      en: "The status bar reads the engine's floor, foot elevation, and number of carried bodies. The spatial pass draws the terrain and billboards, so the planar render command count stays 0.",
    },
  },
  api: [
    { name: "spatial.terrain / connections", text: { ko: "층과 경사, 층을 잇는 길을 작성합니다.", en: "Author floors, slopes, and links between floors." } },
    { name: "spatial.movingPlatforms", text: { ko: "보행면의 왕복 이동을 작성합니다.", en: "Authors the platform's round-trip motion." } },
    { name: "engine.moveDataSceneSpatialActorTo", text: { ko: "엔진에 이동 목표를 지정합니다.", en: "Sets a destination for the engine-controlled actor." } },
    { name: "engine.setDataSceneSpatialCamera", text: { ko: "공간 씬의 카메라를 바꿉니다.", en: "Changes the camera of the spatial scene." } },
  ],
};
export const hd2dMovementControls = {
  course: { ko: "코스", en: "Course" },
  ramp: { ko: "경사로", en: "Ramp" }, lift: { ko: "승강 발판", en: "Lift" }, platform: { ko: "수평 발판", en: "Moving Platform" },
  destination: { ko: "경사로 목표", en: "Ramp Destination" },
  upper: { ko: "위층으로 이동", en: "Walk Upstairs" }, lower: { ko: "아래층으로 이동", en: "Walk Downstairs" },
  floor: { ko: "층", en: "Floor" }, elevation: { ko: "발 높이", en: "Foot Elevation" },
  carried: { ko: "발판 탑승", en: "Carried" }, position: { ko: "위치", en: "Position" },
  guide: { ko: "실행 화면에 초점을 두고 WASD나 방향키를 누르세요. 터치 화면에서는 조이스틱을 쓸 수 있습니다.", en: "Focus the view and use WASD or arrow keys. Use the joystick on touch screens." },
  noRoute: { ko: "목표로 가는 길 없음", en: "No Route to Destination" },
  terrain: { ko: "보이는 지형", en: "Visible Terrain" }, billboards: { ko: "빌보드", en: "Billboards" },
  move: { ko: "캐릭터 이동", en: "Move Character" },
};
