export const jointsCopy = {
  title: { ko: "관절", en: "Joints" },
  summary: { ko: "두 물체의 연결 방식을 고르고 끌어서 움직임을 비교합니다.", en: "Choose a connection between two bodies and drag them to compare how they move." },
  observe: [
    { ko: "회전 관절은 중심을 기준으로 흔들립니다.", en: "The revolute joint swings about its anchor." },
    { ko: "슬라이더는 가로로 움직이고 용접은 두 물체의 간격을 유지합니다.", en: "The slider moves horizontally, and the weld keeps the bodies at a fixed offset." },
    { ko: "두 물체의 거리는 엔진이 계산한 위치에서 읽습니다.", en: "The distance comes from the positions computed by the engine." },
  ],
  about: {
    useCase: { ko: "사슬, 진자, 슬라이더처럼 움직임을 제한할 때", en: "Constrain moving parts such as chains, pendulums, and sliders." },
    steps: [
      { ko: "아래 추나 위의 연결점을 끌어 움직입니다.", en: "Drag the hanging weight or the upper anchor." },
      { ko: "관절을 바꿔 같은 조작을 반복합니다.", en: "Choose another joint and repeat the drag." },
      { ko: "상태 막대에서 관절 수와 두 몸체의 거리를 봅니다.", en: "Read the joint count and the distance between bodies in the status bar." },
    ],
    reading: { ko: "청록색이 연결점, 주황색이 추입니다. 얇은 선이 두 몸체의 중심을 잇습니다.", en: "The cyan piece is the anchor and the orange piece is the weight. The thin line joins their centers." },
  },
  api: [
    { name: "physics.joints", text: { ko: "씬에 두 물체를 연결하는 관절을 작성합니다.", en: "Authors the joint connecting two scene bodies." } },
    { name: "engine.queryUnifiedPhysicsJointStates", text: { ko: "실제 등록된 관절을 읽습니다.", en: "Reads the joint registered in the engine." } },
    { name: "engine.applyUnifiedPhysicsImpulses", text: { ko: "추를 끌 때 물리 스텝에 충격을 전달합니다.", en: "Applies impulses to the weight as you drag it." } },
  ],
};
export const jointsControls = {
  joint: { ko: "관절 종류", en: "Joint Type" },
  distance: { ko: "거리", en: "Distance" }, rope: { ko: "로프", en: "Rope" },
  spring: { ko: "스프링", en: "Spring" }, revolute: { ko: "회전", en: "Revolute" },
  prismatic: { ko: "슬라이더", en: "Prismatic" }, fixed: { ko: "용접", en: "Weld" },
  count: { ko: "관절 수", en: "Joints" }, gap: { ko: "중심 간 거리", en: "Center Distance" },
  offset: { ko: "추 위치", en: "Weight Position" },
};
