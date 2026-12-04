#!/usr/bin/env node
// Original, deterministic art for the example site's "타일맵" example. No downloaded assets.
// tiles.png is one 136 × 34 tileset: grass, dirt path, water and stone wall, left to right. Each 32 × 32 tile sits
// in a 34 × 34 cell with a 1px border that repeats the tile's opposite edge, so a scaled cell samples its own
// pixels at the boundary instead of the neighboring tile. The scene's frames select the inner 32 × 32.
// Every tile wraps at its edges, so the same tile repeats without a seam.
import {exampleFolder, image as imageIn, random} from './site-art-kit.mjs';

const root = await exampleFolder('tilemap');
const SIZE = 32, CELL = SIZE + 2;
const tiles = imageIn(root, CELL * 4, CELL);
/** Draws inside tile `index`, wrapping coordinates so details that cross an edge continue on the other side. */
const tile = index => {
  const wrap = v => ((v % SIZE) + SIZE) % SIZE;
  // A tile pixel and its copies in the border: border column/row -1 shows pixel 31, column/row 32 shows pixel 0.
  const each = (x, y, draw) => {
    const px = wrap(x), py = wrap(y);
    for (const cx of px === 0 ? [0, SIZE] : px === SIZE - 1 ? [SIZE - 1, -1] : [px])
      for (const cy of py === 0 ? [0, SIZE] : py === SIZE - 1 ? [SIZE - 1, -1] : [py]) draw(index * CELL + 1 + cx, 1 + cy);
  };
  return {
    point: (x, y, c) => each(x, y, (px, py) => tiles.point(px, py, c)),
    rect: (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) each(i, j, (px, py) => tiles.point(px, py, c)); },
  };
};

// Low-contrast meadow tufts leave the robot and input marks visible at small scales.
{
  const grass = tile(0);
  grass.rect(0, 0, SIZE, SIZE, '688765');
  for (const [x, y] of [[3, 6], [22, 14], [10, 25], [31, 30]]) {
    grass.rect(x, y, 4, 1, '53765d');
    grass.rect(x, y - 1, 2, 1, '87a073'); grass.point(x + 2, y - 2, '91a77a');
  }
}
// Exposed flat stones in a warm dirt path.
{
  const path = tile(1);
  path.rect(0, 0, SIZE, SIZE, 'bd9a72');
  for (const [x, y, w] of [[1, 4, 8], [18, 11, 6], [10, 22, 10], [27, 31, 4]]) {
    path.rect(x + 1, y, w, 1, 'cfae81'); path.rect(x, y + 1, w + 2, 1, 'c6a57e');
    path.rect(x + 2, y + 2, w - 2, 1, 'ac8a69');
  }
}
// Curved ribbons cross the tile seam and read as water even beside the similarly bright grass.
{
  const water = tile(2);
  water.rect(0, 0, SIZE, SIZE, '427e87');
  for (const [start, y, w] of [[-4, 5, 14], [14, 15, 11], [4, 25, 7]]) {
    for (let i = 0; i < w; i++) {
      const row = y + Math.round(1.4 * Math.sin(i / w * Math.PI * 1.5));
      water.point(start + i, row + 1, '549496');
      water.point(start + i, row, i > 2 && i < w - 2 ? '87b7ac' : '65a2a0');
    }
  }
}

// Stone wall: grey bricks in offset rows, light from the top left, dark mortar lines.
{
  const wall = tile(3), next = random(34);
  wall.rect(0, 0, SIZE, SIZE, '4a4f5a');
  for (let row = 0; row < 4; row++) {
    const y = row * 8, offset = row % 2 ? 8 : 0;
    for (let column = 0; column < 2; column++) {
      const x = offset + column * 16, tone = next();
      wall.rect(x + 1, y + 1, 15, 7, tone < 0.5 ? '7c8492' : '737a87');
      wall.rect(x + 1, y + 1, 15, 1, '9ba3b0');
      wall.rect(x + 1, y + 1, 1, 7, '8a92a0');
      wall.rect(x + 1, y + 7, 15, 1, '5c626e');
      if (next() < 0.5) wall.point(x + 4 + Math.floor(next() * 9), y + 3 + Math.floor(next() * 3), '666d79');
    }
  }
}

await tiles.save('tiles');
