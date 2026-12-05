export const spriteCopy = {
  title: { ko: "스프라이트 그리기", en: "Drawing a Sprite" },
  summary: {
    ko: "스티커 시트 한 장에서 그림을 잘라 놓고, 위치·회전·크기·색·투명도를 바꿔 그립니다.",
    en: "Cut pictures from one sticker sheet and change their position, rotation, scale, tint, and opacity.",
  },
  observe: [
    {
      ko: "책상의 스티커는 모두 왼쪽 아래 시트 한 장에서 자른 그림입니다. 고른 스티커가 쓰는 칸이 시트에 표시됩니다.",
      en: "Every sticker on the desk is cut from the one sheet at the lower left. The sheet marks the cell the selected sticker uses.",
    },
    {
      ko: "회전과 크기는 주황 십자(기준점)를 중심으로 바뀝니다. 돌리기를 켠 채 기준점을 바꿔 보세요.",
      en: "Rotation and scale turn around the orange cross, the pivot. Turn on Spin and switch the pivot.",
    },
    {
      ko: "같은 텍스처에서 자른 그림은 한 번에 그립니다. 스티커가 몇 개든 드로우 콜은 책상과 시트, 2번입니다.",
      en: "Pictures cut from the same texture are drawn together. However many stickers there are, the desk and the sheet take two draw calls.",
    },
  ],
  about: {
    useCase: {
      ko: "캐릭터·아이템·장식처럼 시트 한 장에 모은 그림을 화면에 놓을 때",
      en: "Place pictures packed into one sheet, such as characters, items, and decorations.",
    },
    steps: [
      { ko: "스티커를 눌러 고르고 끌어서 옮기세요. 실행 화면에서 Enter를 누르면 다음 스티커를 고르고, 화살표 키로 옮깁니다.", en: "Tap a sticker to select it and drag it to move it. In the live view, Enter selects the next sticker and the arrow keys move it." },
      { ko: "시트에서 다른 칸을 누르거나 시트 칸 값을 바꾸면 고른 스티커의 그림이 그 칸으로 바뀝니다. 씬 파일의 frame 값도 함께 바뀝니다.", en: "Tap another cell on the sheet, or change Sheet Cell, and the selected sticker shows that cell. The frame in the scene file changes with it." },
      { ko: "돌리기를 켜고 기준점을 가운데, 아래, 왼쪽 위로 바꿔 보세요. 그림이 그 점을 축으로 돕니다.", en: "Turn on Spin and switch the pivot between Center, Bottom, and Top Left. The picture turns around that point." },
      { ko: "색과 불투명도를 바꿔 보세요. 상자 세 개는 같은 칸을 다른 색으로 그린 것이고, 유리병은 그림 자체가 반투명합니다.", en: "Change the tint and opacity. The three crates are the same cell in different tints, and the jar's glass is see-through in the picture itself." },
    ],
    reading: {
      ko: "점선 상자는 스프라이트가 그려지는 사각형이고 주황 십자가 기준점입니다. 위치는 기준점의 좌표이고, 회전과 크기도 이 점을 중심으로 적용됩니다. "
        + "frame은 시트에서 쓸 칸을 0~1 비율로 적습니다(u는 가로, v는 세로). 시트가 4 × 2칸이라 칸 하나는 u 0.25, v 0.5입니다. "
        + "시트 귀퉁이의 테이프는 같은 시트의 9-slice라 찢긴 끝은 그대로 두고 가운데만 늘리며, 테이프 하나가 그리기 명령 9개를 씁니다. "
        + "상태 막대의 드로우 콜 2번은 책상 그림 한 번과, 같은 시트를 쓰는 나머지 명령을 한 번에 그린 것입니다.",
      en: "The dashed box is the rectangle the sprite is drawn in, and the orange cross is its pivot. Position gives the pivot's coordinates, and rotation and scale are applied around it. "
        + "The frame picks a cell of the sheet in 0–1 fractions (u across, v down). The sheet has 4 × 2 cells, so one cell spans u 0.25 and v 0.5. "
        + "The tape on the sheet's corners is a 9-slice from the same sheet: it keeps the torn ends and stretches only the middle, and each piece takes nine draw commands. "
        + "The two draw calls in the status bar are the desk picture and then every command that uses the sheet, drawn together.",
    },
  },
  api: [
    { name: "components.visual.frame", text: {
      ko: "시트에서 그릴 칸을 u0·v0·u1·v1(0~1)로 고릅니다.",
      en: "Picks the cell of the sheet to draw as u0, v0, u1, v1 (0–1).",
    } },
    { name: "instance x · y · rotationRadians · scale", text: {
      ko: "기준점의 위치와, 그 점을 중심으로 한 회전과 크기입니다.",
      en: "The pivot's position, and the rotation and scale around it.",
    } },
    { name: "components.visual.originX · originY", text: {
      ko: "기준점을 그림 안의 비율로 정합니다. 0.5, 0.5는 가운데, 0.5, 1은 아래 가운데입니다.",
      en: "Places the pivot as a fraction of the picture: 0.5, 0.5 is the center and 0.5, 1 the bottom middle.",
    } },
    { name: "components.visual.tint", text: {
      ko: "#RRGGBBAA 색을 곱해 그립니다. 마지막 두 자리가 불투명도입니다.",
      en: "Multiplies the picture by a #RRGGBBAA color. The last two digits are the opacity.",
    } },
    { name: "components.visual.nineSlice", text: {
      ko: "frame 안을 9조각으로 나눠 끝은 그대로 두고 가운데만 늘립니다.",
      en: "Splits the frame into nine pieces and stretches only the middle ones.",
    } },
    { name: "runtime.dataScene.reapply", text: {
      ko: "바꾼 씬 문서를 다시 적용합니다. 텍스처는 다시 읽지 않습니다.",
      en: "Applies the edited scene document again. Textures are not loaded again.",
    } },
  ],
};

export const spriteControls = {
  cell: { ko: "시트 칸", en: "Sheet Cell" },
  rotation: { ko: "회전", en: "Rotation" },
  scale: { ko: "크기", en: "Scale" },
  pivot: { ko: "기준점", en: "Pivot" },
  center: { ko: "가운데", en: "Center" },
  bottom: { ko: "아래", en: "Bottom" },
  corner: { ko: "왼쪽 위", en: "Top Left" },
  tint: { ko: "색", en: "Tint" },
  original: { ko: "원본", en: "Original" },
  red: { ko: "빨강", en: "Red" },
  orange: { ko: "주황", en: "Orange" },
  green: { ko: "초록", en: "Green" },
  blue: { ko: "파랑", en: "Blue" },
  opacity: { ko: "불투명도", en: "Opacity" },
  spin: { ko: "돌리기", en: "Spin" },
  hint: {
    ko: "스티커를 누르면 고르고, 끌면 옮깁니다. 시트의 칸을 누르면 고른 스티커의 그림이 바뀝니다.",
    en: "Tap a sticker to select it and drag to move it. Tap a cell on the sheet to change the selected sticker's picture.",
  },
  ghost: { ko: "처음 자리", en: "Start Position" },
  marks: { ko: "선택 표시", en: "Selection" },
  selected: { ko: "고른 스티커", en: "Selected" },
  /** Picture names by sheet cell. */
  pictures: [
    { ko: "로봇", en: "Robot" },
    { ko: "드론", en: "Drone" },
    { ko: "상자", en: "Crate" },
    { ko: "화분", en: "Plant" },
    { ko: "로켓", en: "Rocket" },
    { ko: "별", en: "Star" },
    { ko: "유리병", en: "Jar" },
    { ko: "테이프", en: "Tape" },
  ],
  cellCaption: (cell: number, frame: string) => ({ ko: `시트 칸 ${cell} · ${frame}`, en: `Sheet cell ${cell} · ${frame}` }),
};
