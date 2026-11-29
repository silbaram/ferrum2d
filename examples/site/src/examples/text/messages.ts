export const textCopy = {
  title: { ko: "글자", en: "Bitmap Text" },
  summary: { ko: "픽셀 글꼴로 안내판에 글자를 그립니다.", en: "Draw a station sign with a bitmap font." },
  observe: [
    { ko: "글자를 바꾸면 엔진이 그리는 글리프 수가 달라집니다.", en: "Changing the word changes how many glyphs the engine draws." },
    { ko: "크기를 바꾸면 같은 글자 그림을 확대합니다.", en: "Scale changes the size of those same glyph images." },
    { ko: "가운데 점선은 정렬이 기준으로 삼는 X 좌표입니다.", en: "The dashed line marks the X coordinate used for alignment." },
  ],
  about: {
    useCase: { ko: "장면 안의 간판이나 이름표를 그릴 때", en: "Draw in-world signs or nameplates." },
    steps: [
      { ko: "글자를 바꾸고 상태 막대의 글리프 수를 보세요.", en: "Choose another word and watch the glyph count." },
      { ko: "크기를 올려 픽셀 모양을 살펴보세요.", en: "Increase the scale to inspect the pixels." },
      { ko: "왼쪽·가운데·오른쪽 정렬을 바꾸며 점선과 비교하세요.", en: "Compare the left, center, and right alignments against the dashed line." },
    ],
    reading: { ko: "씬 변수에 글자 번호, 배율, 정렬 번호를 둡니다. 월드 텍스트는 엔진 레이어 1001에 그려 안내판(1000) 앞에 둡니다.", en: "The scene variables hold the word index, scale, and alignment index. Draw the text on engine layer 1001, above the sign on layer 1000." },
  },
  api: [
    { name: "engine.loadBitmapFont", text: { ko: "글자 이미지와 각 글리프의 위치를 불러옵니다.", en: "Loads the font texture and glyph positions." } },
    { name: "engine.setWorldText", text: { ko: "월드 좌표에 글자·크기·정렬을 적용합니다.", en: "Sets the text, scale, and alignment at a world coordinate." } },
    { name: "engine.worldTextGlyphCount", text: { ko: "엔진이 배치한 글리프 수를 읽습니다.", en: "Reads the engine's laid-out glyph count." } },
  ],
};

export const textControls = {
  word: { ko: "글자", en: "Word" },
  scale: { ko: "배율", en: "Scale" },
  alignment: { ko: "정렬", en: "Alignment" },
  left: { ko: "왼쪽", en: "Left" },
  center: { ko: "가운데", en: "Center" },
  right: { ko: "오른쪽", en: "Right" },
  glyphs: { ko: "글리프", en: "Glyphs" },
  hint: { ko: "점선이 글자 정렬의 기준입니다.", en: "The dashed line is the alignment anchor." },
};
