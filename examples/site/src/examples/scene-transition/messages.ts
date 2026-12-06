export const sceneTransitionCopy = {
  title: { ko: "씬 전환과 로딩", en: "Scene Transitions and Loading" },
  summary: {
    ko: "한 마을의 네 장소(마당·정원·수정 동굴·지붕 위)를 오가며 장면 전환을 봅니다. 화면이 어두워지는 동안 새 장소의 그림을 처음 한 번만 불러오고, 장면을 바꾼 뒤 다시 밝아집니다.",
    en: "Move between four places in one village (yard, garden, crystal cave, rooftops) and watch the transitions. While the screen fades, a new place's picture loads on its first visit only; then the scene switches and fades back in.",
  },
  observe: [
    {
      ko: "처음 가는 장소는 이벤트에 로딩 시작·완료가 남고 파일이 1 / 1이 됩니다. 이미 간 장소는 불러오지 않고 바로 바뀝니다. 느린 연결을 켜면 가운데 로딩 문구가 보입니다.",
      en: "A first visit logs loading started and finished and shows 1 / 1 files; a place already visited switches without loading. Turn on Slow Connection to see the loading message in the middle.",
    },
    {
      ko: "전환 방식을 바꾸면 검게, 하얗게, 색 줄이기(어두워지며 색 단계가 줄어듦)로 어두워지고, 페이드 패스 수와 전환 시간이 함께 바뀝니다.",
      en: "Change the transition to fade to black, flash white, or posterize (colour levels drop as it darkens); the fade pass count and the timing change with it.",
    },
  ],
  about: {
    useCase: { ko: "새 구역을 열면서 필요한 자원을 불러오고, 그동안 화면을 가릴 때", en: "Loading what a new area needs while covering the screen." },
    steps: [
      { ko: "정원·동굴·지붕을 차례로 처음 방문하며 이벤트 탭을 봅니다.", en: "Visit the garden, cave, and rooftops for the first time and watch the Events tab." },
      { ko: "마당으로 돌아가 이미 간 장소를 다시 열어 봅니다.", en: "Return to the yard and reopen a place you have visited." },
      { ko: "전환 방식과 시간, 느린 연결을 바꿔 다시 옮겨 봅니다.", en: "Change the transition, its time, and Slow Connection, then move again." },
    ],
    reading: {
      ko: "어두워짐이 끝나면 새 장소의 그림이 메모리에 없을 때만 engine.loadAssets로 불러오고, 준비되면 runtime.dataScene.transition으로 장면을 바꿉니다. "
        + "페이드는 ScreenFadeTransition이 계산하는 후처리 패스이고, 색 줄이기는 그 앞에 pixelArt 패스를 하나 더 둡니다. 씬 파일은 지금 활성인 장면입니다.",
      en: "When the fade-out ends, the new place's picture is loaded with engine.loadAssets only if it is not in memory, and runtime.dataScene.transition switches the scene once it is ready. "
        + "The fade is a post-processing pass that ScreenFadeTransition computes, and posterize adds a pixelArt pass in front of it. Scene File shows the active scene.",
    },
  },
  api: [
    { name: "engine.loadAssets", text: { ko: "새 장면에 필요한 그림을 비동기로 읽습니다.", en: "Loads the next scene's image asynchronously." } },
    { name: "ScreenFadeTransition", text: { ko: "장면 교체 전후의 페이드 투명도와 색을 계산합니다.", en: "Controls fade opacity and colour on both sides of the scene swap." } },
    { name: "runtime.dataScene.transition", text: { ko: "자원이 준비된 장면으로 전환합니다.", en: "Switches to the prepared scene." } },
  ],
};

export const sceneTransitionControls = {
  target: { ko: "이동할 곳", en: "Destination" },
  scene: { ko: "현재 씬", en: "Current Scene" },
  progress: { ko: "상태", en: "State" },
  passes: { ko: "페이드 패스", en: "Fade Passes" },
  visited: { ko: "불러온 장소", en: "Places Loaded" },
  yard: { ko: "마당", en: "Yard" },
  garden: { ko: "정원", en: "Garden" },
  cave: { ko: "수정 동굴", en: "Crystal Cave" },
  rooftop: { ko: "지붕 위", en: "Rooftops" },
  style: { ko: "전환 방식", en: "Transition" },
  black: { ko: "검게", en: "To Black" }, white: { ko: "하얗게", en: "White Flash" }, posterize: { ko: "색 줄이기", en: "Posterize" },
  seconds: { ko: "전환 시간", en: "Transition Time" },
  slow: { ko: "느린 연결", en: "Slow Connection" },
  ready: { ko: "준비됨", en: "Ready" },
  leaving: { ko: "어두워지는 중", en: "Fading Out" },
  loading: { ko: "불러오는 중", en: "Loading" },
  entering: { ko: "밝아지는 중", en: "Fading In" },
  failed: { ko: "불러오기 실패", en: "Load Failed" },
  loadStart: { ko: "로딩 시작", en: "Loading Started" },
  loadEnd: { ko: "로딩 완료", en: "Loading Finished" },
  switched: { ko: "씬 바뀜", en: "Scene Changed" },
  files: { ko: "파일", en: "Files" },
  hint: { ko: "마당 말고는 처음 방문할 때 그림을 불러옵니다.", en: "Every place but the yard loads its picture on the first visit." },
};
