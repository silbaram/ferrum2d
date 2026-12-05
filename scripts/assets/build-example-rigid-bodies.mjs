#!/usr/bin/env node
// Art for the example site's "강체 물리" example: an indoor test hall seen from the side. World 640 × 384, every
// picture shown at 2×. Two test lanes have their floors at texel rows 80 and 161 (world y 160 and 322); the distance
// ruler starts at the launch point, texel x 43 (world 86), with a tick every 16 texels. The hall's outer 10 texel
// columns on each side are steel posts: the example cuts them out of hall.png as the side walls.
// hall.png 320 × 192. girder.png 32 × 8 nine-slice (left and right 4). props.png six 16 × 16 cells, centered:
// 0 wooden crate, 1 rubber ball, 2 ice block (translucent), 3 steel drum, 4 stone, 5 paper box; 1 and 4 are round.
// lbeam.png 24 × 24: the upright bar fills x 0–8, the foot fills y 16–24. ramp.png 64 × 32: a wedge under the line
// from (0, 32) to (64, 0). sleep.png two 8 × 8 cells, a mark floated over a sleeping body.
import {rm} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('rigid-bodies');
for (const old of ['amber', 'mint', 'rail', 'track']) await rm(`${root}${old}.png`, {force: true});

// Placeholder art: replaced by the drawn test hall (docs/planning/codex-art/03-rigid-bodies.md).
await placeholder(root, 'hall', {width: 320, height: 192, color: '465564', shape: 'fill', paint(hall) {
  for (const x of [0, 310]) hall.rect(x, 0, 10, 192, '2e3640');
  for (const floor of [80, 161]) {
    for (let u = -2; u < 17; u++) {
      const x = 43 + u * 16;
      hall.rect(x, floor - (u % 2 ? 4 : 8), 1, u % 2 ? 4 : 8, '8fa4b4');
    }
    hall.rect(42, floor - 40, 3, 2, 'f0c070');
  }
}});
await placeholder(root, 'girder', {width: 32, height: 8, color: '6a7480', paint(girder) {
  for (const x of [0, 28]) girder.rect(x, 0, 4, 8, '4a525c');
}});
await placeholder(root, 'props', {width: 16, height: 16, columns: 6,
  color: ['a07040', 'd04848', 'a8d8f0', '5a6470', '8a8478', 'c8b088'],
  shape: ['plate', 'disc', 'plate', 'plate', 'disc', 'plate']});
const lbeam = image(root, 24, 24);
lbeam.rect(0, 0, 8, 24, '7a8490');
lbeam.rect(0, 16, 24, 8, '7a8490');
lbeam.rect(1, 1, 6, 22, '9aa4b0');
lbeam.rect(1, 17, 22, 6, '9aa4b0');
await lbeam.save('lbeam');
const ramp = image(root, 64, 32);
ramp.polygon([[0, 32], [64, 0], [64, 32]], '8a6a48');
ramp.polygon([[6, 32], [64, 3], [64, 32]], 'a07c54');
await ramp.save('ramp');
await placeholder(root, 'sleep', {width: 8, height: 8, columns: 2, color: 'f0e0a0', shape: 'disc'});
