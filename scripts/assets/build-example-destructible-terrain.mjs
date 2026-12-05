#!/usr/bin/env node
// Art for the example site's "지형 파괴" example: a quarry seen from the side. World 640 × 384, every picture shown at 2×.
// sky.png 320 × 192 background behind the terrain; its bottom 8 texels are the quarry floor the cart stands on.
// ground.png 256 × 96 is the carvable cliff at world (64–576, 136–328):
// its alpha is the collision shape (0 or 255 only), one texel per terrain cell. The top edge rolls between y 18 and 30
// with flat ledges at x 28–52 and 204–228 and a dip at x 128 between two low hills, where the three rocks come to rest.
// rocks.png three 12 × 12 cells (boulder, ore, crystal), each a round silhouette 12 across. dynamite.png two 12 × 12
// cells (fuse lit, fuse flaring). chips.png four 4 × 4 particle cells (dirt, stone, grass, spark). cart.png 32 × 16
// mine cart, open at the top.
import {rm} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('destructible-terrain');
for (const old of ['ball', 'floor', 'quarry']) await rm(`${root}${old}.png`, {force: true});

// Placeholder art: replaced by the drawn quarry (docs/planning/codex-art/07-destructible-terrain.md).
await placeholder(root, 'sky', {width: 320, height: 192, color: '6a8aa0', shape: 'fill', paint(sky) {
  sky.rect(0, 164, 320, 20, '4a5a50'); sky.rect(0, 184, 320, 8, '3a3430');
}});
/** The cliff's top edge through control points, eased so each point is flat: two ledges, a dip in the middle where a
 * rock rests between two low hills, and two deeper hollows. */
const edge = [[0, 26], [28, 18], [52, 18], [80, 28], [108, 20], [128, 25], [148, 20], [176, 30], [204, 20], [228, 20], [256, 28]];
const surface = x => {
  const i = edge.findIndex(([px]) => px > x) - 1, [x0, y0] = edge[i], [x1, y1] = edge[i + 1];
  return Math.round(y0 + (y1 - y0) * (1 - Math.cos(Math.PI * (x - x0) / (x1 - x0))) / 2);
};
const ground = image(root, 256, 96);
for (let x = 0; x < 256; x++) {
  const top = surface(x);
  ground.rect(x, top, 1, 96 - top, '7a5a3a');
  ground.rect(x, top, 1, 3, '5a8a3a');
  for (let y = top + 20; y < 96; y += 18) ground.rect(x, y, 1, 6, '6a4c30');
}
await ground.save('ground');
await placeholder(root, 'rocks', {width: 12, height: 12, columns: 3, color: ['8a8a84', 'a06a3a', '7ad0e0'], shape: 'disc'});
await placeholder(root, 'dynamite', {width: 12, height: 12, columns: 2, color: ['c03a2a', 'e05a3a'], paint(stick) {
  stick.rect(5, 0, 2, 2, 'ffe060'); stick.rect(17, 0, 2, 2, 'ffffff');
}});
await placeholder(root, 'chips', {width: 4, height: 4, columns: 4, color: ['7a5a3a', '8a8a84', '5a8a3a', 'ffd060'], shape: 'fill'});
await placeholder(root, 'cart', {width: 32, height: 16, color: '5a6068'});
