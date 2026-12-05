#!/usr/bin/env node
// Art for the example site's "길 찾기" example: a garden maze seen from above. Cells are 32 × 32 in the world and every
// picture is shown at 2× (one cell = 16 × 16 texture px). tiles.png six 16 × 16 cells (96 × 16): 0 grass, 1 dirt path,
// 2 mud, 3 water A, 4 water B (the second frame of the ripples), 5 hedge (blocks). Each tiles seamlessly with itself.
// flag.png 12 × 16 goal flag, pole foot at (2, 15). dot.png 6 × 6 path dot. scout.png: the shared walker (scout).
import {rm} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('navigation');
await rm(`${root}floor.png`, {force: true});

// Placeholder art: replaced by the drawn garden (docs/planning/codex-art/13-navigation.md).
await placeholder(root, 'tiles', {width: 16, height: 16, columns: 6, shape: 'fill',
  color: ['4f8a44', 'b08a5a', '6a4a30', '3a7ab0', '4a8ac0', '2a5a2a'], paint(tiles) {
    for (const [x, y] of [[3, 4], [10, 9], [6, 12]]) tiles.point(x, y, '6aa45a');
    for (const [x, y] of [[20, 5], [27, 11]]) tiles.point(x, y, '9a7448');
    for (const [x, y] of [[36, 6], [42, 10], [38, 12]]) tiles.rect(x, y, 3, 2, '4a3020');
    tiles.rect(52, 5, 6, 1, '8ac0e8'); tiles.rect(56, 11, 6, 1, '8ac0e8');
    tiles.rect(66, 7, 6, 1, '8ac0e8'); tiles.rect(70, 12, 6, 1, '8ac0e8');
    tiles.ellipse(88, 8, 7, 7, '1e4a1e'); tiles.ellipse(86, 6, 3, 3, '3a7a3a');
  }});
const flag = image(root, 12, 16);
flag.rect(1, 1, 2, 15, '5a4030'); flag.rect(3, 1, 8, 6, 'e04848'); flag.rect(3, 6, 5, 2, 'c03838');
await flag.save('flag');
const dot = image(root, 6, 6);
dot.ellipse(3, 3, 2, 2, 'ffe598'); dot.point(2, 2, 'fff8d8');
await dot.save('dot');
await drawWalker(root, 'scout', 'scout');
