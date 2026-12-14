// Room layouts shared by the art script (room pictures) and the wall writer (wall colliders).
// 20 x 12 tiles of 16 px, drawn at 2x, so one tile is 32 world units and a room is 640 x 384.
//   #  wall          p  pillar (blocks)   .  floor   ,  worn floor   c  carpet
//   E W N S  floor at an exit on that side (drawn with an arrow)
export const TILE = 16;
export const SCALE = 2;
export const COLUMNS = 20;
export const ROWS = 12;

export const ROOMS = {
  gatehouse: [
    "####################",
    "#..................#",
    "#..p............p..#",
    "#..................#",
    "#.........cc.......#",
    "#.........cc.......E",
    "#.........cc.......E",
    "#..................#",
    "#..p............p..#",
    "#..................#",
    "#..................#",
    "####################",
  ],
  hall: [
    "#########NN#########",
    "#........cc........#",
    "#.p......cc......p.#",
    "#........cc........#",
    "#........cc........#",
    "W.ccccccccccccccc..#",
    "W.ccccccccccccccc..#",
    "#........cc........#",
    "#........cc........#",
    "#.p......cc......p.#",
    "#........cc........#",
    "####################",
  ],
  vault: [
    "####################",
    "#..................#",
    "#.##....,,,,....##.#",
    "#.##....,,,,....##.#",
    "#.......,,,,.......#",
    "#..p............p..#",
    "#..................#",
    "#......######......#",
    "#..................#",
    "#..p............p..#",
    "#..................#",
    "#########SS#########",
  ],
};

export const blocks = (cell) => cell === "#" || cell === "p";

/** Wall rectangles in tiles: row runs of blocking cells, merged downwards when they line up. */
export function wallRects(layout) {
  const open = [];
  const rects = [];
  for (let row = 0; row < layout.length; row++) {
    const runs = [];
    let column = 0;
    while (column < layout[row].length) {
      if (!blocks(layout[row][column])) { column++; continue; }
      const start = column;
      while (column < layout[row].length && blocks(layout[row][column])) column++;
      runs.push({ column: start, width: column - start });
    }
    const next = [];
    for (const run of runs) {
      const above = open.find(rect => rect.column === run.column && rect.width === run.width && rect.row + rect.height === row);
      if (above) { above.height++; next.push(above); } else { const rect = { ...run, row, height: 1 }; rects.push(rect); next.push(rect); }
    }
    open.length = 0;
    open.push(...next);
  }
  return rects;
}
