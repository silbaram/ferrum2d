type Text2 = { ko: string; en: string };

export const animationCopy = {
  title: { ko: "스프라이트 애니메이션", en: "Sprite Animation" },
  summary: {
    ko: "마을 광장에서 풍차, 흔들리는 등불, 고양이, 걷는 아이, 상자가 저마다 다른 방식으로 프레임을 넘깁니다.",
    en: "In a village square, a windmill, swinging lanterns, a cat, a walking kid, and a chest each step through their frames in their own way.",
  },
  observe: [
    { ko: "등불 셋은 같은 클립을 다른 프레임에서 시작해 서로 어긋나게 흔들립니다. 왕복 재생이라 끝에서 되돌아옵니다.", en: "The three lanterns share one clip but start on different frames, so they swing out of step. Ping-pong playback turns them back at each end." },
    { ko: "고양이는 프레임마다 머무는 시간이 다릅니다. 오래 바라보다가 빠르게 눈을 깜빡이고 꼬리를 흔듭니다.", en: "Each of the cat's frames stays for its own time: a long stare, a quick blink, then a tail flick." },
    { ko: "아이를 거꾸로 재생하면 앞으로 가면서 다리는 뒤로 걷습니다. 가장자리에서는 flipX로 돌아섭니다.", en: "Play the kid in reverse and the legs walk backward while the kid moves forward. At each edge flipX turns the kid around." },
  ],
  about: {
    useCase: { ko: "캐릭터 동작, 돌아가는 기계, 흔들리는 장식처럼 그림 여러 장을 차례로 보일 때", en: "Play a sequence of drawings for a character, a turning machine, or a swinging decoration." },
    steps: [
      { ko: "장면에서 풍차·등불·고양이·아이를 누르거나 고르기에서 골라, 방향과 빠르기를 바꿔 보세요.", en: "Tap the mill, the lanterns, the cat, or the kid (or use Select), then change Direction and Speed." },
      { ko: "멈춤을 켜고 프레임을 옮기거나 ←·→로 한 칸씩 넘겨 보세요. 아래 필름띠가 지금 칸을 표시합니다.", en: "Turn on Pause, then move Frame or press ← and → to step one frame at a time. The strip below marks the current frame." },
      { ko: "상자를 누르거나 Enter를 누르면 한 번만 재생하는 클립으로 열리고 닫힙니다. 끝나면 이벤트 기록에 남습니다.", en: "Tap the chest or press Enter to open or close it with a clip that plays once. Each finish shows in the event log." },
    ],
    reading: {
      ko: "클립마다 fps나 frameDurationsMs(프레임별 밀리초) 중 하나를 씁니다. 풍차·등불·고양이·아이는 클립이 하나씩이고, 씬 파일의 direction이 처음 방향입니다. "
        + "updateDataSceneSpriteAnimations의 direction은 그 개체만 방향을 바꾸고 지금 보이는 프레임을 유지하며, speed는 클립 정의는 그대로 두고 그 개체의 재생 배율(0~64)만 바꿉니다. "
        + "같은 호출의 frame·paused·flipX로 프레임 넘기기, 멈춤, 돌아서기를 합니다. 씬을 다시 적용하지 않으므로 개체의 handle과 프레임이 그대로입니다. "
        + "아이와 상자의 클립은 emitEvents로 프레임 진입과 재생 완료를 frame.gameplayEvents에 보내며, 발걸음은 발이 닿는 3번째·7번째 프레임에 들어간 횟수입니다.",
      en: "Each clip uses either fps or frameDurationsMs (milliseconds per frame). The windmill, lanterns, cat, and kid have one clip each, and the scene file's direction is where they start. "
        + "updateDataSceneSpriteAnimations' direction changes the direction for that entity only and keeps the frame on screen, and speed sets that entity's playback rate (0–64) while the clip stays as authored. "
        + "The same call's frame, paused, and flipX step frames, pause, and turn around. The scene is never applied again, so every entity keeps its handle and frame. "
        + "The kid's and the chest's clips set emitEvents to send frame entries and completion to frame.gameplayEvents; Steps counts entries into frames 3 and 7, where a foot lands.",
    },
  },
  api: [
    { name: "components.visual.animationSet", text: { ko: "시트의 프레임 좌표, fps 또는 frameDurationsMs, loop, direction, emitEvents를 클립마다 적습니다.", en: "Gives each clip its frame coordinates, fps or frameDurationsMs, loop, direction, and emitEvents." } },
    { name: "engine.updateDataSceneSpriteAnimations([{ entity, clip, restart, frame, paused, flipX, speed, direction }])", text: { ko: "클립을 바꾸고, 프레임을 정하고, 멈추고, 좌우를 뒤집고, 개체마다 재생 빠르기와 방향을 바꿉니다.", en: "Switches clips, sets frames, pauses, flips, and changes each entity's playback speed and direction." } },
    { name: "engine.dataSceneSpriteAnimationState", text: { ko: "지금 클립, 프레임, 멈춤과 완료 여부를 읽습니다.", en: "Reads the current clip, frame, pause, and completion." } },
    { name: "frame.gameplayEvents", text: { ko: "spriteAnimationFrame(프레임 진입)과 spriteAnimationCompleted(재생 완료)를 받습니다.", en: "Receives spriteAnimationFrame (frame entries) and spriteAnimationCompleted (completion)." } },
  ],
};

export const animationControls = {
  select: { ko: "고르기", en: "Select" },
  blades: { ko: "풍차", en: "Mill" }, lanterns: { ko: "등불", en: "Lanterns" }, cat: { ko: "고양이", en: "Cat" }, kid: { ko: "아이", en: "Kid" },
  chest: { ko: "상자", en: "Chest" },
  direction: { ko: "방향", en: "Direction" },
  // English shows the clip's direction value itself.
  forward: { ko: "앞으로", en: "forward" }, reverse: { ko: "거꾸로", en: "reverse" }, pingpong: { ko: "왕복", en: "pingpong" },
  speed: { ko: "빠르기", en: "Speed" },
  pause: { ko: "멈춤", en: "Pause" },
  frame: { ko: "프레임", en: "Frame" },
  hint: { ko: "장면에서 누르면 고릅니다. ←·→ 한 프레임, Space 멈춤, Enter 상자 열고 닫기.", en: "Tap something to select it. ← and → step a frame, Space pauses, Enter opens or closes the chest." },
  strip: { ko: "필름띠", en: "Frame Strip" },
  labels: { ko: "이름표", en: "Labels" },
  selected: { ko: "고른 것", en: "Selected" },
  state: { ko: "상태", en: "State" },
  playing: { ko: "재생 중", en: "Playing" }, paused: { ko: "멈춤", en: "Paused" },
  steps: { ko: "발걸음", en: "Steps" },
  finished: { ko: "재생 완료", en: "Finished" },
  opened: { ko: "상자 열기", en: "Chest open" }, closed: { ko: "상자 닫기", en: "Chest close" },
  once: { ko: "한 번", en: "once" },
  durations: { ko: "칸마다 시간", en: "per-frame times" },
  starts: { ko: "시작 1·4·7", en: "starts 1, 4, 7" },
  caption: (name: Text2, direction: Text2, timing: Text2, extra?: Text2) => ({
    ko: [name.ko, direction.ko, timing.ko, extra?.ko].filter(Boolean).join(" · "),
    en: [name.en, direction.en, timing.en, extra?.en].filter(Boolean).join(" · "),
  }),
};
