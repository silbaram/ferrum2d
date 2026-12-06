export const cutsceneCopy = {
  title: { ko: "컷신", en: "Cutscenes" },
  summary: {
    ko: "새벽 항구를 도는 컷신입니다. 등대에서 부두로, 다시 바다로 카메라가 지나가며 자막과 종소리·뱃고동이 순서대로 나오고, 마지막에는 카메라가 증기선을 따라 부두까지 옵니다.",
    en: "A cutscene tour of a harbour at dawn. The camera passes from the lighthouse to the pier and out to sea while subtitles, a bell, and a horn follow in order, and at the end it follows a steamer in to the pier.",
  },
  observe: [
    {
      ko: "단계가 바뀔 때마다 자막·카메라·효과음이 차례로 나오고, 상태 막대의 진행 시간과 단계가 시퀀스를 그대로 보여 줍니다. 효과음은 둘러보기를 누른 뒤에 불러옵니다.",
      en: "Each step brings its subtitle, camera move, or sound in turn, and the status bar's time and step read the sequence directly. The sounds load only after you start the tour.",
    },
    {
      ko: "동작 감소를 켜면 카메라와 배가 단계의 끝 자리로 바로 바뀌고, 등대 빛줄기와 갈매기도 멈춥니다. 건너뛰면 배가 부두에 닿은 마지막 화면으로 갑니다.",
      en: "With reduced motion the camera and the steamer cut straight to each step's end, and the lighthouse beam and the gulls hold still. Skipping goes to the final view with the steamer at the pier.",
    },
  ],
  about: {
    useCase: { ko: "장면 소개, 이야기 연출, 보스 등장처럼 시간에 맞춰 흐르는 연출", en: "Timed sequences such as scene introductions, story moments, and boss entrances." },
    steps: [
      { ko: "둘러보기를 눌러 컷신을 끝까지 봅니다.", en: "Start the tour and watch it to the end." },
      { ko: "동작 감소를 켜고 다시 둘러보며 카메라 이동을 비교합니다.", en: "Turn on reduced motion and tour again to compare the camera moves." },
      { ko: "건너뛰고 진행 시간, 카메라 X, 배 X를 확인합니다.", en: "Skip, then check the time, camera X, and ship X." },
    ],
    reading: {
      ko: "시퀀스는 자막(dialogue), 카메라(camera), 효과음(audio) 명령을 시간 순서로 이어 붙인 목록입니다. 플레이어는 지금 단계와 그 진행률만 알려 주고, "
        + "예제가 그 값으로 카메라와 배 자리를 정합니다. 진행 시간과 단계는 시퀀스의 값, 카메라 X와 배 X는 실행 화면의 현재 좌표입니다.",
      en: "A sequence is a list of subtitle (dialogue), camera, and sound (audio) commands laid end to end in time. The player reports the current step and its progress, "
        + "and the example uses them to place the camera and the steamer. Time and step come from the sequence; camera X and ship X are the view's current positions.",
    },
  },
  api: [
    { name: "CutsceneSequencePlayer", text: { ko: "시간에 맞춰 연출 단계를 진행하고 지금 단계와 진행률을 알려 줍니다.", en: "Advances timed sequence commands and reports the current step and its progress." } },
    { name: "resolveAccessibilityOptions", text: { ko: "동작 감소 설정을 읽습니다.", en: "Resolves the reduced motion preference." } },
    { name: "AudioManager.loadSound", text: { ko: "재생을 누른 뒤 효과음을 불러옵니다.", en: "Loads the sounds after the play gesture." } },
  ],
};
export const cutsceneControls = {
  playback: { ko: "컷신 조작", en: "Sequence" },
  play: { ko: "둘러보기", en: "Start Tour" }, skip: { ko: "건너뛰기", en: "Skip" },
  reduced: { ko: "동작 감소", en: "Reduced Motion" },
  time: { ko: "진행 시간", en: "Time" }, step: { ko: "단계", en: "Step" },
  state: { ko: "컷신 상태", en: "Sequence State" }, camera: { ko: "카메라 X", en: "Camera X" },
  shipX: { ko: "배 X", en: "Ship X" }, cues: { ko: "효과음", en: "Sound Cues" },
  idle: { ko: "대기", en: "Ready" }, loading: { ko: "음원 준비", en: "Loading Audio" },
  playing: { ko: "재생 중", en: "Playing" }, completed: { ko: "완료", en: "Complete" },
  skipped: { ko: "건너뜀", en: "Skipped" },
  start: { ko: "둘러보기를 눌러 시작하세요.", en: "Start the tour when you are ready." },
  lighthouse: { ko: "등대 불빛이 새벽 바다를 쓸고 지나갑니다.", en: "The lighthouse sweeps the dawn sea." },
  pier: { ko: "항구 종이 첫 배를 부릅니다.", en: "The harbour bell calls the first boat." },
  ship: { ko: "증기선이 뱃고동으로 답합니다.", en: "A steamer answers with its horn." },
  docked: { ko: "첫 배가 부두에 닿았습니다.", en: "The first boat is at the pier." },
  end: { ko: "새벽 항구를 모두 둘러봤습니다.", en: "That was the whole harbour at dawn." },
};
