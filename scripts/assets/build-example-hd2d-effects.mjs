#!/usr/bin/env node
// Art for the example site's "화면 효과" example: a village corner at dusk in an HD-2D spatial scene, shown at 1×.
// window.glb (the HDR window that Bloom reads) and pine.png 31 × 51 are drawn here. More billboards stand on the
// court, anchored at the bottom centre: lantern.png 10 × 16 a standing stone lantern, bush.png 24 × 16 a bush,
// house.png 64 × 64 the front of a small house with two lit windows. For the Bloom test, only lights are bright.
import {writeFile} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';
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

// Placeholder art: replaced by the drawn village corner (docs/planning/codex-art/26-hd2d-effects.md).
await placeholder(root, 'lantern', {width: 10, height: 16, shape: 'fill', color: '00000000', anchor: [5, 15], paint(lantern) {
  lantern.rect(3, 10, 4, 6, '5a5e66'); lantern.rect(1, 3, 8, 7, '4a4e56'); lantern.rect(3, 5, 4, 3, 'fff0a8'); lantern.rect(0, 1, 10, 2, '3a3e46');
}});
await placeholder(root, 'bush', {width: 24, height: 16, shape: 'fill', color: '00000000', anchor: [12, 15], paint(bush) {
  bush.ellipse(7, 10, 7, 6, '2f5a34'); bush.ellipse(16, 9, 8, 7, '3a6a3e'); bush.ellipse(12, 6, 6, 5, '447448');
}});
await placeholder(root, 'house', {width: 64, height: 64, shape: 'fill', color: '00000000', anchor: [32, 63], paint(house) {
  house.rect(6, 26, 52, 38, '6a5040'); house.polygon([[0, 28], [32, 4], [64, 28]], '7a3a32');
  house.rect(27, 44, 10, 20, '3a2a22');
  for (const x of [12, 42]) { house.rect(x - 1, 33, 12, 12, '3a2a22'); house.rect(x + 1, 35, 8, 8, 'ffe090'); }
}});
