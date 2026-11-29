// A mountain weather station, drawn for the Platformer example.
import {copyFile} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('platformer');
// Reuse the Movement example's robot, grass-topped 9-slice block and riveted 9-slice plate.
for (const file of ['robot.png', 'ground.png', 'platform.png']) {
  await copyFile(new URL(`../../examples/site/public/examples/movement/${file}`, import.meta.url), root + file);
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
