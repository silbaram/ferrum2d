type Text2 = { ko: string; en: string };

export const textCopy = {
  title: { ko: "글자", en: "Bitmap Text" },
  summary: {
    ko: "픽셀 글꼴로 역 출발 안내판을 그립니다. 시계, 흐르는 안내, 열차를 따라가는 이름표, 직접 쓰는 안내문이 있습니다.",
    en: "Draw a station departure board with a pixel font: a clock, a scrolling line, a label that rides the train, and a notice you write.",
  },
  observe: [
    { ko: "안내판의 글은 모두 엔진의 월드 텍스트입니다. 칸마다 글 하나라서 열이 맞고, 글마다 색이 다릅니다.", en: "Everything on the board is engine world text. Each column is its own text, so the columns line up and each can have its own color." },
    { ko: "열차 위 이름표는 열차 엔티티에 붙어 있어 위치를 따로 옮기지 않아도 함께 움직입니다.", en: "The label over the train is anchored to the train entity, so it moves with the train without being placed again." },
    { ko: "안내문에 글꼴에 없는 글자를 쓰면 대체 글자(물음표 상자)로 그립니다. 상태 막대의 '대체 글자'가 그 수입니다.", en: "Characters the font lacks draw as the fallback glyph, a box with a question mark. Fallback Glyphs in the status bar counts them." },
  ],
  about: {
    useCase: { ko: "장면 안의 안내판, 점수판, 이름표, 말풍선처럼 게임 세계에 붙은 글을 그릴 때", en: "Draw text that belongs to the game world, such as signs, scoreboards, name labels, and speech bubbles." },
    steps: [
      { ko: "안내문 칸에 글을 써 보세요. 서울·부산·대전·강릉·정시·지연·출발·행·분과 영문·숫자는 글꼴에 있습니다.", en: "Write in the Notice field. The font has the Hangul for 서울, 부산, 대전, 강릉, 정시, 지연, 출발, 행, and 분, plus Latin letters and digits." },
      { ko: "줄 너비를 줄이고 정렬을 바꿔 보세요. 표시 메뉴의 정렬 기준이 기준 x와 줄 너비를 보여 줍니다.", en: "Narrow the line width and change the alignment. Alignment Guide in the Show menu marks the anchor x and the line width." },
      { ko: "실행 화면을 누르거나 Enter를 누르면 지금 열차가 출발하고 안내판이 한 줄씩 올라갑니다.", en: "Tap the live view or press Enter and the train at the platform leaves; the board moves up one row." },
    ],
    reading: {
      ko: "글꼴은 그림 한 장(station-font.png)과 글리프 표(station-font.json)입니다. 표에는 글자마다 그림 속 위치(uv), 크기, 다음 글자까지 거리(advance), 줄 위쪽에서 내려오는 거리(offset)가 있어, "
        + "5 × 7 영문과 11 × 11 한글의 아래쪽이 맞습니다. 표에 없는 글자는 fallback으로 지정한 U+FFFD 상자로 그리고, fallback이 없으면 건너뜁니다. "
        + "setWorldText는 같은 번호의 글 내용이 그대로면 위치·색·크기만 숫자로 바꾸므로, 흐르는 안내처럼 매 프레임 움직이는 글도 가볍습니다. 시계는 초가 바뀔 때만 내용을 바꿉니다. "
        + "줄 너비(maxWidth)는 단어가 아니라 글자 단위로 줄을 바꿉니다. 흐르는 안내는 엔진 레이어 1002에 그리고, 그 위 레이어의 기둥 스프라이트가 양 끝을 가립니다. 글은 씬 문서가 아니라 엔진 API로 그립니다.",
      en: "The font is one image (station-font.png) and a glyph table (station-font.json). The table gives each character its place in the image (uv), its size, the distance to the next character (advance), and how far below the top of the line it starts (offset), "
        + "so 5 × 7 Latin and 11 × 11 Hangul share a bottom line. A character missing from the table draws as the U+FFFD box named as the fallback; without a fallback it is skipped. "
        + "When a text keeps its content, setWorldText changes only numbers such as position, color, and scale, so a line that moves every frame stays cheap. The clock changes its content only when the second changes. "
        + "The line width (maxWidth) breaks lines between characters, not words. The scrolling line is on engine layer 1002, and post sprites on the layer above cover both ends. The text is drawn through the engine API, not the scene document.",
    },
  },
  api: [
    { name: "engine.loadBitmapFont(id, { image, data })", text: { ko: "글꼴 그림과 글리프 표를 불러옵니다. 돌려받은 글리프 목록으로 글 너비와 빠진 글자를 셉니다.", en: "Loads the font image and glyph table. The returned glyph list measures widths and finds missing characters." } },
    { name: "engine.setWorldText(id, { text, x, y, scale, color, alignment, maxWidth, renderLayer })", text: { ko: "번호마다 글 하나를 둡니다. 안내판의 칸, 시계, 흐르는 안내, 안내문이 모두 따로입니다.", en: "Keeps one text per number. Each board cell, the clock, the scrolling line, and the notice are separate texts." } },
    { name: "setWorldText({ anchor })", text: { ko: "x·y를 엔티티 기준 거리로 바꿔 열차 이름표가 열차를 따라가게 합니다.", en: "Makes x and y an offset from an entity, so the train label follows the train." } },
    { name: "fallback (글리프 표)", text: { ko: "표에 없는 글자 대신 그릴 글자입니다.", en: "The character drawn in place of one the table lacks." } },
    { name: "engine.worldTextCount · worldTextGlyphCount", text: { ko: "엔진이 가진 글 수와 배치한 글리프 수입니다.", en: "How many texts the engine holds and how many glyphs it laid out." } },
  ],
};

export const textControls = {
  notice: { ko: "안내문", en: "Notice" },
  scale: { ko: "글자 크기", en: "Text Size" },
  width: { ko: "줄 너비", en: "Line Width" },
  alignment: { ko: "정렬", en: "Alignment" },
  left: { ko: "왼쪽", en: "Left" },
  center: { ko: "가운데", en: "Center" },
  right: { ko: "오른쪽", en: "Right" },
  scroll: { ko: "흐르는 안내", en: "Scrolling Line" },
  hint: { ko: "실행 화면을 누르거나 Enter를 누르면 지금 열차가 출발합니다.", en: "Tap the live view or press Enter to send the train at the platform on its way." },
  guide: { ko: "정렬 기준", en: "Alignment Guide" },
  texts: { ko: "글", en: "Texts" },
  glyphs: { ko: "글리프", en: "Glyphs" },
  fallbacks: { ko: "대체 글자", en: "Fallback Glyphs" },
  train: { ko: "열차", en: "Train" },
  arriving: { ko: "들어오는 중", en: "Arriving" },
  boarding: { ko: "타는 중", en: "Boarding" },
  departing: { ko: "출발", en: "Departing" },
  noticeDefault: "서울행 KTX 101 지연 5분",
  guideCaption: (alignment: Text2, width: number) => ({
    ko: `${alignment.ko} 정렬 · ${width ? `줄 너비 ${width}` : "줄 바꿈 없음"}`,
    en: `${alignment.en} · ${width ? `line width ${width}` : "no wrapping"}`,
  }),
};
