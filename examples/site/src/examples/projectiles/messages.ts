export const projectilesCopy = {
  title: { ko: "사격과 발사체", en: "Firing and Projectiles" },
  summary: {
    ko: "실내 포탑 시험장에서 포인터로 조준해 쏩니다. 벽 반응마다 탄이 달라서, 첫 벽에서 멈추거나, 모든 벽을 지나가거나, 벽마다 튕기며 시험장을 돕니다.",
    en: "Aim with the pointer and fire in an indoor turret range. Each wall response has its own shot: it stops at the first wall, passes through every wall, or bounces around the range.",
  },
  observe: [
    {
      ko: "일반 탄은 가운데 시험 벽이나 바깥 벽에 처음 닿는 자리에서 사라지고 그 면에 불꽃이 튑니다. 관통 탄은 벽 명중이 늘지 않고 시험장 밖으로 나갑니다.",
      en: "An ordinary shot vanishes where it first meets the middle panel or an outer wall, with a spark on that face. A lance adds no wall hits and leaves the range.",
    },
    {
      ko: "반사 탄을 비스듬히 쏘면 벽마다 튕기며 반사 수가 늘고, 수명이 다하면 사라집니다. 탄 속도를 올리면 같은 시간에 더 많이 튕깁니다.",
      en: "Fire an orb at an angle and it bounces off wall after wall, raising the bounce count until its lifetime ends. A faster shot bounces more in the same time.",
    },
  ],
  about: {
    useCase: { ko: "무기마다 탄이 지형에 닿았을 때의 반응(소멸·관통·반사)을 정할 때", en: "Choosing how each weapon's shots respond to terrain: stop, pass through, or bounce." },
    steps: [
      { ko: "실행 화면을 눌러 그 자리로 쏩니다. 한 발 발사나 Space는 마지막으로 조준한 자리로 쏩니다.", en: "Tap the view to fire at that spot. Fire One or Space fires at the last aimed spot." },
      { ko: "벽 반응을 바꾸고 같은 자리로 다시 쏩니다.", en: "Change the wall response and fire at the same spot again." },
      { ko: "반사로 비스듬히 쏘고 탄 속도를 바꿔 반사 수를 비교합니다.", en: "Fire an orb at an angle and change the shot speed to compare bounces." },
    ],
    reading: {
      ko: "무기 프로필(weapon·projectile)이 속도·피해·수명과 벽 반응을 정하고, 엔진의 슈터 장면이 탄을 움직입니다. "
        + "화면 내 탄과 탄 X는 엔진이 그린 렌더 명령에서, 벽 명중과 반사는 타일 명중 이벤트에서 읽습니다. 이벤트에는 맞은 타일과 탄이 그 타일로 들어간 방향(바깥을 향한 면의 법선과 반대)이 들어 있지만 맞은 지점은 없고, 멈춘 탄은 이미 사라졌습니다. 그래서 예제가 직전 두 프레임에 그려진 탄 자리로 탄의 직선을 구해 맞은 면까지 이어, 그 지점에 불꽃을 그립니다. 관통 탄은 벽을 지나므로 이벤트를 남기지 않습니다.",
      en: "A weapon profile (weapon and projectile) sets speed, damage, lifetime, and the wall response, and the engine's shooter scene moves the shots. "
        + "Shots in view and shot X come from the engine's render commands; wall hits and bounces come from tile-impact events, which name the tile and the direction the shot went into it (the opposite of the face's outward normal) but not the point, and a stopped shot is already gone. So the example takes the shot's line from where it was drawn in the last two frames, runs it on to the face, and puts the spark there. A lance passes walls and leaves no events.",
    },
  },
  api: [
    { name: "compileWeaponProfiles", text: { ko: "무기의 탄 속도·수명·벽 반응을 엔진 명령으로 만듭니다.", en: "Turns a weapon's shot speed, lifetime, and wall response into engine commands." } },
    { name: "engine.createRenderCommandAccessor", text: { ko: "화면에 그려지는 탄을 엔진 렌더 명령에서 세고, 불꽃 자리를 구할 탄의 위치를 읽습니다.", en: "Counts visible shots in the engine render commands, and reads their positions to place the sparks." } },
    { name: "frame.gameplayEvents", text: { ko: "타일 명중과 반사, 맞은 타일과 탄이 들어간 방향을 알려 줍니다.", en: "Reports wall impacts and bounces with the tile that was hit and the direction the shot went into it." } },
  ],
};
export const projectilesControls = {
  mode: { ko: "벽 반응", en: "Wall Response" },
  despawn: { ko: "일반", en: "Ordinary" }, passThrough: { ko: "관통", en: "Penetrate" }, bounce: { ko: "반사", en: "Bounce" },
  action: { ko: "발사", en: "Firing" }, fire: { ko: "한 발 발사", en: "Fire One" },
  hint: { ko: "포인터로 조준하고 실행 화면을 눌러 쏘세요. 화면에 초점을 둔 채 Space를 눌러도 됩니다.", en: "Aim with the pointer and tap the view to fire, or press Space while it has focus." },
  speed: { ko: "탄 속도", en: "Shot Speed" }, alive: { ko: "화면 내 탄", en: "Shots in View" },
  x: { ko: "탄 X", en: "Shot X" }, angle: { ko: "조준 각도", en: "Aim Angle" },
  aimLine: { ko: "조준선", en: "Aim Line" }, sparks: { ko: "명중 불꽃", en: "Hit Sparks" }, hits: { ko: "벽 명중", en: "Wall Hits" }, bounces: { ko: "반사 수", en: "Bounces" },
};
