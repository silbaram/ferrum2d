#!/usr/bin/env node
// Art for the example site's "길 찾기" example: a garden maze seen from above. Cells are 32 × 32 in the world and every
// picture is shown at 2× (one cell = 16 × 16 texture px). tiles.png six 16 × 16 cells (96 × 16): 0 grass, 1 dirt path,
// 2 mud, 3 water A, 4 water B (the second frame of the ripples), 5 hedge (blocks). Each tiles seamlessly with itself.
// flag.png 12 × 16 goal flag, pole foot at (2, 15). dot.png 6 × 6 path dot, centered. scout.png: the shared walker
// (scout), 80 × 72 in 4 × 3 cells of 20 × 24 with the foot pivot at (10, 23).
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('navigation');
await rm(`${root}floor.png`, {force: true});

const tiles = image(root, 96, 16), next = random(1393);
const wrap = value => ((value % 16) + 16) % 16;
// Wrap every brush stroke at the edge of its own tile, including muck ridges and moving water.
function brush(cell) {
  const dot = (x, y, color) => tiles.point(cell * 16 + wrap(x), wrap(y), color);
  const dash = (x, y, width, color) => { for (let u = 0; u < width; u++) dot(x + u, y, color); };
  const oval = (x, y, rx, ry, color) => {
    for (let v = -ry; v <= ry; v++) {
      const span = Math.floor(rx * Math.sqrt(1 - (v / ry) ** 2));
      dash(x - span, y + v, span * 2 + 1, color);
    }
  };
  return {dot, dash, oval};
}
for (const [i, color] of ['8ba673', 'ceaf83', '997e64', '639caa', '639caa', '406d59'].entries()) tiles.rect(i * 16, 0, 16, 16, color);
const lawn = brush(0), path = brush(1), mud = brush(2);
for (const [x, y] of [[1, 0], [7, 5], [14, 9], [4, 13]]) {
  lawn.dash(x, y + 1, 3, '7e9966'); lawn.dot(x, y, 'adbb7d'); lawn.dot(x + 2, y - 1, '99b074');
}
for (let i = 0; i < 12; i++) {
  const x = Math.floor(next() * 16), y = Math.floor(next() * 16);
  path.dash(x, y, 1 + i % 3, i % 3 ? 'c6a87d' : 'd9bc92');
}
path.dash(4, 3, 3, 'b79a75'); path.dash(4, 2, 2, 'dfc599'); path.dot(12, 12, 'b99a74');
for (const [x, y, rx] of [[3, 3, 4], [11, 8, 4], [0, 14, 3]]) {
  mud.oval(x, y, rx, 2, '8c7560'); mud.dash(x - rx + 1, y, rx + 2, '776b60');
  mud.dash(x - 1, y + 1, rx, 'b1997b'); mud.dash(x - rx, y - 2, rx, 'aa9072');
}
for (let i = 0; i < 2; i++) {
  const water = brush(3 + i);
  for (const [x, y, w] of [[-1, 0, 5], [6, 4, 4], [1, 10, 6], [12, 13, 3]]) {
    const dx = x + (i ? 2 : 0), dy = y + (i ? 1 : 0);
    water.dash(dx, dy, w, '518c9a'); water.dash(dx + 1, dy - 1, w, '89b8ba');
    water.dot(dx + w + 1, dy - 2, 'a5cbc5');
  }
}
const hedge = brush(5);
for (const [x, y, r] of [[3, 1, 5], [13, 4, 5], [4, 11, 5], [13, 15, 5], [7, 6, 4]]) {
  hedge.oval(x, y, r, r - 1, '3d6858'); hedge.oval(x - 1, y - 1, r - 1, r - 2, '59875d');
  hedge.dash(x - 3, y - 2, 3, '81a46c'); hedge.dash(x, y - 1, 2, '709763'); hedge.dot(x + 1, y - 3, '97ad74');
  hedge.dash(x + 1, y + 1, 2, '4a7857');
}
await tiles.save('tiles');
const flag = image(root, 12, 16);
flag.rect(1, 1, 3, 15, '39474b'); flag.rect(2, 1, 1, 15, 'd6b289');
flag.polygon([[3, 2], [6, 1], [9, 2], [12, 2], [11, 8], [8, 8], [6, 7], [3, 9]], 'a14956');
flag.polygon([[3, 2], [6, 1], [9, 2], [12, 2], [11, 6], [8, 6], [6, 5], [3, 7]], 'db7967');
flag.rect(4, 2, 3, 1, 'edab84'); flag.rect(7, 3, 1, 3, 'c66563'); flag.rect(2, 0, 2, 2, 'efd19b');
await flag.save('flag');
const dot = image(root, 6, 6);
// A round gold dot, symmetric so the path reads evenly.
const dotInk = {o: '6d6656', g: 'f3cc83', h: 'fff1b4'};
for (const [y, row] of ['.oooo.', 'oghhgo', 'oghggo', 'oggggo', 'oggggo', '.oooo.'].entries()) {
  for (let x = 0; x < 6; x++) if (dotInk[row[x]]) dot.point(x, y, dotInk[row[x]]);
}
await dot.save('dot');
await drawWalker(root, 'scout', 'scout');
