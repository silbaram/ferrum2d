#!/usr/bin/env node
// Art for the example site's "화면 효과" example: a village corner at dusk in an HD-2D spatial scene, shown at 1×.
// window.glb (the HDR window that Bloom reads) and pine.png 31 × 51 are drawn here. More billboards stand on the
// court, anchored at the bottom centre: lantern.png 10 × 16 a standing stone lantern, bush.png 24 × 16 a bush,
// house.png 64 × 64 the front of a small house with two lit windows. For the Bloom test, only lights are bright.
import {writeFile} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {lightingQualityModel} from './lighting-quality-model.mjs';

const root = await exampleFolder('hd2d-effects');
// Reuse the lab's original HDR window so Bloom has a reproducible emissive source.
await writeFile(root + 'window.glb', lightingQualityModel());
const tree = image(root, 31, 51);
tree.rect(13, 36, 5, 14, '6b5241');
tree.rect(14, 38, 2, 12, 'a87a52');
for (const [top, radius] of [[0, 8], [9, 12], [18, 15]]) {
  for (let y = 0; y <= radius * 1.6; y++) {
    const half = Math.floor(y / 1.6);
    tree.rect(15 - half, top + y, half * 2 + 1, 1, '316362');
    tree.rect(15 - half, top + y, half + 1, 1, '63a294');
    if (y % 5 === 0 && half > 3) tree.rect(16, top + y, half - 2, 1, '417d77');
  }
}
await tree.save('pine');

const lantern = image(root, 10, 16);
lantern.rect(3, 8, 4, 7, '3f484e');
lantern.rect(4, 9, 2, 5, '697070');
lantern.rect(1, 14, 8, 2, '566368');
lantern.polygon([[0, 5], [2, 3], [4, 2], [4, 0], [6, 0], [6, 2], [8, 3], [10, 5]], '45555c');
lantern.rect(1, 5, 8, 5, '37454a');
lantern.rect(2, 5, 6, 4, 'ebad67');
lantern.rect(3, 5, 4, 3, 'fff1ae');
lantern.rect(5, 5, 1, 4, 'd09a61');
lantern.rect(1, 9, 8, 2, '627071');
await lantern.save('lantern');

const bush = image(root, 24, 16);
for (const [x, y, rx, ry] of [[6, 10, 6, 5], [12, 7, 7, 6], [18, 10, 5, 5], [12, 12, 6, 3]]) {
  bush.ellipse(x, y, rx, ry, '334547');
  bush.ellipse(x, y - 1, rx - 1, ry - 2, '495e55');
}
for (const [x, y] of [[2, 9], [7, 5], [11, 3], [13, 8], [18, 7], [9, 12]])
  bush.line(x, y, x + 2, y - 1, '647563');
await bush.save('bush');

const house = image(root, 64, 64);
house.rect(46, 3, 7, 18, '384047');
house.rect(47, 3, 5, 13, '796a68');
house.rect(45, 3, 9, 2, '565b61');
house.rect(7, 29, 50, 35, '343f46');
house.rect(9, 31, 46, 29, '736c64');
house.rect(11, 32, 41, 22, '83796c');
house.rect(9, 59, 46, 5, '576163');
for (let y = 36; y < 59; y += 6)
  house.line(10, y, 52, y, '686864');
house.polygon([[1, 32], [7, 24], [30, 4], [34, 4], [63, 31], [63, 35], [1, 35]], '303d47');
house.polygon([[5, 30], [31, 6], [34, 7], [59, 30]], '615767');
for (let y = 13; y <= 30; y += 4) {
  const edge = 31 - (y - 6);
  house.line(edge + 2, y, 63 - edge - 1, y, '776774');
  for (let x = edge + 6; x < 62 - edge; x += 9)
    house.line(x, y - 2, x - 1, y - 1, '454853');
}
house.rect(5, 32, 54, 2, '49515a');
for (const x of [8, 30, 53])
  house.rect(x, 34, 3, 26, '535658');
for (const x of [14, 38]) {
  house.rect(x, 39, 11, 13, '3d464b');
  house.rect(x + 1, 40, 9, 10, 'eda964');
  house.rect(x + 2, 40, 7, 7, 'ffe7a1');
  house.rect(x + 5, 40, 1, 10, '8c755d');
  house.rect(x + 1, 45, 9, 1, '99795d');
  house.rect(x - 1, 52, 13, 2, '54585a');
}
house.line(10, 58, 14, 54, '575958');
house.line(50, 54, 53, 58, '575958');
await house.save('house');
