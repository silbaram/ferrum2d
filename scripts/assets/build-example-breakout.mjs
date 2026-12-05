#!/usr/bin/env node
// Original, deterministic art for the example site's "벽돌 깨기" game demo. No downloaded assets.
// field, wall, paddle, ball, miss and spark are drawn here, shown at 1×. Bricks come from sheets:
// bricks.png 52 × 18 cells, 5 columns × 3 rows (260 × 54): columns red, orange, yellow, green, blue (one per brick row,
// top first); rows 0 whole, 1 cracked, 2 badly broken (the top two brick rows take three and two hits).
// steel.png 52 × 18: an unbreakable riveted steel brick.
// powerups.png three 20 × 12 cells (60 × 12), falling capsules: 0 blue (wide paddle, arrows both ways), 1 green
// (more balls, three dots), 2 orange (slow ball, an hourglass).
import {rm} from 'node:fs/promises';
import {exampleFolder, image as imageIn, random} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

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

// Placeholder art: replaced by the drawn bricks and capsules (docs/planning/codex-art/27-breakout.md).
const BRICK_COLORS = [['ff8a80', 'c85a52', 'ffc4bf'], ['ffb26b', 'c47e3c', 'ffd9b0'], ['ffe082', 'c4a84c', 'fff0c2'],
  ['a5e8a0', '6aa866', 'd4f6d0'], ['80d8ff', '4aa0c8', 'c4ecff']];
await placeholder(root, 'bricks', {width: 52, height: 18, columns: 5, rows: 3, shape: 'fill', color: '00000000', paint(bricks) {
  for (const [column, [face, dark, light]] of BRICK_COLORS.entries()) for (let row = 0; row < 3; row++) {
    const x = column * 52, y = row * 18;
    bricks.rect(x, y, 52, 18, [0, 0, 0, 150]); bricks.rect(x + 1, y + 1, 50, 16, face);
    bricks.rect(x + 1, y + 1, 50, 2, light); bricks.rect(x + 1, y + 14, 50, 3, dark);
    if (row >= 1) { bricks.line(x + 14, y + 2, x + 20, y + 9, '2a2a30'); bricks.line(x + 20, y + 9, x + 17, y + 15, '2a2a30'); }
    if (row === 2) { bricks.line(x + 34, y + 2, x + 30, y + 8, '2a2a30'); bricks.line(x + 30, y + 8, x + 38, y + 15, '2a2a30'); bricks.rect(x + 24, y + 6, 4, 4, dark); }
  }
}});
await placeholder(root, 'steel', {width: 52, height: 18, shape: 'fill', color: '00000000', paint(steel) {
  steel.rect(0, 0, 52, 18, [0, 0, 0, 160]); steel.rect(1, 1, 50, 16, '8a96a4'); steel.rect(1, 1, 50, 2, 'c8d0da'); steel.rect(1, 14, 50, 3, '5a6470');
  for (const [x, y] of [[4, 4], [46, 4], [4, 11], [46, 11]]) steel.rect(x, y, 2, 2, 'e0e6ee');
}});
await placeholder(root, 'powerups', {width: 20, height: 12, columns: 3, shape: 'plate', color: ['4a8ae8', '4ac86a', 'e8964a'], paint(powerups) {
  powerups.rect(4, 5, 12, 2, 'ffffff'); powerups.rect(3, 4, 2, 4, 'ffffff'); powerups.rect(15, 4, 2, 4, 'ffffff');
  for (const x of [25, 29, 33]) powerups.rect(x, 5, 2, 2, 'ffffff');
  powerups.polygon([[46, 2], [54, 2], [50, 6]], 'ffffff'); powerups.polygon([[46, 10], [54, 10], [50, 6]], 'ffffff');
}});

console.log('Breakout example art: field, wall, paddle, ball, miss line and spark; placeholder bricks, steel and capsules.');
