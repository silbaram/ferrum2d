export const catapultCopy = {
  title: { ko: "투석기와 탑", en: "Catapult and Tower" },
  summary: {
    ko: "해 질 녘 공성 훈련장에서 투석기의 돌을 뒤로 끌었다 놓아 나무 탑을 무너뜨립니다. 돌 네 개로 탑 위 항아리 세 개를 모두 깨면 이깁니다.",
    en: "At a siege training yard at dusk, pull the catapult's stone back and let go to bring down a timber tower. Break all three pots on the tower with four stones to win.",
  },
  observe: [
    {
      ko: "탑은 기둥과 널빤지를 쌓은 것이고 처음에는 잠들어 있습니다(z 표시). 돌이 닿으면 그 무더기가 깨어나 움직입니다.",
      en: "The tower is stacked posts and planks that start asleep (the z marks). When a stone touches it, the pile wakes and moves.",
    },
    {
      ko: "항아리는 센 충격을 받거나, 기울어 쓰러지거나, 땅에 떨어지면 깨집니다. 이벤트에 충격량이나 까닭이 남습니다.",
      en: "A pot breaks on a hard hit, when it tips over, or when it falls to the ground. The events show the impulse or the cause.",
    },
    {
      ko: "등은 꼭대기 널빤지에 관절로 매달려 있어, 관절에 걸린 힘이 한계를 넘으면 줄이 끊어져 떨어집니다.",
      en: "The lanterns hang from the top plank on joints, and a lantern's cord snaps when the force on its joint passes the limit.",
    },
  ],
  about: {
    useCase: {
      ko: "물체를 쌓고 무너뜨리는 물리 퍼즐, 충격으로 부서지는 물건, 끊어지는 줄이나 이음이 있는 게임",
      en: "Physics puzzles about stacking and toppling, objects that break on impact, and games with cords or joints that snap.",
    },
    steps: [
      { ko: "화면을 누른 채 투석기에서 왼쪽 아래로 끌면 돌이 당겨지고 날아갈 길이 점으로 보입니다. 놓으면 던집니다.", en: "Press the view and drag down and to the left of the catapult: the stone pulls back and its path shows as dots. Let go to throw." },
      { ko: "키보드로는 ↑ ↓로 던지는 높이를, ← →로 당기는 길이를 고르고 Space로 던집니다.", en: "From the keyboard, ↑ ↓ raise and lower the throw, ← → change the pull, and Space throws." },
      { ko: "'돌 무게'를 무겁게 바꾸면 같은 속도로도 탑이 더 크게 무너집니다.", en: "Make Stone Weight heavy: at the same speed the tower falls harder." },
      { ko: "판이 끝나면 화면을 누르거나 Space로 새 판을 시작합니다.", en: "When a round ends, press the view or Space for a new one." },
    ],
    reading: {
      ko: "탑의 기둥·널빤지·항아리·등은 처음에 setUnifiedPhysicsSleeping으로 재워 둡니다. 잠든 몸체는 계산하지 않다가 다른 몸체가 닿으면 깨어납니다. 씬을 적용한 첫 틱에는 쉬고 있던 접촉이 모두 새 접촉으로 잡혀 몸체가 깨어나므로, 재우기는 첫 틱이 지난 뒤에 합니다. "
        + "항아리는 queryPhysicsContactImpacts가 알려 준 지난 틱의 접촉 충격량이 600 이상이면 깨집니다. 충격은 지난 틱 것만 남으므로 프레임마다 틱을 하나만 돌립니다. "
        + "등의 관절에는 breakForce 30000을 두었습니다. 씬을 적용한 첫 틱에 관절 반력이 매달린 무게의 몇 배로 튀므로, 한계는 그보다 넉넉히 높여 처음부터 끊어지지 않게 했습니다. 끊어진 관절은 drainUnifiedPhysicsJointEvents의 사건으로 옵니다. "
        + "던지는 속도는 당긴 거리 × '당기는 힘'이고 가장 빨라도 1080으로, 동적 몸체 속도 한계(6400)보다 낮습니다. 돌에는 연속 충돌(ccd)을 켜서 빠르게 날아도 널빤지를 뚫지 않습니다.",
      en: "The tower's posts, planks, pots, and lanterns are put to sleep with setUnifiedPhysicsSleeping at the start. The engine skips sleeping bodies until another body touches them. On the first tick after the scene is applied, every resting contact counts as a new one and wakes its bodies, so the example puts the tower to sleep after that tick. "
        + "A pot breaks when queryPhysicsContactImpacts reports a contact impulse of 600 or more from the last tick. Impacts hold only the last tick, so the example runs one tick per frame. "
        + "The lantern joints have a breakForce of 30000. On the first tick after the scene is applied a joint's reaction jumps to several times the hanging weight, so the limit sits well above that and nothing snaps at the start. Snapped joints arrive as drainUnifiedPhysicsJointEvents events. "
        + "The throw speed is the pull distance × Pull Strength, at most 1080, below the dynamic body speed cap (6400). Stones use continuous collision (ccd) so a fast throw does not pass through a plank.",
    },
  },
  api: [
    { name: "engine.setUnifiedPhysicsSleeping", text: {
      ko: "판을 시작하고 첫 틱이 지나면 탑 전체를 재웁니다.",
      en: "Puts the whole tower to sleep after the first tick of a round.",
    } },
    { name: "engine.queryPhysicsContactImpacts", text: {
      ko: "지난 틱의 접촉 충격량을 읽어 항아리를 깨고, 가장 센 충격을 셉니다.",
      en: "Reads the last tick's contact impulses to break pots and keep the strongest hit.",
    } },
    { name: "engine.drainUnifiedPhysicsJointEvents", text: {
      ko: "breakForce를 넘어 끊어진 등의 관절을 알려 줍니다.",
      en: "Reports lantern joints that snapped past their breakForce.",
    } },
    { name: "engine.setUnifiedPhysicsBodyOptions", text: {
      ko: "기다리는 돌은 중력을 0으로 두고 던질 때 1로 돌립니다. 깨진 항아리는 꺼 둡니다.",
      en: "A waiting stone has gravity 0 and gets 1 back when thrown. A broken pot is switched off.",
    } },
    { name: "engine.setUnifiedPhysicsVelocities", text: {
      ko: "놓는 순간 돌에 당긴 반대 방향의 속도를 줍니다.",
      en: "Gives the stone its velocity, opposite to the pull, as you let go.",
    } },
    { name: "engine.spawnParticleBurst", text: {
      ko: "깨진 항아리 조각, 끊어진 등의 불꽃, 센 충돌의 먼지를 뿌립니다.",
      en: "Scatters a broken pot's shards, a snapped lantern's sparks, and dust from hard hits.",
    } },
  ],
};

export const catapultControls = {
  power: { ko: "당기는 힘", en: "Pull Strength" },
  kind: { ko: "돌 무게", en: "Stone Weight" },
  kinds: {
    normal: { ko: "보통", en: "Normal" },
    heavy: { ko: "무거움", en: "Heavy" },
  },
  hint: {
    ko: "화면을 누른 채 뒤로 끌었다 놓으면 돌을 던집니다. 화면에서 ↑ ↓로 높이, ← →로 당기는 길이를 고르고 Space로 던질 수도 있습니다.",
    en: "Press the view, drag back, and let go to throw. With the view focused, ↑ ↓ set the height, ← → the pull, and Space throws.",
  },
  score: { ko: "점수", en: "Score" },
  catapult: { ko: "투석기", en: "Catapult" },
  phases: {
    aim: { ko: "장전됨", en: "loaded" },
    flying: { ko: "날아가는 중", en: "in flight" },
    won: { ko: "함락", en: "tower down" },
    over: { ko: "돌 없음", en: "out of stones" },
  },
  stones: { ko: "남은 돌", en: "Stones Left" },
  pots: { ko: "깨진 항아리", en: "Pots Broken" },
  lanterns: { ko: "끊어진 줄", en: "Cords Snapped" },
  asleep: { ko: "잠든 몸체", en: "Sleeping Bodies" },
  peak: { ko: "가장 센 충격", en: "Strongest Hit" },
  showPath: { ko: "날아갈 길", en: "Throw Path" },
  showSleep: { ko: "잠든 몸체", en: "Sleeping Bodies" },
  colliders: { ko: "충돌체", en: "Colliders" },
  causes: {
    ground: { ko: "땅에 떨어짐", en: "hit the ground" },
    tipped: { ko: "쓰러짐", en: "tipped over" },
  },
  messages: {
    aim: { ko: "투석기에서 뒤로 끌었다 놓으세요", en: "Drag back from the catapult and let go" },
    paused: { ko: "일시정지", en: "Paused" },
    won: { ko: "탑 함락! 누르면 새 판", en: "Tower down! Press for a new round" },
    over: { ko: "돌을 다 썼습니다. 누르면 새 판", en: "Out of stones. Press for a new round" },
  },
  events: {
    fire: { ko: "발사", en: "Throw" },
    pot: { ko: "항아리 깨짐", en: "Pot broken" },
    snap: { ko: "줄 끊어짐", en: "Cord snapped" },
    won: { ko: "탑 함락", en: "Tower down" },
    over: { ko: "돌 다 씀", en: "Out of stones" },
  },
};
