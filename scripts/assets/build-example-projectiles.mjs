#!/usr/bin/env node
// Art for the example site's "사격과 발사체" example: an indoor turret test range seen from above.
// World 640 × 384 in 32 px tiles (20 × 12), every picture shown at 2×.
// tiles.png five 16 × 16 cells (80 × 16): 0 floor, 1 floor with the firing lane's marking, 2 concrete wall,
// 3 armoured test panel (the range's middle wall), 4 impact absorber (the right wall's face).
// turret.png 16 × 16: a round turret dome seen from above, centred; it does not turn, the aim line shows where it points.
// shots.png three 6 × 6 cells (18 × 6), one per wall response: 0 sky-blue pulse (stops), 1 white-violet lance
// (passes through), 2 green orb (bounces). Round, since shots are not turned to their heading.
// spark.png four 8 × 8 cells (32 × 8): a hit spark bursting and fading, drawn where a shot meets a wall.
import {rm} from 'node:fs/promises';
import {exampleFolder} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('projectiles');
for (const old of ['floor.png', 'lane.png', 'launcher.png', 'pulse.png', 'wall.png']) await rm(`${root}${old}`, {force: true});

// Placeholder art: replaced by the drawn range (docs/planning/codex-art/16-projectiles.md).
await placeholder(root, 'tiles', {width: 16, height: 16, columns: 5, shape: 'fill',
  color: ['1d2a38', '1d2a38', '5a6270', '6a5a82', '3a4a5a'], paint(tiles) {
    tiles.rect(16, 7, 16, 2, '4f7f96');
    tiles.rect(32, 0, 16, 2, 'a0a8b4');
    tiles.rect(50, 2, 12, 12, '8a78a8'); tiles.rect(52, 4, 8, 8, 'b8a8d8');
    for (let y = 1; y < 16; y += 4) tiles.rect(66, y, 12, 2, '2a3440');
  }});
await placeholder(root, 'turret', {width: 16, height: 16, shape: 'disc', color: '3f8f96', anchor: [8, 8], paint(turret) {
  turret.ellipse(8, 8, 4, 4, '8cd9cf');
}});
await placeholder(root, 'shots', {width: 6, height: 6, columns: 3, shape: 'disc', color: ['65b8d6', 'd8c8ff', '6ad08a']});
await placeholder(root, 'spark', {width: 8, height: 8, columns: 4, shape: 'disc', color: ['fff2c0', 'ffd070', 'f0a040', 'a06030']});
