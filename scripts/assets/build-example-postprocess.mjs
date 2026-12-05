#!/usr/bin/env node
// Art for the example site's "화면 후처리" example: a neon arcade street on a rainy night. World 640 × 384, every
// picture shown at 2×. Bloom only spreads from bright pixels, so the street stays dark and only the neon, a few lit
// windows and the car lamps are bright.
// street.png 320 × 192 background: unlit building windows with a few warm ones, the arcade front at x 112–208,
// y 64–144 with an empty sign space at the top and the door at x 144–176, the pavement, and the wet road at y 150–192
// with long reflections under the signs and puddles. neon.png four 48 × 24 cells in two rows (192 × 48): row 0 lit,
// row 1 the same tubes switched off; 0 pink heart, 1 yellow star, 2 sky-blue cocktail glass, 3 green arrow pointing
// left; tube cores near white, the tube color outside them, transparent around. car.png two 48 × 16 cells (96 × 16):
// red and teal cars driving right, a very bright headlamp at the right end and a red tail lamp at the left.
// drop.png 8 × 8: one rain streak down the middle (particles are drawn square).
import {rm} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('postprocess');
await rm(`${root}skyline.png`, {force: true});

// Placeholder art: replaced by the drawn street (docs/planning/codex-art/10-postprocess.md).
await placeholder(root, 'street', {width: 320, height: 192, color: '0c0e1a', shape: 'fill', paint(street) {
  street.rect(0, 20, 104, 130, '161826'); street.rect(104, 40, 112, 110, '1a1424'); street.rect(216, 10, 104, 140, '141a26');
  for (const [x0, x1, top] of [[6, 100, 26], [222, 316, 16]]) {
    for (let y = top; y < 140; y += 14) for (let x = x0; x < x1 - 6; x += 12) street.rect(x, y, 6, 8, '232838');
  }
  for (const [x, y] of [[18, 82], [66, 110], [246, 44], [294, 100], [234, 128]]) street.rect(x, y, 6, 8, 'ffd890');
  street.rect(112, 64, 96, 80, '2a1a30'); street.rect(116, 68, 88, 28, '20141f');
  street.rect(144, 108, 32, 36, '5a2c5c'); street.rect(146, 110, 28, 34, '3a1c40');
  street.rect(0, 144, 320, 6, '2a2c38'); street.rect(0, 150, 320, 1, '50566a');
  street.rect(0, 151, 320, 41, '10121c');
  for (let x = 4; x < 320; x += 24) street.rect(x, 171, 12, 1, '5a5a64');
  for (const [x, color] of [[160, '5a2a48'], [50, '5a5228'], [274, '28485a'], [244, '28502e']]) {
    for (let y = 154; y < 190; y += 3) street.rect(x - 4 + ((y * 7) % 5), y, 8, 1, color);
  }
  street.ellipse(90, 182, 22, 3, '181c2c'); street.ellipse(230, 160, 16, 2, '181c2c');
}});

const neon = image(root, 192, 48);
const SIGNS = [
  {color: [255, 92, 170], shape: (x, y) => { const a = Math.hypot(x - 18, y - 9) < 6.5, b = Math.hypot(x - 30, y - 9) < 6.5;
    return a || b || (y >= 9 && y <= 20 && Math.abs(x - 24) < 12.5 - (y - 9) * 1.1); }},
  {color: [255, 220, 70], shape: (x, y) => { const dx = x - 24, dy = y - 12.5, r = Math.hypot(dx, dy), t = Math.atan2(dy, dx);
    return r < 5 + 5.5 * Math.max(0, Math.cos(5 * (t + Math.PI / 2) / 2) ** 8 * 1.6) || r < 5; }},
  {color: [90, 200, 255], shape: (x, y) => (y >= 3 && y <= 11 && Math.abs(x - 24) <= 11 - (y - 3)) || (x >= 23 && x <= 25 && y > 11 && y < 19) || (y >= 19 && y <= 20 && Math.abs(x - 24) <= 6)},
  {color: [90, 255, 120], shape: (x, y) => (y >= 10 && y <= 14 && x >= 16 && x <= 40) || (x >= 8 && x < 18 && Math.abs(y - 12) <= x - 8)},
];
SIGNS.forEach(({color, shape}, index) => {
  for (let row = 0; row < 2; row++) for (let y = 0; y < 24; y++) for (let x = 0; x < 48; x++) {
    if (!shape(x, y)) continue;
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !shape(x + dx, y + dy));
    if (!edge) continue;
    const lit = row === 0;
    const rgb = lit ? color.map(c => Math.round(c + (255 - c) * 0.7)) : color.map(c => Math.round(c * 0.28));
    neon.point(index * 48 + x, row * 24 + y, [...rgb, 255]);
    if (!lit) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!shape(x + dx, y + dy)) neon.point(index * 48 + x + dx, y + dy, [...color, 200]);
    }
  }
});
await neon.save('neon');

await placeholder(root, 'car', {width: 48, height: 16, columns: 2, color: ['b83a3a', '2a9a9a'], paint(car) {
  for (const x of [0, 48]) {
    car.rect(x + 2, 2, 44, 3, '0c0e1a'); car.rect(x + 14, 2, 20, 5, '5a7080');
    car.rect(x + 8, 12, 8, 4, '101014'); car.rect(x + 32, 12, 8, 4, '101014');
    car.rect(x + 45, 7, 3, 3, 'fffbe8'); car.rect(x, 7, 2, 3, 'ff3a3a');
  }
}});

const drop = image(root, 8, 8);
for (let y = 0; y < 8; y++) drop.point(3, y, [220, 235, 255, Math.round(80 + 175 * y / 7)]);
await drop.save('drop');
