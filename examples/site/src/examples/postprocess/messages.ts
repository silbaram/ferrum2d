export const postprocessCopy = {
  title: { ko: "화면 후처리", en: "Post-processing" },
  summary: { ko: "같은 야경에 빛 번짐, CRT, 가장자리 어둡게 효과를 적용합니다.", en: "Apply bloom, CRT, and vignette to the same skyline." },
  observe: [
    { ko: "Bloom은 밝은 달과 창문 주변에 빛을 더합니다.", en: "Bloom adds a glow around the bright moon and windows." },
    { ko: "CRT는 화면을 굽히고 가는 줄을 넣습니다.", en: "CRT curves the picture and adds scanlines." },
    { ko: "Vignette는 화면 가장자리를 어둡게 합니다.", en: "Vignette darkens the edges of the screen." },
  ],
  about: {
    useCase: { ko: "그림을 모두 그린 뒤 화면 전체의 분위기를 바꿀 때", en: "Change the tone of the whole image after the scene has been drawn." },
    steps: [
      { ko: "원본을 본 뒤 효과를 하나 고르세요.", en: "Start with the original, then choose a single effect." },
      { ko: "강도를 바꿔 달과 건물 가장자리를 비교하세요.", en: "Adjust the strength and inspect the moon and building edges." },
      { ko: "원본이나 강도 0에서 후처리 패스가 0인지 보세요.", en: "Check that Original or zero strength uses zero post-processing passes." },
    ],
    reading: { ko: "씬에는 같은 스프라이트가 남습니다. 상태 막대는 렌더러가 실행한 후처리 패스만 따로 보여 줍니다.", en: "The same sprite remains in the scene. The status bar separately counts the renderer's post-processing passes." },
  },
  api: [
    { name: "renderer.setPostProcess", text: { ko: "다음 프레임에 적용할 효과와 강도를 고릅니다.", en: "Sets the effect and strength for subsequent frames." } },
    { name: "rendererStats.postProcessPassCount", text: { ko: "실행한 화면 효과의 패스 수를 읽습니다.", en: "Reads the number of post-processing passes executed." } },
  ],
};

export const postprocessControls = {
  effect: { ko: "화면 효과", en: "Effect" },
  strength: { ko: "강도", en: "Strength" },
  original: { ko: "원본", en: "Original" },
  bloom: { ko: "Bloom", en: "Bloom" },
  crt: { ko: "CRT", en: "CRT" },
  vignette: { ko: "Vignette", en: "Vignette" },
  passes: { ko: "후처리 패스", en: "Post-process Passes" },
  hint: { ko: "달과 창문, 화면 구석을 비교하세요.", en: "Compare the moon, windows, and screen corners." },
};
