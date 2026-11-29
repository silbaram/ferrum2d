export const audioCopy = {
  title: { ko: "소리", en: "Spatial Audio" },
  summary: { ko: "음원을 옮겨 소리가 들리는 방향과 거리 차이를 들어 봅니다.", en: "Move a sound source to hear how direction and distance change." },
  observe: [
    { ko: "재생을 한 번 눌러야 소리가 시작됩니다.", en: "Sound starts only after you turn on playback." },
    { ko: "음원을 양옆으로 옮기면 소리가 들리는 방향이 바뀝니다.", en: "Moving the source sideways changes its stereo position." },
    { ko: "음원을 헤드폰 표식에서 멀리 두면 소리가 작아집니다.", en: "Moving the source away from the headphones makes it quieter." },
  ],
  about: {
    useCase: { ko: "게임에서 상대나 환경의 소리가 들리는 곳을 표현할 때", en: "Make game sounds come from their positions in the scene." },
    steps: [
      { ko: "재생을 켜서 신호음을 들어 보세요.", en: "Turn playback on to hear the beacon." },
      { ko: "음원 X를 왼쪽이나 오른쪽 끝으로 옮기세요.", en: "Move Source X to either side." },
      { ko: "앞 거리를 바꿔 같은 음원의 크기를 비교하고, 재생을 꺼 보세요.", en: "Change the forward distance to compare loudness, then turn playback off." },
    ],
    reading: { ko: "헤드폰은 듣는 위치입니다. 상태 막대는 음원의 방향·거리와 재생 중인 공간 음성을 보여 줍니다.", en: "The headphones mark the listener. The status bar shows the source direction, distance, and active spatial voices." },
  },
  api: [
    { name: "AudioManager.unlock · loadSound", text: { ko: "사용자 입력 뒤에 오디오를 열고 소리 파일을 불러옵니다.", en: "Unlocks audio and loads the sound after input." } },
    { name: "AudioManager.playSpatial · SpatialAudioVoice.setPose", text: { ko: "거리 감쇠를 적용해 재생하고, 같은 음성을 옮깁니다.", en: "Plays with distance attenuation and moves the same voice." } },
  ],
};

export const audioControls = {
  play: { ko: "재생", en: "Playback" },
  x: { ko: "음원 X", en: "Source X" },
  depth: { ko: "앞 거리", en: "Forward Distance" },
  direction: { ko: "방향", en: "Direction" },
  distance: { ko: "음원 거리", en: "Source Distance" },
  voices: { ko: "활성 음성", en: "Active Voices" },
  pending: { ko: "불러오는 중", en: "Loading" },
  off: { ko: "정지", en: "Stopped" },
  on: { ko: "공간 재생", en: "Spatial Playback" },
  fallback: { ko: "일반 재생", en: "Stereo Playback" },
  failed: { ko: "재생 오류", en: "Playback Failed" },
  left: { ko: "왼쪽", en: "Left" },
  right: { ko: "오른쪽", en: "Right" },
  center: { ko: "가운데", en: "Center" },
  hint: { ko: "재생을 켠 뒤 음원의 위치를 바꾸세요.", en: "Turn playback on and move the source." },
};
