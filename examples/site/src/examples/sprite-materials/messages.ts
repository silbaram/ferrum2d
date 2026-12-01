export const spriteMaterialsCopy = {
  title: { ko: "스프라이트 표현", en: "Sprite Materials" },
  summary: { ko: "같은 스프라이트에 팔레트, 피격 색, 외곽선을 적용합니다.", en: "Apply a palette, hit color, and outline to the same sprites." },
  observe: [
    { ko: "팔레트 교체는 몸통과 부품의 지정된 색만 바꿉니다.", en: "Palette replacement changes only the selected shell and trim colors." },
    { ko: "피격 색은 실루엣을 유지한 채 붉은색을 섞습니다.", en: "The hit color mixes in red while preserving the silhouette." },
    { ko: "외곽선을 켜면 스프라이트의 가장자리에 선이 생깁니다.", en: "The outline adds a border to the edges of each sprite." },
  ],
  about: {
    useCase: { ko: "진영 표시, 피격 표시, 선택한 물체 강조", en: "Show team colors, indicate a hit, or highlight a selected object." },
    steps: [
      { ko: "팔레트 교체를 선택해 몸통 색을 바꿉니다.", en: "Select Palette Swap to recolor the shell." },
      { ko: "피격 색과 외곽선을 번갈아 켭니다.", en: "Switch between Hit Color and Outline." },
      { ko: "원본으로 돌아가 화면과 드로우 콜을 비교합니다.", en: "Return to Original and compare the view and draw calls." },
    ],
    reading: { ko: "세 로봇은 크기만 다르고 같은 텍스처를 씁니다.", en: "The three robots have different sizes and share one texture." },
  },
  api: [
    { name: "renderer.setSpriteMaterial", text: { ko: "스프라이트 재질을 바꿉니다.", en: "Changes the sprite material." } },
    { name: "paletteSwap", text: { ko: "해당 텍스처의 지정된 색을 교체합니다.", en: "Replaces selected colors in a texture." } },
    { name: "colorMix / outline", text: { ko: "피격 색 혼합과 가장자리 선을 설정합니다.", en: "Configure the hit color mix and edge outline." } },
  ],
};
export const spriteMaterialsControls = {
  material: { ko: "스프라이트 재질", en: "Sprite Material" },
  original: { ko: "원본", en: "Original" }, palette: { ko: "팔레트 교체", en: "Palette Swap" },
  hit: { ko: "피격 색", en: "Hit Color" }, outline: { ko: "외곽선", en: "Outline" },
};
