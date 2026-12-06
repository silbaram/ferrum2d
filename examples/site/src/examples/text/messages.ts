type Text2 = { ko: string; en: string };

export const textCopy = {
  title: { ko: "글자", en: "Bitmap Text" },
  summary: {
    ko: "픽셀 글꼴로 역 출발 안내판을 그립니다. 시계, 흐르는 안내, 열차를 따라가는 이름표, 직접 쓰는 안내문이 있습니다.",
    en: "Draw a station departure board with a pixel font: a clock, a scrolling line, a label that rides the train, and a notice you write.",
  },
  observe: [
    { ko: "안내판의 글은 모두 엔진의 월드 텍스트입니다. 칸마다 글 하나라서 열이 맞고, 글자 크기를 바꾸면 글리프 표로 칸 너비를 다시 재어 들어가는 줄과 칸 수가 바뀝니다.", en: "Everything on the board is engine world text. Each cell is its own text, so the columns line up; change the text size and the board measures its cells with the glyph table again, so the rows and columns that fit change." },
    { ko: "열차 위 이름표는 열차 엔티티에 붙어 있어 위치를 따로 옮기지 않아도 함께 움직입니다.", en: "The label over the train is anchored to the train entity, so it moves with the train without being placed again." },
    { ko: "안내문에 글꼴에 없는 글자를 쓰면 대체 글자(물음표 상자)로 그립니다. 상태 막대의 '대체 글자'가 그 수입니다.", en: "Characters the font lacks draw as the fallback glyph, a box with a question mark. Fallback Glyphs in the status bar counts them." },
  ],
  about: {
    useCase: { ko: "장면 안의 안내판, 점수판, 이름표, 말풍선처럼 게임 세계에 붙은 글을 그릴 때", en: "Draw text that belongs to the game world, such as signs, scoreboards, name labels, and speech bubbles." },
    steps: [
      { ko: "글자 크기, 글자 색, 정렬, 자간, 줄 간격, 그림자를 바꿔 보세요. 안내판, 시계, 흐르는 안내, 열차 이름표, 안내문이 모두 함께 바뀝니다.", en: "Change Text Size, Text Color, Alignment, Tracking, Line Height, and Shadow. The board, the clock, the scrolling line, the train label, and the notice all change together." },
      { ko: "안내문 칸에 글을 쓰고 줄 너비를 줄여 보세요. 서울·부산·대전·강릉·정시·지연·출발·행·분과 영문·숫자는 글꼴에 있습니다. 표시 메뉴의 정렬 기준이 기준 x와 줄 너비를 보여 줍니다.", en: "Write in the Notice field and narrow Line Width. The font has the Hangul for 서울, 부산, 대전, 강릉, 정시, 지연, 출발, 행, and 분, plus Latin letters and digits. Alignment Guide in the Show menu marks the anchor x and the line width." },
      { ko: "실행 화면을 누르거나 Enter를 누르면 지금 열차가 출발하고 안내판이 한 줄씩 올라갑니다.", en: "Tap the live view or press Enter and the train at the platform leaves; the board moves up one row." },
    ],
    reading: {
      ko: "글꼴은 그림 한 장(station-font.png)과 글리프 표(station-font.json)입니다. 표에는 글자마다 그림 속 위치(uv), 크기, 다음 글자까지 거리(advance), 줄 위쪽에서 내려오는 거리(offset)가 있어, "
        + "5 × 7 영문과 11 × 11 한글의 아래쪽이 맞습니다. 표에 없는 글자는 fallback으로 지정한 U+FFFD 상자로 그리고, fallback이 없으면 건너뜁니다. "
        + "글마다 정할 수 있는 것은 크기(scale), 색(color), 정렬(alignment), 줄 너비(maxWidth), 레이어(renderLayer), 따라갈 엔티티(anchor)입니다. 정렬은 x를 글의 왼쪽·가운데·오른쪽 중 어디로 볼지 정하고, 예제는 그 x를 안내판 칸, 안내문 판, 열차의 왼쪽·가운데·오른쪽에 둡니다. "
        + "자간과 줄 간격은 글꼴 쪽 값입니다. 글리프마다 advance에 자간을 더하고 lineHeight를 바꾼 표로 registerBitmapFont를 같은 번호에 다시 부르면, 그 글꼴의 글이 모두 다시 배치됩니다. 안내판도 줄 간격만큼 줄 사이를 띄웁니다. "
        + "그림자 기능은 따로 없어서, 같은 글을 글꼴 1픽셀만큼 아래·오른쪽에 어두운 색으로 한 번 더 그립니다. 그래서 그림자를 켜면 상태 막대의 글 수가 두 배가 되고, 어두운 안내판보다 안내문과 열차 이름표에서 잘 보입니다. "
        + "setWorldText는 같은 번호의 글 내용이 그대로면 위치·색·크기만 숫자로 바꾸므로, 흐르는 안내처럼 매 프레임 움직이는 글도 가볍습니다. 시계는 초가 바뀔 때만 내용을 바꿉니다. "
        + "줄 너비(maxWidth)는 단어가 아니라 글자 단위로 줄을 바꿉니다. 그림자는 엔진 레이어 1002, 글은 1003에 그리고, 1004의 기둥 스프라이트가 흐르는 안내의 양 끝을 가립니다. 글은 씬 문서가 아니라 엔진 API로 그립니다.",
      en: "The font is one image (station-font.png) and a glyph table (station-font.json). The table gives each character its place in the image (uv), its size, the distance to the next character (advance), and how far below the top of the line it starts (offset), "
        + "so 5 × 7 Latin and 11 × 11 Hangul share a bottom line. A character missing from the table draws as the U+FFFD box named as the fallback; without a fallback it is skipped. "
        + "Each text has its own scale, color, alignment, line width (maxWidth), layer (renderLayer), and entity to follow (anchor). Alignment says whether x is the text's left edge, middle, or right edge; the example puts that x at the left, middle, or right of each board column, the notice board, and the train. "
        + "Tracking and line height belong to the font. Calling registerBitmapFont again on the same id, with tracking added to each glyph's advance and a new lineHeight, lays out every text in that font again. The board also spaces its rows by the line height. "
        + "There is no shadow option, so the shadow is the same text drawn again one font pixel down and right in a dark color. That is why Texts in the status bar doubles with the shadow on; it shows best on the notice and the train label rather than the dark board. "
        + "When a text keeps its content, setWorldText changes only numbers such as position, color, and scale, so a line that moves every frame stays cheap. The clock changes its content only when the second changes. "
        + "The line width (maxWidth) breaks lines between characters, not words. Shadows are on engine layer 1002 and text on 1003; the post sprites on 1004 cover both ends of the scrolling line. The text is drawn through the engine API, not the scene document.",
    },
  },
  api: [
    { name: "engine.registerBitmapFont(id, textureId, atlas)", text: { ko: "불러 둔 글꼴 그림(텍스처)과 글리프 표로 글꼴을 등록합니다. 같은 번호로 다시 부르면 그 글꼴의 글이 모두 다시 배치되어 자간(advance)과 줄 간격(lineHeight)이 바뀝니다. 파일에서 한 번에 불러오려면 loadBitmapFont(id, { image, data })를 씁니다.", en: "Registers a font from a loaded image (texture) and a glyph table. Calling it again on the same id lays out every text in the font again, which changes tracking (advance) and line height (lineHeight). loadBitmapFont(id, { image, data }) loads both files in one call." } },
    { name: "engine.setWorldText(id, { text, x, y, scale, color, alignment, maxWidth, renderLayer })", text: { ko: "번호마다 글 하나를 둡니다. 안내판의 칸, 시계, 흐르는 안내, 안내문, 그림자가 모두 따로입니다.", en: "Keeps one text per number. Each board cell, the clock, the scrolling line, the notice, and each shadow are separate texts." } },
    { name: "setWorldText({ anchor })", text: { ko: "x·y를 엔티티 기준 거리로 바꿔 열차 이름표가 열차를 따라가게 합니다.", en: "Makes x and y an offset from an entity, so the train label follows the train." } },
    { name: "fallback (글리프 표)", text: { ko: "표에 없는 글자 대신 그릴 글자입니다.", en: "The character drawn in place of one the table lacks." } },
    { name: "engine.removeWorldText(id)", text: { ko: "안내판에 들어가지 않게 된 칸과 꺼진 그림자를 지웁니다.", en: "Removes cells the board no longer has room for and shadows that were turned off." } },
    { name: "engine.worldTextCount · worldTextGlyphCount", text: { ko: "엔진이 가진 글 수와 배치한 글리프 수입니다.", en: "How many texts the engine holds and how many glyphs it laid out." } },
  ],
};

export const textControls = {
  notice: { ko: "안내문", en: "Notice" },
  scale: { ko: "글자 크기", en: "Text Size" },
  tint: { ko: "글자 색", en: "Text Color" },
  own: { ko: "원래", en: "Own" }, amber: { ko: "호박", en: "Amber" }, green: { ko: "초록", en: "Green" }, white: { ko: "흰색", en: "White" },
  tracking: { ko: "자간", en: "Tracking" },
  lineHeight: { ko: "줄 간격", en: "Line Height" },
  width: { ko: "줄 너비", en: "Line Width" },
  shadow: { ko: "그림자", en: "Shadow" },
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
  board: { ko: "안내판", en: "Board" },
  boardSize: (rows: number, columns: number) => ({ ko: `${rows}줄 × ${columns}칸`, en: `${rows} rows × ${columns} columns` }),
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
