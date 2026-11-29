import {writeFile} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('text');
// Five-by-seven originals for the three words on the station sign.
const letters = {
  A: [14, 17, 17, 31, 17, 17, 17],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  I: [14, 4, 4, 4, 4, 4, 14],
  L: [16, 16, 16, 16, 16, 16, 31],
  N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
};
const width = Object.keys(letters).length * 7;
const font = image(root, width, 9);
const glyphs = {};
Object.entries(letters).forEach(([letter, rows], i) => {
  const x = i * 7 + 1;
  rows.forEach((row, y) => {
    for (let bit = 0; bit < 5; bit++) if (row & (16 >> bit)) font.point(x + bit, y + 1, 'ffffff');
  });
  glyphs[letter] = {
    uv: { u0: x / width, v0: 1 / 9, u1: (x + 5) / width, v1: 8 / 9 },
    size: { width: 5, height: 7 }, advance: 6,
  };
});
await font.save('station-font');
await writeFile(root + 'station-font.json', JSON.stringify({format: 'ferrum-bitmap-font', version: 1, lineHeight: 9, glyphs}) + '\n');

const board = image(root, 320, 192);
board.rect(0, 0, 320, 192, '162c38');
board.rect(10, 38, 300, 116, '355866');
board.rect(13, 41, 294, 110, '172f3a');
board.rect(18, 46, 284, 100, '1a3944');
for (let y = 51; y < 145; y += 5) board.rect(18, y, 284, 1, '20424b');
for (let y = 47; y < 146; y += 4) board.rect(159, y, 2, 2, '56838a');
board.rect(22, 111, 276, 1, '466e73');
for (let x = 24; x < 298; x += 6) board.rect(x, 112, 1, (x - 24) % 24 ? 2 : 5, '466e73');
for (const x of [15, 303]) for (const y of [43, 147]) board.point(x, y, '7eaba9');
await board.save('board');
