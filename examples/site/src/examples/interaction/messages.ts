export const interactionCopy = {
  title: { ko: "상호작용과 트리거", en: "Interactions and Triggers" },
  summary: {
    ko: "농장 헛간에서 일꾼 로봇을 걸려 레버로 문을 열고, 열쇠를 주워 잠긴 상자를 엽니다. 압력판은 올라서고 내려올 때를 알려 줍니다.",
    en: "Walk a worker robot around a farm barn: pull the lever to open the gate, pick up the key, and open the locked chest. The pressure plate reports stepping on and off.",
  },
  observe: [
    {
      ko: "레버·팻말·상자의 점선 원 안에 들어가야 조작 안내가 바뀝니다. 상자는 열쇠가 없으면 눌러도 열리지 않습니다(조건).",
      en: "The action prompt changes only inside the dashed ring of the lever, sign, or chest. Without the key, pressing at the chest does nothing (a guard).",
    },
    {
      ko: "문이 닫혀 있으면 오른쪽 방을 눌러도 로봇이 길을 찾지 못합니다. 레버를 당기면 문의 충돌체가 꺼지고 길 격자의 문 칸도 함께 열립니다.",
      en: "While the gate is shut, pressing in the right room finds no way. Pulling the lever turns the gate's collider off, which opens its cells in the navigation grid too.",
    },
  ],
  about: {
    useCase: { ko: "가까이 가야 쓰는 물건, 조건이 있는 문·상자, 밟으면 반응하는 바닥 만들기", en: "Build things used up close, doors and chests with conditions, and floors that react when stepped on." },
    steps: [
      { ko: "화면을 눌러 로봇을 레버 앞으로 걸리고, 레버를 한 번 더 누르거나 Space를 누르세요.", en: "Press the view to walk the robot to the lever, then press the lever again or press Space." },
      { ko: "왼쪽 방의 열쇠를 밟아 줍고, 문을 지나 상자를 여세요.", en: "Step on the key in the left room, go through the gate, and open the chest." },
      { ko: "깔개의 압력판에 올라섰다 내려와 이벤트를 보고, 조작 거리를 바꿔 원의 크기를 비교하세요.", en: "Step onto and off the plate on the rug to see the events, and change the action range to compare the rings." },
    ],
    reading: {
      ko: "레버·팻말·상자는 interaction 레시피, 열쇠는 pickup, 로봇의 setVariable·incrementVariable이 그 결과를 씬 변수(gateOpen·hasKey·chestOpen·reads)에 적습니다. 상자의 guard가 hasKey를 검사합니다. "
        + "예제는 변수를 읽어 그림을 바꾸고 문의 충돌체를 끕니다. 압력판은 트리거 충돌체라 막지 않고 들어옴·나감 이벤트만 냅니다. 로봇은 길 격자(navigation)를 따라 걷고, 문 칸은 obstacles로 문 충돌체와 이어져 있습니다.",
      en: "The lever, sign, and chest are interaction recipes and the key is a pickup; the robot's setVariable and incrementVariable recipes write the results into scene variables (gateOpen, hasKey, chestOpen, reads). The chest's guard checks hasKey. "
        + "The example reads the variables to change the pictures and turn the gate's collider off. The plate is a trigger collider, so it blocks nothing and only reports enter and exit. The robot walks the navigation grid, and the gate's cells are tied to its collider through obstacles.",
    },
  },
  api: [
    { name: "behaviorRecipes: interaction · pickup · guard", text: { ko: "조작 거리, 한 번만 쓰기(once), 조건(guard), 줍기를 씬에 적습니다.", en: "Writes the action range, single use (once), conditions (guard), and pickups in the scene." } },
    { name: "setVariable · incrementVariable (gameplayEvent)", text: { ko: "상호작용·줍기 결과를 씬 변수에 기록합니다.", en: "Records interaction and pickup results in scene variables." } },
    { name: "navigation.obstacles · setPhysicsColliderEnabled", text: { ko: "문 충돌체를 끄면 길 격자의 문 칸도 열립니다.", en: "Turning the gate's collider off opens its navigation cells too." } },
    { name: "engine.moveDataSceneActorTo · setInputActionBinding", text: { ko: "누른 곳으로 걸어가고, Space를 상호작용에 연결합니다.", en: "Walks to the pressed spot and binds Space to interaction." } },
  ],
};
export const interactionControls = {
  hint: { ko: "화면을 누르면 로봇이 걸어갑니다. 원 안에서 레버·팻말·상자를 다시 누르거나 Space를 누르세요.", en: "Press the view to walk. Inside a ring, press the lever, sign, or chest again, or press Space." },
  radius: { ko: "조작 거리", en: "Action Range" },
  rings: { ko: "조작 범위", en: "Action Rings" },
  grid: { ko: "길 격자", en: "Navigation Grid" },
  nearest: { ko: "가까운 대상", en: "Nearest" },
  distance: { ko: "거리", en: "Distance" },
  sign: { ko: "팻말", en: "Sign" },
  lever: { ko: "레버", en: "Lever" },
  chest: { ko: "상자", en: "Chest" },
  gate: { ko: "문", en: "Gate" },
  key: { ko: "열쇠", en: "Key" },
  plate: { ko: "압력판", en: "Plate" },
  onPlate: { ko: "판 위", en: "On Plate" },
  open: { ko: "열림", en: "Open" },
  shut: { ko: "닫힘", en: "Shut" },
  locked: { ko: "잠김", en: "Locked" },
  have: { ko: "있음", en: "Held" },
  none: { ko: "없음", en: "None" },
  stepOn: { ko: "올라섬", en: "Stepped on" },
  stepOff: { ko: "내려옴", en: "Stepped off" },
  picked: { ko: "주움", en: "Picked up" },
  gateOpened: { ko: "문 열림", en: "Gate opened" },
  approach: { ko: "레버·팻말·상자에 다가가세요", en: "Walk up to the lever, sign, or chest" },
  actSign: { ko: "다시 누르면 팻말 읽기", en: "Press again to read the sign" },
  signText: { ko: "팻말: 레버를 당기면 문이 열린다. 상자는 열쇠로 연다.", en: "Sign: Pull the lever to open the gate. The chest opens with the key." },
  actLever: { ko: "다시 누르면 레버 당기기", en: "Press again to pull the lever" },
  pulled: { ko: "레버를 당겼습니다 — 문이 열렸습니다", en: "Lever pulled — the gate is open" },
  actChest: { ko: "다시 누르면 상자 열기", en: "Press again to open the chest" },
  needKey: { ko: "상자가 잠겨 있습니다 — 열쇠가 필요합니다", en: "The chest is locked — it needs the key" },
  chestOpened: { ko: "상자를 열었습니다", en: "Chest opened" },
};
