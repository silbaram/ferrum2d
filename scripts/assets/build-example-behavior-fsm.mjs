#!/usr/bin/env node
// Art for the example site's "행동 레시피와 상태 머신" example: a museum gallery at night seen from above, a guard
// on patrol and a thief. World 640 × 384, every picture shown at 2×. Texture coordinates below.
// museum.png 320 × 192: framed abstract paintings on the top wall, a carpet across the middle, floor tiles, 8 px walls
// on all four sides, two squares of moonlight from the windows; glass display cases 32 × 20 standing at (80, 96) and
// (240, 96) (the right one holds the jewel the thief is after; the guard searches in front of it).
// marker.png two 8 × 8 cells (16 × 8): a patrol point on the floor, blinking.
// alert.png two 8 × 12 cells (16 × 12): the sign over the guard's head, 0 a red "!" (chase), 1 a yellow "?" (search).
// guard.png and thief.png: walkers from site-walker.mjs (the guard in a navy uniform, the thief in dark clothes).
import {rm} from 'node:fs/promises';
import {exampleFolder} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('behavior-fsm');
for (const old of ['hall.png', 'visitor.png']) await rm(`${root}${old}`, {force: true});
await drawWalker(root, 'guard', 'guard');
await drawWalker(root, 'thief', 'thief');

// Placeholder art: replaced by the drawn gallery (docs/planning/codex-art/17-behavior-fsm.md).
await placeholder(root, 'museum', {width: 320, height: 192, shape: 'fill', color: '1e2a3a', paint(museum) {
  museum.rect(0, 0, 320, 8, '3a4658'); museum.rect(0, 184, 320, 8, '3a4658');
  museum.rect(0, 0, 8, 192, '3a4658'); museum.rect(312, 0, 8, 192, '3a4658');
  for (const [x, color] of [[40, 'a05050'], [120, '5070a0'], [200, '70a060'], [264, 'b09040']]) {
    museum.rect(x, 12, 28, 20, '8a6a3a'); museum.rect(x + 3, 15, 22, 14, color);
  }
  museum.rect(8, 132, 304, 22, '5a2a3a'); museum.rect(8, 134, 304, 1, 'b08a4a'); museum.rect(8, 151, 304, 1, 'b08a4a');
  for (const [x, y] of [[40, 60], [200, 60]]) museum.rect(x, y, 40, 28, [180, 200, 255, 40]);
  for (const x of [80, 240]) {
    museum.rect(x - 16, 86, 32, 20, '4a5a6a'); museum.rect(x - 14, 88, 28, 14, [170, 210, 230, 120]);
    museum.ellipse(x, 95, 3, 3, x === 240 ? 'ffd860' : 'c0c8d0');
  }
}});
await placeholder(root, 'marker', {width: 8, height: 8, columns: 2, shape: 'disc', color: ['6aa8c0', '3a5868']});
await placeholder(root, 'alert', {width: 8, height: 12, columns: 2, shape: 'plate', color: ['e04040', 'e8c040'], paint(alert) {
  alert.rect(3, 2, 2, 5, 'ffffff'); alert.rect(3, 8, 2, 2, 'ffffff');
  alert.rect(10, 2, 4, 1, '402a00'); alert.rect(13, 3, 1, 2, '402a00'); alert.rect(11, 5, 2, 1, '402a00'); alert.rect(11, 8, 2, 2, '402a00');
}});
