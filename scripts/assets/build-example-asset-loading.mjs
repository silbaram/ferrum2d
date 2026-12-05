#!/usr/bin/env node
// Art for the example site's "에셋 로딩: 취소와 재시도" example: a cargo shelf in a harbour warehouse, filled one file
// at a time. World 640 × 384, every picture shown at 2×. Texture coordinates below.
// dock.png 320 × 192: the shelf seen from the front, eight empty bays (2 rows × 4 columns) centred at x 52, 124, 196,
// 268 and y 64, 136, each 56 × 56 inside; a crane rail along the top, the floor below. The bays stay empty: the
// example sets each cargo picture in its bay as its file arrives.
// cargo-1.png … cargo-8.png 48 × 48 each, transparent around the goods: 1 fruit crate, 2 wooden barrel, 3 toolbox,
// 4 potted plant, 5 fish crate packed with ice, 6 lantern, 7 coiled rope, 8 anchor.
// marks.png four 16 × 16 cells (64 × 16), shown 32 × 32 in a bay's centre: 0 and 1 an hourglass turning (the file
// on its way), 2 a red cross (the file failed), 3 a dim dotted ring (the file waits its turn).
import {rm} from 'node:fs/promises';
import {exampleFolder} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('asset-loading');
for (const old of ['cargo-a.png', 'cargo-b.png', 'slot.png']) await rm(`${root}${old}`, {force: true});

// Placeholder art: replaced by the drawn warehouse (docs/planning/codex-art/21-asset-loading.md).
await placeholder(root, 'dock', {width: 320, height: 192, shape: 'fill', color: '1c2a30', paint(dock) {
  dock.rect(0, 0, 320, 8, '3a4a52'); dock.rect(0, 8, 320, 2, '6a7a80');
  dock.rect(0, 174, 320, 18, '2a3a40'); dock.rect(0, 174, 320, 2, '4a5a60');
  dock.rect(16, 28, 288, 146, '5a4a3a'); dock.rect(18, 30, 284, 142, '3a3028');
  for (const y of [64, 136]) {
    dock.rect(18, y + 30, 284, 4, '7a6448');
    for (const x of [52, 124, 196, 268]) dock.rect(x - 28, y - 28, 56, 56, '241e1a');
  }
  for (const x of [88, 160, 232]) dock.rect(x - 2, 30, 4, 142, '7a6448');
}});
for (const [index, color] of ['d06a3a', '8a5a30', 'c03a3a', '4a9a4a', '6ab0d0', 'e8c050', 'b09a6a', '6a7480'].entries()) {
  await placeholder(root, `cargo-${index + 1}`, {width: 48, height: 48, shape: 'plate', color});
}
await placeholder(root, 'marks', {width: 16, height: 16, columns: 4, shape: ['disc', 'disc', 'disc', 'disc'],
  color: ['d8c080', 'c0a860', 'd04040', '4a5560']});
