export const cutsceneCopy = {
  title: { ko: "컷신", en: "Cutscenes" },
  summary: { ko: "두 관측소를 돌아보는 컷신에서 자막, 카메라, 효과음의 순서를 확인합니다.", en: "Tour two stations and see how subtitles, camera moves, and sound follow the sequence." },
  observe: [
    { ko: "자막과 효과음이 순서에 맞춰 나옵니다.", en: "Subtitles and a sound cue follow the sequence." },
    { ko: "동작 감소를 켜면 카메라가 다음 관측소로 바로 바뀝니다.", en: "Reduced motion cuts directly to the next station." },
    { ko: "건너뛰면 마지막 화면으로 이동하고 재생이 끝납니다.", en: "Skipping shows the final view and ends playback." },
  ],
  about: {
    useCase: { ko: "장면 소개와 이야기 연출", en: "Scene introductions and scripted story moments." },
    steps: [
      { ko: "둘러보기를 눌러 컷신을 재생합니다.", en: "Start the tour to play the cutscene." },
      { ko: "동작 감소를 바꿔 같은 관측소 이동을 비교합니다.", en: "Change reduced motion and compare the same camera move." },
      { ko: "건너뛰고 진행 시간과 마지막 자막을 확인합니다.", en: "Skip and check the elapsed time and final subtitle." },
    ],
    reading: { ko: "경과 시간과 단계는 시퀀스의 값입니다. 카메라 X는 실행 화면의 현재 좌표입니다.", en: "Time and step come from the sequence. Camera X is the actual view position." },
  },
  api: [
    { name: "CutsceneSequencePlayer", text: { ko: "시간에 맞춰 연출 단계를 진행합니다.", en: "Advances timed sequence commands." } },
    { name: "resolveAccessibilityOptions", text: { ko: "동작 감소 설정을 읽습니다.", en: "Resolves the reduced motion preference." } },
    { name: "AudioManager.loadSound", text: { ko: "재생을 누른 뒤 효과음을 불러옵니다.", en: "Loads the cue after the play gesture." } },
  ],
};
export const cutsceneControls = {
  playback: { ko: "컷신 조작", en: "Sequence" },
  play: { ko: "둘러보기", en: "Start Tour" }, skip: { ko: "건너뛰기", en: "Skip" },
  reduced: { ko: "동작 감소", en: "Reduced Motion" },
  time: { ko: "진행 시간", en: "Time" }, step: { ko: "단계", en: "Step" },
  state: { ko: "컷신 상태", en: "Sequence State" }, camera: { ko: "카메라 X", en: "Camera X" },
  cues: { ko: "효과음", en: "Sound Cues" },
  idle: { ko: "대기", en: "Ready" }, loading: { ko: "음원 준비", en: "Loading Audio" },
  playing: { ko: "재생 중", en: "Playing" }, completed: { ko: "완료", en: "Complete" },
  skipped: { ko: "건너뜀", en: "Skipped" },
  start: { ko: "둘러보기를 눌러 시작하세요.", en: "Start the tour when you are ready." },
  left: { ko: "왼쪽 관측소에서 신호를 기다립니다.", en: "Wait for a signal at the west station." },
  right: { ko: "오른쪽 관측소가 신호를 받았습니다.", en: "The east station received the signal." },
  end: { ko: "두 관측소를 모두 둘러봤습니다.", en: "Both stations have checked in." },
};
