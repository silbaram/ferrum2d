#!/usr/bin/env node
// Original, deterministic art for the example site's "벽돌 깨기" game demo. No downloaded assets.
// Single centred 1× textures: field 576 × 352, wall 16 × 16, paddle 24 × 12, ball 12 × 12, miss 576 × 8, spark 10 × 10.
// Bricks and powerups use the cell centre as their pivot.
// bricks.png 52 × 18 cells, 5 columns × 3 rows (260 × 54): columns red, orange, yellow, green, blue (one per brick row,
// top first); rows 0 whole, 1 cracked, 2 badly broken (the top two brick rows take three and two hits).
// steel.png 52 × 18: an unbreakable riveted steel brick.
// powerups.png three 20 × 12 cells (60 × 12), falling capsules: 0 blue (wide paddle, arrows both ways), 1 green
// (more balls, three dots), 2 orange (slow ball, an hourglass).
import {rm} from 'node:fs/promises';
import {exampleFolder, image as imageIn, random} from './site-art-kit.mjs';

const root = await exampleFolder('breakout');
await rm(`${root}brick.png`, {force: true});
const image = (width, height) => imageIn(root, width, height);

// Field: 576 × 352 inside the walls (world 32..608 × 32..384), drawn at 1:1. Deep blue, a faint dot grid,
// a few stars, and a soft shade along the walls.
{
  const field = image(576, 352), next = random(1977);
  for (let y = 0; y < 352; y++) {
    const t = y / 351;
    const c = [Math.round(20 - 8 * t), Math.round(30 - 10 * t), Math.round(46 - 14 * t), 255];
    field.rect(0, y, 576, 1, c);
  }
  for (let y = 8; y < 352; y += 16) for (let x = 8; x < 576; x += 16) field.point(x, y, [70, 100, 130, 70]);
  for (let n = 0; n < 40; n++) {
    const x = Math.floor(next() * 576), y = Math.floor(next() * 300), bright = next();
    field.point(x, y, [180, 210, 255, Math.round(60 + bright * 120)]);
    if (bright > 0.85) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) field.point(x + dx, y + dy, [180, 210, 255, 50]);
  }
  for (let y = 0; y < 352; y++) for (let x = 0; x < 576; x++) {
    const edge = Math.min(x, y, 575 - x);
    if (edge < 12) field.point(x, y, [4, 8, 14, Math.round(120 * (1 - edge / 12) ** 2)]);
  }
  // A distant ringed planet gives the arena depth without competing with the white ball.
  const cx = 421, cy = 203;
  for (let x = -95; x <= 95; x++) {
    const span = Math.sqrt(1 - (x / 95) ** 2);
    const tilt = x * -.23;
    field.rect(cx + x, cy + Math.round(tilt - span * 15), 1, 3, '2b3a51');
  }
  for (let y = -43; y <= 43; y++) for (let x = -43; x <= 43; x++) {
    if (x * x + y * y > 43 ** 2) continue;
    const band = Math.sin((y + 5 * Math.cos(x / 26) + x * .15) / 5);
    const light = Math.max(0, 1 - Math.hypot(x + 19, y + 20) / 69);
    field.point(cx + x, cy + y, [Math.round(25 + 15 * light + 4 * band), Math.round(35 + 16 * light + 3 * band), Math.round(52 + 17 * light), 255]);
  }
  for (let x = -95; x <= 95; x++) {
    const y = -x * .23 + Math.sqrt(1 - (x / 95) ** 2) * 15;
    field.rect(cx + x, cy + Math.round(y), 1, 3, '455061');
    field.point(cx + x, cy + Math.round(y) + 4, '313e52');
  }
  await field.save('field');
}

// Wall: a 16 × 16 nine-slice (4px borders), indigo steel lit from the top left.
{
  const wall = image(16, 16);
  wall.rect(0, 0, 16, 16, '0b0f24');
  wall.rect(1, 1, 14, 14, '3b4577');
  wall.rect(1, 1, 14, 1, '9aa6e0'); wall.rect(1, 2, 14, 2, '5d6aa6');
  wall.rect(1, 1, 1, 14, '6f7cbb');
  wall.rect(1, 12, 14, 2, '2a3260'); wall.rect(1, 14, 14, 1, '1b2148');
  wall.rect(14, 2, 1, 12, '303970');
  for (const [x, y] of [[2, 2], [13, 2], [2, 12], [13, 12]]) wall.point(x, y, 'c9d1ff');
  await wall.save('wall');
}

// Paddle: a 24 × 12 nine-slice (6px ends, 4px top and bottom), forge amber with rounded ends.
{
  const paddle = image(24, 12);
  const inside = (x, y) => {
    const cx = x < 6 ? 6 : x > 17 ? 17 : x, dx = x - cx, dy = y - 5.5;
    return dx * dx + dy * dy <= 30;
  };
  for (let y = 0; y < 12; y++) for (let x = 0; x < 24; x++) if (inside(x + 0.5, y + 0.5)) paddle.point(x, y, '3a2410');
  for (let y = 1; y < 11; y++) for (let x = 1; x < 23; x++) {
    if (!inside(x + 0.5, y + 0.5) || !inside(x - 0.5, y + 0.5) || !inside(x + 1.5, y + 0.5) || !inside(x + 0.5, y - 0.5) || !inside(x + 0.5, y + 1.5)) continue;
    paddle.point(x, y, y < 3 ? 'ffe2a6' : y < 5 ? 'ffc678' : y < 8 ? 'f5a742' : 'c98a3a');
  }
  await paddle.save('paddle');
}

// Ball: 12 × 12, pale cyan with a shine.
{
  const ball = image(12, 12);
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
    const dx = x - 5.5, dy = y - 5.5, d = Math.hypot(dx, dy);
    if (d > 5.9) continue;
    const light = 0.55 + 0.45 * Math.max(0, 1 - Math.hypot(dx + 2, dy + 2) / 7);
    ball.point(x, y, d > 5 ? [30, 60, 80, 255] : [Math.round(190 + 65 * light), Math.round(230 + 25 * light), 255, 255]);
  }
  ball.rect(3, 3, 2, 1, 'ffffff'); ball.point(3, 4, 'ffffff');
  await ball.save('ball');
}

// Miss line: 576 × 8 at the bottom of the field, a red glow that fades upward.
{
  const miss = image(576, 8);
  for (let y = 0; y < 8; y++) miss.rect(0, y, 576, 1, [255, 90, 90, Math.round(150 * (y / 7) ** 2)]);
  for (let x = 0; x < 576; x += 12) miss.rect(x, 7, 6, 1, [255, 140, 130, 230]);
  await miss.save('miss');
}

// A sharp, small fragment for the brief brick burst.
{
  const spark = image(10, 10);
  for (let y = 1; y <= 8; y++) {
    const half = Math.min(y, 9 - y, 3);
    spark.rect(4 - half, y, half * 2 + 2, 1, y < 5 ? 'fff6db' : 'ffdba1');
  }
  await spark.save('spark');
}

const palette = [
  ['ff8a80', 'b35c64', 'ffd0bc'], ['ffb26b', 'b97c53', 'ffdcac'],
  ['ffe082', 'bb9d59', 'fff0b1'], ['a5e8a0', '669e78', 'd9f5b8'], ['80d8ff', '559ab7', 'c8f2f8'],
];
const bricks = image(260, 54);
for (const [column, [face, shade, glint]] of palette.entries()) {
  for (let stage = 0; stage < 3; stage++) {
    const ox = column * 52, oy = stage * 18;
    for (let y = 0; y < 18; y++)
      for (let x = 0; x < 52; x++) {
        const corner = Math.min(x, 51 - x) + Math.min(y, 17 - y);
        const chip = stage === 2 && (Math.abs(x - 17) + y < 4 || Math.abs(x - 38) + 17 - y < 5 || Math.abs(y - 9) + 51 - x < 3);
        if (corner < 2 || chip)
          continue;
        let color = face;
        if (corner === 2 || x === 0 || x === 51 || y === 0 || y === 17)
          color = '33414a';
        else if (y > 12 || x > 48)
          color = shade;
        else if (y === 2 || x === 2 && y < 12)
          color = glint;
        bricks.point(ox + x, oy + y, color);
      }
    bricks.line(ox + 5, oy + 4, ox + 15, oy + 4, glint);
    bricks.line(ox + 23, oy + 13, ox + 45, oy + 13, shade);
    const fissure = points => {
      for (let n = 1; n < points.length; n++) {
        const [a, b] = points[n - 1], [c, d] = points[n];
        bricks.line(ox + a + 1, oy + b, ox + c + 1, oy + d, glint);
        bricks.line(ox + a, oy + b, ox + c, oy + d, '66585c');
      }
    };
    if (stage >= 1) {
      fissure([[17, stage === 2 ? 4 : 1], [20, 5], [17, 8], [22, 12], [21, 16]]);
      fissure([[18, 8], [12, 9], [10, 11]]);
    }
    if (stage === 2) {
      fissure([[35, 1], [33, 5], [35, 8], [31, 10], [37, 14]]);
      fissure([[33, 6], [27, 5], [25, 7]]);
      bricks.line(ox + 46, oy + 11, ox + 49, oy + 10, shade);
    }
  }
}
await bricks.save('bricks');

const steel = image(52, 18);
steel.polygon([[2, 0], [49, 0], [52, 3], [52, 15], [49, 18], [2, 18], [0, 15], [0, 2]], '2c3946');
steel.rect(2, 2, 48, 14, '8596a3');
steel.rect(3, 2, 46, 2, 'c2d0cd');
steel.rect(2, 13, 47, 3, '516574');
steel.rect(9, 5, 34, 7, '586b79');
steel.rect(10, 6, 32, 5, '788d97');
for (const x of [14, 21, 28, 35])
  steel.line(x, 10, x + 3, 6, 'a7b7b8');
for (const x of [5, 46])
  for (const y of [5, 12]) {
    steel.ellipse(x, y, 2, 2, '475968');
    steel.rect(x - 1, y - 1, 2, 2, 'd1d8ca');
  }
await steel.save('steel');

const caps = image(60, 12);
for (const [n, [light, shade]] of [['77b9df', '416387'], ['96d494', '497968'], ['f3b465', 'aa7047']].entries()) {
  const x = n * 20;
  caps.polygon([[x, 4], [x + 4, 0], [x + 16, 0], [x + 20, 4], [x + 20, 8], [x + 16, 12], [x + 4, 12], [x, 8]], '293d4b');
  caps.rect(x + 2, 4, 16, 5, shade);
  caps.rect(x + 4, 2, 12, 8, shade);
  caps.rect(x + 4, 2, 12, 2, light);
  caps.rect(x + 2, 4, 2, 3, light);
}
const enamel = 'fff6d8';
caps.line(5, 6, 14, 6, enamel);
for (const [x, d] of [[4, 1], [15, -1]]) {
  caps.line(x, 6, x + 2 * d, 4, enamel);
  caps.line(x, 6, x + 2 * d, 8, enamel);
}
for (const [x, y] of [[26, 7], [30, 4], [33, 7]])
  caps.ellipse(x, y, 1, 1, enamel);
caps.line(46, 3, 53, 3, enamel);
caps.line(46, 9, 53, 9, enamel);
caps.line(47, 4, 52, 8, enamel);
caps.line(52, 4, 47, 8, enamel);
await caps.save('powerups');

console.log('Breakout example art: field, wall, paddle, ball, miss line, spark, bricks, steel and capsules.');
