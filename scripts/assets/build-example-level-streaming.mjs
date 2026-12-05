#!/usr/bin/env node
// Art for the example site's "레벨 스트리밍" example: a world seen from above, cut into 3 × 3 chunks that the example
// loads and releases as a traveller walks. Each chunk is 320 × 192 shown at 2× (640 × 384 world units, one screen),
// and the nine together make one 960 × 576 map. Files are chunk-<column>-<row>.png:
//   row 0: snowy mountains, mountain pass, glacier lake
//   row 1: forest, village (the start), windmill fields
//   row 2: swamp, river mouth, beach
// The seams match: a road runs east–west along y 96 of the middle row, and a river runs north–south along x 160 of the
// middle column (a bridge where it meets the road in the village).
// robot.png: the walker from site-walker.mjs.
import {rm} from 'node:fs/promises';
import {exampleFolder} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('level-streaming');
for (const old of ['center.png', 'east.png', 'ground.png', 'overview.png', 'west.png']) await rm(`${root}${old}`, {force: true});
await drawWalker(root, 'robot');

// Placeholder art: replaced by the drawn map (docs/planning/codex-art/22-level-streaming.md).
const ground = [
  ['d8e0e8', '9a9488', 'a8d0e0'],
  ['2e5a2e', '6a8a4a', 'c8b860'],
  ['4a5a3a', '5a7a4a', 'e0d0a0'],
];
const marks = {
  '0-0': chunk => { for (const x of [60, 150, 240]) chunk.polygon([[x - 50, 150], [x, 50], [x + 50, 150]], '8a96a4'); },
  '1-0': chunk => { chunk.polygon([[0, 150], [60, 40], [120, 150]], '6a6458'); chunk.polygon([[200, 150], [260, 40], [320, 150]], '6a6458'); },
  '2-0': chunk => chunk.ellipse(220, 90, 70, 45, '4a90b8'),
  '0-1': chunk => { for (let i = 0; i < 14; i++) chunk.ellipse(20 + (i * 47) % 290, 20 + (i * 71) % 60 + (i % 2) * 110, 12, 12, '1a3a1a'); },
  '1-1': chunk => { for (const [x, y] of [[60, 40], [230, 40], [70, 130], [240, 130]]) { chunk.rect(x, y, 34, 26, 'c8a878'); chunk.polygon([[x - 4, y], [x + 17, y - 14], [x + 38, y]], 'a04a3a'); } },
  '2-1': chunk => { for (let y = 10; y < 192; y += 14) chunk.rect(0, y, 320, 4, 'b0a050'); chunk.rect(220, 30, 12, 50, 'e8e0d0'); },
  '0-2': chunk => { for (let i = 0; i < 9; i++) chunk.ellipse(30 + (i * 83) % 270, 30 + (i * 53) % 140, 22, 10, '3a4a5a'); },
  '1-2': chunk => chunk.polygon([[140, 0], [180, 0], [260, 192], [60, 192]], '3a7ab8'),
  '2-2': chunk => chunk.rect(0, 130, 320, 62, '3a8ac0'),
};
for (let row = 0; row < 3; row++) for (let column = 0; column < 3; column++) {
  await placeholder(root, `chunk-${column}-${row}`, {width: 320, height: 192, shape: 'fill', color: ground[row][column], paint(chunk) {
    marks[`${column}-${row}`](chunk);
    if (row === 1) chunk.rect(0, 92, 320, 8, 'b89a6a');
    if (column === 1) chunk.rect(152, 0, 16, 192, '3a7ab8');
    if (row === 1 && column === 1) chunk.rect(148, 88, 24, 16, '8a6a40');
  }});
}
