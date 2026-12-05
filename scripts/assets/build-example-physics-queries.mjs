#!/usr/bin/env node
// Art for the example site's "광선과 영역 찾기" example: a museum vault at night, seen from above. World 640 × 384,
// every picture shown at 2×. vault.png 320 × 192 background; its outer 8 texels are the walls, which the example cuts
// out as wall bodies. exhibits.png five 24 × 24 cells, centered: 0 jar, 1 marble bust, 2 gem on a cushion, 3 knight's
// helmet, 4 golden idol; 0, 2, 3 and 4 fit a radius-10 circle, 1 a centered 16 × 20 box (the colliders' shapes).
// column.png 24 × 24 round column. crate.png 24 × 16 storage crate. alarm.png 36 × 36 floor alarm pad (a sensor).
// drone.png two 16 × 16 cells (1 = lens lit), its center is where the queries start. hit.png two 8 × 8 spark cells.
import {rm} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('physics-queries');
for (const old of ['block', 'disk', 'floor', 'pillar']) await rm(`${root}${old}.png`, {force: true});

// Placeholder art: replaced by the drawn vault (docs/planning/codex-art/04-physics-queries.md).
await placeholder(root, 'vault', {width: 320, height: 192, color: '2c323e', shape: 'fill', paint(vault) {
  vault.rect(0, 0, 320, 8, '1a1e26'); vault.rect(0, 184, 320, 8, '1a1e26');
  vault.rect(0, 0, 8, 192, '1a1e26'); vault.rect(312, 0, 8, 192, '1a1e26');
}});
const exhibits = image(root, 120, 24);
for (const [cell, color] of ['c08850', 'd8d8d0', '60d0e0', 'a0a8b0', 'e0b040'].entries()) {
  const x = cell * 24;
  if (cell === 1) {
    exhibits.rect(x + 4, 2, 16, 20, '8a8a84');
    exhibits.rect(x + 5, 3, 14, 18, color);
  } else {
    exhibits.ellipse(x + 12, 12, 10, 10, '5a4a30');
    exhibits.ellipse(x + 12, 12, 9, 9, color);
  }
  for (let pip = 0; pip <= cell; pip++) exhibits.point(x + 8 + pip * 2, 11, 'ffffff');
}
await exhibits.save('exhibits');
await placeholder(root, 'column', {width: 24, height: 24, color: 'b8b0a0', shape: 'disc'});
await placeholder(root, 'crate', {width: 24, height: 16, color: '806040'});
await placeholder(root, 'alarm', {width: 36, height: 36, color: '7a2a2a'});
await placeholder(root, 'drone', {width: 16, height: 16, columns: 2, color: ['505a68', '70c8f0'], shape: 'disc', anchor: [8, 8]});
await placeholder(root, 'hit', {width: 8, height: 8, columns: 2, color: 'ffe09a', shape: 'disc'});
