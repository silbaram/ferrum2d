export const gameUiCopy = {
  title: { ko: "게임 UI", en: "Game UI" },
  summary: {
    ko: "여관 배경 위에 엔진이 그리는 RPG 창입니다. 창틀·막대 틀·버튼은 9-slice라 크기를 바꿔도 모서리가 그대로이고, 가방 칸을 골라 물약을 쓰면 체력과 마나가 찹니다.",
    en: "An RPG window drawn by the engine over a tavern. The window frame, bar frames, and button are 9-slice, so their corners hold at any size, and using a potion from the bag refills health or mana.",
  },
  observe: [
    {
      ko: "창 너비와 높이를 바꿔도 9-slice 창틀의 모서리는 16 × 16 그대로이고 가장자리만 늘어납니다. 그리기를 늘이기로 바꾸면 같은 그림이 통째로 늘어나 모서리 장식이 찌그러집니다.",
      en: "Change the window's width and height and the 9-slice frame's corners stay 16 × 16 while only the edges stretch. Switch Drawing to Stretch and the same picture stretches whole, squashing the corner ornaments.",
    },
    {
      ko: "가방 칸을 누르면 금색 테두리로 고르고, 사용 버튼에 포인터를 올리면 밝아지고 누르면 눌린 모양이 됩니다. 빨간 물약은 체력, 파란 물약은 마나를 25 채우고 개수가 줄어듭니다.",
      en: "Tap a bag slot to select it with a gold rim. The Use button lights up under the pointer and sinks when pressed. A red potion adds 25 health, a blue one 25 mana, and the count goes down.",
    },
  ],
  about: {
    useCase: { ko: "창·버튼·막대처럼 크기가 바뀌는 게임 UI를 한 장의 그림으로 만들 때", en: "Building resizable game UI such as windows, buttons, and bars from one picture each." },
    steps: [
      { ko: "창 너비와 높이를 바꾸고 상태 막대의 모서리 크기를 봅니다.", en: "Change the window size and read the corner size in the status bar." },
      { ko: "그리기를 늘이기로 바꿔 창틀과 버튼을 비교합니다.", en: "Switch Drawing to Stretch and compare the frame and the button." },
      { ko: "체력을 낮추고 빨간 물약을 골라 사용을 누릅니다.", en: "Lower health, select the red potion, and press Use." },
    ],
    reading: {
      ko: "9-slice는 그림을 모서리 넷, 가장자리 넷, 가운데 하나로 나눠 모서리는 그대로, 가장자리와 가운데만 늘려 그립니다. 경계는 그림의 한 칸(frame) 기준 텍셀이고 borderScale 2가 2배 표시에 맞춥니다. "
        + "조각 수와 모서리는 렌더 명령에서 창틀 그림만 읽은 값입니다. 왼쪽 위 체력·마나 막대는 화면 낭독기가 읽을 수 있는 HTML HUD입니다.",
      en: "9-slice cuts a picture into four corners, four edges, and a middle, keeping the corners and stretching only the edges and middle. Borders are texels of the picture's frame, and borderScale 2 matches the 2× display. "
        + "Pieces and corner read only the window frame's render commands. The health and mana meters at the top left are the HTML HUD, which screen readers can read.",
    },
  },
  api: [
    { name: "components.visual.nineSlice", text: { ko: "모서리와 테두리를 유지하며 창·버튼·막대 틀을 늘립니다.", en: "Resizes windows, buttons, and bar frames while keeping corners and borders." } },
    { name: "createFerrumRuntime({ hud })", text: { ko: "체력과 마나로 접근 가능한 HUD 막대를 만듭니다.", en: "Builds accessible HUD meters from health and mana." } },
    { name: "frame.renderCommandBuffer", text: { ko: "창틀의 조각 수와 모서리 크기를 읽습니다.", en: "Reads the frame's pieces and corner size." } },
  ],
};

export const gameUiControls = {
  width: { ko: "창 너비", en: "Window Width" },
  height: { ko: "창 높이", en: "Window Height" },
  style: { ko: "창틀", en: "Frame" },
  wood: { ko: "나무", en: "Wood" }, stone: { ko: "돌", en: "Stone" }, parchment: { ko: "양피지", en: "Parchment" },
  drawing: { ko: "그리기", en: "Drawing" },
  sliced: { ko: "9-slice", en: "9-slice" }, stretched: { ko: "늘이기", en: "Stretch" },
  health: { ko: "체력", en: "Health" },
  mana: { ko: "마나", en: "Mana" },
  selected: { ko: "고른 칸", en: "Selected" },
  lastUse: { ko: "마지막 사용", en: "Last Used" },
  used: {
    none: { ko: "—", en: "—" },
    redPotion: { ko: "빨간 물약", en: "Red Potion" },
    bluePotion: { ko: "파란 물약", en: "Blue Potion" },
    cannot: { ko: "쓸 수 없음", en: "Cannot Use" },
  },
  items: {
    sword: { ko: "검", en: "Sword" }, shield: { ko: "방패", en: "Shield" },
    redPotion: { ko: "빨간 물약", en: "Red Potion" }, bluePotion: { ko: "파란 물약", en: "Blue Potion" },
    key: { ko: "열쇠", en: "Key" }, gold: { ko: "금화", en: "Gold" }, scroll: { ko: "두루마리", en: "Scroll" }, gem: { ko: "보석", en: "Gem" },
  },
  pieces: { ko: "창틀 조각", en: "Frame Pieces" },
  corner: { ko: "모서리", en: "Corner" },
  hint: { ko: "가방 칸을 눌러 고르고 사용 버튼을 누르세요.", en: "Tap a bag slot to select it, then press Use." },
};
