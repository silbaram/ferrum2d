#!/usr/bin/env node
// A mountain weather station, drawn for the Platformer example. ridge, beacon and the robot, ground and platform copied
// from the Movement example are drawn here. More pictures, shown at 1×:
// gem.png six 16 × 16 cells (96 × 16): a spinning star shard to collect, centred.
// beetle.png two 32 × 24 cells (64 × 24): a beetle robot walking right, feet on the bottom row; two steps.
// checkpoint.png two 24 × 48 cells (48 × 48): a flag whose pole foot is at (4, 47); 0 lowered (grey), 1 raised (green).
// spring.png two 32 × 24 cells (64 × 24): a jump pad standing on the bottom row; 0 coiled, 1 sprung.
import {copyFile} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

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

// Placeholder art: replaced by the drawn collectibles and enemy (docs/planning/codex-art/28-platformer.md).
await placeholder(root, 'gem', {width: 16, height: 16, columns: 6, shape: 'fill', color: '00000000', paint(gem) {
  for (let frame = 0; frame < 6; frame++) {
    const x = frame * 16 + 8, half = [6, 5, 3, 1, 3, 5][frame];
    gem.polygon([[x, 1], [x + half, 8], [x, 15], [x - half, 8]], frame === 3 ? 'c89a30' : 'ffd84a');
    if (half > 2) gem.rect(x - 1, 5, 2, 3, 'fff6c0');
  }
}});
await placeholder(root, 'beetle', {width: 32, height: 24, columns: 2, shape: 'fill', color: '00000000', paint(beetle) {
  for (const [frame, step] of [[0, 0], [1, 2]]) {
    const x = frame * 32;
    beetle.ellipse(x + 15, 13, 12, 8, '6a3a8a'); beetle.rect(x + 3, 12, 24, 2, '4a2a62');
    beetle.ellipse(x + 26, 15, 4, 4, '3a2a4a'); beetle.rect(x + 27, 13, 2, 2, 'ff6a6a');
    for (const leg of [8, 15, 22]) beetle.rect(x + leg + (leg === 15 ? step : -step) / 2, 20, 2, 4, '2a1a3a');
  }
}});
await placeholder(root, 'checkpoint', {width: 24, height: 48, columns: 2, shape: 'fill', color: '00000000', paint(flag) {
  for (const [frame, cloth, top] of [[0, '8a929c', 30], [1, '4ac86a', 4]]) {
    const x = frame * 24;
    flag.rect(x + 3, 2, 2, 46, 'c8ccd4'); flag.rect(x + 1, 44, 6, 4, '5a5e66');
    flag.polygon([[x + 5, top], [x + 22, top + 6], [x + 5, top + 12]], cloth);
  }
}});
await placeholder(root, 'spring', {width: 32, height: 24, columns: 2, shape: 'fill', color: '00000000', paint(spring) {
  spring.rect(2, 20, 28, 4, '5a5e66'); spring.rect(4, 12, 24, 3, 'e85a4a');
  for (const y of [15, 18]) spring.rect(8, y, 16, 2, 'c8ccd4');
  spring.rect(34, 20, 28, 4, '5a5e66'); spring.rect(36, 2, 24, 3, 'e85a4a');
  for (const y of [6, 10, 14, 18]) spring.rect(40, y, 16, 2, 'c8ccd4');
}});
