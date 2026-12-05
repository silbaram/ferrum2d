export const pixelPostprocessCopy = {
  title: { ko: "도트 후처리", en: "Pixel Post-Processing" },
  summary: {
    ko: "320 × 192 도트 해상도로 그린 등대 해안에 색 단계, 디더, 스캔라인을 겁니다. 팔레트 교체로 낮·노을·밤을 바꾸고 팔레트 순환으로 물결과 별을 움직입니다.",
    en: "Apply color levels, dithering, and scanlines to a lighthouse coast drawn at 320 × 192. Palette swaps turn day into sunset and night, and palette cycling moves the waves and stars.",
  },
  observe: [
    { ko: "도트 효과는 키우기 전의 320 × 192 픽셀에 걸려, 디더 무늬와 스캔라인이 그림의 픽셀과 같은 크기로 보입니다.", en: "The pixel pass runs on the 320 × 192 pixels before they are scaled up, so the dither pattern and scanlines match the size of the art's pixels." },
    { ko: "시간을 바꿔도 그림은 그대로이고 팔레트 교체가 색만 바꿉니다. 별은 낮 하늘과 한 단계 다른 색이라 밤에만 보이고, 창문은 밤에 불이 켜집니다.", en: "Changing the time keeps the textures and swaps their colors. Stars are one step off the day sky, so they only show at night, and the windows light up." },
    { ko: "바다의 물마루는 네 색을 돌려 바꾸어 움직입니다(팔레트 순환). 팔레트 표의 바다 줄에서 아래 칸 넷이 계속 바뀝니다.", en: "The wave crests move because four colors rotate (palette cycling). In the palette table, four lower chips in the Sea row keep changing." },
  ],
  about: {
    useCase: { ko: "도트 그림에 옛 화면 질감을 더하거나, 같은 그림을 시간·지역·팀마다 다른 색으로 쓸 때", en: "Add a retro screen texture to pixel art, or reuse the same art in other colors for a time of day, a region, or a team." },
    steps: [
      { ko: "시간을 바꾸거나 실행 화면을 눌러 낮·노을·밤을 넘겨 보세요. 팔레트 표는 색마다 원래 색(위)과 바뀐 색(아래)을 보여 줍니다.", en: "Change the time, or tap the live view to step through day, sunset, and night. The palette table shows each original color (top) and its replacement (bottom)." },
      { ko: "색 단계를 2~4로 줄이고 디더를 올려 하늘의 띠가 점 무늬로 섞이는 모습을 보세요.", en: "Lower Color Levels to 2–4 and raise Dither to watch the sky's bands blend into dot patterns." },
      { ko: "도트 효과를 끄면 원래 그림이 보이고, 팔레트 순환을 끄면 물결과 별이 멈춥니다.", en: "Turn off Pixel Pass to see the original art, or Palette Cycling to stop the waves and stars." },
    ],
    reading: {
      ko: "장면은 display.pixelPerfect로 320 × 192에 그린 뒤 정수 배율로 키웁니다. pixelArt 패스는 키우기 전의 픽셀에서 RGB 채널마다 색 단계를 나누고, 4 × 4 Bayer 디더와 홀수 줄 스캔라인을 더합니다. "
        + "팔레트 교체는 텍스처마다 정확히 같은 RGB를 최대 32색까지 다른 색으로 바꾸고 투명도는 그대로 둡니다. 그래서 바꿀 텍스처는 colorSpace: \"none\"으로 불러 색이 변환 없이 맞게 합니다. "
        + "색 목록은 그림 스크립트가 만든 palette.json에 있고, 예제는 0.25초마다 setSpriteMaterial을 다시 불러 물마루와 별의 색을 돌립니다. "
        + "등대 빛줄기는 6프레임 애니메이션이며 낮에는 화면 밖으로 치웁니다. 해·구름·배·갈매기는 운동학 바디로 움직입니다.",
      en: "The scene is drawn at 320 × 192 with display.pixelPerfect and scaled up by a whole number. The pixelArt pass works on those pixels before scaling: it splits each RGB channel into levels and adds 4 × 4 Bayer dithering and scanlines on odd rows. "
        + "A palette swap replaces up to 32 exact RGB colors per texture and keeps their alpha, so the recolored textures load with colorSpace: \"none\" to keep their colors unconverted. "
        + "The color lists are in palette.json, written by the art script, and the example calls setSpriteMaterial again every 0.25 seconds to rotate the crest and star colors. "
        + "The lighthouse beam is a six-frame animation, moved off screen in the daytime. The sun, clouds, boat, and gulls move on kinematic bodies.",
    },
  },
  api: [
    { name: "display.pixelPerfect", text: { ko: "장면을 320 × 192에 그리고 정수 배율로 화면에 키웁니다.", en: "Draws the scene at 320 × 192 and scales it up by a whole number." } },
    { name: "renderer.setPostProcess({ kind: \"pixelArt\", levels, dither, scanlineIntensity })", text: { ko: "색 단계, 디더, 스캔라인을 한 패스로 겁니다.", en: "Applies color levels, dithering, and scanlines in one pass." } },
    { name: "renderer.setSpriteMaterial({ paletteSwap })", text: { ko: "텍스처마다 RGB 색을 바꿉니다. 시간 바꾸기와 팔레트 순환이 모두 이 호출입니다.", en: "Replaces RGB colors per texture. Both the time of day and palette cycling use this call." } },
    { name: "textureOptions: { colorSpace: \"none\" }", text: { ko: "바꿀 색을 정확히 맞추려고 텍스처를 색 공간 변환 없이 불러옵니다.", en: "Loads a texture without color-space conversion so its colors match the swap list exactly." } },
    { name: "rendererStats.postProcessPassCount", text: { ko: "그 프레임에 실행한 후처리 패스 수입니다.", en: "Counts the post-process passes run in the frame." } },
  ],
};

export const pixelPostprocessControls = {
  time: { ko: "시간", en: "Time of Day" },
  day: { ko: "낮", en: "Day" }, sunset: { ko: "노을", en: "Sunset" }, night: { ko: "밤", en: "Night" },
  autoTime: { ko: "시간 흐름", en: "Time Passes" },
  cycle: { ko: "팔레트 순환", en: "Palette Cycling" },
  pixelPass: { ko: "도트 효과", en: "Pixel Pass" },
  levels: { ko: "색 단계", en: "Color Levels" }, dither: { ko: "디더", en: "Dither" }, scanline: { ko: "스캔라인", en: "Scanlines" },
  hint: { ko: "실행 화면을 누르거나 Enter를 누르면 다음 시간으로 넘어갑니다.", en: "Tap the live view or press Enter for the next time of day." },
  table: { ko: "팔레트 표", en: "Palette Table" },
  tableTitle: { ko: "팔레트 교체", en: "Palette Swap" },
  passes: { ko: "후처리 패스", en: "Post-Process Passes" }, swapped: { ko: "교체 색", en: "Swapped Colors" },
  textures: {
    sky: { ko: "하늘", en: "Sky" }, sea: { ko: "바다", en: "Sea" }, land: { ko: "해안", en: "Coast" }, sun: { ko: "해·달", en: "Sun" },
    cloud: { ko: "구름", en: "Cloud" }, gull: { ko: "갈매기", en: "Gulls" }, boat: { ko: "배", en: "Boat" },
  },
};
