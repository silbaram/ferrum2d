export const behaviorFsmCopy = {
  title: { ko: "행동 레시피와 상태 머신", en: "Behavior Recipes and State Machines" },
  summary: {
    ko: "밤의 박물관 전시실에서 경비가 씬 파일의 상태 머신을 따라 움직입니다. 경보 값에 따라 두 표식 사이 순찰, 보석 진열장 수색, 도둑 추적으로 바뀌고, 바닥을 눌러 도둑을 옮길 수 있습니다.",
    en: "In a museum gallery at night, a guard follows a state machine from the scene file. The alarm switches it between patrolling two markers, searching the jewel case, and chasing the thief, and you can tap the floor to move the thief.",
  },
  observe: [
    {
      ko: "경보 0~24에서는 순찰 타이머(3.8초)가 끝날 때마다 왼쪽·오른쪽 순찰이 바뀝니다. 25 이상이면 머리 위에 ?가 뜨고 보석 진열장 앞을 수색합니다.",
      en: "With the alarm at 0–24 the patrol swaps sides each time its 3.8 s timer ends. At 25 or more a \"?\" appears over the guard and it searches in front of the jewel case.",
    },
    {
      ko: "50 이상이면 !가 뜨고 도둑을 쫓습니다. 바닥을 눌러 도둑을 옮기면 경비가 새 자리로 따라갑니다. 경보를 내리면 수색을 거쳐 순찰로 돌아가고 전환 수가 늘어납니다.",
      en: "At 50 or more a \"!\" appears and the guard chases the thief, following it wherever you walk it. Lower the alarm and it goes back through search to patrol, counting each transition.",
    },
  ],
  about: {
    useCase: { ko: "상황에 따라 NPC가 쓰는 행동을 씬 파일에서 정할 때", en: "Authoring the behaviors an NPC uses in different situations in the scene file." },
    steps: [
      { ko: "순찰을 보며 상태 표에서 지금 상태를 확인합니다.", en: "Watch the patrol and find the current state in the state chart." },
      { ko: "경보를 30, 60으로 올리며 수색과 추적을 비교합니다.", en: "Raise the alarm to 30, then 60, and compare search with chase." },
      { ko: "바닥을 눌러 도둑을 옮기고 경보를 0으로 내립니다.", en: "Tap the floor to move the thief, then lower the alarm to 0." },
    ],
    reading: {
      ko: "상태 머신은 상태마다 쓸 행동 레시피(순찰은 seekTarget과 timerTrigger, 수색은 seekTarget, 추적은 chase)와 다른 상태로 가는 조건(변수 비교, 타이머 이벤트)을 씬 파일에 적습니다. "
        + "엔진이 조건을 확인해 상태를 바꾸면 behaviorStateChanged 이벤트가 오고, 예제는 새 상태의 행동을 적용합니다. 조건은 위에 적은 것부터 확인합니다.",
      en: "The state machine lists, in the scene file, the behavior recipes each state uses (patrol: seekTarget and timerTrigger, search: seekTarget, chase: chase) and the conditions that lead to another state (variable comparisons and timer events). "
        + "When the engine checks a condition and changes state it sends a behaviorStateChanged event, and the example applies the new state's recipes. Conditions are checked in the order written.",
    },
  },
  api: [
    { name: "engine.installBehaviorStateMachineRuntime", text: { ko: "씬의 상태와 전환 조건을 설치합니다.", en: "Installs states and transition conditions from the scene." } },
    { name: "engine.applyGameplayBehaviorCommands", text: { ko: "현재 상태에 적힌 행동을 적용합니다.", en: "Applies the recipes authored for the current state." } },
    { name: "runtime.dataScene.variables", text: { ko: "상태 머신이 읽는 경보 값을 바꿉니다.", en: "Changes the alarm value used by the state machine." } },
  ],
};
export const behaviorFsmControls = {
  alarm: { ko: "경보", en: "Alarm" }, state: { ko: "경비 상태", en: "Guard State" },
  transitions: { ko: "전환 수", en: "Transitions" }, position: { ko: "경비 위치", en: "Guard Position" },
  thief: { ko: "도둑 위치", en: "Thief Position" },
  westbound: { ko: "왼쪽 순찰", en: "Patrol West" }, eastbound: { ko: "오른쪽 순찰", en: "Patrol East" },
  search: { ko: "수색", en: "Search" }, chase: { ko: "추적", en: "Pursuit" }, unavailable: { ko: "대기", en: "Waiting" },
  chart: { ko: "상태 표", en: "State Chart" },
  rules: {
    westbound: { ko: "경보 < 25 · 타이머", en: "Alarm < 25 · timer" },
    eastbound: { ko: "타이머 3.8 s", en: "Timer 3.8 s" },
    search: { ko: "경보 25~49", en: "Alarm 25–49" },
    chase: { ko: "경보 ≥ 50", en: "Alarm ≥ 50" },
  },
  hint: { ko: "바닥을 눌러 도둑을 걷게 하세요. 경보 값이 경비의 상태를 정합니다.", en: "Tap the floor to walk the thief. The alarm decides the guard's state." },
};
