export const topdownShooterCopy = {
  title: { ko: "탑다운 슈터", en: "Top-down Shooter" },
  summary: { ko: "기지 안을 이동하며 조준하고, 몰려오는 드론을 막습니다.", en: "Move through the outpost, aim, and defend against waves of drones." },
  observe: [
    { ko: "포인터 방향으로 발사하고 적을 맞히면 점수가 오릅니다. 쏠 때마다 총구가 번쩍이고, 격추한 드론은 터지며 바닥에 그을음을 남깁니다.", en: "Fire toward the pointer and score by hitting enemies. Each shot flashes at the muzzle, and a downed drone bursts and leaves a scorch mark on the floor." },
    { ko: "웨이브가 시작되면 시간이 흐르고 드론이 나타납니다.", en: "When a wave starts, its clock runs and drones appear." },
    { ko: "일시정지하면 웨이브 시간과 움직임이 멈춥니다.", en: "Pause to stop the wave clock and movement." },
  ],
  about: {
    useCase: { ko: "하나의 Game Spec으로 적 웨이브와 이동·전투를 실행할 때", en: "Run movement, combat, and enemy waves from a single Game Spec." },
    steps: [
      { ko: "실행 화면을 누른 뒤 WASD나 방향키로 이동합니다.", en: "Tap the view, then move with WASD or the arrow keys." },
      { ko: "조준하고 클릭하거나 Space로 발사합니다.", en: "Aim, then click or hold Space to fire." },
      { ko: "Game Spec 탭의 웨이브와 상태 막대의 진행을 비교합니다.", en: "Compare the waves in the Game Spec tab with live progress in the status bar." },
    ],
    reading: {
      ko: "점수와 웨이브는 엔진이 기록합니다. 적 수는 현재 화면에 그려진 드론 수입니다. 내장 슈터 씬은 격추·발사 이벤트를 내지 않으므로, 예제는 매 프레임 렌더 명령에서 드론과 탄의 위치를 읽습니다. "
        + "점수가 오른 프레임에 사라진 드론 자리에는 폭발 네 동작과 그을음을, 바로 앞 프레임 근처에 탄이 없던 새 탄 자리에는 총구 섬광을 파티클로 띄웁니다.",
      en: "The engine records score and wave progress. The enemy count shows drones drawn in the current view. The built-in shooter scene reports no kill or shot events, so the example reads drone and bullet positions from the render commands every frame. "
        + "Where a drone vanished in a frame whose score rose, it shows the four explosion frames and a scorch mark; where a new bullet has no bullet near it in the frame before, a muzzle flash. All are particles.",
    },
  },
  api: [
    { name: "engine.setGameSpec", text: { ko: "기존 데모의 Game Spec을 적용합니다.", en: "Applies the Game Spec from the standalone demo." } },
    { name: "engine.builtInShooterProgress", text: { ko: "웨이브 번호와 경과 시간을 읽습니다.", en: "Reads the wave number and elapsed time." } },
    { name: "engine.createRenderCommandAccessor", text: { ko: "화면에 그려지는 적과 탄의 위치를 엔진 렌더 명령에서 읽습니다.", en: "Reads the positions of visible enemies and bullets from the engine render commands." } },
    { name: "engine.setParticlePreset · spawnParticleBurst", text: { ko: "폭발 시트의 칸마다 프리셋을 두고 차례로 방출해 네 동작을 보이고, 그을음과 총구 섬광도 방출합니다.", en: "Keeps a preset per explosion sheet cell and emits them in turn for the four frames, plus the scorch mark and the muzzle flash." } },
  ],
};
export const topdownShooterControls = {
  hint: { ko: "WASD·방향키로 이동합니다. 포인터로 조준하고 클릭·Space로 발사하세요. 터치에서는 스틱과 발사 버튼을 씁니다.", en: "Move with WASD or the arrow keys. Aim with the pointer and fire with a click or Space. On touch screens, use the stick and fire button." },
  move: { ko: "이동", en: "Move" }, fire: { ko: "발사", en: "Fire" },
  ready: { ko: "화면을 누르거나 Enter로 시작", en: "Tap the view or press Enter to start" },
  lost: { ko: "전투 종료 · 리셋으로 다시 시작", en: "Round over · reset to try again" },
  pause: { ko: "일시정지", en: "Paused" },
  score: { ko: "점수", en: "Score" }, wave: { ko: "웨이브", en: "Wave" },
  time: { ko: "웨이브 시간", en: "Wave Time" }, enemies: { ko: "화면 내 적", en: "Enemies in View" },
  shots: { ko: "화면 내 탄", en: "Shots in View" },
  position: { ko: "플레이어 위치", en: "Player Position" },
  explosions: { ko: "폭발", en: "Explosions" }, particles: { ko: "입자", en: "Particles" },
  state: { ko: "게임 상태", en: "Game State" },
  title: { ko: "대기", en: "Ready" }, playing: { ko: "진행 중", en: "Playing" },
  gameOver: { ko: "종료", en: "Round Over" }, paused: { ko: "일시정지", en: "Paused" },
  levelComplete: { ko: "완료", en: "Complete" },
};
