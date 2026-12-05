export const pixelPerfectCopy = {
  title: { ko: "픽셀 퍼펙트", en: "Pixel-perfect Rendering" },
  summary: {
    ko: "해 질 녘 산골 철길을 작은 가상 화면에 그려 정수배로 키웁니다. 기차·구름·물레방아가 소수점 속도로 움직여 좌표 정렬의 차이가 보입니다.",
    en: "Draw a mountain railway at dusk on a small virtual screen and scale it up by whole numbers. The train, clouds, and water wheel move at fractional speeds, so snapping shows.",
  },
  observe: [
    {
      ko: "좌표 정렬을 끄면 기차의 바퀴와 창문이 한 픽셀씩 들쭉날쭉 흔들립니다. 켜면 기차 전체가 가상 픽셀 단위로 한 칸씩 움직입니다. 카메라 이동을 켜면 풍경과 기차 사이에서도 보입니다.",
      en: "Turn snapping off and the train's wheels and windows wobble a pixel here and there. Turn it on and the whole train steps one virtual pixel at a time. Turn on Camera Pan to see it between the scenery and the train too.",
    },
    {
      ko: "가상 해상도를 4:3(256 × 192)으로 바꾸면 화면 양옆에 레터박스가 생기고 배경색이 그 띠의 색입니다. 160 × 96은 픽셀이 더 커지고 그림의 픽셀이 반씩 빠집니다.",
      en: "Switch the virtual screen to 4:3 (256 × 192) and letterbox bars appear on both sides in the background color. At 160 × 96 the pixels grow and half the art's pixels drop out.",
    },
    {
      ko: "화면을 누르면 커서 아래의 가상 픽셀 한가운데에 핀이 꽂힙니다. 레터박스 위는 '바깥'이라 핀이 꽂히지 않습니다.",
      en: "Click the view and a pin lands in the middle of the virtual pixel under the cursor. Over the letterbox the cursor is Outside and no pin lands.",
    },
  ],
  about: {
    useCase: {
      ko: "도트 그림을 흐리거나 들쭉날쭉하지 않게 정수배로 보여 주고, 작은 해상도로 화면을 고정할 때",
      en: "Show pixel art at whole-number scales without blur or uneven pixels, and lock the game to a small resolution.",
    },
    steps: [
      { ko: "좌표 정렬을 끄고 켜며 기차를 보세요. 기차 속도를 3 정도로 낮추면 차이가 더 잘 보입니다.", en: "Turn snapping off and on and watch the train. Slow the train to about 3 to see it better." },
      { ko: "카메라 이동을 켜 화면을 천천히 흘려 보세요. 상태 막대의 '기차 화면 x'는 소수점 위치와, 좌표 정렬이 반올림한 픽셀입니다.", en: "Turn on Camera Pan to drift the view. Train Screen X in the status bar is the fractional position and the pixel snapping rounds it to." },
      { ko: "가상 해상도를 160 × 96, 320 × 192, 4:3, 화면 맞춤으로 바꾸고 배경색도 바꿔 보세요. 화면 맞춤만 씬을 다시 적용합니다.", en: "Switch the virtual screen between 160 × 96, 320 × 192, 4:3, and Fit, and change the background color. Only Fit applies the scene again." },
      { ko: "화면 여기저기를 눌러 핀을 꽂고, 레터박스 위도 눌러 보세요.", en: "Click around the view to place the pin, and click the letterbox too." },
    ],
    reading: {
      ko: "pixelPerfect는 width × height의 가상 화면에 먼저 그린 뒤, 캔버스에 들어가는 가장 큰 정수배로 키우고 남는 곳을 레터박스로 채웁니다. 캔버스가 가상 화면보다 작으면 정수배가 아니게 줄이고, 배율 옆에 *를 붙였습니다. "
        + "그림은 1배로 그렸고 텍스처 1픽셀이 월드 2단위라, 320 × 192에서 텍스처 1픽셀이 가상 픽셀 1개입니다. 160 × 96에서는 가상 픽셀 하나에 텍스처 2픽셀이 들어가 절반이 빠집니다. "
        + "snap을 켜면 카메라를 거친 스프라이트·타일·글자·파티클의 화면 위치를 floor(v + 0.5)로 반올림합니다. 회전하는 물레방아처럼 돌아가는 스프라이트는 기준점만 정렬되므로 바퀴살은 회전에 따라 매끄럽게 기웁니다. "
        + "가상 해상도, 정렬, 배경색은 view.setPixelPerfect로 실행 중에 바꿔 씬을 다시 적용하지 않습니다(상태 막대의 '다시 적용'). display.fit과 pixelPerfect는 함께 쓸 수 없어 화면 맞춤으로 바꿀 때만 다시 적용합니다. "
        + "커서는 pixelPerfectPresentation의 레터박스 사각형과 pixelPerfectPointToViewport로 가상 픽셀 좌표를 구합니다. 기차, 구름, 물레방아는 속도를 준 몸체이고, 연기는 굴뚝에서 나오는 파티클입니다.",
      en: "pixelPerfect draws to a width × height virtual screen first, scales it up by the largest whole number that fits the canvas, and fills the rest with a letterbox. When the canvas is smaller than the virtual screen it shrinks by a fraction, marked with * after the scale. "
        + "The art is drawn at 1× and one texture pixel is two world units, so at 320 × 192 one texture pixel is one virtual pixel. At 160 × 96 one virtual pixel covers two texture pixels and half drop out. "
        + "With snap on, the screen positions of sprites, tiles, text, and particles after the camera are rounded with floor(v + 0.5). A rotating sprite such as the water wheel snaps only its origin, so its spokes still tilt smoothly as it turns. "
        + "The virtual size, snapping, and background change while running through view.setPixelPerfect, without applying the scene again (Reapplied in the status bar). display.fit and pixelPerfect cannot be used together, so only switching to Fit applies the scene again. "
        + "The cursor's virtual pixel comes from the letterbox rectangle in pixelPerfectPresentation and pixelPerfectPointToViewport. The train, clouds, and water wheel are bodies with velocities, and the smoke is particles from the chimney.",
    },
  },
  api: [
    { name: "display.pixelPerfect { width, height, snap, background }", text: {
      ko: "가상 화면 크기, 좌표 정렬, 레터박스 색입니다. 씬 문서에 적거나 createFerrumRuntime({ pixelPerfect })로 줍니다.",
      en: "The virtual screen size, snapping, and letterbox color. Put it in the scene document or pass createFerrumRuntime({ pixelPerfect }).",
    } },
    { name: "runtime.dataScene.view.setPixelPerfect(options | false)", text: {
      ko: "실행 중에 가상 화면 설정을 바꿉니다. 렌더러와 엔진의 화면 크기가 함께 바뀌고, 씬은 그대로입니다.",
      en: "Changes the virtual screen while running. The renderer and the engine's view size change together, and the scene stays as it is.",
    } },
    { name: "renderer.pixelPerfectPresentation()", text: {
      ko: "가상 화면 크기, 배율, 정수배 여부(integerScale), 캔버스 안의 레터박스 사각형(x, y, width, height)을 줍니다.",
      en: "Returns the virtual size, the scale, whether it is a whole number (integerScale), and the letterbox rectangle in the canvas (x, y, width, height).",
    } },
    { name: "pixelPerfectPointToViewport(presentation, x, y, cssWidth, cssHeight)", text: {
      ko: "캔버스의 CSS 좌표를 가상 픽셀 좌표로 바꾸고, 레터박스 안인지(inside) 알려 줍니다.",
      en: "Turns canvas CSS coordinates into virtual pixel coordinates and says whether the point is inside the letterbox (inside).",
    } },
    { name: "runtime.dataScene.view.setZoom · setCamera", text: {
      ko: "가상 화면마다 같은 높이(월드 384)를 보이도록 배율을 맞추고, 카메라 이동으로 x를 옮깁니다.",
      en: "Sets the zoom so every virtual screen shows the same height (384 world units), and moves x for Camera Pan.",
    } },
  ],
};

export const pixelPerfectControls = {
  resolution: { ko: "가상 해상도", en: "Virtual Size" },
  fit: { ko: "화면 맞춤", en: "Fit" },
  sizeLabel: (width: number, height: number) => width * 3 === height * 4
    ? { ko: `4:3 (${width})`, en: `4:3 (${width})` }
    : { ko: `${width} × ${height}`, en: `${width} × ${height}` },
  snap: { ko: "좌표 정렬", en: "Pixel Snap" },
  speed: { ko: "기차 속도", en: "Train Speed" },
  pan: { ko: "카메라 이동", en: "Camera Pan" },
  background: { ko: "배경색", en: "Background" },
  backgrounds: {
    night: { ko: "남색", en: "Navy" },
    black: { ko: "검정", en: "Black" },
    plum: { ko: "자두색", en: "Plum" },
  },
  hint: { ko: "화면을 누르면 커서 아래 가상 픽셀에 핀을 꽂습니다.", en: "Click the view to pin the virtual pixel under the cursor." },
  scale: { ko: "확대 배율", en: "Scale" },
  letterbox: { ko: "레터박스", en: "Letterbox" },
  trainPixel: { ko: "기차 화면 x", en: "Train Screen X" },
  cursor: { ko: "커서", en: "Cursor" },
  outside: { ko: "바깥", en: "Outside" },
  reapplied: { ko: "다시 적용", en: "Reapplied" },
  on: { ko: "켜짐", en: "On" },
  off: { ko: "꺼짐", en: "Off" },
};
