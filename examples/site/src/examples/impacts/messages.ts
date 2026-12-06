export const impactsCopy = {
  title: { ko: "충돌 충격과 효과", en: "Impact Effects" },
  summary: {
    ko: "하역장 창고에 나무·쇠·유리 상자를 떨어뜨리거나 던지면, 세게 부딪힐 때만 엔진이 재질에 맞는 소리와 파편을 냅니다.",
    en: "Drop or throw wooden, steel, and glass crates in a loading-dock storeroom: only hard hits make the engine play each material's sound and debris.",
  },
  observe: [
    {
      ko: "고리 옆 숫자는 그 충돌에서 가장 센 접점의 충격량입니다. 문턱값을 넘으면 재질 색 고리와 함께 소리와 파편이 나고, 못 넘으면 회색 고리만 남습니다.",
      en: "The number by each ring is the strongest contact point's impulse in that hit. Above the threshold the ring takes the material's color and the sound and debris play; below it the ring stays gray.",
    },
    {
      ko: "상자가 튀어 같은 바닥에 다시 부딪혀도 쿨다운 동안은 효과가 되풀이되지 않습니다. 이런 충돌은 점선 고리로 보이고 '쿨다운에 건너뜀'에 셉니다.",
      en: "When a crate bounces and hits the same floor again, the effect does not repeat during the cooldown. Those hits show as dashed rings and count under Cooldown Skips.",
    },
    {
      ko: "쇠 상자는 무거워 같은 높이에서도 충격량이 큽니다. 재질이 다른 두 상자가 부딪히면 유리 → 쇠 → 나무 순서로 먼저 맞는 효과 하나만 납니다.",
      en: "Steel crates are heavy, so they hit harder from the same height. When two materials meet, only the first match in the order glass → steel → wood plays.",
    },
  ],
  about: {
    useCase: {
      ko: "물체가 세게 부딪힐 때만 효과음과 파편을 내고, 구르거나 쌓여 있는 동안에는 조용하게 할 때",
      en: "Play hit sounds and debris only for hard impacts, and keep rolling or stacked objects quiet.",
    },
    steps: [
      { ko: "재질을 고르고 화면을 누르면 그 자리에 상자가 떨어집니다. 끌었다 놓으면 끈 방향으로 던집니다.", en: "Pick a material and press the view to drop a crate there. Drag and release to throw it that way." },
      { ko: "천장 가까이에서 떨어뜨린 상자와 바닥 가까이 내려놓은 상자의 충격량 숫자를 비교하세요.", en: "Compare the impulse numbers of a crate dropped from near the ceiling and one set down just above the floor." },
      { ko: "문턱 충격량을 올리고 내리며 어느 충돌까지 효과가 나는지 보세요.", en: "Raise and lower the minimum impulse to see which hits still play an effect." },
      { ko: "쿨다운을 0으로 두고 쇠 상자를 떨어뜨려, 튈 때마다 효과가 다시 나는지 비교하세요.", en: "Set the cooldown to 0 and drop a steel crate to see the effect repeat on every bounce." },
    ],
    reading: {
      ko: "엔진은 물리 틱마다 접점의 충격량(법선 방향)을 재고, 다가오던 속도가 1보다 크고 충격량이 문턱값(minImpulse) 이상인 접점에서만 효과를 냅니다. "
        + "재질은 충돌 분류(category) 비트로 나눕니다. 나무 1, 쇠 2, 유리 4이고 바닥·벽·선반은 8입니다. 엔진은 두 물체의 분류를 합쳐 프로필 목록에서 처음 맞는 하나를 씁니다. "
        + "효과를 낸 두 물체는 쿨다운 동안 다시 효과를 내지 않습니다. 효과를 낼지와 파편 입자는 Rust 엔진이 정하고, 소리는 브라우저가 재생합니다. "
        + "고리와 숫자는 예제가 queryPhysicsContactImpacts로 읽어 그립니다. 충격량이 60보다 작은 접점은 상자가 자리 잡는 것이라 그리지도 세지도 않습니다. 효과 재생과 쿨다운 중 쌍은 physicsImpactFeedbackStats의 엔진 값이고, 두 건너뜀 수는 예제가 같은 규칙으로 센 값입니다. "
        + "최근 최대 충격량은 마지막으로 상자를 놓은 뒤 가장 센 값입니다. 매 틱의 충격을 빠짐없이 읽도록 이 예제는 한 프레임에 물리 틱을 하나만 돌립니다.",
      en: "Each physics tick the engine measures the impulse at every contact point (along the normal) and plays an effect only where the approach speed is above 1 and the impulse is at least the threshold (minImpulse). "
        + "Materials are collision category bits: wood 1, steel 2, glass 4, and the floor, walls, and shelf 8. The engine combines the two bodies' categories and uses the first profile in the list that matches. "
        + "A pair of bodies that just played an effect stays quiet for the cooldown. The Rust engine decides when an effect plays and spawns the debris particles; the browser plays the sound. "
        + "The example reads queryPhysicsContactImpacts to draw the rings and numbers; contacts under 60 are crates settling, so they are neither drawn nor counted. Effects and Pairs Cooling are engine values from physicsImpactFeedbackStats; the two skip counts are the example's count by the same rules. "
        + "Last Peak is the strongest hit since a crate was last released. To read every tick's impacts, this example runs at most one physics tick per frame.",
    },
  },
  api: [
    { name: "engine.configurePhysicsImpactFeedback", text: {
      ko: "재질(분류 비트)마다 문턱 충격량, 쿨다운, 소리, 입자 프리셋, 음량을 정합니다. 문턱값·쿨다운·소리를 바꿀 때마다 다시 부릅니다.",
      en: "Sets the minimum impulse, cooldown, sound, particle preset, and volume for each material (category bits). Called again whenever the threshold, cooldown, or sound changes.",
    } },
    { name: "engine.physicsImpactFeedbackStats", text: {
      ko: "이번 프레임에 낸 효과 수(emitted), 한도를 넘어 버린 수(dropped), 쿨다운 중인 쌍 수(activeCooldowns)를 읽습니다.",
      en: "Reads this frame's effect count (emitted), effects lost to the per-frame limit (dropped), and the pairs in cooldown (activeCooldowns).",
    } },
    { name: "engine.configurePhysicsContactImpacts / queryPhysicsContactImpacts", text: {
      ko: "다가오던 속도가 1보다 큰 접점의 위치·법선·충격량을 읽어 고리와 숫자를 그립니다. 엔진이 효과를 고를 때와 같은 기준입니다.",
      en: "Reads the point, normal, and impulse of each contact closing faster than 1, the same rule the engine uses for effects, to draw the rings and numbers.",
    } },
    { name: "engine.setParticlePreset", text: {
      ko: "나무 조각, 불꽃, 유리 조각 입자를 등록합니다. 프로필보다 먼저 등록해야 합니다.",
      en: "Registers the wood splinter, spark, and glass shard particles. They must exist before the profiles that use them.",
    } },
    { name: "assetHost.unlockAudio / loadAssets({ sounds })", text: {
      ko: "처음 누를 때 오디오를 깨우고 소리 셋을 불러, 그 번호(soundId)를 프로필에 넣습니다.",
      en: "On the first press, wakes the audio and loads the three sounds, then puts their numbers (soundId) in the profiles.",
    } },
    { name: "dataScene.variables.set", text: {
      ko: "문턱값·쿨다운·소리 설정을 씬 변수로 바꿉니다. 예제는 이 값으로 프로필을 만듭니다.",
      en: "Stores the threshold, cooldown, and sound settings as scene variables; the example builds the profiles from them.",
    } },
    { name: "engine.setUnifiedPhysicsPoses / setUnifiedPhysicsVelocities", text: {
      ko: "화면 밖에서 잠든 상자를 누른 자리로 옮기고, 던질 때는 속도를 줍니다.",
      en: "Moves a crate sleeping outside the view to the pressed spot, and gives it a velocity when thrown.",
    } },
  ],
};

export const impactsControls = {
  material: { ko: "상자 재질", en: "Crate" },
  materials: {
    wood: { ko: "나무", en: "Wood" },
    metal: { ko: "쇠", en: "Steel" },
    glass: { ko: "유리", en: "Glass" },
  },
  threshold: { ko: "문턱 충격량", en: "Min Impulse" },
  cooldown: { ko: "쿨다운", en: "Cooldown" },
  sound: { ko: "소리", en: "Sound" },
  hint: {
    ko: "누른 곳에 상자가 떨어지고, 끌었다 놓으면 던집니다. 화면에서 Enter를 누르면 가운데 위에서 떨어뜨립니다. 소리는 처음 누를 때 켜집니다.",
    en: "Press to drop a crate there; drag and release to throw it. With the view focused, Enter drops one from the top middle. Sound starts on your first press.",
  },
  played: { ko: "효과 재생", en: "Effects" },
  soft: { ko: "약해서 건너뜀", en: "Too Soft" },
  cooling: { ko: "쿨다운에 건너뜀", en: "Cooldown Skips" },
  active: { ko: "쿨다운 중 쌍", en: "Pairs Cooling" },
  peak: { ko: "최근 최대 충격량", en: "Last Peak" },
  crates: { ko: "상자", en: "Crates" },
  marks: { ko: "충격 표시", en: "Hit Marks" },
  events: {
    wood: { ko: "나무 효과", en: "Wood effect" },
    metal: { ko: "쇠 효과", en: "Steel effect" },
    glass: { ko: "유리 효과", en: "Glass effect" },
  },
};
