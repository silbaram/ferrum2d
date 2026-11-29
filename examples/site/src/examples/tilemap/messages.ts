export const tilemapCopy = {
  title: { ko: "타일맵", en: "Tile Map" },
  summary: {
    ko: "타일셋 그림 한 장으로 격자 지도를 그리고, 칸을 칠해 지도를 고칩니다.",
    en: "Draw a grid map from a single tileset image and paint cells to change it.",
  },
  observe: [
    {
      ko: "지도 240칸은 오브젝트가 아닙니다. 칸을 칠해도 상태 막대의 오브젝트 수는 0 그대로입니다.",
      en: "The 240 map cells are not entities. Painting cells keeps the entity count in the status bar at 0.",
    },
    {
      ko: "모든 칸이 텍스처 한 장을 나눠 쓰므로, 칸 수와 관계없이 드로우 콜은 1번입니다.",
      en: "Every cell shares one texture, so the map takes one draw call however many cells it has.",
    },
    {
      ko: "지우개로 칸을 비우면 그 칸은 그리지 않습니다. 그리기 명령 수가 함께 줄어듭니다.",
      en: "An erased cell is not drawn, and the draw command count drops with it.",
    },
  ],
  about: {
    useCase: {
      ko: "바닥·벽·물처럼 같은 크기의 칸을 반복해 레벨 지도를 만들 때",
      en: "Build a level map from same-sized cells such as floors, walls, and water.",
    },
    steps: [
      { ko: "붓을 고르고 실행 화면을 클릭하거나 끌어서 칸을 칠하세요.", en: "Pick a brush, then click or drag in the live view to paint cells." },
      { ko: "지우개로 몇 칸을 비우고 상태 막대의 그리기 명령 수를 보세요.", en: "Erase a few cells and watch the draw command count in the status bar." },
      { ko: "씬 파일 탭에서 칠한 칸이 tiles 배열의 어느 숫자로 바뀌는지 찾아보세요.", en: "Open the Scene File tab and find the numbers in the tiles array that your painting changed." },
    ],
    reading: {
      ko: "지도는 32 × 32 칸 20열 12행이고, tiles 배열이 왼쪽 위부터 한 행씩 칸의 타일 번호를 담습니다. 0은 빈 칸입니다. "
        + "번호마다 정의(definitions)가 타일셋 그림의 어느 부분을 쓸지(frame)와 지나갈 수 있는지(blocksMovement)를 정합니다. "
        + "frame 값이 0.00735처럼 보이는 것은 타일셋이 타일마다 1px 테두리를 둔 34px 칸이고, 그 안쪽 32px을 고르기 때문입니다. 테두리가 있어야 확대한 칸의 경계에 옆 타일 색이 번지지 않습니다. "
        + "물과 돌벽은 막는 칸이라, 다음 예제들에서 캐릭터가 지나가지 못합니다. 상태 막대의 '막는 칸'이 그 수입니다.",
      en: "The map is 20 columns by 12 rows of 32 × 32 cells. The tiles array lists each cell's tile number row by row from the top left, and 0 is an empty cell. "
        + "Each number's definition chooses the part of the tileset image to draw (frame) and whether characters can pass (blocksMovement). "
        + "Frame values such as 0.00735 come from the tileset's 34-pixel cells: each tile has a 1-pixel border, and the frame selects the inner 32 pixels. The border keeps neighboring tile colors from bleeding into the edges of a scaled cell. "
        + "Water and stone walls block movement, so characters cannot cross them in later examples. The status bar counts them as blocking cells.",
    },
  },
  api: [
    { name: "physics.collisionTilemap", text: {
      ko: "씬 문서의 격자 지도입니다. 칸마다 타일 번호를 두고, 번호의 정의가 그림과 막힘을 정합니다.",
      en: "The scene document's grid map. Each cell holds a tile number, and that number's definition sets its picture and whether it blocks.",
    } },
    { name: "definitions[].visual.frame", text: {
      ko: "타일셋 텍스처에서 이 타일이 쓸 부분을 0..1 좌표(u0·u1·v0·v1)로 고릅니다.",
      en: "Selects this tile's part of the tileset texture in 0..1 coordinates (u0, u1, v0, v1).",
    } },
    { name: "createFerrumRuntime({ assets, dataScene })", text: {
      ko: "타일셋 텍스처를 읽고 씬 문서로 엔진을 시작합니다. 칸은 Rust 엔진이 배경 타일 층으로 그립니다.",
      en: "Loads the tileset texture and starts the engine from the scene document. The Rust engine draws the cells as a background tile layer.",
    } },
    { name: "runtime.dataScene.view.pointerToWorld", text: {
      ko: "포인터 위치를 월드 좌표로 바꿔 칠할 칸을 찾습니다.",
      en: "Converts the pointer position to world coordinates to find the cell to paint.",
    } },
    { name: "runtime.dataScene.reapply", text: {
      ko: "칠한 지도를 다시 적용합니다. 끌면서 칠해도 한 프레임에 한 번만 부릅니다.",
      en: "Applies the painted map. While dragging, it runs at most once a frame.",
    } },
  ],
};

export const tilemapControls = {
  brush: { ko: "붓", en: "Brush" },
  grass: { ko: "풀", en: "Grass" },
  path: { ko: "흙길", en: "Path" },
  water: { ko: "물", en: "Water" },
  wall: { ko: "돌벽", en: "Stone Wall" },
  erase: { ko: "지우개", en: "Eraser" },
  grid: { ko: "격자", en: "Grid" },
  paintHint: { ko: "실행 화면을 클릭하거나 끌어서 칸을 칠합니다.", en: "Click or drag in the live view to paint cells." },
  painted: { ko: "칠한 칸", en: "Painted" },
  blocking: { ko: "막는 칸", en: "Blocking" },
};
