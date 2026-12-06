export const particlesCopy = {
  title: { ko: "파티클", en: "Particles" },
  summary: {
    ko: "밤 축제 광장에서 모닥불·굴뚝 연기·분수·눈과 꽃잎을 반복 방출기로 피우고, 밤하늘을 눌러 불꽃놀이를 쏘아 올립니다.",
    en: "In a festival plaza at night, looping emitters keep a campfire, chimney smoke, a fountain, and snow or petals going, and a press on the night sky sends up a firework.",
  },
  observe: [
    {
      ko: "입자는 모두 사방으로 흩어져 나옵니다. 불꽃은 위로 끌어올리는 가속, 물보라는 아래로 당기는 가속, 연기는 커지며 흐려지는 크기·색 변화가 모양을 만듭니다.",
      en: "Every particle starts out in a random direction. Flames get their shape from an upward acceleration, the spray from a downward one, and smoke from growing and fading over its life.",
    },
    {
      ko: "바람을 바꾸면 모든 효과의 가로 가속이 함께 바뀌어, 이미 날고 있는 입자까지 같은 쪽으로 흘러갑니다. 엔진의 입자 상한에 닿으면 새 입자는 더 생기지 않습니다.",
      en: "Change the wind and every effect's sideways acceleration changes together, so even particles already in flight drift the same way. At the engine's particle limit, no new particles appear.",
    },
  ],
  about: {
    useCase: {
      ko: "불, 연기, 물보라, 날씨, 폭발처럼 많은 작은 그림을 움직일 때",
      en: "Animate many small sprites: fire, smoke, spray, weather, and explosions.",
    },
    steps: [
      { ko: "밤하늘을 누르면 로켓이 올라가 그 높이에서 터집니다. 여러 번 눌러 보세요.", en: "Press the night sky: a rocket rises and bursts at that height. Try several." },
      { ko: "모닥불 세기와 바람을 바꾸고, 날씨를 눈이나 꽃잎으로 바꾸세요.", en: "Change the campfire's strength and the wind, and set the weather to snow or petals." },
      { ko: "상태 막대의 현재 입자와 상한을 비교하세요. 모닥불을 가장 세게 하고 불꽃놀이를 여러 번 쏘면 상한에 닿습니다.", en: "Compare live particles with the limit in the status bar. The strongest campfire and several fireworks reach it." },
    ],
    reading: {
      ko: "효과마다 입자 프리셋(수명, 속도 범위, 크기와 색의 처음·끝, 가속, 감쇠)이 있고, particles.png의 한 칸을 색으로 물들여 씁니다. "
        + "모닥불·연기·분수·날씨는 일정 간격으로 방출하는 반복 방출기이고, 눈과 꽃잎은 위쪽 가장자리의 여러 자리에서 나옵니다. "
        + "불꽃놀이는 정지 상태에서 위로 가속하는 로켓 입자 하나와, 같은 경로를 따라 움직이며 거리마다 불씨를 남기는 꼬리 방출기, 목표 높이에서 터지는 별과 고리로 만듭니다. "
        + "설정을 바꾸면 같은 번호의 프리셋을 새 값으로 덮어써, 방출기와 이미 날고 있는 입자는 그대로 이어집니다. 누적 방출은 모든 방출기와 불꽃놀이가 실제로 만든 입자 수입니다.",
      en: "Each effect has a particle preset (lifetime, speed range, start and end size and color, acceleration, damping) and tints one cell of particles.png. "
        + "The campfire, smoke, fountain, and weather are looping emitters that fire at a fixed interval; snow and petals come from changing spots along the top edge. "
        + "A firework is one rocket particle accelerating up from rest, a trail emitter that follows the same path and drops embers every few units, and stars and a ring that burst at the target height. "
        + "Changing a setting overwrites the preset with the same number, so the emitters and particles already in flight carry on. Total emitted counts the particles every emitter and firework actually made.",
    },
  },
  api: [
    { name: "ParticleVfxEmitter", text: {
      ko: "반복(loop) 방출기는 간격마다, 꼬리(trail) 방출기는 움직인 거리마다 프리셋 입자를 방출합니다.",
      en: "A loop emitter spawns its preset's particles at an interval, and a trail emitter every so many units it moves.",
    } },
    { name: "engine.setParticlePreset / spawnParticleBurst", text: {
      ko: "프리셋을 번호에 등록하거나 덮어쓰고, 그 자리에 한 묶음을 방출합니다. 불꽃놀이는 터질 때마다 색을 바꿔 등록합니다.",
      en: "Registers or overwrites a numbered preset and spawns one burst at a spot. The fireworks re-register their color for every burst.",
    } },
    { name: "engine.particleCount / particleCapacity", text: {
      ko: "살아 있는 입자 수와 엔진이 한 번에 둘 수 있는 입자 상한을 읽습니다.",
      en: "Reads how many particles are alive and how many the engine can hold at once.",
    } },
    { name: "engine.clearParticles", text: { ko: "초기화할 때 남은 입자를 지웁니다.", en: "Clears the remaining particles on reset." } },
  ],
};

export const particlesControls = {
  campfire: { ko: "모닥불 세기", en: "Campfire" },
  wind: { ko: "바람", en: "Wind" },
  weather: { ko: "날씨", en: "Weather" },
  weathers: {
    clear: { ko: "맑음", en: "Clear" },
    snow: { ko: "눈", en: "Snow" },
    petals: { ko: "꽃잎", en: "Petals" },
  },
  fountain: { ko: "분수", en: "Fountain" },
  alive: { ko: "현재 입자", en: "Live Particles" },
  issued: { ko: "누적 방출", en: "Total Emitted" },
  fireworks: { ko: "불꽃놀이", en: "Fireworks" },
  hint: { ko: "밤하늘을 누르면 그 높이에서 불꽃놀이가 터집니다. 화면에 초점을 두고 Enter를 눌러도 됩니다.", en: "Press the night sky for a firework that bursts at that height, or focus the view and press Enter." },
};
