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
