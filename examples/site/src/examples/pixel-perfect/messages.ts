export const pixelPerfectCopy = {
  title: { ko: "픽셀 퍼펙트", en: "Pixel-perfect Rendering" },
  summary: { ko: "가상 화면 크기와 좌표 정렬을 바꿔 도트의 움직임을 비교합니다.", en: "Compare movement at different virtual resolutions with and without pixel snapping." },
  observe: [
    { ko: "가상 화면이 작아지면 확대 배율이 달라집니다.", en: "A smaller virtual screen changes the presentation scale." },
    { ko: "주황 눈금을 조금씩 밀면 소수 좌표가 그리기 명령에 남습니다.", en: "Nudge the amber marker. The render command keeps the fractional coordinate." },
    { ko: "좌표 정렬을 켜면 화면에 그리는 위치가 가상 픽셀을 따라 움직입니다.", en: "Pixel snapping aligns the displayed position to virtual pixels." },
  ],
  about: {
    useCase: { ko: "도트 게임의 움직임과 정수 확대를 맞출 때", en: "Align a pixel-art game's movement and integer scaling." },
    steps: [
      { ko: "주황 눈금을 조금씩 움직여 위쪽 초록 눈금과 비교하세요.", en: "Nudge the amber marker and compare it with the green reference above." },
      { ko: "정렬을 끄고 같은 위치에서 화면이 어떻게 달라지는지 보세요.", en: "Turn snapping off and compare at the same position." },
      { ko: "가상 해상도를 바꿔 상태 막대의 실제 확대 배율을 확인하세요.", en: "Switch virtual resolutions and check the actual presentation scale." },
    ],
    reading: { ko: "월드 X는 씬 좌표, 명령 X는 래스터화 전 위치입니다. 창이 좁으면 정수 배율 대신 맞춤 축소가 적용될 수 있습니다.", en: "World X is the scene coordinate. Command X is measured before rasterization. A narrow view may scale down to fit." },
  },
  api: [
    { name: "display.pixelPerfect", text: { ko: "가상 해상도와 화면 좌표 정렬을 설정합니다.", en: "Configures virtual resolution and display snapping." } },
    { name: "renderer.pixelPerfectPresentation", text: { ko: "화면에 실제로 적용된 크기와 확대 배율을 읽습니다.", en: "Reads the applied dimensions and scale." } },
    { name: "frame.renderCommandBuffer", text: { ko: "픽셀 정렬을 적용하기 전의 엔진 명령을 읽습니다.", en: "Reads the engine command before pixel snapping." } },
  ],
};

export const pixelPerfectControls = {
  fit: { ko: "화면 맞춤", en: "Fit View" },
  resolution: { ko: "가상 해상도", en: "Virtual Resolution" },
  snap: { ko: "좌표 정렬", en: "Pixel Snap" },
  shift: { ko: "가로 이동", en: "Horizontal Offset" },
  world: { ko: "월드 X", en: "World X" },
  command: { ko: "명령 X", en: "Command X" },
  scale: { ko: "확대 배율", en: "Scale" },
  on: { ko: "켜짐", en: "On" },
  off: { ko: "꺼짐", en: "Off" },
  hint: { ko: "위 눈금은 고정입니다. 가로 이동은 아래 눈금에만 적용됩니다.", en: "The upper marker is fixed. The offset moves only the lower marker." },
};
