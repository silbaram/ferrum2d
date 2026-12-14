export const spriteCopy = {
  title: { ko: "스프라이트 그리기", en: "Drawing a Sprite" },
  summary: {
    ko: "스티커 시트 한 장에서 그림을 잘라 놓고, 위치·회전·크기·색·투명도를 바꿔 그립니다. 9-slice 메모와 그림 없는 도형도 있습니다.",
    en: "Cut pictures from one sticker sheet and change their position, rotation, scale, tint, and opacity, plus a 9-slice memo and shapes drawn without a picture.",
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
      ko: "메모는 9-slice라 크기를 바꿔도 모서리, 접힌 귀퉁이, 위쪽 띠의 두께가 그대로입니다. 나인슬라이스를 끄면 그림 전체가 늘어납니다. 압정과 그림자는 그림 없이 원·점·사각형 도형(primitive)으로 그렸습니다.",
      en: "The memo is a 9-slice, so its corners, folded corner, and top band keep their size when it stretches; turn 9-Slice off and the whole picture stretches. Its pins and shadow are primitive shapes, a circle, a point, and a rectangle, with no picture.",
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
      { ko: "메모 너비와 높이를 바꾼 뒤 나인슬라이스를 끄고 켜 보세요. 그리기 명령 수도 함께 바뀝니다.", en: "Change Memo Width and Memo Height, then turn 9-Slice off and on. The draw command count changes with it." },
    ],
    reading: {
      ko: "점선 상자는 스프라이트가 그려지는 사각형이고 주황 십자가 기준점입니다. 위치는 기준점의 좌표이고, 회전과 크기도 이 점을 중심으로 적용됩니다. "
        + "frame은 시트에서 쓸 칸을 0~1 비율로 적습니다(u는 가로, v는 세로). 시트가 4 × 2칸이라 칸 하나는 u 0.25, v 0.5입니다. "
        + "nineSlice는 frame 안을 left·right·top·bottom 픽셀로 9조각으로 나눠, 네 귀퉁이는 그대로 두고 가장자리는 한 방향으로, 가운데는 두 방향으로 늘립니다. borderScale은 귀퉁이를 몇 배로 그릴지입니다(그림을 2배로 그려 2). "
        + "그래서 9-slice 하나가 그리기 명령 9개를 쓰고, 메모와 시트 귀퉁이의 테이프가 그렇습니다. nineSlice에는 flipX·flipY도 있습니다. "
        + "kind: \"primitive\"는 shape(rect·circle·point)와 color, 크기만 적는 도형입니다. 엔진은 DATA_SCENE_PRIMITIVE_TEXTURES의 이름으로 등록된 흰 도형 텍스처에 색을 곱해 그리고, 첫 씬에 도형이 있으면 런타임이 그 텍스처를 스스로 불러 둡니다. 도형은 기준점과 visual.layer가 없고 인스턴스의 layer에 그려집니다. "
        + "위치·회전·크기·기준점·색·불투명도와 메모 크기는 runtime.dataScene.updateSprites로 실행 중인 스프라이트만 바꾸고, 처음 자리 표시는 addInstances·removeInstances로 넣고 뺍니다. 그래서 다른 개체의 handle은 그대로입니다. 시트 칸과 나인슬라이스는 스프라이트가 그리는 내용이라, 이 둘을 바꿀 때만 씬 문서를 다시 적용합니다. "
        + "드로우 콜은 그리는 차례에서 텍스처가 바뀔 때마다 하나씩 늘어납니다. 책상, 시트와 메모 그림자, 테이프와 메모, 압정(원)과 빛(점), 스티커 순서라 8번입니다.",
      en: "The dashed box is the rectangle the sprite is drawn in, and the orange cross is its pivot. Position gives the pivot's coordinates, and rotation and scale are applied around it. "
        + "The frame picks a cell of the sheet in 0–1 fractions (u across, v down). The sheet has 4 × 2 cells, so one cell spans u 0.25 and v 0.5. "
        + "nineSlice splits the frame into nine pieces by its left, right, top, and bottom pixels: the four corners stay as drawn, the edges stretch one way, and the middle both ways. borderScale is how large the corners are drawn (2, since the art is drawn at 2×). "
        + "So one 9-slice takes nine draw commands, like the memo and the tape on the sheet's corners. nineSlice also has flipX and flipY. "
        + "kind: \"primitive\" is a shape given by shape (rect, circle, or point), a color, and a size. The engine draws it with the white shape texture registered under DATA_SCENE_PRIMITIVE_TEXTURES' name for that shape, tinted by the color, and the runtime loads those textures itself when the first scene has shapes. A shape uses the instance's layer, and has no pivot or visual layer. "
        + "Position, rotation, scale, pivot, tint, opacity, and the memo's size change only the running sprites through runtime.dataScene.updateSprites, and the start marker goes in and out with addInstances and removeInstances, so every other entity keeps its handle. The sheet cell and the 9-slice are what the sprite draws, so only those two apply the scene document again. "
        + "Each change of texture in the drawing order adds a draw call: the desk, the sheet and the memo shadow, the tape and the memo, the pins (circle) and their shine (point), then the stickers, for 8.",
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
    { name: "components.visual.nineSlice { sourceWidth, sourceHeight, left, right, top, bottom, borderScale }", text: {
      ko: "frame 안을 9조각으로 나눠 귀퉁이는 그대로 두고 가장자리와 가운데만 늘립니다.",
      en: "Splits the frame into nine pieces and stretches only the edges and the middle, keeping the corners.",
    } },
    { name: "components.visual { kind: \"primitive\", shape, color, width, height, radius }", text: {
      ko: "그림 없이 사각형·원·점을 그립니다. 첫 씬에 도형이 있으면 런타임이 DATA_SCENE_PRIMITIVE_TEXTURES의 도형 텍스처를 불러 둡니다.",
      en: "Draws a rectangle, circle, or point without a picture. When the first scene has shapes, the runtime loads the DATA_SCENE_PRIMITIVE_TEXTURES shape textures itself.",
    } },
    { name: "runtime.dataScene.updateSprites([{ instance, x, y, rotationRadians, width, height, originX, originY, tint, opacity }])", text: {
      ko: "씬을 다시 적용하지 않고 실행 중인 스프라이트를 옮기고, 돌리고, 크기·기준점·색·불투명도를 바꿉니다. 다시 적용하면 문서의 값으로 돌아갑니다.",
      en: "Moves, turns, resizes, re-pivots, and recolors running sprites without applying the scene again. Applying the scene again returns them to the document.",
    } },
    { name: "runtime.dataScene.addInstances · removeInstances", text: {
      ko: "몸체·충돌체가 없는 인스턴스를 실행 중인 씬에 넣고 뺍니다. 다른 개체의 handle은 그대로입니다.",
      en: "Adds or removes instances without a body or collider in the running scene. Other entities keep their handles.",
    } },
    { name: "runtime.dataScene.reapply", text: {
      ko: "바꾼 씬 문서를 다시 적용합니다. 시트 칸과 나인슬라이스를 바꿀 때 씁니다. 텍스처는 다시 읽지 않습니다.",
      en: "Applies the edited scene document again, used here for the sheet cell and the 9-slice. Textures are not loaded again.",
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
  memoWidth: { ko: "메모 너비", en: "Memo Width" },
  memoHeight: { ko: "메모 높이", en: "Memo Height" },
  nineSlice: { ko: "나인슬라이스", en: "9-Slice" },
  hint: {
    ko: "스티커를 누르면 고르고, 끌면 옮깁니다. 시트의 칸을 누르면 고른 스티커의 그림이 바뀝니다. 메모 행은 메모에만 적용됩니다.",
    en: "Tap a sticker to select it and drag to move it. Tap a cell on the sheet to change the selected sticker's picture. The Memo rows change only the memo.",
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
