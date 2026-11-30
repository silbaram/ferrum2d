export const pixelPostprocessCopy = {
  title: { ko: "도트 후처리", en: "Pixel Post-Processing" },
  summary: { ko: "풍경의 색을 줄이고 디더와 스캔라인을 비교합니다.", en: "Reduce the colors of a landscape and compare dithering and scanlines." },
  observe: [
    { ko: "색 단계를 줄이면 하늘의 그라데이션이 띠처럼 나뉩니다.", en: "Fewer color levels turn the sky gradient into bands." },
    { ko: "디더는 색 경계에 도트 무늬를, 스캔라인은 어두운 가로줄을 더합니다.", en: "Dither adds a dot pattern at color boundaries, and scanlines add dark horizontal rows." },
    { ko: "팔레트 교체는 등대의 세 색에만 적용합니다.", en: "Palette swap affects three colors on the beacon alone." },
  ],
  about: {
    useCase: { ko: "도트 그림의 색 단계를 조절하거나 화면 질감을 더할 때", en: "Reduce the color levels or add screen texture to pixel artwork." },
    steps: [
      { ko: "도트 효과를 켜고 색 단계를 줄입니다.", en: "Enable Pixel Pass and lower Color Levels." },
      { ko: "디더와 스캔라인의 강도를 바꿉니다.", en: "Adjust the dither and scanline strengths." },
      { ko: "도트 효과를 끄고 팔레트 교체만 적용해 등대의 색을 비교합니다.", en: "Disable Pixel Pass and switch Palette Swap on by itself to compare the beacon." },
    ],
    reading: { ko: "색 단계는 RGB 채널마다 적용합니다. 상태 막대의 교체 색 수는 등대에 지정한 색만 셉니다.", en: "Color Levels applies per RGB channel. Swapped Colors counts the entries assigned to the beacon." },
  },
  api: [
    { name: "renderer.setPostProcess", text: { ko: "'pixelArt' 패스로 양자화, 디더, 스캔라인을 적용합니다.", en: "Applies quantization, dithering, and scanlines through the pixelArt pass." } },
    { name: "renderer.setSpriteMaterial", text: { ko: "후처리 전에 등대 그림의 색을 바꿉니다.", en: "Changes colors in the beacon before post-processing." } },
    { name: "rendererStats.postProcessPassCount", text: { ko: "그 프레임에 실행한 후처리 패스 수입니다.", en: "Counts the post-process passes executed in the frame." } },
  ],
};
export const pixelPostprocessControls = {
  pixelPass: { ko: "도트 효과", en: "Pixel Pass" },
  levels: { ko: "색 단계", en: "Color Levels" }, dither: { ko: "디더", en: "Dither" },
  scanline: { ko: "스캔라인", en: "Scanlines" }, paletteSwap: { ko: "팔레트 교체", en: "Palette Swap" },
  passes: { ko: "후처리 패스", en: "Post-Process Passes" }, swapped: { ko: "교체 색 수", en: "Swapped Colors" },
};
