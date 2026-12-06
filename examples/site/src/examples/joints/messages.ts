export const jointsCopy = {
  title: { ko: "관절", en: "Joints" },
  summary: {
    ko: "기계 공방에서 진자·두 줄 간판·모터 톱니바퀴·시소·레일 승강기와 평형추로 여러 관절이 몸체를 어떻게 묶는지 비교합니다.",
    en: "In a machine workshop, compare how joints tie bodies together: a pendulum, a sign on two ropes, motor-driven gears, a seesaw, and a rail elevator with a counterweight.",
  },
  observe: [
    {
      ko: "진자의 관절을 바꾸면 같은 추가 회전·거리·로프·스프링·용접에 따라 다르게 매달립니다. 로프는 늘어나지 않고 줄어들 수만 있고, 용접은 기울지도 않습니다.",
      en: "Switch the pendulum's joint and the same weight hangs differently: revolute, distance, rope, spring, or weld. A rope can slacken but never stretch, and a weld does not even tilt.",
    },
    {
      ko: "모터가 큰 톱니를 돌리면 톱니 관절이 작은 톱니를 반대로 1.6배 빠르게 돌립니다. 짐 무게를 바꾸면 도르래로 이어진 승강기가 평형추와 반대로 오르내립니다.",
      en: "The motor turns the big gear, and the gear joint turns the small one the other way 1.6 times as fast. Change the load and the elevator, tied to its counterweight over the pulley, rises or sinks against it.",
    },
    {
      ko: "줄 끊어짐을 켜고 간판을 세게 당기면 반력이 한계를 넘은 줄이 끊어지고 이벤트 탭에 남습니다.",
      en: "Turn on rope snapping and yank the sign: a rope whose reaction force passes its limit snaps, and the Events tab records it.",
    },
  ],
  about: {
    useCase: {
      ko: "진자·사슬·간판·기계 장치·승강기처럼 물체의 움직임을 서로 묶거나 제한할 때",
      en: "Tie or limit how bodies move together: pendulums, chains, hanging signs, machinery, and elevators.",
    },
    steps: [
      { ko: "추, 진자의 볼트, 간판, 시소 판, 승강기, 평형추를 끌어 보세요.", en: "Drag the weight, the pendulum's bolt, the sign, the seesaw plank, the elevator cab, or the counterweight." },
      { ko: "진자 관절을 바꿔 같은 조작을 반복하고, 씬 파일의 pendulum 관절을 비교하세요.", en: "Change the pendulum's joint, repeat the drag, and compare the pendulum joint in the scene file." },
      { ko: "모터 속도와 짐 무게를 바꾸고 상태 막대의 톱니 속도와 승강기 높이를 읽으세요.", en: "Change the motor speed and the load, and read the gear speeds and the elevator height in the status bar." },
    ],
    reading: {
      ko: "관절은 씬 문서의 physics.joints에 이름을 붙여 적고, 두 몸체와 각 몸체 기준의 연결 자리(localFrame)를 가집니다. 평면 회전 관절은 축(X)을 화면 밖(Z)으로 돌려 둡니다. "
        + "승강기는 레일과의 prismatic 관절로 세로로만 움직이고, pulley 관절이 두 갈고리에서 바퀴 옆 고정점까지의 줄 길이 합을 지킵니다. 시소의 회전 관절은 ±0.35 rad로 제한됩니다. "
        + "톱니 속도는 두 톱니의 각속도(rad/s), 승강기 높이는 처음 자리에서 올라간 거리입니다. 모터 속도는 같은 관절에 새 설정을 넣어(updateUnifiedPhysicsJoint) 장치를 멈추지 않고 바꿉니다.",
      en: "Joints are named entries in the scene document's physics.joints, each with two bodies and where it attaches on each (localFrame). Planar hinges turn their axis (X) to point out of the screen (Z). "
        + "The elevator moves only up and down on a prismatic joint with its rail, and the pulley joint keeps the total rope length from both hooks to the fixed points beside the wheel. The seesaw's hinge is limited to ±0.35 rad. "
        + "Gear speeds are the two gears' angular velocities (rad/s), and the elevator height is how far the cab rose from its start. The motor speed goes into the same joint as new settings (updateUnifiedPhysicsJoint), so the machines keep running.",
    },
  },
  api: [
    { name: "physics.joints", text: {
      ko: "씬 문서에 revolute·distance·rope·spring·fixed·gear·prismatic·pulley 관절과 한계·모터·breakForce를 적습니다.",
      en: "Writes revolute, distance, rope, spring, fixed, gear, prismatic, and pulley joints with their limits, motors, and breakForce in the scene document.",
    } },
    { name: "engine.updateUnifiedPhysicsJoint", text: {
      ko: "모터 속도를 바꿀 때 같은 관절에 새 설정을 넣습니다. 관절 정체와 두 몸체는 그대로입니다.",
      en: "Puts new settings into the same joint when the motor speed changes. The joint's identity and its two bodies stay.",
    } },
    { name: "engine.queryUnifiedPhysicsJointStates / drainUnifiedPhysicsJointEvents", text: {
      ko: "살아 있는 관절을 세고, 끊어진 관절의 이유와 마지막 반력을 이벤트로 받습니다.",
      en: "Counts the live joints, and receives each broken joint's reason and last reaction force as events.",
    } },
    { name: "engine.applyUnifiedPhysicsImpulses / setUnifiedPhysicsKinematicTargets", text: {
      ko: "끄는 몸체는 충격으로 포인터 쪽으로 당기고, 진자의 볼트는 위치 기반 키네마틱 몸체라 포인터 자리로 옮깁니다.",
      en: "Pulls a dragged body toward the pointer with impulses, and moves the pendulum's bolt, a position-kinematic body, to the pointer.",
    } },
  ],
};

export const jointsControls = {
  pendulum: { ko: "진자 관절", en: "Pendulum Joint" },
  kinds: {
    revolute: { ko: "회전", en: "Revolute" },
    distance: { ko: "거리", en: "Distance" },
    rope: { ko: "로프", en: "Rope" },
    spring: { ko: "스프링", en: "Spring" },
    fixed: { ko: "용접", en: "Weld" },
  },
  motor: { ko: "모터 속도", en: "Motor Speed" },
  load: { ko: "짐 무게", en: "Load" },
  snap: { ko: "줄 끊어짐", en: "Ropes Snap" },
  hint: { ko: "추·볼트·간판·시소·승강기·평형추를 끌어 보세요.", en: "Drag the weight, bolt, sign, seesaw, cab, or counterweight." },
  count: { ko: "살아 있는 관절", en: "Live Joints" },
  gap: { ko: "진자 거리", en: "Pendulum Length" },
  gears: { ko: "톱니 속도", en: "Gear Speeds" },
  lift: { ko: "승강기 높이", en: "Elevator Height" },
  events: {
    snap: { ko: "줄 끊어짐", en: "Rope snapped" },
  },
};
