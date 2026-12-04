export const animationCopy = {
  title: { ko: "스프라이트 애니메이션", en: "Sprite Animation" },
  summary: { ko: "관측소의 신호등에서 클립과 재생 속도를 바꿔 보세요.", en: "Change the weather beacon's animation clip and playback speed." },
  observe: [
    { ko: "아래 필름띠에서 지금 재생하는 칸을 보세요. 대기는 렌즈가 돌고, 신호는 반사판이 펼쳐집니다.", en: "The strip highlights the frame on screen. Idle rotates the lens cage and Signal opens the reflectors." },
    { ko: "반복을 끄면 끝 프레임에서 멈춥니다.", en: "Turn looping off to hold on the last frame." },
    { ko: "별이 켜지는 세 번째 프레임에서 이벤트가 남습니다.", en: "The event log marks the third frame, when the star lights up." },
  ],
  about: {
    useCase: { ko: "캐릭터 동작이나 기계처럼 그림 여러 장을 차례로 보일 때", en: "Play a sequence of drawings for a character or machine." },
    steps: [
      { ko: "신호를 골라 주황색 클립으로 바꾸세요.", en: "Choose Signal to switch to the orange clip." },
      { ko: "초당 프레임을 줄여 별이 켜지는 장면을 보세요.", en: "Lower the frame rate to see the star turn on." },
      { ko: "반복을 끄고 재생이 끝날 때까지 기다리세요. 캔버스를 누르면 다시 재생합니다.", en: "Turn off looping and wait for the clip to finish. Click or tap the canvas to play it again." },
    ],
    reading: { ko: "프레임 번호와 완료 상태는 엔진에서 읽습니다. 표식은 세 번째 프레임에 들어간 횟수입니다.", en: "The engine reports the frame and completion state. Markers count entries into the third frame." },
  },
  api: [
    { name: "components.visual.animationSet", text: { ko: "시트 좌표, 재생 속도, 반복 여부를 씬 문서에 적습니다.", en: "Defines sheet coordinates, playback rate, and looping in the scene." } },
    { name: "engine.dataSceneSpriteAnimationState", text: { ko: "현재 프레임과 완료 여부를 읽습니다.", en: "Reads the current frame and completion state." } },
    { name: "frame.gameplayEvents", text: { ko: "프레임 진입과 재생 완료를 받습니다.", en: "Receives frame entries and playback completion." } },
  ],
};

export const animationControls = {
  clip: { ko: "클립", en: "Clip" },
  idle: { ko: "대기", en: "Idle" },
  signal: { ko: "신호", en: "Signal" },
  fps: { ko: "초당 프레임", en: "Frames per Second" },
  loop: { ko: "반복", en: "Loop" },
  hint: { ko: "화면을 누르거나 화면에서 Enter를 누르면 처음부터 재생합니다.", en: "Tap the view or focus it and press Enter to restart the clip." },
  frame: { ko: "프레임", en: "Frame" },
  markers: { ko: "표식", en: "Markers" },
  strip: { ko: "프레임 띠", en: "Frame Strip" },
  marker: { ko: "별 점등", en: "Star lit" },
  playing: { ko: "재생 중", en: "Playing" },
  finished: { ko: "재생 완료", en: "Finished" },
};
