type Text2 = { ko: string; en: string };

export const tilemapCopy = {
  title: { ko: "타일맵", en: "Tile Map" },
  summary: {
    ko: "붓으로 칠한 공원 지도에 타일 규칙이 길·물가·벽 모양을 골라 주고, 물결 타일이 움직입니다.",
    en: "Paint a park map and let tile rules pick the path, shore, and wall shapes, with animated water tiles.",
  },
  observe: [
    {
      ko: "길이나 물을 한 칸 칠하면 그 칸과 이웃 칸의 모양이 함께 바뀝니다. 이어진 쪽은 열리고 끊긴 쪽에는 풀 테두리나 모래 물가가 생깁니다.",
      en: "Paint one cell of path or water and it and its neighbors change shape together: sides that continue open up, and the others get a grass edge or a sandy shore.",
    },
    {
      ko: "지도 240칸은 오브젝트가 아닙니다. 오브젝트 7은 나무·가로등·벤치이고, 이 스프라이트는 언제나 타일 위에 그려집니다.",
      en: "The 240 map cells are not entities. The 7 entities are the trees, lamps, and bench, and these sprites are always drawn over the tiles.",
    },
    {
      ko: "타일셋 한 장과 스프라이트 그림 한 장이라 드로우 콜은 2번입니다. 지우개로 비운 칸은 그리지 않아 그리기 명령이 줄어듭니다.",
      en: "One tileset and one sprite sheet take two draw calls. Erased cells are not drawn, so the draw commands drop.",
    },
  ],
  about: {
    useCase: {
      ko: "바닥·길·물·벽처럼 같은 크기의 칸을 반복해 레벨을 만들고, 가장자리 모양은 규칙에 맡기고 싶을 때",
      en: "Build a level from same-sized cells such as floors, paths, water, and walls, and leave the edge shapes to rules.",
    },
    steps: [
      { ko: "붓을 고르고 실행 화면을 클릭하거나 끌어서 칠하세요. 칸 위에 올리면 붓 번호와 그려진 타일 번호가 보입니다.", en: "Pick a brush, then click or drag in the live view to paint. Hover a cell to see its brush number and the tile drawn there." },
      { ko: "자동 타일을 끄고 켜며 같은 지도가 붓 번호 그대로일 때와 규칙을 거쳤을 때를 비교하세요.", en: "Turn Auto Tiles off and on to compare the map drawn straight from the brush numbers with the map after the rules." },
      { ko: "표시 메뉴에서 막는 칸을 켜고 물이나 벽을 칠해 보세요. 실행 화면에서는 화살표로 칸을 옮기고 Enter로 칠할 수 있습니다.", en: "Turn on Blocking Cells in the Show menu and paint water or walls. In the live view, the arrow keys move the cell and Enter paints it." },
    ],
    reading: {
      ko: "씬 파일의 tiles는 붓 번호(1 풀, 2 흙길, 3 물, 4 돌벽, 5 꽃, 0 빈 칸)로 시작합니다. 예제는 applyTileRules로 칸마다 북·동·남·서 이웃을 보고 "
        + "길과 물을 16가지 모양(20+이어진 쪽, 40+이어진 쪽) 중 하나로, 벽을 윗면(11)이나 앞면(10)으로 바꿉니다. 지도 밖과 빈 칸은 이어진 것으로 봅니다. "
        + "그다음 bakeAnimatedTileLayer가 물 타일을 그 순간의 물결 프레임(40·60·80번대)으로 바꾸고, 바뀐 칸을 둘러싼 사각형만 engine.setDataSceneCollisionTiles로 엔진에 넘깁니다. 물결이 바뀔 때마다(초당 3번) 물 칸만 바뀌고, 씬은 다시 적용하지 않아 나무·가로등의 handle도 그대로입니다. "
        + "번호마다 정의(definitions)가 타일셋의 어느 부분을 쓸지(frame)와 지나갈 수 있는지(blocksMovement)를 정합니다. 타일셋은 타일마다 1px 테두리를 둔 34px 칸이고 frame은 안쪽 32px을 고르므로, 확대해도 옆 타일 색이 번지지 않습니다.",
      en: "The scene file's tiles start as brush numbers (1 grass, 2 path, 3 water, 4 stone wall, 5 flowers, 0 empty). The example runs applyTileRules, which looks at each cell's north, east, south, and west neighbors "
        + "and turns path and water into one of 16 shapes (20 plus the sides that continue, 40 plus the sides that continue) and walls into a top (11) or a face (10). Cells past the map's edge and empty cells count as continuing. "
        + "bakeAnimatedTileLayer then swaps each water tile for the wave frame of the moment (the 40s, 60s, or 80s), and only the rectangle around the cells that changed goes to the engine through engine.setDataSceneCollisionTiles. Each wave change (three times a second) sends just the water cells; the scene is not applied again, so the trees and lamps keep their handles. "
        + "Each number's definition chooses the part of the tileset to draw (frame) and whether characters can pass (blocksMovement). Each tile sits in a 34-pixel cell with a 1-pixel border and the frame picks the inner 32 pixels, so neighboring tile colors do not bleed in when scaled.",
    },
  },
  api: [
    { name: "physics.collisionTilemap", text: {
      ko: "씬 문서의 격자 지도입니다. 칸마다 타일 번호를 두고, 번호의 정의가 그림과 막힘을 정합니다.",
      en: "The scene document's grid map. Each cell holds a tile number, and that number's definition sets its picture and whether it blocks.",
    } },
    { name: "applyTileRules(grid, rules)", text: {
      ko: "칸 번호와 이웃 번호를 맞춰 보고 규칙의 output으로 바꿉니다. 길과 물에 16개씩, 벽에 2개 규칙을 씁니다.",
      en: "Matches each cell and its neighbors and replaces it with the rule's output: 16 rules each for path and water, 2 for walls.",
    } },
    { name: "bakeAnimatedTileLayer(grid, animations, { timeSeconds })", text: {
      ko: "애니메이션 타일을 주어진 시각의 프레임 번호로 바꿉니다. 물 타일마다 프레임 3개를 초당 3번 돌립니다.",
      en: "Replaces animated tiles with their frame at the given time. Each water tile cycles three frames, three per second.",
    } },
    { name: "definitions[].visual.frame · blocksMovement", text: {
      ko: "타일셋에서 쓸 부분(0..1 좌표)과 막는 칸인지입니다. 물과 벽은 막습니다.",
      en: "The part of the tileset to draw (0..1 coordinates) and whether the cell blocks. Water and walls block.",
    } },
    { name: "engine.setDataSceneCollisionTiles(column, row, width, height, tiles)", text: {
      ko: "실행 중인 격자의 사각형 영역을 바꿉니다. 번호는 0이거나 definitions에 있어야 하고, 그림과 막힘이 함께 바뀝니다. 끌면서 칠해도 한 프레임에 한 번만 부릅니다.",
      en: "Changes a rectangle of the running grid. Each number is 0 or declared in definitions, and the picture and blocking change together. While dragging, it runs at most once a frame.",
    } },
  ],
};

export const tilemapControls = {
  brush: { ko: "붓", en: "Brush" },
  grass: { ko: "풀", en: "Grass" },
  path: { ko: "흙길", en: "Path" },
  water: { ko: "물", en: "Water" },
  wall: { ko: "돌벽", en: "Stone Wall" },
  flowers: { ko: "꽃", en: "Flowers" },
  erase: { ko: "지우개", en: "Eraser" },
  auto: { ko: "자동 타일", en: "Auto Tiles" },
  waves: { ko: "물결", en: "Waves" },
  paintHint: { ko: "실행 화면을 클릭하거나 끌어서 칸을 칠합니다. 화살표로 칸을 옮기고 Enter로 칠할 수도 있습니다.", en: "Click or drag in the live view to paint cells, or move the cell with the arrow keys and press Enter." },
  grid: { ko: "격자", en: "Grid" },
  blockedCells: { ko: "막는 칸", en: "Blocking Cells" },
  info: { ko: "칸 정보", en: "Cell Info" },
  painted: { ko: "칠한 칸", en: "Painted" },
  blocking: { ko: "막는 칸", en: "Blocking" },
  kinds: { ko: "타일 종류", en: "Tile Kinds" },
  wave: { ko: "물결 프레임", en: "Wave Frame" },
  still: { ko: "멈춤", en: "Still" },
  wallTop: { ko: "벽 윗면", en: "wall top" },
  wallFace: { ko: "벽 앞면", en: "wall face" },
  sides: {
    n: { ko: "북", en: "N" },
    e: { ko: "동", en: "E" },
    s: { ko: "남", en: "S" },
    w: { ko: "서", en: "W" },
  },
  joins: (sides: Text2[]) => ({
    ko: `이어짐 ${sides.length ? sides.map(side => side.ko).join("·") : "없음"}`,
    en: `joins ${sides.length ? sides.map(side => side.en).join(" ") : "none"}`,
  }),
  cellStory: ({ column, row, brush, brushNumber, tile, note, blocks }: {
    column: number; row: number; brush: Text2; brushNumber: number; tile: number; note?: Text2; blocks: boolean;
  }) => ({
    ko: `열 ${column} · 행 ${row} · ${brush.ko} ${brushNumber} → 타일 ${tile}${note ? ` (${note.ko})` : ""}${blocks ? " · 막음" : ""}`,
    en: `Column ${column} · row ${row} · ${brush.en} ${brushNumber} → tile ${tile}${note ? ` (${note.en})` : ""}${blocks ? " · blocks" : ""}`,
  }),
};
