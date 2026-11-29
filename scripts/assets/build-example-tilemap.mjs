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

// Grass: a flat green with short blades in two tones and a few small flowers.
{
  const grass = tile(0), next = random(31);
  grass.rect(0, 0, SIZE, SIZE, '3f8f4a');
  for (let n = 0; n < 70; n++) {
    const x = Math.floor(next() * SIZE), y = Math.floor(next() * SIZE), tone = next();
    grass.point(x, y, tone < 0.5 ? '4fa35a' : '357c40');
    if (tone < 0.35) grass.point(x, y - 1, '62b66b');
  }
  for (const [x, y, c] of [[7, 9, 'f3e27a'], [22, 20, 'f7f4ef'], [26, 6, 'f3e27a']]) {
    grass.point(x, y, c); grass.point(x + 1, y, c); grass.point(x, y + 1, c); grass.point(x + 1, y + 1, '2f6f38');
  }
}

// Dirt path: warm brown with darker grains and pale pebbles.
{
  const path = tile(1), next = random(32);
  path.rect(0, 0, SIZE, SIZE, 'a8784c');
  for (let n = 0; n < 90; n++) path.point(Math.floor(next() * SIZE), Math.floor(next() * SIZE), next() < 0.6 ? '93673f' : 'b98a5b');
  for (let n = 0; n < 6; n++) {
    const x = Math.floor(next() * SIZE), y = Math.floor(next() * SIZE);
    path.rect(x, y, 2, 2, 'd6b48a'); path.point(x + 1, y + 1, '8a5f39');
  }
}

// Water: blue with horizontal ripple highlights that wrap across tiles.
{
  const water = tile(2), next = random(33);
  water.rect(0, 0, SIZE, SIZE, '2f6fb0');
  for (let y = 0; y < SIZE; y++) if (y % 2) water.rect(0, y, SIZE, 1, '2b67a5');
  for (const [x, y, w] of [[3, 5, 7], [18, 9, 9], [9, 16, 6], [24, 22, 8], [2, 27, 6], [14, 29, 5]]) {
    water.rect(x, y, w, 1, '78b4e6'); water.rect(x + 1, y + 1, w - 2, 1, '4f8fcf');
  }
  for (let n = 0; n < 8; n++) water.point(Math.floor(next() * SIZE), Math.floor(next() * SIZE), 'a9d4f5');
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
