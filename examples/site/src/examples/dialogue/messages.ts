export const dialogueCopy = {
  title: { ko: "대화와 퀘스트", en: "Dialogue and Quests" },
  summary: {
    ko: "두 집 사이 골목에서 관리인의 배달 부탁을 수락하거나 거절하고, 소포를 챙겨 이웃에게 전합니다. 말하는 사람의 초상화가 줄마다 표정을 바꿉니다.",
    en: "On a lane between two houses, accept or decline the caretaker's delivery, take the parcel, and hand it to the neighbor. The speaker's portrait changes expression on each line.",
  },
  observe: [
    {
      ko: "거절하면 퀘스트가 시작되지 않고 관리인이 걱정하는 얼굴이 됩니다. 수락한 뒤에도 소포를 챙기기 전에는 전달 선택지가 보이지 않습니다(플래그 조건).",
      en: "Declining leaves the quest unstarted and the caretaker looks worried. After accepting, the delivery choice stays hidden until you take the parcel (a flag condition).",
    },
    {
      ko: "소포를 챙기면 목표가 1 / 2, 전하면 2 / 2가 되고 퀘스트가 완료됩니다. 골목의 소포도 관리인 집 앞에서 사라졌다가 이웃 집 앞에 놓입니다.",
      en: "Taking the parcel makes the objectives 1 / 2, and handing it over makes them 2 / 2 and completes the quest. The parcel on the lane leaves the caretaker's door and lands at the neighbor's.",
    },
  ],
  about: {
    useCase: { ko: "선택지로 갈라지는 대화, 조건이 있는 선택지, 여러 목표가 있는 퀘스트", en: "Branching conversations, choices with conditions, and quests with several objectives." },
    steps: [
      { ko: "먼저 거절하고 다시 말을 걸어 보세요.", en: "Decline first, then talk again." },
      { ko: "배달을 수락하고 소포를 챙기세요.", en: "Accept the delivery and take the parcel." },
      { ko: "소포를 전하고 상태 막대의 목표와 퀘스트를 보세요.", en: "Hand over the parcel and read the objectives and quest in the status bar." },
    ],
    reading: {
      ko: "대화 그래프는 노드(말하는 사람과 대사)와 선택지로 이뤄지고, 선택지는 플래그를 세우거나(setFlags) 요구하고(requireFlags) 퀘스트를 갱신합니다(questUpdates). "
        + "퀘스트 로그는 단계와 목표를 기록합니다. 대화창은 지금 고를 수 있는 선택지만 받으며, 초상화와 소포 자리는 예제가 현재 노드와 플래그를 읽어 바꿉니다.",
      en: "The dialogue graph is made of nodes (a speaker and a line) and choices, and a choice can set flags (setFlags), require them (requireFlags), and update quests (questUpdates). "
        + "The quest log records stages and objectives. The dialog receives only the choices available now, and the example reads the current node and flags to change the portrait and the parcel's place.",
    },
  },
  api: [
    { name: "DialogueSession", text: { ko: "대화 분기와 플래그 조건을 실행합니다.", en: "Runs dialogue branches and evaluates flag conditions." } },
    { name: "QuestLog", text: { ko: "단계와 목표의 진행을 저장합니다.", en: "Records stage and objective progress." } },
    { name: "dialogueNodeToUiOverlayState", text: { ko: "지금 고를 수 있는 선택지만 화면에 줍니다.", en: "Passes the currently available choices to the game UI." } },
  ],
};
export const dialogueControls = {
  hint: { ko: "아래 대화창에서 고릅니다. Tab으로 이동하고 Enter로 선택할 수도 있습니다.", en: "Choose in the dialog at the bottom. You can also use Tab and Enter." },
  node: { ko: "대화", en: "Dialogue" }, quest: { ko: "퀘스트", en: "Quest" },
  stage: { ko: "단계", en: "Stage" }, objectives: { ko: "목표", en: "Objectives" },
  parcel: { ko: "소포", en: "Parcel" },
  parcelAt: {
    waiting: { ko: "관리인 집 앞", en: "At the caretaker's" },
    carried: { ko: "들고 있음", en: "Carried" },
    delivered: { ko: "이웃 집 앞", en: "At the neighbor's" },
  },
  portrait: { ko: "초상화", en: "Portrait" },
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
