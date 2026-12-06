export const physicsTicksCopy = {
  title: { ko: "물리 틱과 보간", en: "Physics Ticks and Interpolation" },
  summary: {
    ko: "오락실 에어하키대에서 퍽 세 개가 미끄러지는 동안 물리를 1초에 10·30·60번 계산하고, 표시 보간을 켜고 끄며 화면이 얼마나 끊기고 얼마나 늦게 그려지는지 봅니다.",
    en: "Three pucks glide on an arcade air hockey table while the physics runs 10, 30, or 60 times a second. Turn display interpolation on and off and see how much the picture stutters and how far behind it is drawn.",
  },
  observe: [
    {
      ko: "점은 퍽이 물리 틱마다 있던 자리이고, 고리가 가장 최근 틱입니다. 위쪽 틱 전광판의 불은 틱마다 한 칸씩 옮겨 갑니다.",
      en: "The dots are where each puck was at every physics tick, and the ring is the newest tick. The lamp on the tick board above moves one step every tick.",
    },
    {
      ko: "10 Hz에서 보간을 끄면 퍽이 고리 위에 몇 프레임 멈춰 있다가 다음 고리로 건너뜁니다. '멈춘 프레임'이 80%를 넘고 '가장 큰 건너뜀'이 한 틱에 가는 거리만큼 커집니다.",
      en: "At 10 Hz without interpolation, each puck waits on its ring for several frames and then jumps to the next one. Still Frames goes above 80%, and Biggest Jump grows to the distance a puck covers in one tick.",
    },
    {
      ko: "보간을 켜면 퍽이 마지막 두 고리 사이를 매 프레임 조금씩 움직여 부드러워지지만, 가장 최근 틱보다 뒤에 그려집니다. 그 차이가 '그림 지연'입니다.",
      en: "With interpolation on, each puck moves a little every frame between the last two rings and looks smooth, but it is drawn behind the newest tick. That gap is Draw Lag.",
    },
  ],
  about: {
    useCase: {
      ko: "물리 계산 횟수를 줄여 CPU를 아끼면서도 화면은 부드럽게 보여야 할 때, 또는 고정 틱 게임에서 끊김이 왜 생기는지 설명할 때",
      en: "Run fewer physics ticks to save CPU while keeping motion smooth on screen, or explain where stutter comes from in a fixed-tick game.",
    },
    steps: [
      { ko: "'물리 틱'을 10 Hz로 바꾸고 퍽이 점에서 점으로 건너뛰는 모습과 상태 줄의 숫자를 보세요.", en: "Set Physics Ticks to 10 Hz and watch each puck jump from dot to dot, and the numbers in the status bar." },
      { ko: "'표시 보간'을 켜세요. 같은 10 Hz인데 움직임이 부드러워지고 '그림 지연'이 늘어납니다.", en: "Turn on Display Interpolation. At the same 10 Hz the motion turns smooth, and Draw Lag grows." },
      { ko: "30 Hz와 60 Hz에서 같은 비교를 해 보세요. 틱이 잦을수록 건너뜀도 지연도 줄어듭니다.", en: "Compare again at 30 Hz and 60 Hz. The more ticks, the smaller both the jumps and the lag." },
      { ko: "탁자를 누르면 가장 가까운 퍽이 그쪽으로 날아갑니다. '퍽 속도'를 올리면 차이가 더 커집니다.", en: "Press the table to send the nearest puck toward the press. Raise Puck Speed and the differences grow." },
    ],
    reading: {
      ko: "물리는 고정된 간격(틱)으로만 계산되고, 화면은 그와 상관없이 약 60프레임으로 그려집니다. 엔진은 프레임마다 흐른 시간을 모아 한 틱 이상 쌓이면 그만큼 틱을 돌리고, 남은 시간은 다음 프레임으로 넘깁니다. "
        + "보간을 끄면 마지막 틱의 자리를 그대로 그리므로, 틱이 없는 프레임에서는 그림이 멈춥니다. 보간을 켜면 직전 틱과 마지막 틱 사이를 남은 시간의 비율(보간 비율)만큼 섞어 그리므로 움직임은 매끄럽지만 최대 한 틱 늦습니다. 보간은 그리는 자리만 바꾸고 물리 결과는 바꾸지 않습니다. "
        + "틱 간격은 씬의 physics.stepSeconds이고, 엔진이 그 값과 다른 간격을 받지 않으므로 이 예제는 Hz를 바꿀 때 씬을 다시 적용하고 퍽의 자리와 속도를 이어 줍니다. 보간은 configureFixedTimestep의 interpolate로 켜고 끕니다. "
        + "숫자는 지난 1초를 셉니다. '그린 자리'는 프레임의 그리기 명령에서 읽은 퍽 스프라이트의 자리이고, 숫자를 비교하기 쉽도록 탁자가 모든 퍽을 고른 속도로 유지합니다.",
      en: "Physics runs only in fixed steps (ticks), while the screen draws about 60 frames a second regardless. Each frame the engine adds up the time that passed, runs as many ticks as fit, and carries the rest into the next frame. "
        + "Without interpolation it draws each body where the last tick left it, so a frame without a tick shows the same picture again. With interpolation it blends the previous and the last tick by the leftover fraction (the interpolation alpha): motion is smooth but up to one tick late. Interpolation changes only where things are drawn, never the physics. "
        + "The tick is the scene's physics.stepSeconds, and the engine accepts no other step, so changing the rate reapplies the scene and carries the pucks' positions and velocities over. configureFixedTimestep's interpolate turns interpolation on and off. "
        + "The numbers cover the last second. Where a puck was drawn comes from the frame's render commands, and the table keeps every puck at the chosen speed so that the numbers compare.",
    },
  },
  api: [
    { name: "engine.configureFixedTimestep", text: {
      ko: "고정 틱을 켜고, 씬의 틱 간격과 같은 stepSeconds와 함께 interpolate로 표시 보간을 고릅니다.",
      en: "Turns on fixed ticks with a stepSeconds equal to the scene's step, and chooses display interpolation with interpolate.",
    } },
    { name: "dataScene.reapply", text: {
      ko: "Hz를 바꾸면 physics.stepSeconds만 바꾼 씬을 다시 적용합니다.",
      en: "Reapplies the scene with only physics.stepSeconds changed when the rate changes.",
    } },
    { name: "frame.physics.fixedSteps", text: {
      ko: "이번 프레임에 돈 틱 수입니다. 전광판의 불과 '초당 틱'을 셉니다.",
      en: "The ticks this frame ran. It moves the tick board's lamp and counts Ticks per Second.",
    } },
    { name: "engine.createRenderCommandAccessor", text: {
      ko: "프레임의 그리기 명령에서 퍽 스프라이트가 실제로 그려진 자리를 읽습니다.",
      en: "Reads where the frame's render commands actually drew the puck sprites.",
    } },
    { name: "engine.queryUnifiedPhysicsBodyStates", text: {
      ko: "틱마다 퍽의 물리 자리와 속도를 읽어 점을 찍고, Hz를 바꿀 때 이어 줄 값을 얻습니다.",
      en: "Reads the pucks' physics positions and velocities each tick for the dots, and to carry them over when the rate changes.",
    } },
    { name: "engine.setUnifiedPhysicsVelocities", text: {
      ko: "누른 쪽으로 퍽을 보내고, 모든 퍽을 고른 속도로 유지합니다.",
      en: "Sends a puck toward a press and keeps every puck at the chosen speed.",
    } },
  ],
};

export const physicsTicksControls = {
  rateChoice: { ko: "물리 틱", en: "Physics Ticks" },
  interpolate: { ko: "표시 보간", en: "Display Interpolation" },
  speed: { ko: "퍽 속도", en: "Puck Speed" },
  hint: {
    ko: "탁자를 누르면 가장 가까운 퍽이 그쪽으로 날아갑니다.",
    en: "Press the table to send the nearest puck toward the press.",
  },
  rate: { ko: "물리 틱", en: "Physics Ticks" },
  ticksPerSecond: { ko: "초당 틱", en: "Ticks per Second" },
  stillFrames: { ko: "멈춘 프레임", en: "Still Frames" },
  biggestJump: { ko: "가장 큰 건너뜀", en: "Biggest Jump" },
  drawLag: { ko: "그림 지연", en: "Draw Lag" },
  showTicks: { ko: "틱 자리", en: "Tick Positions" },
  hit: { ko: "퍽 침", en: "Puck hit" },
  rateChanged: { ko: "물리 틱 바꿈", en: "Tick rate" },
  interpolationChanged: { ko: "표시 보간", en: "Interpolation" },
  on: { ko: "켬", en: "on" },
  off: { ko: "끔", en: "off" },
};
