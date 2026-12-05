export const postprocessCopy = {
  title: { ko: "화면 후처리", en: "Post-processing" },
  summary: {
    ko: "비 오는 밤의 네온 오락실 거리를 다 그린 뒤, 화면 전체에 빛 번짐·CRT·가장자리 어둡게·글리치·픽셀 아트 효과를 하나씩 또는 겹쳐 적용합니다.",
    en: "Once a rainy neon arcade street is drawn, apply bloom, CRT, vignette, glitch, or pixel art to the whole picture, one at a time or stacked.",
  },
  observe: [
    {
      ko: "Bloom은 네온 간판·켜진 창·자동차 전조등처럼 밝은 곳에서만 빛이 번지고, 어두운 벽과 비는 그대로입니다. 깜빡이는 간판이 꺼지면 번짐도 사라집니다.",
      en: "Bloom spreads only from bright places such as the neon signs, lit windows, and headlamps; the dark walls and rain stay as they are. When a blinking sign goes out, its glow goes too.",
    },
    {
      ko: "움직임을 끄면 같은 그림에서 효과를 비교할 수 있습니다. 겹치기는 Bloom·CRT·Vignette 세 패스를 차례로 실행해 후처리 패스가 3이 됩니다.",
      en: "Turn Motion off to compare the effects on the same picture. Stack runs Bloom, CRT, and Vignette in turn, so the post-process pass count reads 3.",
    },
  ],
  about: {
    useCase: { ko: "장면을 다 그린 뒤 화면 전체의 분위기나 화면 연출을 바꿀 때", en: "Change the mood of the whole picture, or add screen effects, after the scene is drawn." },
    steps: [
      { ko: "원본을 본 뒤 효과를 하나 고르세요.", en: "Start with the original, then pick an effect." },
      { ko: "강도를 바꾸고, 움직임을 꺼서 간판과 화면 구석을 같은 그림으로 비교하세요.", en: "Change the strength, and turn Motion off to compare the signs and corners on the same picture." },
      { ko: "겹치기에서 후처리 패스가 3인지, 원본이나 강도 0에서 0인지 보세요.", en: "Check that Stack uses three passes and that Original or zero strength uses none." },
    ],
    reading: {
      ko: "씬은 그대로이고 렌더러가 그린 화면에 패스를 차례로 적용합니다. 런타임의 postProcess에 함수를 넘기면 매 프레임 효과를 고를 수 있어, 글리치의 seed를 바꿔 띠가 계속 움직입니다. "
        + "고른 효과와 강도는 씬 변수(screen.effect·screen.strength)에 적어 두며, 상태 막대는 렌더러가 실행한 후처리 패스 수를 따로 보여 줍니다.",
      en: "The scene stays the same; the renderer applies the passes in turn to the drawn picture. Passing a function as the runtime's postProcess picks the effect every frame, so the glitch's seed changes and its bands keep moving. "
        + "The chosen effect and strength are kept in scene variables (screen.effect, screen.strength), and the status bar counts the post-process passes the renderer ran.",
    },
  },
  api: [
    { name: "createFerrumRuntime({ postProcess })", text: {
      ko: "효과 하나·효과 배열(겹치기)·false를 넘기거나, 매 프레임 그것을 돌려주는 함수를 넘깁니다.",
      en: "Takes one effect, an array of effects (stacked), or false, or a function that returns one every frame.",
    } },
    { name: "bloom / crt / vignette / glitch / pixelArt", text: {
      ko: "효과마다 threshold·curvature·intensity·seed·levels 같은 값을 받습니다.",
      en: "Each effect takes its own values, such as threshold, curvature, intensity, seed, or levels.",
    } },
    { name: "rendererStats.postProcessPassCount", text: { ko: "실행한 화면 효과의 패스 수를 읽습니다.", en: "Reads the number of post-processing passes run." } },
  ],
};

export const postprocessControls = {
  effect: { ko: "화면 효과", en: "Effect" },
  strength: { ko: "강도", en: "Strength" },
  motion: { ko: "움직임", en: "Motion" },
  original: { ko: "원본", en: "Original" },
  bloom: { ko: "Bloom", en: "Bloom" },
  crt: { ko: "CRT", en: "CRT" },
  vignette: { ko: "Vignette", en: "Vignette" },
  glitch: { ko: "Glitch", en: "Glitch" },
  pixelArt: { ko: "픽셀 아트", en: "Pixel Art" },
  stack: { ko: "겹치기", en: "Stack" },
  passes: { ko: "후처리 패스", en: "Post-process Passes" },
  hint: { ko: "간판·전조등과 화면 구석을 비교하세요. 움직임을 끄면 같은 그림으로 비교할 수 있습니다.", en: "Compare the signs, headlamps, and corners. Turn Motion off to compare on the same picture." },
};
