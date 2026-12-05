#!/usr/bin/env node
// Art for the example site's "파티클" example: a festival plaza at night. World 640 × 384, every picture shown at 2×.
// plaza.png 320 × 192 background: the campfire's stone ring centered at (56, 160), the fountain's basin at (160, 152)
// with its nozzle tip at (160, 124), the right house's chimney top at (270, 64), open night sky above y 60, and a
// lantern string straight along y 44. particles.png eight 8 × 8 cells, white or light gray because the example tints
// them: soft dot, four-point star, smoke puff, droplet, snowflake, petal, ember, thin ring. logs.png 24 × 12 campfire
// logs, bottom center (12, 11). lantern.png two 8 × 12 cells (flicker), hook (4, 0). rocket.png 8 × 8 with the rocket
// body 4 wide in the middle, pointing up (particles are drawn square).
import {rm} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('particles');
for (const old of ['bench', 'dust', 'spark']) await rm(`${root}${old}.png`, {force: true});

// Placeholder art: replaced by the drawn plaza (docs/planning/codex-art/08-particles.md).
await placeholder(root, 'plaza', {width: 320, height: 192, color: '1a2034', shape: 'fill', paint(plaza) {
  plaza.rect(0, 60, 320, 104, '2a2a40'); plaza.rect(0, 164, 320, 28, '3a3a48');
  plaza.rect(0, 44, 320, 1, '8a7a60');
  plaza.rect(42, 156, 28, 8, '5a5a60');
  plaza.rect(124, 146, 72, 12, '4a5a70'); plaza.rect(158, 124, 4, 22, '6a7a90');
  plaza.rect(250, 70, 50, 94, '3a3040'); plaza.rect(264, 64, 12, 16, '4a4048');
}});
const cells = image(root, 64, 8);
const at = cell => ({point: (x, y, c) => cells.point(cell * 8 + x, y, c), rect: (x, y, w, h, c) => cells.rect(cell * 8 + x, y, w, h, c)});
for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
  const d = Math.hypot(x - 3.5, y - 3.5);
  if (d < 3.6) cells.point(x, y, [255, 255, 255, Math.round(255 * Math.min(1, (3.6 - d) / 2))]);
}
at(1).rect(3, 0, 2, 8, 'ffffff'); at(1).rect(0, 3, 8, 2, 'ffffff');
at(2).rect(1, 2, 6, 4, 'd0d0d0'); at(2).rect(2, 1, 4, 6, 'd0d0d0');
at(3).rect(3, 1, 2, 2, 'e8f0ff'); at(3).rect(2, 3, 4, 4, 'e8f0ff');
at(4).rect(3, 0, 2, 8, 'ffffff'); at(4).rect(0, 3, 8, 2, 'ffffff'); at(4).point(1, 1, 'ffffff'); at(4).point(6, 6, 'ffffff'); at(4).point(6, 1, 'ffffff'); at(4).point(1, 6, 'ffffff');
at(5).rect(2, 2, 4, 4, 'ffe8f0'); at(5).rect(3, 1, 2, 6, 'ffe8f0');
at(6).rect(3, 3, 2, 2, 'ffffff');
at(7).rect(2, 0, 4, 1, 'ffffff'); at(7).rect(2, 7, 4, 1, 'ffffff'); at(7).rect(0, 2, 1, 4, 'ffffff'); at(7).rect(7, 2, 1, 4, 'ffffff');
await cells.save('particles');
await placeholder(root, 'logs', {width: 24, height: 12, color: '6a4a2a', anchor: [12, 11]});
await placeholder(root, 'lantern', {width: 8, height: 12, columns: 2, color: ['e08030', 'f0a040'], anchor: [4, 0]});
const rocket = image(root, 8, 8);
rocket.rect(2, 1, 4, 6, 'e0e0e0'); rocket.rect(3, 0, 2, 1, 'ffffff');
await rocket.save('rocket');
