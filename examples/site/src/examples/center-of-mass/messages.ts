export const centerOfMassCopy = {
  title: { ko: "무게중심", en: "Center of Mass" },
  summary: {
    ko: "장난감 공방에서 오뚝이와 비탈 위 짐수레의 무게중심을 옮겨 봅니다. 낮은 중심은 다시 일어서고, 높거나 비탈 아래로 치우친 중심은 넘어집니다.",
    en: "In a toy workshop, move the center of mass of a roly-poly toy and of a loaded cart on a ramp. A low center stands back up; a high one, or one shifted downhill, tips over.",
  },
  observe: [
    {
      ko: "오뚝이는 중심 높이가 둥근 배의 반지름(26)보다 낮으면 밀어도 다시 일어섭니다. 그보다 높으면 수직선이 빨갛게 바뀌고, 살짝만 밀어도 넘어져 일어서지 못합니다.",
      en: "While the toy's center is lower than its round belly's radius (26), it stands back up after a push. Raise it above that and the plumb line turns red: a small push lays it down for good.",
    },
    {
      ko: "수레는 무게중심에서 내린 수직선이 아래쪽 바퀴 밖으로 나가면 넘어지고, 그때 수직선이 빨갛게 바뀝니다. 중심이 높을수록 조금만 비탈 아래로 옮겨도 넘어집니다.",
      en: "The cart tips once the plumb line from its center falls outside its downhill wheel, and the line turns red. The higher the center, the smaller the shift downhill that tips it.",
    },
    {
      ko: "질량을 바꾸면 같은 밀기에 가벼운 물체가 더 크게 흔들리고, 아주 가벼운 수레는 밀기만으로 넘어갑니다. 가만히 두었을 때 서는지 넘어지는지는 질량이 아니라 중심의 자리가 정합니다.",
      en: "Change the mass and the same push rocks a lighter thing further; a very light cart tips from the push alone. Left alone, whether a thing stands or tips depends on where its center is, not on its mass.",
    },
  ],
  about: {
    useCase: {
      ko: "차량·배·캐릭터·쌓인 짐처럼 무게가 모양의 가운데에서 벗어난 물체가 버티거나 넘어지게 할 때",
      en: "Make things whose weight sits away from the middle of their shape, such as vehicles, boats, characters, or stacked loads, hold steady or tip over.",
    },
    steps: [
      { ko: "오뚝이를 끌어 눕혔다 놓거나 밀기를 눌러 일어서는 것을 보세요. 중심 높이를 30 이상으로 올리고 다시 밀어 보세요.", en: "Drag the toy over and let go, or press Push, and watch it stand up. Raise the center height to 30 or more and push again." },
      { ko: "고른 물체를 수레로 바꾸고 중심 좌우를 오른쪽(비탈 아래)으로 옮기세요. 수직선이 바퀴 밖으로 나가는 순간 넘어집니다. 제자리를 누르면 지금 중심 그대로 다시 세웁니다.", en: "Switch the object to the cart and move the center right, downhill. It tips the moment the plumb line leaves its wheels. Put Back stands it up again with the center as it is now." },
      { ko: "질량을 바꿔 같은 밀기에 얼마나 흔들리는지 비교하고, 상태 막대와 이벤트 탭에서 넘어짐과 일어섬을 읽으세요.", en: "Change the mass and compare how far the same push rocks it, and read tipping over and standing up in the status bar and the Events tab." },
    ],
    reading: {
      ko: "엔진이 하는 일: setUnifiedPhysicsMassProperties로 받은 질량, 관성 모멘트(돌리기 어려운 정도), 무게중심, 관성 축 회전을 몸체에 넣고 중력을 그 무게중심에 걸어 회전과 접촉을 풉니다. "
        + "이 값은 충돌체 밀도로 정해지는 질량에 더해지므로, 예제는 오뚝이와 수레 충돌체의 density를 0으로 두어 넣은 값이 곧 전체 질량이 되게 합니다. 바꾼 값은 씬을 다시 만들지 않고 실행 중인 몸체에 바로 적용되고, 잠든 몸체도 깨웁니다. "
        + "예제가 하는 일: 조작값을 몸체 기준 좌표의 무게중심으로 바꿔 넘기고(아래가 +y, 오뚝이는 배의 가운데, 수레는 상자 가운데가 원점), 관성 모멘트를 질량에 맞춰 함께 바꿉니다. 오뚝이의 충돌체는 배와 머리, 두 구를 묶은 compound입니다. "
        + "씬 문서의 몸체에는 질량 속성을 적는 칸이 없어서 그 값을 variables에 적어 둡니다. 기울기는 처음 자세에서 돈 각도이고, 50°를 넘은 채 0.5초가 지나면 넘어짐, 다시 40° 안에서 0.5초가 지나면 일어섬으로 셉니다. "
        + "Data Scene의 shape 몸체는 이 API로 바꿀 수 있지만, 옛 body 형식(type: \"dynamic\")으로 만든 몸체는 원본 component가 설정을 가지므로 BodyOwnershipConflict로 거절됩니다.",
      en: "What the engine does: setUnifiedPhysicsMassProperties gives a body its mass, moment of inertia (how hard it is to turn), center of mass, and inertia axis rotation; the engine pulls gravity at that center and solves rotation and contacts from it. "
        + "The values are added to the mass that collider density gives, so this example sets the density of the toy's and the cart's colliders to 0, and the values it passes are the whole mass. A change applies to the running body at once, with no scene rebuild, and wakes a sleeping body. "
        + "What the example does: it turns the controls into a center in body coordinates (+y points down; the origin is the middle of the toy's belly and of the cart's box) and scales the inertia with the mass. The toy's collider is a compound of two spheres, belly and head. "
        + "The scene document's bodies have no place for mass properties, so the example writes them under variables. Tilt is the turn from the starting pose; past 50° for half a second counts as tipped, and back within 40° for half a second as standing again. "
        + "Data Scene shape bodies accept this API; a body made with the older body form (type: \"dynamic\") is refused with BodyOwnershipConflict, because its component holds the settings.",
    },
  },
  api: [
    { name: "engine.setUnifiedPhysicsMassProperties", text: {
      ko: "질량, 관성 모멘트 XYZ, 무게중심 XYZ, 관성 축 회전 XYZW를 넣습니다. 조작할 때마다 실행 중인 몸체에 바로 적용합니다.",
      en: "Sets mass, principal inertia XYZ, center of mass XYZ, and inertia rotation XYZW. Every control change goes straight to the running body.",
    } },
    { name: "body.collider.density", text: {
      ko: "0으로 두어 충돌체가 질량을 보태지 않게 합니다. 그래서 넣은 질량이 전체 질량입니다.",
      en: "Set to 0 so the colliders add no mass, which makes the given mass the total.",
    } },
    { name: "engine.applyUnifiedPhysicsImpulses", text: {
      ko: "밀기: 고른 물체의 윗부분을 오른쪽으로 한 번 칩니다. 그 자리를 친 만큼의 회전 충격도 함께 줍니다.",
      en: "Push: strikes the top of the picked thing once to the right, with the angular impulse that a hit there gives.",
    } },
    { name: "engine.setUnifiedPhysicsPoses / setUnifiedPhysicsVelocities", text: {
      ko: "제자리: 고른 물체를 처음 자세로 옮기고 멈춰 세웁니다. 질량 속성은 그대로 둡니다.",
      en: "Put Back: moves the picked thing to its starting pose and stops it. Its mass properties stay as they are.",
    } },
    { name: "engine.addUnifiedPhysicsForces", text: {
      ko: "끄는 동안 잡은 자리를 포인터 쪽으로 당기는 힘과 회전력을 겁니다.",
      en: "While dragging, pulls the grabbed spot toward the pointer with a force and a torque.",
    } },
    { name: "engine.queryUnifiedPhysicsBodyStates", text: {
      ko: "매 프레임 위치와 회전을 읽어 무게중심 표시, 수직선, 기울기를 정합니다.",
      en: "Reads position and rotation every frame for the center marks, the plumb lines, and the tilt.",
    } },
  ],
};

export const centerOfMassControls = {
  pick: { ko: "고른 물체", en: "Object" },
  things: {
    toy: { ko: "오뚝이", en: "Roly-poly" },
    cart: { ko: "수레", en: "Cart" },
  },
  height: { ko: "중심 높이", en: "Center Height" },
  offset: { ko: "중심 좌우", en: "Center Offset" },
  mass: { ko: "질량", en: "Mass" },
  action: { ko: "동작", en: "Action" },
  push: { ko: "밀기", en: "Push" },
  back: { ko: "제자리", en: "Put Back" },
  hint: {
    ko: "물체를 끌어 기울여 보세요. 밀기나 Enter·Space는 고른 물체의 윗부분을 오른쪽으로 치고, 제자리는 고른 물체를 처음 자리에 다시 세웁니다.",
    en: "Drag things to tilt them. Push, or Enter and Space, strikes the top of the picked thing to the right; Put Back stands it where it started.",
  },
  object: { ko: "물체", en: "Object" },
  center: { ko: "무게중심", en: "Center" },
  tilt: { ko: "기울기", en: "Tilt" },
  state: { ko: "상태", en: "State" },
  upright: { ko: "서 있음", en: "Upright" },
  tipped: { ko: "넘어짐", en: "Tipped" },
  marks: { ko: "무게중심 표시", en: "Center Marks" },
  plumb: { ko: "수직선", en: "Plumb Lines" },
  events: {
    push: { ko: "밀기", en: "Pushed" },
    back: { ko: "제자리", en: "Put back" },
    tipped: { ko: "넘어짐", en: "Tipped over" },
    stood: { ko: "일어섬", en: "Stood up" },
  },
};
