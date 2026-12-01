export const dialogueCopy = {
  title: { ko: "대화와 퀘스트", en: "Dialogue and Quests" },
  summary: { ko: "배달을 수락하거나 거절하고, 소포가 있을 때 목표를 완료합니다.", en: "Accept or decline a delivery, then complete the objective when you have the parcel." },
  observe: [
    { ko: "거절하면 배달이 시작되지 않습니다.", en: "Declining leaves the delivery unstarted." },
    { ko: "소포를 챙기면 전달 선택지가 나타납니다.", en: "Taking the parcel makes the delivery choice available." },
    { ko: "전달하면 완료한 목표가 1 / 1로 바뀝니다.", en: "Delivering the parcel changes completed objectives to 1 / 1." },
  ],
  about: {
    useCase: { ko: "선택지로 분기하는 대화와 조건이 있는 목표", en: "Branching conversations and objectives with prerequisites." },
    steps: [
      { ko: "먼저 거절하고 다시 말을 걸어 봅니다.", en: "Decline, then start the conversation again." },
      { ko: "배달을 수락하고 소포를 챙깁니다.", en: "Accept the delivery and take the parcel." },
      { ko: "소포를 전해 주고 상태 막대의 목표 수를 봅니다.", en: "Deliver the parcel and read the objective count in the status bar." },
    ],
    reading: { ko: "상태 막대는 대화의 현재 노드와 퀘스트가 기록한 목표를 보여 줍니다.", en: "The status bar shows the current dialogue node and the objectives recorded by the quest log." },
  },
  api: [
    { name: "DialogueSession", text: { ko: "대화 분기와 플래그 조건을 실행합니다.", en: "Runs dialogue branches and evaluates flag conditions." } },
    { name: "QuestLog", text: { ko: "단계와 목표의 진행을 저장합니다.", en: "Records stage and objective progress." } },
    { name: "dialogueNodeToUiOverlayState", text: { ko: "지금 고를 수 있는 선택지만 화면에 줍니다.", en: "Passes the currently available choices to the game UI." } },
  ],
};
export const dialogueControls = {
  hint: { ko: "화면 안에서 고릅니다. Tab으로 이동하고 Enter로 선택할 수도 있습니다.", en: "Choose in the view. You can also use Tab and Enter." },
  node: { ko: "대화", en: "Dialogue" }, quest: { ko: "퀘스트", en: "Quest" },
  stage: { ko: "단계", en: "Stage" }, objectives: { ko: "목표", en: "Objectives" },
  parcel: { ko: "소포", en: "Parcel" }, yes: { ko: "있음", en: "Held" }, no: { ko: "없음", en: "None" },
  inactive: { ko: "시작 전", en: "Not Started" }, active: { ko: "진행 중", en: "Active" },
  completed: { ko: "완료", en: "Completed" }, failed: { ko: "실패", en: "Failed" },
  delivery: { ko: "소포 전달", en: "Parcel Delivery" },
  keeper: { ko: "관리인", en: "Caretaker" }, neighbor: { ko: "이웃", en: "Neighbor" },
  hello: { ko: "이 소포를 옆집에 전해 줄 수 있나요?", en: "Can you take this parcel to our neighbor?" },
  declined: { ko: "준비되면 다시 말해 주세요.", en: "Come back when you’re ready." },
  collect: { ko: "먼저 소포를 챙기세요.", en: "Pick up the parcel first." },
  handoff: { ko: "제 소포를 가지고 오셨군요.", en: "You brought my parcel!" },
  done: { ko: "고마워요! 배달을 마쳤습니다.", en: "Thank you! The delivery is complete." },
  accept: { ko: "수락", en: "Accept" }, decline: { ko: "거절", en: "Decline" },
  retry: { ko: "다시 말 걸기", en: "Talk Again" }, take: { ko: "소포 챙기기", en: "Take Parcel" },
  deliver: { ko: "소포 전달하기", en: "Deliver Parcel" },
};
