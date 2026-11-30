export const interactionCopy = {
  title: { ko: "상호작용과 트리거", en: "Interactions and Triggers" },
  summary: { ko: "스위치에 다가가 문을 열고, 표시된 구역에 들어가 봅니다.", en: "Approach the switch to open the door, then step into the marked zone." },
  observe: [
    { ko: "56 안으로 다가가면 조작 안내가 나타납니다.", en: "The action prompt appears within 56 world units." },
    { ko: "잠긴 문은 반응하지 않습니다. 스위치를 누른 뒤에는 문을 열 수 있습니다.", en: "The door stays locked until you activate the switch." },
    { ko: "초록 구역에 들어가면 안에 있는 인원이 1이 됩니다.", en: "The green zone shows one occupant when you enter." },
  ],
  about: {
    useCase: { ko: "가까이 왔을 때 쓰는 스위치와 조건이 있는 문 만들기", en: "Build switches and doors with distance and state requirements." },
    steps: [
      { ko: "황금 스위치나 보라색 문을 눌러 다가갑니다.", en: "Tap the gold switch or purple door to approach it." },
      { ko: "가까워지면 한 번 더 누르거나 Space를 누릅니다.", en: "When you are close, tap again or press Space." },
      { ko: "초록 구역에 들어갔다 나와 인원 변화를 봅니다.", en: "Enter and leave the green zone to see its occupancy change." },
    ],
    reading: { ko: "거리는 현재 캐릭터 위치로 계산합니다. 문 상태와 구역 인원은 씬 변수와 트리거 결과입니다.", en: "Distance uses the actor’s current position. Door state and occupancy come from scene variables and trigger results." },
  },
  api: [
    { name: "behaviorRecipes.interaction", text: { ko: "조작 거리와 문 조건을 씬에 둡니다.", en: "Authors action range and the door condition in the scene." } },
    { name: "engine.setInputActionBinding", text: { ko: "Space를 상호작용으로 연결합니다.", en: "Binds Space to the interaction action." } },
    { name: "runtime.dataScene.variables", text: { ko: "스위치와 문 사용 결과를 읽습니다.", en: "Reads switch and door state." } },
  ],
};
export const interactionControls = {
  hint: { ko: "화면을 누르면 이동합니다. 가까운 스위치나 문을 다시 누르거나 Space를 누르세요.", en: "Tap to move. Tap a nearby switch or door again, or press Space." },
  nearest: { ko: "가까운 대상", en: "Nearest" },
  distance: { ko: "거리", en: "Distance" },
  door: { ko: "문", en: "Door" },
  switch: { ko: "스위치", en: "Switch" },
  locked: { ko: "잠김", en: "Locked" },
  unlocked: { ko: "사용 가능", en: "Unlocked" },
  opened: { ko: "열림", en: "Open" },
  zone: { ko: "구역 안", en: "In Zone" },
  approach: { ko: "스위치나 문에 다가가세요", en: "Approach the switch or door" },
  actSwitch: { ko: "다시 누르면 스위치 작동", en: "Tap again to activate the switch" },
  used: { ko: "스위치 작동 완료", en: "Switch activated" },
  actDoor: { ko: "다시 누르면 문 열기", en: "Tap again to open the door" },
  lockedDoor: { ko: "문이 잠겨 있습니다", en: "The door is locked" },
};
