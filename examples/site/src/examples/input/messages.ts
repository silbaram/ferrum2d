export const inputCopy = {
  title: { ko: "입력", en: "Input" },
  summary: {
    ko: "키보드·게임패드·화면 조작을 같은 액션으로 받아 로봇을 움직입니다.",
    en: "Move a robot with keyboard, gamepad, or on-screen controls mapped to the same actions.",
  },
  observe: [
    {
      ko: "WASD, 방향키, 게임패드 스틱, 화면 조이스틱이 모두 같은 moveX·moveY 축이 됩니다. 로봇은 축 값만 읽습니다.",
      en: "WASD, the arrow keys, a gamepad stick, and the on-screen joystick all feed the same moveX and moveY axes. The robot only reads the axes.",
    },
    {
      ko: "Space를 누를 때마다 표식이 하나 남습니다. 프레임 사이의 짧은 탭도 놓치지 않지만, 한 프레임 안에 두 번 누르면 한 번으로 셉니다.",
      en: "Each press of Space leaves one mark. Short taps between frames still count, but two presses within one frame count once.",
    },
    {
      ko: "입력 받기를 끄면 키를 누르고 있어도 로봇이 멈춥니다. 대화창처럼 게임 입력을 막을 때 씁니다.",
      en: "Turn off input and the robot stops even while you hold a key, the way a dialog blocks game input.",
    },
  ],
  about: {
    useCase: {
      ko: "여러 입력 장치를 한 번에 받고, 메뉴나 대화창이 열린 동안 게임 입력을 막을 때",
      en: "Accept several input devices at once and block game input while a menu or dialog is open.",
    },
    steps: [
      { ko: "실행 화면을 누른 뒤 WASD나 방향키로 로봇을 움직이세요. 게임패드가 있으면 스틱도 됩니다.", en: "Click the live view, then move the robot with WASD or the arrow keys. A gamepad stick works too." },
      { ko: "Space를 여러 번 눌러 표식이 누른 횟수만큼 남는지 보세요.", en: "Press Space several times and check that each press leaves a mark." },
      { ko: "키를 누른 채 입력 받기를 끄고, 다시 켠 뒤 키를 새로 눌러 보세요.", en: "Hold a key and turn off input, then turn it back on and press the key again." },
      { ko: "화면 조작을 켜고 조이스틱과 A 버튼을 마우스나 손가락으로 써 보세요.", en: "Turn on the on-screen controls and use the joystick and A button with a mouse or a finger." },
    ],
    reading: {
      ko: "왼쪽 위 입력판은 지금 눌린 액션입니다. 상태 막대의 축은 moveX·moveY 값(-1, 0, 1)이고, '누른 액션'은 지금 누르고 있는 액션 이름입니다. "
        + "이벤트 탭은 액션이 눌리고 떼어진 순간만 한 줄씩 적습니다. 누르고 있는 동안에는 줄이 늘지 않습니다. "
        + "벽과 물은 타일맵의 막는 칸이라 로봇이 지나가지 못합니다.",
      en: "The pad at the top left shows the actions held right now. The status bar shows the moveX and moveY axes (-1, 0, or 1) and the names of the held actions. "
        + "The Events tab adds a line only when an action is pressed or released, not while it is held. "
        + "Walls and water are the tile map's blocking cells, so the robot cannot cross them.",
    },
  },
  api: [
    { name: "createFerrumRuntime({ inputOptions })", text: {
      ko: "키 배치(keyBindings), 액션과 축(actionProfile), 화면 조작(virtualControls)으로 입력을 만듭니다.",
      en: "Creates input with key bindings (keyBindings), actions and axes (actionProfile), and on-screen controls (virtualControls).",
    } },
    { name: "InputManager.actionSnapshot", text: {
      ko: "프레임마다 한 번 읽습니다. 누른 액션, 축 값, 방금 눌리거나 떼어진 액션을 함께 줍니다.",
      en: "Read once a frame. Returns the held actions, the axis values, and the actions just pressed or released.",
    } },
    { name: "InputManager.setEnabled", text: {
      ko: "게임 입력을 끄고 켭니다. 끄면 입력이 비고, 다시 켠 뒤에는 새로 누른 키부터 받습니다.",
      en: "Turns game input off and on. Off clears all input; after turning it back on, only new presses count.",
    } },
    { name: "VirtualControls", text: {
      ko: "화면 조이스틱과 버튼입니다. 키보드·게임패드 입력과 합쳐져 같은 액션이 됩니다.",
      en: "An on-screen joystick and buttons, merged with keyboard and gamepad input into the same actions.",
    } },
    { name: "setPhysicsBodyVelocity", text: {
      ko: "축 값을 로봇의 속도로 넘깁니다. 벽과 물에 막히는 것은 엔진의 물리가 맡습니다.",
      en: "Passes the axis values to the robot as its velocity. The engine's physics stops it at walls and water.",
    } },
  ],
};

export const inputControls = {
  enabled: { ko: "입력 받기", en: "Accept Input" },
  onScreen: { ko: "화면 조작", en: "On-screen" },
  speed: { ko: "속도", en: "Speed" },
  playHint: { ko: "실행 화면을 누른 뒤 WASD·방향키로 움직이고 Space로 표식을 남깁니다.", en: "Click the live view, move with WASD or the arrow keys, and press Space to leave a mark." },
  axes: { ko: "축", en: "Axes" },
  held: { ko: "누른 액션", en: "Held" },
  marks: { ko: "표식", en: "Marks" },
  events: {
    pressed: { ko: "눌림", en: "Pressed" },
    released: { ko: "뗌", en: "Released" },
    inputOff: { ko: "입력 끔", en: "Input off" },
    inputOn: { ko: "입력 켬", en: "Input on" },
  },
};
