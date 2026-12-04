export const rigidBodiesCopy = {
  title: { ko: "강체 물리", en: "Rigid Body Physics" },
  summary: { ko: "두 상자에 같은 충격을 줘 반발·마찰·질량을 비교합니다.", en: "Give both crates the same impulse and compare bounce, friction, and mass." },
  observe: [
    { ko: "반발이 큰 상자는 바닥에서 더 빠르게 되튑니다.", en: "More restitution gives a faster rebound." },
    { ko: "마찰이 큰 상자는 바닥을 만나면 가로 이동이 더 빨리 줄어듭니다.", en: "More friction sheds horizontal motion faster once the crate reaches the floor." },
    { ko: "충격이 같으면 무거운 상자의 시작 속도가 더 작습니다.", en: "With the same impulse, the heavier crate starts slower." },
  ],
  about: {
    useCase: { ko: "게임 물체가 얼마큼 튀거나 미끄러질지 재질을 정할 때", en: "Tune how game objects bounce and slide." },
    steps: [
      { ko: "비교 항목을 고른 뒤 화면을 눌러 두 상자를 함께 출발시키세요.", en: "Choose a comparison, then click or tap the view to launch both crates." },
      { ko: "두 궤적의 모양을 비교하세요. 상태 막대에는 시작 속도, 되튄 속도, 이동 거리가 남습니다.", en: "Compare the two paths. The status bar records launch speed, rebound speed, and distance." },
      { ko: "충격량을 바꾸고 다시 누르세요. 씬 파일에 상자의 재질과 밀도가 나옵니다.", en: "Change the impulse and run again. The scene file shows each crate's material and density." },
    ],
    reading: { ko: "각 수치는 위의 주황 상자, 아래의 초록 상자 순입니다. 질량 비교는 같은 모양에서 밀도만 바꿉니다.", en: "Values list the upper amber crate first and the lower mint crate second. The mass comparison changes density for otherwise identical shapes." },
  },
  api: [
    { name: "components.body.collider", text: { ko: "콜라이더의 반발·마찰·밀도를 씬에 적습니다.", en: "Defines collider restitution, friction, and density." } },
    { name: "engine.applyUnifiedPhysicsImpulses", text: { ko: "두 강체에 같은 방향과 크기의 충격을 한 번에 적용합니다.", en: "Applies the same impulse to both bodies in one batch." } },
    { name: "engine.queryUnifiedPhysicsBodyStates", text: { ko: "두 상자의 위치와 속도를 엔진에서 읽습니다.", en: "Reads both crates' position and velocity from physics." } },
  ],
};

export const rigidBodiesControls = {
  test: { ko: "비교 항목", en: "Compare" },
  rebound: { ko: "반발", en: "Restitution" },
  friction: { ko: "마찰", en: "Friction" },
  mass: { ko: "질량", en: "Mass" },
  impulse: { ko: "충격량", en: "Impulse" },
  start: { ko: "시작 속도", en: "Launch Speed" },
  peak: { ko: "되튄 속도", en: "Rebound Speed" },
  traces: { ko: "상자 궤적", en: "Crate Paths" },
  travel: { ko: "이동 거리", en: "Distance" },
  hint: { ko: "화면을 누르거나 화면에서 Enter를 눌러 출발하세요. 수치는 위 상자부터 읽습니다.", en: "Tap the view or focus it and press Enter to launch. Read the upper crate’s value first." },
};
