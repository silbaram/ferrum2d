export const projectilesCopy = {
  title: { ko: "사격과 발사체", en: "Firing and Projectiles" },
  summary: { ko: "같은 속도의 탄이 벽에서 소멸하거나, 통과하거나, 반사됩니다.", en: "Fire projectiles at the same speed and compare stopping, passing through, and bouncing." },
  observe: [
    { ko: "일반 탄은 벽에 맞으면 사라집니다.", en: "An ordinary shot disappears when it hits the wall." },
    { ko: "관통 탄은 벽을 지나 반대편으로 갑니다.", en: "A penetrating shot crosses to the other side." },
    { ko: "반사 탄은 벽에서 되돌아옵니다.", en: "A bouncing shot comes back from the wall." },
  ],
  about: {
    useCase: { ko: "발사체마다 지형에 닿았을 때의 반응을 정할 때", en: "Choose how different projectiles respond to terrain." },
    steps: [
      { ko: "한 발 발사를 누르거나 실행 화면을 누릅니다.", en: "Choose Fire One or tap the live view." },
      { ko: "벽 반응을 바꾸고 같은 위치에서 다시 쏩니다.", en: "Change the wall response and fire again from the same spot." },
      { ko: "살아 있는 탄, 벽 명중과 반사 횟수를 비교합니다.", en: "Compare live projectiles, wall hits, and bounces." },
    ],
    reading: { ko: "탄의 수와 X는 엔진 상태에서, 명중과 반사는 벽 충돌 이벤트에서 읽습니다.", en: "Projectile count and X come from engine state. Wall hits and bounces come from tile-impact events." },
  },
  api: [
    { name: "compileWeaponProfiles", text: { ko: "속도는 그대로 두고 벽 반응을 정합니다.", en: "Authors wall response with a common projectile speed." } },
    { name: "engine.captureShooterStateSnapshot", text: { ko: "현재 살아 있는 발사체를 읽습니다.", en: "Reads the current live projectiles." } },
    { name: "frame.gameplayEvents", text: { ko: "타일 명중과 반사를 구분합니다.", en: "Distinguishes wall impacts from bounces." } },
  ],
};
export const projectilesControls = {
  mode: { ko: "벽 반응", en: "Wall Response" },
  despawn: { ko: "일반", en: "Ordinary" }, passThrough: { ko: "관통", en: "Penetrate" }, bounce: { ko: "반사", en: "Bounce" },
  action: { ko: "발사", en: "Firing" }, fire: { ko: "한 발 발사", en: "Fire One" },
  hint: { ko: "실행 화면을 누르거나 화면에 초점을 둔 채 Space를 누르세요.", en: "Tap the view or press Space while it has focus." },
  speed: { ko: "탄 속도", en: "Shot Speed" }, alive: { ko: "살아 있는 탄", en: "Live Shots" },
  x: { ko: "탄 X", en: "Shot X" }, hits: { ko: "벽 명중", en: "Wall Hits" }, bounces: { ko: "반사 수", en: "Bounces" },
};
