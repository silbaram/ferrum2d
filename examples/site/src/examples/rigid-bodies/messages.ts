export const rigidBodiesCopy = {
  title: { ko: "강체 물리", en: "Rigid Body Physics" },
  summary: {
    ko: "시험 창고의 두 레인에서 고른 물체를 같은 충격으로 출발시켜 재질·모양·질량을 비교하고, ㄴ자 빔을 밀고, 멈춘 물체가 잠드는 것을 봅니다.",
    en: "Launch the object each lane of a test hall picks with the same impulse to compare material, shape, and mass, push an L-shaped beam, and watch bodies at rest fall asleep.",
  },
  observe: [
    {
      ko: "같은 충격이면 무거운 쇠 드럼통은 40, 가벼운 종이 상자는 320으로 출발합니다. 나무 상자는 빔 앞에서 멈추지만, 얼음은 마찰이 작아 빔까지 미끄러져 빔을 밀어냅니다.",
      en: "With the same impulse, the heavy steel drum starts at 40 and the light paper box at 320. The wooden crate stops short of the beam, but the ice block, with little friction, slides into the beam and pushes it.",
    },
    {
      ko: "고무공은 바닥에서 높이 되튀며 나아가 빔을 쐐기 쪽으로 밀어 갑니다. ㄴ자 빔은 상자 두 개로 만든 한 물체라 통째로 밀립니다.",
      en: "The rubber ball bounces high as it goes and pushes the beam toward the wedge. The L-shaped beam is one body made of two boxes, so it moves as one piece.",
    },
    {
      ko: "멈춘 물체는 잠시 뒤 잠들어 위에 잠듦 표시가 뜨고, 부딪히면 깨어납니다. 잠들기를 끄면 끝까지 깨어 있습니다.",
      en: "A body at rest falls asleep after a moment, shows a sleep mark, and wakes when something hits it. Turn sleeping off and every body stays awake.",
    },
  ],
  about: {
    useCase: {
      ko: "게임 물체가 얼마큼 튀고 미끄러지고 밀릴지 재질과 모양을 정하고, 멈춘 물체가 계산을 아끼게 할 때",
      en: "Tune how game objects bounce, slide, and push each other through material and shape, and let bodies at rest save simulation work.",
    },
    steps: [
      { ko: "위 물체와 아래 물체를 고른 뒤 화면을 눌러 두 물체를 함께 출발시키세요.", en: "Pick the upper and lower objects, then click or tap the view to launch both." },
      { ko: "두 궤적과 상태 막대의 시작 속도·되튄 속도·이동 거리를 비교하세요. 수치는 위 레인부터 읽습니다.", en: "Compare the two paths and the launch speed, rebound speed, and distance in the status bar. Values list the upper lane first." },
      { ko: "쇠 드럼통과 종이 상자, 나무 상자와 얼음, 고무공과 돌처럼 한 가지만 다른 쌍을 골라 보세요.", en: "Try pairs that differ in one thing: steel drum and paper box, wooden crate and ice, rubber ball and stone." },
      { ko: "잠들기를 끄고 다시 출발시켜 잠든 물체 수와 이벤트 탭을 비교하세요.", en: "Turn sleeping off, launch again, and compare the sleeping count and the Events tab." },
    ],
    reading: {
      ko: "물체마다 모양(상자·원), 반발, 마찰, 밀도가 다릅니다. 충격량이 같으면 시작 속도는 질량에 반비례하고, 질량은 밀도 × 부피입니다. "
        + "되튄 속도는 위쪽으로 가장 빨랐던 속도이고, 이동 거리는 출발점(x 86)부터 잰 가로 거리입니다. "
        + "엔진은 닿은 두 충돌체의 마찰은 기하평균 √(a × b), 반발은 큰 값을 씁니다. 바닥·벽·쐐기는 마찰 1, 반발 0이라 물체의 마찰 f는 √f로, 반발은 그대로 작용합니다(얼음 0.0025 → 0.05). "
        + "ㄴ자 빔은 세로 막대와 발판 두 상자를 붙인 복합 충돌체(compound)이고, 끝의 쐐기는 점 여섯 개로 만든 볼록 껍질(convexHull)입니다. "
        + "궤적은 모든 물체가 잠들거나 8초가 지나면 멈춥니다.",
      en: "Each object has its own shape (box or circle), restitution, friction, and density. With the same impulse, the launch speed is inversely proportional to mass, and mass is density × volume. "
        + "Rebound speed is the fastest upward speed, and distance is measured sideways from the launch point (x 86). "
        + "In a contact the engine uses the geometric mean of the two frictions, √(a × b), and the larger restitution. Floors, walls, and wedges have friction 1 and restitution 0, so an object's friction f acts as √f and its restitution as is (the ice's 0.0025 acts as 0.05). "
        + "The L-shaped beam is a compound collider of two boxes, the upright bar and the foot, and the wedge at the end is a convex hull of six points. "
        + "The paths stop when every body sleeps or after 8 seconds.",
    },
  },
  api: [
    { name: "components.body.collider", text: {
      ko: "물체의 모양(box·sphere)과 반발·마찰·밀도를 씬에 적습니다. 물체를 고르면 씬 파일의 이 값과 그림 칸(frame)이 바뀝니다.",
      en: "Writes each object's shape (box or sphere) and its restitution, friction, and density in the scene. Picking an object changes these and the picture cell (frame) in the scene file.",
    } },
    { name: "collider.shape: compound / convexHull", text: {
      ko: "ㄴ자 빔은 위치를 옮긴 상자 두 개(parts)로, 쐐기는 점 목록으로 만든 볼록한 모양으로 적습니다.",
      en: "The L-shaped beam is two offset boxes (parts), and the wedge is a convex shape built from a list of points.",
    } },
    { name: "body.canSleep", text: {
      ko: "멈춘 강체가 잠들 수 있는지 정합니다. 잠든 강체는 다른 물체가 부딪히면 깨어납니다.",
      en: "Whether a dynamic body at rest may fall asleep. A sleeping body wakes when something hits it.",
    } },
    { name: "engine.applyUnifiedPhysicsImpulses", text: {
      ko: "두 물체에 같은 방향과 크기의 충격을 한 번에 적용합니다.",
      en: "Applies the same impulse to both objects in one batch.",
    } },
    { name: "engine.queryUnifiedPhysicsBodyStates", text: {
      ko: "물체와 빔의 위치·속도와 잠듦 플래그(sleepingFlag)를 읽습니다. 궤적, 상태 막대, 잠듦 표시가 이 값을 씁니다.",
      en: "Reads the objects' and beams' positions, velocities, and sleeping flag (sleepingFlag). The paths, the status bar, and the sleep marks use them.",
    } },
  ],
};

export const rigidBodiesControls = {
  upper: { ko: "위 물체", en: "Upper Object" },
  lower: { ko: "아래 물체", en: "Lower Object" },
  materials: {
    crate: { ko: "나무 상자", en: "Wooden Crate" },
    ball: { ko: "고무공", en: "Rubber Ball" },
    ice: { ko: "얼음", en: "Ice Block" },
    drum: { ko: "쇠 드럼통", en: "Steel Drum" },
    stone: { ko: "돌", en: "Stone" },
    paper: { ko: "종이 상자", en: "Paper Box" },
  },
  impulse: { ko: "충격량", en: "Impulse" },
  sleep: { ko: "잠들기", en: "Sleeping" },
  start: { ko: "시작 속도", en: "Launch Speed" },
  peak: { ko: "되튄 속도", en: "Rebound Speed" },
  travel: { ko: "이동 거리", en: "Distance" },
  asleep: { ko: "잠든 물체", en: "Asleep" },
  traces: { ko: "궤적", en: "Paths" },
  sleepMarks: { ko: "잠듦 표시", en: "Sleep Marks" },
  hint: { ko: "화면을 누르거나 화면에서 Enter를 눌러 출발하세요. 수치는 위 레인부터 읽습니다.", en: "Tap the view or focus it and press Enter to launch. Values list the upper lane first." },
  events: {
    launch: { ko: "출발", en: "Launch" },
    sleep: { ko: "잠듦", en: "Asleep" },
    wake: { ko: "깨어남", en: "Wake" },
  },
};
