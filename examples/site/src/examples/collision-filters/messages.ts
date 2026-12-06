export const collisionFiltersCopy = {
  title: { ko: "충돌 분류와 마스크", en: "Collision Categories and Masks" },
  summary: {
    ko: "유리구슬 공방의 분류 기계에서 구슬이 선반을 굴러가다 자기 색 유리문에서만 아래 통으로 떨어집니다. 구슬의 분류(category)와 문의 마스크(mask)가 무엇이 무엇을 막는지 정합니다.",
    en: "In a glass workshop's marble sorter, marbles roll along a shelf and drop into the jar below only at the gate of their own color. The marbles' categories and the gates' masks decide what blocks what.",
  },
  observe: [
    {
      ko: "빨강·파랑·노랑 구슬은 같은 색 문으로 빠져 같은 색 통에 담깁니다. 초록 구슬은 어느 문도 지나지 못해 선반 끝의 초록 통까지 굴러갑니다.",
      en: "Red, blue, and yellow marbles drop through the gate of their color into the jar of that color. Green marbles pass no gate and roll to the green jar at the end of the shelf.",
    },
    {
      ko: "문을 누르면 통과시키는 색이 바뀝니다. 문 아래 꽉 찬 점은 그 문이 막는 색(마스크에 든 비트)이고, 고리는 통과시키는 색입니다. 다른 색 통에 들어간 구슬은 '다른 통'으로 셉니다.",
      en: "Press a gate to change the color it lets through. Under each gate, a solid dot is a color it blocks (a bit in its mask) and a ring is a color it lets through. Marbles in a jar of another color count as Wrong Jar.",
    },
    {
      ko: "유령 구슬은 분류도 마스크도 0이라 선반·바닥·다른 구슬 어느 것과도 부딪히지 않고 방 밖으로 떨어집니다. '구슬끼리 부딪힘'을 끄면 통 안의 구슬이 서로 겹칩니다.",
      en: "A ghost marble has a category and a mask of 0, so it touches neither the shelf, the floor, nor other marbles, and falls out of the room. Turn off Marbles Collide and the marbles in a jar overlap.",
    },
  ],
  about: {
    useCase: {
      ko: "아군 총알이 아군을 지나가게 하거나, 한 팀만 지나는 문, 적만 밟는 함정처럼 물체마다 부딪힐 상대를 고를 때",
      en: "Choose what each object collides with: shots that pass through allies, doors only one team can pass, or traps only enemies trigger.",
    },
    steps: [
      { ko: "깔때기가 빨강·파랑·노랑·초록 구슬을 차례로 굴립니다. 색마다 어느 통에 담기는지 보세요.", en: "The funnel rolls red, blue, yellow, and green marbles in turn. Watch which jar each color ends up in." },
      { ko: "문을 눌러 색을 바꾸고, 그 색의 구슬이 엉뚱한 통에 들어가 '다른 통'이 늘어나는지 보세요.", en: "Press a gate to change its color, and watch marbles of that color land in the wrong jar as Wrong Jar climbs." },
      { ko: "떨어뜨릴 구슬을 '유령'으로 바꾸세요. 화면을 누르면 그 자리에, 화면에서 Enter를 누르면 깔때기에서 구슬이 나옵니다.", en: "Set Marble to Ghost. Press the view to drop a marble there, or press Enter with the view focused to roll one from the funnel." },
      { ko: "'구슬끼리 부딪힘'을 끄면 통 안의 구슬이 겹쳐 가라앉고, 다시 켜면 서로 밀어냅니다.", en: "Turn off Marbles Collide and the marbles in each jar sink into one another; turn it back on and they push apart." },
    ],
    reading: {
      ko: "두 충돌체는 서로의 마스크에 상대의 분류 비트가 있을 때만 부딪힙니다. A의 마스크 & B의 분류, B의 마스크 & A의 분류가 둘 다 0이 아니어야 합니다. "
        + "구슬의 분류는 빨강 1, 파랑 2, 노랑 4, 초록 8이고 유령은 0입니다. 문의 분류는 16이고, 마스크는 네 색을 모은 15에서 통과시킬 색의 비트를 뺀 값입니다(빨강 문 14). 선반·통·바닥·기둥의 분류는 32입니다. "
        + "구슬의 마스크는 문(16)과 선반(32)에, '구슬끼리 부딪힘'이 켜져 있으면 구슬(15)을 더한 값이고, 유령은 0입니다. "
        + "문의 색을 바꾸거나 부딪힘을 끄고 켜면 updateUnifiedPhysicsCollider로 충돌체를 다시 쓰고, 그대로 잠든 구슬은 setUnifiedPhysicsSleeping으로 깨웁니다. "
        + "구슬 24개를 돌려 쓰며, 모두 쓰면 가장 오래된 구슬을 다시 꺼냅니다. 문 색은 스프라이트 애니메이션 클립으로 바꿉니다.",
      en: "Two colliders touch only when each one's mask has the other's category bit: A's mask & B's category and B's mask & A's category must both be nonzero. "
        + "The marbles' categories are red 1, blue 2, yellow 4, and green 8; the ghost's is 0. The gates are category 16, and a gate's mask is 15, the four colors together, minus the bit of the color it lets through (14 for the red gate). The shelf, the jars, the floor, and the posts are category 32. "
        + "A marble's mask is the gates (16) and the shelf (32), plus the marbles (15) while Marbles Collide is on; the ghost's is 0. "
        + "Changing a gate's color or switching Marbles Collide rewrites the colliders with updateUnifiedPhysicsCollider, and setUnifiedPhysicsSleeping wakes marbles that would otherwise stay asleep. "
        + "The sorter reuses 24 marbles; when all are out, the oldest one comes back. The gates change color through sprite animation clips.",
    },
  },
  api: [
    { name: "engine.updateUnifiedPhysicsCollider", text: {
      ko: "구슬을 꺼낼 때 그 색의 분류와 마스크를, 문을 누르면 문의 마스크를, '구슬끼리 부딪힘'을 바꾸면 모든 구슬의 마스크를 다시 씁니다.",
      en: "Writes a marble's category and mask for its color when it comes out, a gate's mask when you press it, and every marble's mask when Marbles Collide changes.",
    } },
    { name: "engine.queryUnifiedPhysicsColliders", text: {
      ko: "구슬과 문의 충돌체 핸들을 얻어 위 명령에 넘깁니다.",
      en: "Gets the collider handles of the marbles and the gates for the call above.",
    } },
    { name: "engine.setUnifiedPhysicsSleeping", text: {
      ko: "규칙이 바뀌면 통 안에서 잠든 구슬을 깨워 새 규칙대로 움직이게 합니다.",
      en: "Wakes the marbles asleep in the jars after a rule changes, so they follow the new rule.",
    } },
    { name: "engine.queryUnifiedPhysicsBodyStates", text: {
      ko: "구슬의 자리를 읽어 어느 통에 담겼는지, 유령이 방 밖으로 나갔는지 셉니다.",
      en: "Reads the marbles' positions to count which jar each is in and which ghosts left the room.",
    } },
    { name: "engine.updateDataSceneSpriteAnimations", text: {
      ko: "구슬과 문의 색을 애니메이션 클립으로 바꿉니다.",
      en: "Changes the colors of the marbles and the gates through animation clips.",
    } },
  ],
};

export const collisionFiltersControls = {
  choice: { ko: "떨어뜨릴 구슬", en: "Marble" },
  choices: {
    mixed: { ko: "섞어서", en: "Mixed" },
    red: { ko: "빨강", en: "Red" },
    blue: { ko: "파랑", en: "Blue" },
    yellow: { ko: "노랑", en: "Yellow" },
    green: { ko: "초록", en: "Green" },
    ghost: { ko: "유령", en: "Ghost" },
  },
  kinds: {
    red: { ko: "빨강 구슬", en: "Red marble" },
    blue: { ko: "파랑 구슬", en: "Blue marble" },
    yellow: { ko: "노랑 구슬", en: "Yellow marble" },
    green: { ko: "초록 구슬", en: "Green marble" },
    ghost: { ko: "유령 구슬", en: "Ghost marble" },
  },
  feed: { ko: "자동 공급", en: "Auto Feed" },
  bump: { ko: "구슬끼리 부딪힘", en: "Marbles Collide" },
  hint: {
    ko: "문을 누르면 통과시키는 색이 바뀌고, 다른 곳을 누르면 그 자리에 구슬이 떨어집니다. 화면에서 Enter를 누르면 깔때기에서 하나를 굴립니다.",
    en: "Press a gate to change the color it lets through; press anywhere else to drop a marble there. With the view focused, Enter rolls one from the funnel.",
  },
  next: { ko: "다음 구슬", en: "Next Marble" },
  jars: {
    red: { ko: "빨강 통", en: "Red Jar" },
    blue: { ko: "파랑 통", en: "Blue Jar" },
    yellow: { ko: "노랑 통", en: "Yellow Jar" },
    end: { ko: "초록 통", en: "Green Jar" },
  },
  wrong: { ko: "다른 통", en: "Wrong Jar" },
  ghostsOut: { ko: "빠져나간 유령", en: "Ghosts Out" },
  showMasks: { ko: "문 마스크", en: "Gate Masks" },
  arrived: { ko: "통에 담김", en: "Into a jar" },
  escaped: { ko: "유령 빠져나감", en: "Ghost left" },
  turned: { ko: "문 색 바꿈", en: "Gate color" },
};
