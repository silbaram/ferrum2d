#!/usr/bin/env node
// Art for the example site's "캐릭터 이동" example. The robot sheet is the Engine Playground robot, copied as is.
// The rest is drawn here, with no downloaded assets:
// - ground.png (48 × 48): a grass-topped dirt block for 9-slice. Its borders are bands that stay the same along
//   the stretched direction (grass rows across the top, edge columns down the sides), and the center is one
//   flat color, so the block can be stretched to any size without blurring details.
// - platform.png (48 × 16): a riveted metal plate for 9-slice; the rivets sit in the corners, which never stretch.
// - sky.png (320 × 192): a distant valley behind the level.
import {copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('movement');
await copyFile(fileURLToPath(new URL('../../examples/starter-runtime/public/playground/robot.png', import.meta.url)), root + 'robot.png');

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

// Distant scenery stays lighter than the traversable foreground and has no crisp platform edges.
{
  const sky = image(root, 320, 192);
  for (let y = 0; y < 192; y++) {
    const t = y / 191;
    sky.rect(0, y, 320, 1, [Math.round(102 + 125 * t), Math.round(156 + 61 * t), Math.round(187 - 2 * t), 255]);
  }
  sky.ellipse(251, 39, 13, 13, 'f5e3b5');
  for (const [x, y, w] of [[48, 43, 29], [91, 29, 16], [215, 51, 33]]) {
    sky.ellipse(x, y, w, 2, 'd6e0d4'); sky.ellipse(x - 3, y - 2, w >> 1, 3, 'd6e0d4');
  }
  for (const [base, amp, period, color] of [[121, 18, 33, 'a3babe'], [139, 24, 41, '91acad'], [159, 17, 28, '799c98']]) {
    for (let x = 0; x < 320; x++) {
      const y = Math.round(base + amp * Math.cos(x / period + base) + 7 * Math.cos(x / 14));
      sky.rect(x, y, 1, 192 - y, color);
    }
  }
  // A viaduct with open arches gives the hills scale.
  for (let x = 39; x < 149; x++) {
    const top = 145 - Math.round((x - 39) / 14);
    const offset = ((x - 39) % 16) - 8;
    const arch = Math.round(Math.sqrt(Math.max(0, 49 - offset * offset)));
    sky.rect(x, top, 1, arch ? 11 - arch : 28, '849f99');
  }
  await sky.save('sky');
}
console.log('Movement example art: ground block, moving platform and valley drawn; the playground robot copied.');
