export const behaviorFsmCopy = {
  title: { ko: "행동 레시피와 상태 머신", en: "Behavior Recipes and State Machines" },
  summary: { ko: "경비원이 씬 데이터에 따라 두 표식을 순찰하거나 방문객을 쫓습니다.", en: "A guard patrols between two markers or follows a visitor using authored scene rules." },
  observe: [
    { ko: "순찰 타이머가 끝나면 방향이 바뀝니다.", en: "The guard changes direction when the patrol timer expires." },
    { ko: "경보가 50 이상이면 방문객을 추적합니다.", en: "An alarm of 50 or more makes the guard pursue the visitor." },
    { ko: "경보를 내리면 순찰로 돌아갑니다.", en: "Lower the alarm to return to patrol." },
  ],
  about: {
    useCase: { ko: "상황에 따라 NPC가 쓰는 행동을 씬에서 설정할 때", en: "Author the behaviors an NPC uses in different situations." },
    steps: [
      { ko: "두 바닥 표식 사이의 순찰을 봅니다.", en: "Watch the patrol between the two floor markers." },
      { ko: "경보를 50 이상으로 올립니다.", en: "Raise the alarm to 50 or more." },
      { ko: "경보를 내리고 상태와 전환 횟수를 확인합니다.", en: "Lower the alarm and check the state and transition count." },
    ],
    reading: { ko: "초록색은 방문객입니다. 상태와 전환은 엔진에서 읽으며 행동과 조건은 씬 파일에 있습니다.", en: "The green figure is the visitor. The engine supplies the state and transitions, and the scene file holds the actions and conditions." },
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
  westbound: { ko: "왼쪽 순찰", en: "Patrol West" }, eastbound: { ko: "오른쪽 순찰", en: "Patrol East" },
  chase: { ko: "추적", en: "Pursuit" }, unavailable: { ko: "대기", en: "Waiting" },
};
