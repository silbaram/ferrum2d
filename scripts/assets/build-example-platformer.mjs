#!/usr/bin/env node
// A mountain weather station, drawn for the Platformer example. robot.png (four 32 × 40 poses) is copied from the
// Engine Playground. Drawn here: ridge.png 760 × 192 and beacon.png 38 × 48, both shown at 2×; the ground.png 48 × 48
// and platform.png 48 × 16 nine-slices; and these sheets, shown at 1×:
// gem.png six 16 × 16 cells (96 × 16): a spinning star shard to collect, centred.
// beetle.png two 32 × 24 cells (64 × 24): a beetle robot walking right, feet on the bottom row; two steps.
// checkpoint.png two 24 × 48 cells (48 × 48): a flag whose pole foot is at (4, 47); 0 lowered (grey), 1 raised (green).
// spring.png two 32 × 24 cells (64 × 24): a jump pad standing on the bottom row; 0 coiled, 1 sprung.
import {copyFile} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('platformer');
// The Engine Playground robot, copied as is. The grass-topped 9-slice block and riveted 9-slice plate were the
// Movement example's before it became a construction site; they are drawn here now.
await copyFile(new URL('../../examples/starter-runtime/public/playground/robot.png', import.meta.url), root + 'robot.png');

// Ground block. 9-slice borders: left 4, right 4, top 12, bottom 4.
{
  const ground = image(root, 48, 48);
  ground.rect(0, 0, 48, 48, '8a6142');
  // Grass: rows from a light lip down to a dark fringe that meets the dirt.
  for (const [y, c] of [[0, '8fd17a'], [1, '6cc070'], [2, '4fa35a'], [3, '4fa35a'], [4, '3f8f4a'], [5, '3f8f4a'],
    [6, '3f8f4a'], [7, '357c40'], [8, '357c40'], [9, '2c6a36'], [10, '6e4c33'], [11, '7a5539']]) ground.rect(0, y, 48, 1, c);
  // Dirt edges: two darker columns on each side and a shadow at the bottom.
  for (const x of [0, 47]) ground.rect(x, 10, 1, 38, '5c3f2a');
  for (const x of [1, 2, 3, 44, 45, 46]) ground.rect(x, 10, 1, 38, '7a5539');
  ground.rect(0, 44, 48, 4, '6e4c33'); ground.rect(0, 47, 48, 1, '5c3f2a');
  // Grass wraps over the top corners.
  for (const x of [0, 47]) { ground.rect(x, 0, 1, 10, '2c6a36'); ground.point(x, 0, '4fa35a'); }
  await ground.save('ground');
}

// Moving platform. 9-slice borders: left 6, right 6, top 4, bottom 4.
{
  const plate = image(root, 48, 16);
  plate.rect(0, 0, 48, 16, 'c9a227');
  plate.rect(0, 0, 48, 1, 'f6d860'); plate.rect(0, 1, 48, 2, 'e3bc3a');
  plate.rect(0, 12, 48, 3, 'a07e18'); plate.rect(0, 15, 48, 1, '6e5510');
  for (const x of [0, 47]) plate.rect(x, 0, 1, 16, '6e5510');
  for (const x of [1, 46]) plate.rect(x, 1, 1, 14, 'a07e18');
  for (const x of [3, 43]) for (const y of [5, 9]) { plate.rect(x, y, 2, 2, '6e5510'); plate.point(x, y, 'f6d860'); }
  await plate.save('platform');
}


const sky = image(root, 760, 192);
for (let y = 0; y < 192; y++) sky.rect(0, y, 760, 1, [49 + (y >> 1), 77 + (y >> 1), 116 + (y >> 1), 255]);
for (let y = 12; y < 56; y++) {
  for (let x = 208; x < 252; x++) if ((x - 230) ** 2 + (y - 34) ** 2 < 22 ** 2) sky.point(x, y, 'f8dd9b');
}
for (let x = 0; x < 760; x++) {
  const ridge = Math.floor(121 - 45 * Math.abs(Math.sin(x / 93 + 0.2)) - 18 * Math.sin(x / 31));
  sky.rect(x, ridge, 1, 192 - ridge, '567b96');
  const hill = Math.floor(156 - 18 * Math.cos(x / 51) - 10 * Math.sin(x / 23));
  sky.rect(x, hill, 1, 192 - hill, '375b6f');
}
const rng = random(48);
for (let x = 3; x < 760; x += 5 + Math.floor(rng() * 9)) {
  const base = Math.floor(165 - 20 * Math.cos(x / 51) - 11 * Math.sin(x / 23));
  const height = 8 + Math.floor(rng() * 20);
  for (let y = 0; y < height; y++) sky.rect(x - Math.floor(y / 4), base - height + y, 1 + 2 * Math.floor(y / 4), 1, '284956');
}
await sky.save('ridge');

const beacon = image(root, 38, 48);
beacon.rect(6, 42, 26, 6, '274758');
beacon.rect(10, 22, 18, 20, '598895');
beacon.rect(24, 23, 4, 19, '376272');
beacon.rect(14, 29, 7, 10, '9bddd3');
beacon.rect(2, 20, 34, 3, '253e52');
beacon.rect(8, 16, 22, 4, 'da8a56');
beacon.rect(14, 8, 10, 8, 'f7d586');
beacon.rect(17, 2, 4, 6, 'a3cad1');
beacon.rect(4, 9, 4, 2, 'ffe99b');
beacon.rect(30, 9, 4, 2, 'ffe99b');
await beacon.save('beacon');

const gem = image(root, 96, 16);
for (const [i, width] of [7, 5, 2, 3, 6, 7].entries()) {
  const cx = i * 16 + 8;
  const outline = [[cx, 0], [cx + 2, 5], [cx + width, 7], [cx + 2, 10], [cx, 16], [cx - 2, 11], [cx - width, 9], [cx - 2, 6]];
  gem.polygon(outline, '946743');
  gem.polygon([[cx, 2], [cx + 1, 6], [cx + width - 1, 7], [cx + 1, 9], [cx, 14], [cx - 1, 9], [cx - width + 1, 9], [cx - 1, 6]], 'ffc858');
  const lit = i < 3 ? -1 : 1;
  gem.polygon([[cx, 2], [cx, 9], [cx + lit * (width - 1), 8], [cx + lit, 6]], 'fff5b4');
  gem.line(cx, 9, cx, 12, i === 2 ? 'e49b49' : 'ffe292');
}
await gem.save('gem');

const beetle = image(root, 64, 24);
for (let i = 0; i < 2; i++) {
  const x = i * 32;
  for (const [foot, shift] of [[6, 2], [14, -2], [23, 2]]) {
    const tip = foot + (i ? shift : -shift);
    beetle.line(x + foot, 16, x + tip, 21, '443e53');
    beetle.rect(x + tip - 1, 21, 3, 3, '393a4c');
    beetle.point(x + tip, 21, 'a78893');
  }
  beetle.ellipse(x + 14, 12, 12, 8, '383546');
  beetle.ellipse(x + 14, 11, 10, 7, '704d78');
  beetle.ellipse(x + 12, 10, 8, 5, 'a46391');
  beetle.ellipse(x + 10, 8, 4, 2, 'd790b5');
  beetle.line(x + 16, 6, x + 21, 14, '6a496c');
  beetle.line(x + 12, 17, x + 21, 15, 'c982a4');
  beetle.ellipse(x + 24, 14, 6, 5, '363646');
  beetle.rect(x + 24, 11, 5, 2, '9e7295');
  beetle.rect(x + 27, 13, 3, 2, 'ffa77d');
  beetle.point(x + 28, 13, 'ffe5a2');
  beetle.line(x + 26, 10, x + 29, 6 + i, '474357');
  beetle.point(x + 29, 6 + i, 'edb5a4');
}
await beetle.save('beetle');

const checkpoint = image(root, 48, 48);
for (let i = 0; i < 2; i++) {
  const x = i * 24, top = i ? 4 : 27;
  checkpoint.rect(x + 3, 3, 3, 45, '394950');
  checkpoint.rect(x + 4, 3, 1, 45, 'e6ce9e');
  checkpoint.ellipse(x + 4, 2, 2, 2, 'c59d65');
  checkpoint.point(x + 3, 1, 'ffdeb0');
  checkpoint.polygon([[x + 6, top], [x + 12, top - 1], [x + 18, top + 2], [x + 23, top + 1], [x + 21, top + 8], [x + 22, top + 12], [x + 16, top + 12], [x + 11, top + 9], [x + 6, top + 11]], i ? '345c52' : '4b5962');
  checkpoint.polygon([[x + 6, top + 1], [x + 12, top], [x + 18, top + 3], [x + 21, top + 3], [x + 19, top + 8], [x + 20, top + 10], [x + 16, top + 10], [x + 11, top + 7], [x + 6, top + 9]], i ? '79bc86' : '889698');
  checkpoint.line(x + 8, top + 2, x + 12, top + 1, i ? 'c0e6a4' : 'bcc8bd');
}
await checkpoint.save('checkpoint');

const spring = image(root, 64, 24);
for (let i = 0; i < 2; i++) {
  const x = i * 32, top = i ? 2 : 13;
  spring.rect(x + 3, 20, 26, 4, '30434b');
  spring.rect(x + 4, 20, 24, 2, '789194');
  for (let coil = 0; coil < 3; coil++) {
    const a = top + 3 + Math.floor(coil * (17 - top) / 3);
    const b = top + 3 + Math.floor((coil + 1) * (17 - top) / 3);
    spring.line(x + 8, a, x + 23, b, '40575e');
    spring.line(x + 23, a, x + 8, b, 'caa77a');
  }
  spring.rect(x + 1, top + 1, 30, 4, '3e4c54');
  spring.rect(x + 3, top, 26, 3, 'ce8859');
  spring.line(x + 4, top, x + 27, top, 'ffd398');
  for (const p of [6, 13, 20])
    spring.line(x + p, top + 2, x + p + 2, top + 1, '995f48');
}
await spring.save('spring');
