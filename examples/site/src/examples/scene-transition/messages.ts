export const sceneTransitionCopy = {
  title: { ko: "씬 전환과 로딩", en: "Scene Transitions and Loading" },
  summary: { ko: "낮의 마당과 밤의 정원을 오가며 장면 전환을 봅니다.", en: "Move between a daytime yard and a night garden." },
  observe: [
    { ko: "장면을 바꾸기 전에 화면이 어두워지고, 새 장면에서 다시 밝아집니다.", en: "The old scene fades out, then the new scene fades in." },
    { ko: "정원을 처음 열면 그림 파일을 불러옵니다.", en: "The garden loads its image on the first visit." },
    { ko: "두 번째 방문은 이미 준비된 그림을 씁니다.", en: "The next visit uses the image already in memory." },
  ],
  about: {
    useCase: { ko: "새 구역을 열면서 필요한 자원을 불러올 때", en: "Load assets when entering a new part of a game." },
    steps: [
      { ko: "정원을 선택하고 화면이 어두워지는 동안 상태를 보세요.", en: "Choose Garden and watch the status during the fade." },
      { ko: "마당으로 돌아가 다시 정원을 열어 보세요.", en: "Return to the yard, then visit the garden again." },
      { ko: "이벤트 탭과 씬 파일을 열어 첫 방문과 재방문을 비교하세요.", en: "Compare the first and repeat visits in Events and Scene File." },
    ],
    reading: { ko: "이벤트에는 로딩 시작·완료와 실제 장면 교체가 남습니다. 씬 파일은 지금 활성인 장면입니다.", en: "The log records the load and the applied scene. Scene File shows the currently active scene." },
  },
  api: [
    { name: "engine.loadAssets", text: { ko: "새 장면에 필요한 그림을 비동기로 읽습니다.", en: "Loads the next scene's image asynchronously." } },
    { name: "ScreenFadeTransition", text: { ko: "장면 교체 전후의 페이드 투명도를 계산합니다.", en: "Controls fade opacity on both sides of the scene swap." } },
    { name: "runtime.dataScene.transition", text: { ko: "자원이 준비된 장면으로 전환합니다.", en: "Switches to the prepared scene." } },
  ],
};

export const sceneTransitionControls = {
  target: { ko: "이동할 곳", en: "Destination" },
  scene: { ko: "현재 씬", en: "Current Scene" },
  progress: { ko: "상태", en: "State" },
  passes: { ko: "페이드 패스", en: "Fade Passes" },
  yard: { ko: "마당", en: "Yard" },
  garden: { ko: "정원", en: "Garden" },
  ready: { ko: "준비됨", en: "Ready" },
  leaving: { ko: "어두워지는 중", en: "Fading Out" },
  loading: { ko: "불러오는 중", en: "Loading" },
  entering: { ko: "밝아지는 중", en: "Fading In" },
  failed: { ko: "불러오기 실패", en: "Load Failed" },
  loadStart: { ko: "로딩 시작", en: "Loading Started" },
  loadEnd: { ko: "로딩 완료", en: "Loading Finished" },
  switched: { ko: "씬 바뀜", en: "Scene Changed" },
  files: { ko: "파일", en: "Files" },
  hint: { ko: "정원 그림은 처음 방문할 때 불러옵니다.", en: "The garden image loads on the first visit." },
};
