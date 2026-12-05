#!/usr/bin/env node
// Art for the example site's "고속 충돌" example: a glass test lab seen from the side. World 640 × 384, every picture
// shown at 2×. lab.png 320 × 192 background with three test lanes centered at y 56, 96 and 136 (24 texels tall each),
// the launchers' bay at x 0–40 and a thick buffer wall at the right end (x 300–320).
// cannon.png two 24 × 16 cells (resting, muzzle flash), muzzle at (23, 8). ball.png 6 × 6.
// pane.png two 4 × 32 cells (intact, cracked); the example stretches it sideways to each pane's thickness.
// trail.png 16 × 4 streak behind a ball, strongest at the right end.
import {rm} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('fast-collisions');
for (const old of ['range', 'wall']) await rm(`${root}${old}.png`, {force: true});

// Placeholder art: replaced by the drawn lab (docs/planning/codex-art/06-fast-collisions.md).
await placeholder(root, 'lab', {width: 320, height: 192, color: '1e2a34', shape: 'fill', paint(lab) {
  for (const y of [56, 96, 136]) {
    lab.rect(40, y - 12, 260, 24, '283a48');
    for (let x = 48; x < 300; x += 16) lab.rect(x, y + 10, 1, 2, '4a6274');
  }
  lab.rect(0, 0, 40, 192, '26313c'); lab.rect(300, 0, 20, 192, '5a4a3a');
}});
await placeholder(root, 'cannon', {width: 24, height: 16, columns: 2, color: ['6a7480', 'c8a060'], anchor: [23, 8]});
await placeholder(root, 'ball', {width: 6, height: 6, color: 'f0e0a0', shape: 'disc'});
await placeholder(root, 'pane', {width: 4, height: 32, columns: 2, color: ['9ad8f0', 'e0f0f8']});
const trail = image(root, 16, 4);
for (let x = 0; x < 16; x++) trail.rect(x, 1, 1, 2, [240, 224, 160, Math.round(255 * (x + 1) / 16)]);
await trail.save('trail');
