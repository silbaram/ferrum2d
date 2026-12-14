export const inputCopy = {
  title: { ko: "입력", en: "Input" },
  summary: {
    ko: "로봇 훈련장에서 키보드·게임패드·화면 조작·마우스를 같은 액션으로 받아 걷고, 도장을 찍고, 대시하고, 신호를 보냅니다.",
    en: "In a robot training yard, keyboard, gamepad, on-screen, and mouse input become the same actions: walk, stamp, dash, and send a signal.",
  },
  observe: [
    {
      ko: "입력 흐름 판은 입력이 지나가는 길입니다. 키는 컨트롤(w·a·s·d·space·enter·mouseLeft)을 누르고, 컨트롤이 액션을, 액션이 moveX·moveY 축을 만듭니다. Shift는 물리 키(code) 바인딩이라 컨트롤을 거치지 않고 dash로 바로 가고, 게임패드 X 버튼도 dash에 바로 묶였습니다.",
      en: "The Input Flow panel is the path input takes. Keys press controls (w, a, s, d, space, enter, mouseLeft), controls make actions, and actions make the moveX and moveY axes. Shift is a physical-key (code) binding, so it reaches dash without a control, and the gamepad's X button is bound to dash directly.",
    },
    {
      ko: "Space는 누르는 순간 한 번, Enter는 누르는 동안 충전하고 떼는 순간 신호 링을 보냅니다. 오래 누를수록 링이 넓습니다. 프레임 사이의 짧은 탭도 놓치지 않습니다.",
      en: "Space acts once on the press. Enter charges while held and sends a signal ring on release; a longer hold sends a wider ring. A tap shorter than a frame still counts.",
    },
    {
      ko: "바닥을 누르면 mouseLeft 컨트롤과 포인터 위치로 깃발을 꽂고 로봇이 그리로 걷습니다. 걷는 중에 방향키를 누르면 키가 이깁니다.",
      en: "Click the floor and the mouseLeft control plus the pointer position plant a flag; the robot walks to it. Press a movement key on the way and the key wins.",
    },
  ],
  about: {
    useCase: {
      ko: "여러 입력 장치를 한 번에 받고, 누름·뗌·누르고 있기를 구분하고, 메뉴나 대화창이 열린 동안 게임 입력을 막을 때",
      en: "Accept several input devices at once, tell presses, releases, and holds apart, and block game input while a menu or dialog is open.",
    },
    steps: [
      { ko: "실행 화면을 누른 뒤 WASD나 방향키로 걸어 보세요. 게임패드가 있으면 스틱도 되고, 스틱을 조금만 기울이면 축 값이 1보다 작아 천천히 걷습니다. 입력 판에서 키 → 컨트롤 → 액션 → 축이 함께 켜집니다.", en: "Click the live view and walk with WASD or the arrow keys. A gamepad stick works too; a slight tilt gives an axis value below 1 and a slower walk. On the panel, the key's control, action, and axis light together." },
      { ko: "도장 매트에서 Space를 여러 번 누르세요. 누른 횟수만큼 도장이 찍히고, 16개를 넘으면 오래된 것부터 옮겨 찍습니다.", en: "Press Space several times on the stamp mat. Each press leaves a stamp; past 16, the oldest one moves." },
      { ko: "대시 트랙에서 Shift(게임패드는 X)를 누르세요. 마지막으로 움직인 방향으로 짧게 달리고 먼지가 일어납니다.", en: "Press Shift (X on a gamepad) on the dash track. The robot bursts in the direction it last moved and kicks up dust." },
      { ko: "신호기 패드에서 Enter(또는 E)를 누르고 있다가 떼세요. 로봇 위 막대가 충전 정도이고, 이벤트 탭에 beacon의 눌림과 뗌이 한 줄씩 남습니다.", en: "On the beacon pad, hold Enter (or E) and let go. The bar over the robot is the charge, and the Events tab logs beacon's press and release." },
      { ko: "깃발 연습장을 눌러 깃발을 꽂아 보세요. 걷는 중에 방향키를 누르면 깃발로 가던 길이 취소됩니다.", en: "Click the flag field to plant a flag. Press a movement key on the way and the walk to the flag is cancelled." },
      { ko: "키를 누른 채 입력 받기를 끄고, 다시 켠 뒤 키를 새로 눌러 보세요. 화면 조작을 켜면 조이스틱과 A(도장)·B(대시)·C(신호) 버튼이 나옵니다.", en: "Hold a key and turn off Accept Input, then turn it back on and press the key again. Turn on On-screen for a joystick and A (stamp), B (dash), and C (signal) buttons." },
      { ko: "이동 키를 IJKL로, 대시 키를 Q로 바꿔 보세요. 런타임을 다시 만들지 않고 바로 바뀝니다. 게임패드 데드존과 조이스틱 데드존·거리도 실행 중에 바뀝니다.", en: "Switch Move Keys to IJKL and Dash Key to Q. They change at once, without rebuilding the runtime. The gamepad deadzone and the joystick deadzone and reach change live too." },
    ],
    reading: {
      ko: "keyBindings는 키를 7개 컨트롤에 묶습니다(Enter와 E가 enter). actionProfile은 액션마다 바인딩 목록을 받고, 바인딩은 control, code(물리 키), virtualButton(화면 버튼), gamepadButton(게임패드 버튼 번호) 중 하나입니다. 축은 두 액션으로 -1, 0, 1을 만들고, gamepadAxis를 주면 스틱을 기울인 만큼의 값이 키보다 앞섭니다. "
        + "게임패드는 스틱과 버튼이 컨트롤을 누르는 또 하나의 장치입니다. gamepadMapping으로 A는 space, Start와 B는 enter로 두고, 어깨 버튼이 mouseLeft를 누르지 않게 비웠습니다. 대시는 X 버튼(표준 배치 2번)을 gamepadButton으로 dash에 바로 묶었고, 깃발(클릭)은 게임패드로 쓸 수 없습니다. "
        + "actionSnapshot은 지금 누른 액션(pressedActions), 방금 눌린 액션(justPressedActions), 방금 떼어진 액션(releasedActions)과, 같은 순간의 컨트롤과 포인터 위치(input)를 함께 줍니다. 깃발은 mouseLeft가 눌린 순간의 input.mouseX·mouseY를 screenToWorld로 월드 좌표로 바꾼 곳입니다. "
        + "도장과 깃발은 씬에 미리 둔 스프라이트를 옮기고, 먼지와 신호 링은 엔진 파티클입니다. 신호 링은 놓을 때마다 충전에 맞춰 파티클 프리셋의 끝 크기를 바꿉니다. "
        + "벽과 상자는 타일맵의 막는 칸이라 로봇이 지나가지 못합니다. 이동 키·대시 키·게임패드 데드존은 InputManager.configure로, 조이스틱 데드존·거리는 VirtualControls.configureJoystick으로 실행 중에 바꿉니다. 바꾸는 순간 누르고 있던 입력은 풀립니다.",
      en: "keyBindings ties keys to the seven controls (Enter and E both press enter). actionProfile gives each action a list of bindings, and each binding is a control, a code (a physical key), a virtualButton (an on-screen button), or a gamepadButton (a gamepad button index). An axis turns two actions into -1, 0, or 1, and with a gamepadAxis the stick's tilt wins over the keys. "
        + "A gamepad is one more device whose stick and buttons press controls. gamepadMapping makes A press space and Start or B press enter, and leaves the shoulder buttons off mouseLeft. Dash binds the X button (standard button 2) straight to dash with gamepadButton; a gamepad cannot plant a flag (click). "
        + "actionSnapshot returns the actions held now (pressedActions), just pressed (justPressedActions), and just released (releasedActions), together with the controls and pointer position at the same moment (input). The flag goes where input.mouseX and mouseY point when mouseLeft is pressed, turned into world coordinates by screenToWorld. "
        + "The stamps and the flag are sprites placed in the scene ahead of time and moved; the dust and the signal ring are engine particles. Each ring changes the particle preset's end size to match the charge. "
        + "Walls and crates are the tile map's blocking cells, so the robot cannot cross them. The move keys, the dash key, and the gamepad deadzone change while running through InputManager.configure, and the joystick deadzone and reach through VirtualControls.configureJoystick. A change releases whatever was held.",
    },
  },
  api: [
    { name: "createFerrumRuntime({ inputOptions: { keyBindings, actionProfile, virtualControls, gamepadMapping } })", text: {
      ko: "키를 컨트롤에 묶고(keyBindings), 액션과 축을 정하고(actionProfile), 화면 조작과 게임패드 버튼 배치를 더합니다. 런타임을 만들 때의 첫 설정입니다.",
      en: "Ties keys to controls (keyBindings), names the actions and axes (actionProfile), and adds the on-screen controls and the gamepad button layout. The settings the runtime starts with.",
    } },
    { name: "InputManager.configure({ keyBindings, actionProfile, gamepadDeadzone })", text: {
      ko: "실행 중에 키 배치, 액션 바인딩, 게임패드 데드존을 바꿉니다. 준 항목만 바뀌고 keyBindings는 컨트롤 단위로 덮어씁니다.",
      en: "Changes the key layout, action bindings, and gamepad deadzone while running. Only the given settings change, and keyBindings replace per control.",
    } },
    { name: "resolveInputActionProfile({ actions, axes })", text: {
      ko: "액션마다 control·code·virtualButton·gamepadButton 바인딩과 축의 gamepadAxis를 받고 검사합니다. code는 키보드 배열과 상관없는 물리 키입니다.",
      en: "Takes and checks control, code, virtualButton, and gamepadButton bindings for each action, and a gamepadAxis for each axis. A code is a physical key, whatever the keyboard layout.",
    } },
    { name: "InputManager.actionSnapshot()", text: {
      ko: "프레임마다 한 번 읽습니다. 누른 액션, 축 값, 방금 눌리거나 떼어진 액션, 같은 순간의 컨트롤과 포인터(input)를 줍니다.",
      en: "Read once a frame. Returns the held actions, the axis values, the actions just pressed or released, and the controls and pointer at the same moment (input).",
    } },
    { name: "DataSceneView.screenToWorld", text: {
      ko: "캔버스 안의 CSS 픽셀 좌표를 월드 좌표로 바꿉니다. 깃발 자리를 정할 때 씁니다.",
      en: "Turns canvas CSS pixel coordinates into world coordinates. Used to place the flag.",
    } },
    { name: "InputManager.setEnabled", text: {
      ko: "게임 입력을 끄고 켭니다. 끄면 입력이 비고, 다시 켠 뒤에는 새로 누른 키부터 받습니다.",
      en: "Turns game input off and on. Off clears all input; after turning it back on, only new presses count.",
    } },
    { name: "VirtualControls({ joystick, buttons })", text: {
      ko: "화면 조이스틱과 버튼입니다. 버튼은 컨트롤을 누르거나(controls) 액션의 virtualButton 바인딩에 바로 닿습니다.",
      en: "An on-screen joystick and buttons. A button presses controls (controls) or reaches an action's virtualButton binding directly.",
    } },
    { name: "VirtualControls.configureJoystick({ deadzone, maxDistance })", text: {
      ko: "떠 있는 조이스틱의 데드존과 손잡이가 움직이는 거리(CSS 픽셀)를 바꿉니다.",
      en: "Changes the live joystick's deadzone and how far its knob travels (CSS pixels).",
    } },
    { name: "engine.setParticlePreset · spawnParticleBurst", text: {
      ko: "대시 먼지와 신호 링을 그립니다. 링은 놓을 때마다 끝 크기를 바꾼 프리셋으로 한 번 터뜨립니다.",
      en: "Draws the dash dust and the signal ring. Each ring is one burst of a preset whose end size was just changed.",
    } },
  ],
};

export const inputControls = {
  enabled: { ko: "입력 받기", en: "Accept Input" },
  onScreen: { ko: "화면 조작", en: "On-screen" },
  speed: { ko: "속도", en: "Speed" },
  moveKeys: { ko: "이동 키", en: "Move Keys" },
  moveKeyOptions: {
    both: { ko: "WASD·방향키", en: "WASD + Arrows" },
    arrows: { ko: "방향키만", en: "Arrows Only" },
    ijkl: { ko: "IJKL", en: "IJKL" },
  },
  dashKey: { ko: "대시 키", en: "Dash Key" },
  dashKeyOptions: { shift: { ko: "Shift", en: "Shift" }, q: { ko: "Q", en: "Q" } },
  gamepadDeadzone: { ko: "게임패드 데드존", en: "Gamepad Deadzone" },
  joystickDeadzone: { ko: "조이스틱 데드존", en: "Joystick Deadzone" },
  joystickReach: { ko: "조이스틱 거리", en: "Joystick Reach" },
  playHint: {
    ko: "실행 화면을 누른 뒤 WASD·방향키로 걷고, Space 도장, Shift 대시, Enter를 누르고 있다 떼면 신호, 바닥을 누르면 깃발입니다. 게임패드는 스틱, A 도장, X 대시, B 신호입니다.",
    en: "Click the live view, walk with WASD or the arrow keys, press Space to stamp and Shift to dash, hold and release Enter to signal, and click the floor for a flag. On a gamepad: stick, A to stamp, X to dash, B to signal.",
  },
  flow: { ko: "입력 흐름", en: "Input Flow" },
  flowControls: { ko: "컨트롤", en: "Controls" },
  flowActions: { ko: "액션", en: "Actions" },
  flowAxes: { ko: "축", en: "Axes" },
  axes: { ko: "축", en: "Axes" },
  robot: { ko: "로봇", en: "Robot" },
  held: { ko: "누른 액션", en: "Held" },
  pointer: { ko: "포인터", en: "Pointer" },
  stamps: { ko: "도장", en: "Stamps" },
  dashes: { ko: "대시", en: "Dashes" },
  rings: { ko: "신호", en: "Signals" },
  events: {
    pressed: { ko: "눌림", en: "Pressed" },
    released: { ko: "뗌", en: "Released" },
    cancelled: { ko: "깃발 취소", en: "Flag cancelled" },
    inputOff: { ko: "입력 끔", en: "Input off" },
    inputOn: { ko: "입력 켬", en: "Input on" },
    rebound: { ko: "키 다시 지정", en: "Keys rebound" },
  },
};
