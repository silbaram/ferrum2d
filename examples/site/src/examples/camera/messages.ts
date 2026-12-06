export const cameraCopy = {
  title: { ko: "카메라", en: "Camera" },
  summary: {
    ko: "화면 세 개 너비의 항구 마을에서 카메라가 로봇을 따라가고, 데드존 안에서는 기다리고, 랜드마크를 둘러보고, 확대하고, 흔들립니다.",
    en: "In a harbour town three screens wide, the camera follows the robot, waits inside a dead zone, tours the landmarks, zooms, and shakes.",
  },
  observe: [
    {
      ko: "추적은 엔진의 follow라 로봇이 늘 화면 가운데에 있습니다. 데드존으로 바꾸면 로봇이 점선 상자 안에서 움직이는 동안 카메라가 서 있다가, 상자 가장자리를 밀 때만 따라옵니다.",
      en: "Follow is the engine's own, so the robot stays in the middle of the screen. Switch to Dead Zone and the camera stands still while the robot moves inside the dashed box, following only when the robot pushes its edge.",
    },
    {
      ko: "볼 곳을 고르거나 미니맵을 누르면 카메라가 그 랜드마크로 미끄러져 갑니다. 따라가는 시간이 길수록 천천히 도착합니다.",
      en: "Pick a place, or tap the minimap, and the camera glides to that landmark. A longer follow time makes it arrive more slowly.",
    },
    {
      ko: "월드 경계를 켜 두면 지도 가장자리에서도 카메라가 지도 밖을 보여 주지 않습니다. 확대를 50%로 내리면 화면이 지도의 절반 너비를 담습니다.",
      en: "With world bounds on, the camera never shows past the map, even at its edges. At 50% zoom the screen holds half the map's width.",
    },
  ],
  about: {
    useCase: {
      ko: "화면보다 큰 레벨에서 주인공을 따라가고, 흔들림 없이 기다리는 카메라를 만들고, 컷신처럼 다른 곳을 비추거나 화면을 흔들 때",
      en: "Follow the main character through a level larger than the screen, make a camera that waits instead of jittering, point it elsewhere like a cutscene, or shake the view.",
    },
    steps: [
      { ko: "WASD나 방향키로 마을을 걸어 보세요. 실행 화면을 누르고 있으면 그쪽으로 걷습니다. 미니맵의 밝은 사각형이 지금 보이는 범위입니다.", en: "Walk around town with WASD or the arrow keys, or hold down on the live view to walk toward that point. The bright rectangle on the minimap is what the camera sees." },
      { ko: "카메라를 데드존으로 바꾸고 데드존 크기를 60%로 올린 뒤, 상자 안과 가장자리에서 걸어 보세요.", en: "Switch the camera to Dead Zone, raise Dead Zone to 60%, and walk inside the box and against its edge." },
      { ko: "볼 곳에서 성문, 항구를 차례로 고르거나 미니맵의 점을 누르세요. 다시 추적을 고르면 로봇에게 돌아옵니다.", en: "Pick Gate, then Harbour, under Place, or tap a dot on the minimap. Pick Follow again to come back to the robot." },
      { ko: "마우스 휠로 확대해 보고, Space를 눌러 화면을 흔들어 보세요. 지도 가장자리에서 월드 경계를 끄고 켜며 지도 밖이 보이는지 비교하세요.", en: "Zoom with the mouse wheel and press Space to shake the view. At an edge of the map, turn world bounds off and on and compare what shows outside the map." },
    ],
    reading: {
      ko: "지도는 32 × 32 칸 60열 36행, 1920 × 1152입니다. display.fit은 640 × 384를 화면에 맞추고 창 크기가 바뀌면 다시 맞춥니다. 확대는 그 배율에 곱하는 값입니다. "
        + "추적은 view.setCamera({ follow, smoothTimeSeconds, bounds })라 엔진이 매 단계 카메라를 옮깁니다. 데드존과 둘러보기는 SDK의 CameraRigController를 씁니다. 리그는 목표점(로봇이나 랜드마크)과 데드존, 따라가는 시간, 경계로 다음 카메라 위치를 계산하고, 예제는 그 x·y를 setCamera로 넘깁니다. 리그는 설정을 만들 때 받으므로, 설정이 바뀌면 지금 카메라 위치에서 새로 만듭니다. "
        + "엔진의 씬 카메라에는 흔들기가 없습니다. 그래서 Space를 누르면 0.45초 동안 리그 위치에 줄어드는 흔들림을 더합니다(추적 중이면 그동안만 리그로 따라갑니다). "
        + "상태 막대의 '카메라'는 카메라 중심의 월드 좌표, '보이는 범위'는 화면에 들어오는 월드의 너비와 높이입니다. 막힌 칸(건물, 나무, 물)은 town-blocks.json에서 읽어 타일맵에 넣습니다.",
      en: "The map is 60 columns by 36 rows of 32 × 32 cells, 1920 × 1152 in all. display.fit fits 640 × 384 to the screen and refits when the window size changes; zoom multiplies that scale. "
        + "Follow is view.setCamera({ follow, smoothTimeSeconds, bounds }), so the engine moves the camera every step. Dead Zone and Tour use the SDK's CameraRigController: given a target (the robot or a landmark), a dead zone, a follow time, and bounds, the rig works out the next camera position, and the example passes that x and y to setCamera. The rig takes its settings when it is made, so the example makes a new one at the current camera position when they change. "
        + "The engine's scene camera has no shake, so Space adds a fading wobble to the rig's position for 0.45 seconds (while following, a rig follows the robot for that time). "
        + "In the status bar, Camera is the camera center in world coordinates and Visible is the width and height of the world on screen. The blocked cells (buildings, trees, water) are read from town-blocks.json into the tile map.",
    },
  },
  api: [
    { name: "runtime.dataScene.view.setCamera({ follow, x, y, smoothTimeSeconds, bounds })", text: {
      ko: "카메라를 정합니다. follow는 따라갈 오브젝트, x·y는 고정 위치, smoothTimeSeconds는 따라가는 시간, bounds는 카메라가 보여 줄 월드 범위입니다. 부를 때마다 설정 전체를 바꿉니다.",
      en: "Sets the camera: follow is the object to follow, x and y a fixed position, smoothTimeSeconds the follow time, and bounds the world range the camera may show. Each call replaces the whole setting.",
    } },
    { name: "CameraRigController({ deadZone, smoothTimeSeconds, bounds }).step(target, dt, { viewport })", text: {
      ko: "목표점과 지난 프레임 뒤의 시간으로 다음 카메라 위치를 계산합니다. 데드존 안의 움직임은 무시하고, viewport를 주면 경계 안에 화면 전체가 들어가게 맞춥니다.",
      en: "Works out the next camera position from a target and the time since the last frame. Movement inside the dead zone is ignored, and with a viewport the whole screen is kept inside the bounds.",
    } },
    { name: "runtime.dataScene.view.setZoom", text: {
      ko: "확대 배율입니다. 1이면 월드 1단위가 화면 1px입니다. 예제는 display.fit의 배율에 확대 값을 곱해 넘깁니다.",
      en: "The zoom scale; at 1, one world unit is one screen pixel. The example passes display.fit's scale times the zoom value.",
    } },
    { name: "runtime.dataScene.view.snapshot · worldToScreen", text: {
      ko: "지금 카메라 중심과 보이는 월드 범위를 줍니다. 미니맵, 데드존 상자, 랜드마크 이름표가 이 값으로 자리를 잡습니다.",
      en: "Returns the current camera center and the visible world range. The minimap, the dead zone box, and the landmark tags are placed with it.",
    } },
    { name: "display.fit", text: {
      ko: "씬 문서가 화면에 맞출 월드 크기와 처음 볼 곳입니다. 창 크기가 바뀌거나 씬을 다시 적용하면 런타임이 이 배율로 되돌리므로, 예제는 그 뒤에 확대를 다시 적용합니다.",
      en: "The world size the scene document fits to the screen, and where it first looks. The runtime returns to this scale when the window size changes or the scene is applied again, so the example applies its zoom again afterward.",
    } },
    { name: "runtime.dataScene.view.pointerToWorld", text: {
      ko: "누르고 있는 포인터를 월드 좌표로 바꿔 로봇이 걸어갈 방향을 정합니다. 카메라가 움직여도 매 프레임 다시 바꿉니다.",
      en: "Converts the held pointer to world coordinates to steer the robot, again every frame as the camera moves.",
    } },
  ],
};

export const cameraControls = {
  mode: { ko: "카메라", en: "Camera" },
  modes: {
    follow: { ko: "추적", en: "Follow" },
    deadZone: { ko: "데드존", en: "Dead Zone" },
    tour: { ko: "둘러보기", en: "Tour" },
  },
  place: { ko: "볼 곳", en: "Place" },
  places: {
    square: { ko: "광장", en: "Square" },
    gate: { ko: "성문", en: "Gate" },
    cabin: { ko: "오두막", en: "Cabin" },
    market: { ko: "시장", en: "Market" },
    bridge: { ko: "다리", en: "Bridge" },
    harbor: { ko: "항구", en: "Harbour" },
  },
  smooth: { ko: "따라가는 시간", en: "Follow Time" },
  deadZone: { ko: "데드존 크기", en: "Dead Zone" },
  zoom: { ko: "확대", en: "Zoom" },
  bounds: { ko: "월드 경계", en: "World Bounds" },
  minimap: { ko: "미니맵", en: "Minimap" },
  deadBox: { ko: "데드존 상자", en: "Dead Zone Box" },
  tags: { ko: "볼 곳 이름", en: "Place Names" },
  playHint: {
    ko: "WASD·방향키로 걷거나 실행 화면을 누르고 있으면 그쪽으로 걷습니다. 휠로 확대, Space로 흔들기, 미니맵을 누르면 가까운 볼 곳으로 갑니다.",
    en: "Walk with WASD or the arrow keys, or hold down on the live view to walk there. The wheel zooms, Space shakes, and a tap on the minimap visits the nearest place.",
  },
  center: { ko: "카메라", en: "Camera" },
  visible: { ko: "보이는 범위", en: "Visible" },
  robot: { ko: "로봇", en: "Robot" },
  modeStatus: { ko: "보는 곳", en: "Watching" },
  shakes: { ko: "흔들기", en: "Shakes" },
};
