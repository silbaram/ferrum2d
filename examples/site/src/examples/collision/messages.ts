export const collisionCopy = {
  title: { ko: "충돌과 트리거", en: "Collisions and Triggers" },
  summary: {
    ko: "택배 창고에서 로봇을 움직입니다. 벽·선반·지게차는 막고, 택배와 검색대는 트리거라 통과하며 들어감·나감을 알립니다.",
    en: "Drive a robot around a parcel depot. Walls, shelves, and the forklift block it; parcels and the scanner gate are triggers that let it through and report entering and leaving.",
  },
  observe: [
    {
      ko: "벽이나 선반에 비스듬히 부딪히면 로봇이 멈추지 않고 모서리를 따라 미끄러집니다. 움직이는 지게차도 로봇을 막습니다.",
      en: "Move into a wall or shelf at an angle and the robot slides along the edge instead of stopping. The moving forklift blocks it too.",
    },
    {
      ko: "택배와 검색대는 트리거입니다. 막지 않고, 검색대에 들어가면 불이 초록으로 바뀌고 나오면 돌아옵니다. '이벤트' 탭에 한 줄씩 남습니다.",
      en: "Parcels and the scanner gate are triggers. They don't block; the gate turns green while the robot is inside and back when it leaves, and each change adds a line to the Events tab.",
    },
    {
      ko: "칸막이를 트리거로 바꾸면 반투명해지고, 같은 자리를 지나가며 이벤트만 납니다.",
      en: "Switch the fences to triggers and they turn see-through; the robot passes through them, reporting events instead.",
    },
  ],
  about: {
    useCase: {
      ko: "벽·선반처럼 막는 물체와, 아이템·검색대·위험 지역처럼 닿았는지만 알면 되는 영역을 나눌 때",
      en: "Separate things that block, such as walls and shelves, from areas you only need to detect, such as items, gates, or hazards.",
    },
    steps: [
      { ko: "방향키나 WASD로, 또는 실행 화면을 누른 채로 로봇을 움직여 선반 모서리에 비스듬히 부딪혀 보세요.", en: "Move the robot with the arrow keys or WASD, or hold the pointer on the live view, and push into a shelf corner at an angle." },
      { ko: "아래 '이벤트' 탭을 열고 택배를 줍거나 오른쪽 위 검색대를 드나들어 보세요.", en: "Open the Events tab below, then pick up a parcel or walk in and out of the scanner gate at the top right." },
      { ko: "지게차 길에 서서 막혀 보고, 지게차를 멈춘 뒤 칸막이를 트리거로 바꿔 지나가 보세요.", en: "Stand in the forklift's lane and get blocked, then stop the forklift, switch the fences to triggers, and walk through them." },
    ],
    reading: {
      ko: "'표시'의 충돌 모양은 엔진이 실제로 검사하는 모양입니다. 그림과 크기가 달라도 이 선을 기준으로 막히고 겹칩니다. "
        + "파랑은 고정된 벽·선반, 보라는 로봇과 지게차(kinematic), 주황은 트리거, 빨강은 접촉입니다. "
        + "예제는 로봇과 지게차에 속도만 주고, 벽에 막혀 미끄러지는 것과 택배 수집·제거는 엔진이 합니다. 지게차는 길 양 끝에서 예제가 방향을 바꿉니다. "
        + "상태 막대의 접촉과 트리거는 시작·끝 이벤트로 센, 지금 맞닿은 쌍과 겹친 쌍의 수입니다. 검색대 통과는 로봇이 검색대 트리거에 들어간 횟수입니다. "
        + "바깥 벽은 배경 그림의 벽 부분을 잘라 그 자리에 다시 그린 스프라이트입니다. 씬 문서의 물체에는 그림이 꼭 있어야 하기 때문입니다.",
      en: "Collision shapes under Show are the shapes the engine actually tests. Blocking and overlaps follow these lines, even where the picture is a different size. "
        + "Blue marks fixed walls and shelves, purple the kinematic robot and forklift, orange triggers, and red contacts. "
        + "The example only gives the robot and the forklift velocities. The engine stops the robot at walls, slides it along them, and collects and removes parcels. The example turns the forklift at the ends of its lane. "
        + "In the status bar, Contacts and Triggers count the pairs touching or overlapping now, kept from the begin and end events. Gate Passes counts the robot's entries into the gate trigger. "
        + "The outer walls are sprites cut from the wall part of the background and drawn over the same place, because every scene object needs a picture.",
    },
  },
  api: [
    { name: "components.collider · isTrigger", text: {
      ko: "물체의 충돌 모양(사각형·원)과 막을지(false) 겹침만 알릴지(true)를 씬 문서에 적습니다.",
      en: "Sets each object's collision shape (box or circle) in the scene document, and whether it blocks (false) or only reports overlaps (true).",
    } },
    { name: "components.body", text: {
      ko: "벽·선반은 static, 로봇과 지게차는 kinematic body입니다. 엔진의 물리 단계가 둘을 움직이고 로봇을 벽과 지게차 앞에서 멈춥니다.",
      en: "Walls and shelves are static bodies; the robot and the forklift are kinematic. The engine's physics step moves both and stops the robot at walls and the forklift.",
    } },
    { name: "engine.setPhysicsBodyVelocity", text: {
      ko: "입력에 따라 매 프레임 로봇의 속도를, 길을 따라 지게차의 속도를 정합니다. 위치를 직접 옮기지 않습니다.",
      en: "Sets the robot's velocity from input and the forklift's along its lane every frame, without moving either directly.",
    } },
    { name: "frame.collisionEvents", text: {
      ko: "접촉·트리거의 시작과 끝 이벤트입니다(`includeCollisionEvents`). 이 예제는 머무는 동안의 이벤트는 기록하지 않습니다.",
      en: "Begin and end events for contacts and triggers (`includeCollisionEvents`). This example doesn't log the stay events.",
    } },
    { name: "collisionPickup · pickup", text: {
      ko: "동작 레시피입니다. 로봇이 택배에 닿으면 엔진이 수집 이벤트를 내고 택배를 지웁니다.",
      en: "Behavior recipes: when the robot touches a parcel, the engine reports a pickup and removes the parcel.",
    } },
    { name: "engine.configureDataSceneMovementAnimation", text: {
      ko: "로봇이 실제로 움직였는지에 따라 엔진이 걷기·서기 그림을 고릅니다. 벽에 막혀 멈추면 서 있는 그림이 됩니다.",
      en: "The engine picks the walk or idle frames from whether the robot actually moved. Blocked by a wall, it stands still.",
    } },
    { name: "engine.updateDataSceneSpriteAnimations", text: {
      ko: "검색대의 그림(대기·통과 중)과 지게차가 보는 방향(flipX)을 바꿉니다.",
      en: "Switches the gate's frame (idle or passing) and the forklift's facing (flipX).",
    } },
    { name: "engine.setPhysicsDebugOptions", text: {
      ko: "'표시' 메뉴에서 엔진이 그리는 충돌 모양과 접촉 선을 켜고 끕니다.",
      en: "Turns the engine's collision-shape and contact lines on and off from the Show menu.",
    } },
  ],
};

export const collisionControls = {
  speed: { ko: "속도", en: "Speed" },
  shape: { ko: "로봇 모양", en: "Robot Shape" },
  box: { ko: "사각형", en: "Box" },
  circle: { ko: "원", en: "Circle" },
  inner: { ko: "칸막이", en: "Fences" },
  forklift: { ko: "지게차 움직임", en: "Forklift Moving" },
  solid: { ko: "단단함", en: "Solid" },
  trigger: { ko: "트리거", en: "Trigger" },
  moveHint: {
    ko: "방향키·WASD로 움직이거나, 실행 화면을 누르고 있으면 그쪽으로 갑니다.",
    en: "Move with the arrow keys or WASD, or hold the pointer on the live view to head there.",
  },
  colliders: { ko: "충돌 모양", en: "Collision Shapes" },
  contacts: { ko: "접촉", en: "Contacts" },
  contactCount: { ko: "접촉", en: "Contacts" },
  triggerCount: { ko: "트리거", en: "Triggers" },
  parcels: { ko: "택배", en: "Parcels" },
  passes: { ko: "검색대 통과", en: "Gate Passes" },
  forkliftX: { ko: "지게차 X", en: "Forklift X" },
  events: {
    enter: { ko: "접촉 시작", en: "Contact begin" },
    exit: { ko: "접촉 끝", en: "Contact end" },
    hit: { ko: "부딪힘", en: "Hit" },
    triggerEnter: { ko: "트리거 들어감", en: "Trigger enter" },
    triggerExit: { ko: "트리거 나감", en: "Trigger exit" },
    pickup: { ko: "택배 수집", en: "Parcel collected" },
  },
};
