export const cameraCopy = {
  title: { ko: "카메라", en: "Camera" },
  summary: {
    ko: "화면보다 큰 지도에서 카메라가 로봇을 따라가고, 확대하고, 지도 밖을 보여 주지 않게 막습니다.",
    en: "On a map larger than the screen, the camera follows the robot, zooms, and stays inside the map.",
  },
  observe: [
    {
      ko: "추적 카메라는 로봇을 화면 가운데에 둡니다. 따라가는 시간을 늘리면 카메라가 늦게 따라와 움직임이 부드러워집니다.",
      en: "The following camera keeps the robot in the middle of the screen. A longer follow time makes the camera trail behind and move more smoothly.",
    },
    {
      ko: "월드 경계를 켜 두면 로봇이 지도 가장자리로 가도 카메라는 지도 안에서 멈춥니다. 끄면 지도 밖의 빈 곳이 보입니다.",
      en: "With world bounds on, the camera stops inside the map when the robot reaches an edge. Turn them off and the empty space outside the map shows.",
    },
    {
      ko: "확대를 50%로 내리면 보이는 범위가 지도 전체인 1280 × 768이 되어, 경계 안의 카메라는 더 움직이지 않습니다.",
      en: "At 50% zoom the visible range is the whole 1280 × 768 map, so a bounded camera no longer moves.",
    },
  ],
  about: {
    useCase: {
      ko: "화면보다 큰 레벨에서 주인공을 따라가고, 확대하거나 지도 밖을 감출 때",
      en: "Follow the main character through a level larger than the screen, zoom, and hide what lies outside the map.",
    },
    steps: [
      { ko: "WASD나 방향키로 로봇을 지도 끝까지 걸려 보세요. 실행 화면을 누르고 있어도 그쪽으로 걷습니다.", en: "Walk the robot to the edge of the map with WASD or the arrow keys. Holding down on the live view also walks toward that point." },
      { ko: "따라가는 시간을 0.6초로 올리고 다시 걸어 카메라가 늦게 따라오는 것을 보세요.", en: "Raise the follow time to 0.6 seconds and walk again to see the camera trail behind." },
      { ko: "가장자리에서 월드 경계를 끄고 켜며 지도 밖이 보이는지 비교하세요.", en: "At an edge, turn world bounds off and on and compare what shows outside the map." },
      { ko: "카메라를 고정으로 바꾸고 로봇이 화면 밖으로 나가는 것을 보세요.", en: "Switch the camera to fixed and watch the robot leave the screen." },
    ],
    reading: {
      ko: "지도는 32 × 32 칸 40열 24행, 1280 × 768입니다. display.fit은 640 × 384를 화면에 맞추고 창 크기가 바뀌면 다시 맞춥니다. 확대는 그 배율에 곱하는 값입니다. "
        + "오른쪽 아래 미니맵의 밝은 사각형이 지금 카메라가 보는 범위이고, 점이 로봇입니다. "
        + "상태 막대의 '카메라'는 카메라 중심의 월드 좌표, '보이는 범위'는 화면에 들어오는 월드의 너비와 높이입니다.",
      en: "The map is 40 columns by 24 rows of 32 × 32 cells, 1280 × 768 in all. display.fit fits 640 × 384 to the screen and refits when the window size changes; zoom multiplies that scale. "
        + "In the minimap at the bottom right, the bright rectangle is what the camera sees now and the dot is the robot. "
        + "The status bar shows the camera center in world coordinates and the width and height of the world on screen.",
    },
  },
  api: [
    { name: "runtime.dataScene.view.setCamera", text: {
      ko: "카메라를 정합니다. follow는 따라갈 오브젝트, smoothTimeSeconds는 따라가는 시간, bounds는 카메라가 보여 줄 월드 범위입니다.",
      en: "Sets the camera: follow is the object to follow, smoothTimeSeconds is the follow time, and bounds is the world range the camera may show.",
    } },
    { name: "runtime.dataScene.view.setZoom", text: {
      ko: "확대 배율입니다. 1이면 월드 1단위가 화면 1px입니다. 예제는 display.fit의 배율에 확대 값을 곱해 넘깁니다.",
      en: "The zoom scale; at 1, one world unit is one screen pixel. The example passes display.fit's scale times the zoom value.",
    } },
    { name: "runtime.dataScene.view.snapshot", text: {
      ko: "지금 카메라 중심과 보이는 월드 범위를 줍니다. 미니맵과 상태 막대가 이 값을 씁니다.",
      en: "Returns the current camera center and the visible world range. The minimap and the status bar use it.",
    } },
    { name: "display.fit", text: {
      ko: "씬 문서가 화면에 맞출 월드 크기입니다. 창 크기가 바뀌거나 씬을 다시 적용하면 런타임이 이 배율로 되돌리므로, 예제는 그 뒤에 확대를 다시 적용합니다.",
      en: "The world size the scene document fits to the screen. The runtime returns to this scale when the window size changes or the scene is applied again, so the example applies its zoom again afterward.",
    } },
    { name: "runtime.dataScene.view.pointerToWorld", text: {
      ko: "누르고 있는 포인터를 월드 좌표로 바꿔 로봇이 걸어갈 방향을 정합니다. 카메라가 움직여도 매 프레임 다시 바꿉니다.",
      en: "Converts the held pointer to world coordinates to steer the robot, again every frame as the camera moves.",
    } },
  ],
};

export const cameraControls = {
  mode: { ko: "카메라", en: "Camera" },
  follow: { ko: "추적", en: "Follow" },
  fixed: { ko: "고정", en: "Fixed" },
  smooth: { ko: "따라가는 시간", en: "Follow Time" },
  zoom: { ko: "확대", en: "Zoom" },
  bounds: { ko: "월드 경계", en: "World Bounds" },
  minimap: { ko: "미니맵", en: "Minimap" },
  playHint: { ko: "WASD·방향키로 움직이거나, 실행 화면을 누르고 있으면 로봇이 그쪽으로 걷습니다.", en: "Move with WASD or the arrow keys, or hold down on the live view to walk toward that point." },
  center: { ko: "카메라", en: "Camera" },
  visible: { ko: "보이는 범위", en: "Visible" },
};
