export const buoyancyCopy = {
  title: { ko: "바람과 부력", en: "Wind and Buoyancy" },
  summary: {
    ko: "항구 물막이에서 나무통·상자·통나무·얼음·돌공이 밀도에 따라 뜨거나 가라앉고, 선풍기 바람에 밀립니다. 부력과 바람은 예제가 매 프레임 계산해 지속 힘으로 넣습니다.",
    en: "In a harbor basin, a barrel, a crate, a log, an ice block, and a stone ball float or sink by density, and a fan blows them across. The example works out buoyancy and wind every frame and gives them to the engine as continuous forces.",
  },
  observe: [
    {
      ko: "뜬 물체는 자기 밀도를 물 밀도로 나눈 만큼 잠깁니다. 상자(0.6)는 60%, 얼음(0.92)은 92%가 물 아래에 있고, 돌공(2.5)은 바닥에 가라앉습니다.",
      en: "A floating thing sinks until the share under water equals its density divided by the water's: 60% of the crate (0.6) and 92% of the ice (0.92), while the stone ball (2.5) goes to the bottom.",
    },
    {
      ko: "파란 화살표는 잠긴 부분의 가운데에 거는 부력, 주황 화살표는 무게입니다. 떠 있으면 두 화살표 길이가 같고, 가라앉는 물체는 부력 화살표가 짧습니다.",
      en: "The blue arrow is buoyancy, pushed at the middle of the part under water; the orange one is weight. On a floating thing they are the same length; on a sinking one the blue arrow falls short.",
    },
    {
      ko: "선풍기를 켜면 물 위로 나온 부분만 바람을 받습니다. 많이 드러난 나무통이 가장 빨리, 거의 잠긴 얼음은 가장 느리게 밀립니다.",
      en: "Turn on a fan and only the parts above water catch the wind. The barrel, mostly out of the water, drifts fastest; the ice, nearly all under, barely moves.",
    },
  ],
  about: {
    useCase: {
      ko: "엔진에 없는 힘(부력, 바람, 자석, 끌어당기는 광선)을 게임 코드에서 계산해 물체에 계속 걸 때",
      en: "Keep a force on bodies that the engine does not have, such as buoyancy, wind, magnets, or a tractor beam, computed in game code.",
    },
    steps: [
      { ko: "물 밀도를 0.5나 3.0으로 바꾸고 무엇이 뜨고 가라앉는지 보세요. 상태 막대에서 뜬 것과 잠긴 것의 수를 읽으세요.", en: "Set the water density to 0.5 or 3.0 and watch what floats and what sinks. Read the floating and under-water counts in the status bar." },
      { ko: "바람에서 선풍기 하나를 고르고 세기를 올리세요. 물체마다 밀리는 빠르기가 다릅니다.", en: "Pick a fan under Wind and raise the speed. Each thing drifts at its own pace." },
      { ko: "물체를 고르고 물 위를 누르면 그 자리에 떨어뜨립니다. 물체를 끌어 물속으로 밀어 넣었다가 놓아 보세요.", en: "Pick a thing and tap above the water to drop it there. Drag a thing under the water and let go." },
    ],
    reading: {
      ko: "엔진이 하는 일: 중력과 충돌을 풀고, addUnifiedPhysicsForces로 받은 힘과 회전력을 지울 때까지 고정 시간 단계(1/60초)마다 적용합니다. 힘은 한 단계만 쓰고 사라지지 않습니다. "
        + "한 프레임에 단계가 두 번 돌면 두 번 모두 같은 힘을 받고, 다시 더하면 쌓이므로 예제는 매 프레임 clearUnifiedPhysicsForces로 지운 뒤 새 값을 넣습니다. 엔진에는 부력 기능이 없습니다. "
        + "예제가 하는 일: 매 프레임 물체의 자세를 읽고 모양을 수면(y 208)에서 잘라 물 아래 넓이와 그 가운데를 구합니다. 부력은 물 밀도 × 잠긴 부피 × 중력이고, 그 가운데에 걸어 기운 물체를 바로 세웁니다. "
        + "물속 부분에는 속도를 거스르는 물 저항을, 선풍기 앞 구역에서 물 위로 나온 부분에는 (바람 속도 − 물체 속도)에 비례하는 바람 힘을 더합니다. "
        + "씬 파일의 밀도는 물을 0.001로 둔 값(상자 0.0006)이고 화면에는 물을 1로 보입니다. 잠긴 비율은 고른 물체의 부피 중 물 아래에 있는 몫입니다.",
      en: "What the engine does: it solves gravity and collisions, and applies the forces and torques given through addUnifiedPhysicsForces on every fixed step (1/60 s) until they are cleared. A force is not used up after one step. "
        + "When a frame runs two steps both get the same force, and adding again would stack them, so each frame the example clears them with clearUnifiedPhysicsForces and adds new values. The engine has no buoyancy feature. "
        + "What the example does: each frame it reads every body's pose and cuts its shape at the water surface (y 208) to find the area under water and its middle. Buoyancy is water density × submerged volume × gravity, pushed at that middle, so a tilted thing rights itself. "
        + "It adds water drag against the motion of the part under water, and, in the zone in front of a fan, a wind force on the part above water in proportion to (wind speed − body speed). "
        + "Densities in the scene file put water at 0.001 (the crate is 0.0006); the page shows water as 1. The submerged share is how much of the picked thing's volume is under water.",
    },
  },
  api: [
    { name: "engine.addUnifiedPhysicsForces", text: {
      ko: "물체마다 힘 XYZ와 회전력 XYZ 6개를 넘겨 부력·물 저항·바람·끄는 힘을 겁니다. 지울 때까지 매 물리 단계에 적용됩니다.",
      en: "Passes six numbers per body, force XYZ and torque XYZ, for buoyancy, water drag, wind, and the pull while dragging. They apply on every physics step until cleared.",
    } },
    { name: "engine.clearUnifiedPhysicsForces", text: {
      ko: "지난 프레임에 넣은 힘을 지웁니다. 물체의 속도는 그대로 남습니다.",
      en: "Clears the forces added last frame. The bodies keep their velocity.",
    } },
    { name: "engine.queryUnifiedPhysicsBodyStates", text: {
      ko: "매 프레임 다섯 물체의 위치·회전·속도를 읽어 물에 잠긴 부분과 바람 받는 부분을 계산합니다.",
      en: "Reads the five bodies' position, rotation, and velocity every frame to work out the parts under water and in the wind.",
    } },
    { name: "body.collider.density", text: {
      ko: "물체의 밀도입니다. 엔진은 밀도와 부피로 질량을 정하고, 예제는 같은 값으로 무게와 잠긴 비율을 비교합니다.",
      en: "Each thing's density. The engine sets the mass from density and volume; the example compares weight and submerged share with the same values.",
    } },
    { name: "engine.setUnifiedPhysicsPoses / setUnifiedPhysicsVelocities", text: {
      ko: "고른 물체를 누른 자리 위로 옮기고 멈춘 채로 떨어뜨립니다.",
      en: "Moves the picked thing above the tapped spot and drops it from rest.",
    } },
  ],
};

export const buoyancyControls = {
  density: { ko: "물 밀도", en: "Water Density" },
  wind: { ko: "바람", en: "Wind" },
  fans: {
    off: { ko: "끔", en: "Off" },
    left: { ko: "왼쪽 →", en: "Left →" },
    right: { ko: "← 오른쪽", en: "← Right" },
  },
  speed: { ko: "바람 세기", en: "Wind Speed" },
  pick: { ko: "고른 물체", en: "Object" },
  things: {
    barrel: { ko: "나무통", en: "Barrel" },
    crate: { ko: "상자", en: "Crate" },
    log: { ko: "통나무", en: "Log" },
    ice: { ko: "얼음", en: "Ice" },
    stone: { ko: "돌공", en: "Stone Ball" },
  },
  hint: {
    ko: "물 위를 누르면 고른 물체를 그 자리에 떨어뜨리고, 물체는 끌어 옮깁니다. Enter·Space는 가운데에 떨어뜨립니다.",
    en: "Tap above the water to drop the picked thing there, and drag things to move them. Enter or Space drops it in the middle.",
  },
  floating: { ko: "뜬 것", en: "Floating" },
  under: { ko: "잠긴 것", en: "Under Water" },
  out: { ko: "물 밖", en: "Out of Water" },
  buoyancy: { ko: "부력 합", en: "Total Buoyancy" },
  share: (thing: { ko: string; en: string }) => ({ ko: `${thing.ko} 잠김`, en: `${thing.en} Submerged` }),
  windOff: { ko: "끔", en: "Off" },
  arrows: { ko: "힘 화살표", en: "Force Arrows" },
  streaks: { ko: "바람 줄기", en: "Wind Streaks" },
  events: {
    drop: { ko: "떨어뜨림", en: "Dropped" },
    float: { ko: "뜸", en: "Floating" },
    under: { ko: "잠김", en: "Under water" },
    out: { ko: "물 밖", en: "Out of water" },
  },
};
