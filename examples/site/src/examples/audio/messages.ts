export const audioCopy = {
  title: { ko: "소리", en: "Spatial Audio" },
  summary: {
    ko: "숲속 공터에서 탐사 로봇을 걸려 시냇물·모닥불·새소리가 들리는 방향과 크기가 로봇 위치에 따라 바뀌는 것을 들어 봅니다.",
    en: "Walk a scout robot around a forest clearing and hear the brook, the campfire, and a bird change direction and loudness with where it stands.",
  },
  observe: [
    {
      ko: "재생을 켠 뒤 로봇을 모닥불 쪽으로 걸리면 불 소리가 커지고, 시냇물 소리는 반대쪽 귀로 옮겨 가며 작아집니다.",
      en: "Turn playback on and walk the robot toward the campfire: the fire grows louder while the brook moves to the other ear and fades.",
    },
    {
      ko: "실선 원은 소리가 줄기 시작하는 기준 거리, 점선 원은 소리가 절반이 되는 거리입니다. 직선 감쇠는 멀리까지 들리다가 끝에서 끊기고, 역수 감쇠는 가까이에서 빨리 줄어듭니다.",
      en: "The solid ring is the reference distance where the sound starts to fade, and the dashed ring is where it falls to half. Linear fading carries far and stops at the end; inverse fading drops fast near the source.",
    },
  ],
  about: {
    useCase: { ko: "게임 속 물체나 환경의 소리가 그 자리에서 들리게 할 때", en: "Make sounds in a game come from the things and places that make them." },
    steps: [
      { ko: "재생을 켜세요. 헤드폰으로 들으면 방향이 더 잘 들립니다.", en: "Turn playback on. Headphones make the direction easier to hear." },
      { ko: "화면을 눌러 로봇을 걸리거나 방향키로 움직이세요.", en: "Press the view to walk the robot there, or use the arrow keys." },
      { ko: "거리 감쇠·기준 거리·패닝을 바꿔 같은 자리의 소리를 비교하세요.", en: "Change the distance model, reference distance, and panning, and compare the same spot." },
    ],
    reading: {
      ko: "로봇이 듣는 위치(listener)이고, 세 음원은 씬 좌표에 고정된 반복 소리입니다. createSpatialAudioScene이 매 프레임 로봇과 음원의 위치를 한 번에 읽어 Web Audio의 PannerNode를 옮깁니다. "
        + "소리 파일은 재생을 처음 켤 때 불러오며, 감쇠·패닝 설정은 음성을 만들 때 정해지므로 설정을 바꾸면 음성을 다시 시작합니다. 소리 설정은 씬 문서와 따로 보관합니다.",
      en: "The robot is the listener, and the three sources are looping sounds fixed at scene positions. createSpatialAudioScene reads the robot's and sources' positions together each frame and moves Web Audio PannerNodes. "
        + "The sound files load the first time playback is turned on. Fading and panning are set when a voice starts, so changing them starts the voices again. The sound setup is kept apart from the scene document.",
    },
  },
  api: [
    { name: "AudioManager.unlock · loadSound", text: { ko: "사용자 입력 뒤에 오디오를 열고 소리 파일을 불러옵니다.", en: "Unlocks audio after input and loads the sound files." } },
    { name: "createSpatialAudioScene({ listener, sources })", text: {
      ko: "듣는 개체와 음원 위치·감쇠 설정을 묶고, update()마다 위치를 반영합니다.",
      en: "Binds the listening entity and each source's position and fading, and applies the positions on every update().",
    } },
    { name: "distanceModel · refDistance · panningModel", text: {
      ko: "거리에 따른 소리 크기 계산 방식, 줄기 시작하는 거리, 좌우 배치 방식을 고릅니다.",
      en: "Pick how loudness falls with distance, where it starts to fall, and how sound is placed left and right.",
    } },
  ],
};

export const audioControls = {
  play: { ko: "재생", en: "Playback" },
  model: { ko: "거리 감쇠", en: "Distance Model" },
  models: [{ ko: "역수", en: "Inverse" }, { ko: "직선", en: "Linear" }],
  reference: { ko: "기준 거리", en: "Reference Distance" },
  panning: { ko: "패닝", en: "Panning" },
  pannings: [{ ko: "균등 파워", en: "Equal Power" }, { ko: "HRTF", en: "HRTF" }],
  ranges: { ko: "들리는 범위", en: "Ranges" },
  nearest: { ko: "가까운 소리", en: "Nearest Sound" },
  distance: { ko: "거리", en: "Distance" },
  voices: { ko: "활성 음성", en: "Active Voices" },
  sources: {
    stream: { ko: "시냇물", en: "Brook" },
    fire: { ko: "모닥불", en: "Campfire" },
    bird: { ko: "새", en: "Bird" },
  },
  pending: { ko: "불러오는 중", en: "Loading" },
  off: { ko: "정지", en: "Stopped" },
  on: { ko: "공간 재생", en: "Spatial Playback" },
  fallback: { ko: "일반 재생", en: "Stereo Playback" },
  failed: { ko: "재생 오류", en: "Playback Failed" },
  hint: { ko: "재생을 켠 뒤 화면을 눌러 로봇을 걸리세요. 방향키로도 움직입니다.", en: "Turn playback on, then press the view to walk the robot. The arrow keys work too." },
};
