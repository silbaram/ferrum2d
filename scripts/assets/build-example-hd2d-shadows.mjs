#!/usr/bin/env node
// Art for the example site's "조명과 그림자" example: a stone court at dusk in an HD-2D spatial scene, shown at 1×.
// lantern.glb (the hidden shadow volume) and lamp.png 24 × 54 are drawn here. Three more billboards cast shadows, their
// anchor at the bottom centre and their silhouettes crisp: tree.png 32 × 48 a round-leaved tree, fence.png 32 × 16 a
// wooden fence whose gaps between the rails are transparent (so the shadow shows them), villager.png 16 × 28 a villager.
import {writeFile} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';
import {shadowComparisonModel} from './shadow-comparison-models.mjs';

const root = await exampleFolder('hd2d-shadows');
// The solid shadow caster uses the lab's original lantern silhouette.
await writeFile(root + 'lantern.glb', shadowComparisonModel('lantern'));
// Drawn at the billboard's 24 x 54 size so the pixels are not stretched.
const lamp = image(root, 24, 54);
lamp.rect(8, 50, 8, 4, '243747');
lamp.rect(10, 12, 4, 39, '365460');
lamp.rect(11, 14, 1, 36, '81a49e');
lamp.rect(3, 3, 18, 3, '284151');
lamp.rect(5, 6, 14, 9, 'bc7948');
lamp.rect(6, 7, 12, 7, 'ffce76');
lamp.rect(8, 8, 8, 4, 'fff2bd');
lamp.rect(11, 6, 2, 9, '624f42');
lamp.rect(4, 15, 16, 2, '314957');
await lamp.save('lamp');

// Placeholder art: replaced by the drawn shadow casters (docs/planning/codex-art/25-hd2d-shadows.md).
await placeholder(root, 'tree', {width: 32, height: 48, shape: 'fill', color: '00000000', anchor: [16, 47], paint(tree) {
  tree.rect(14, 30, 4, 18, '5a3a24'); tree.ellipse(16, 17, 14, 15, '3a7a44'); tree.ellipse(12, 13, 6, 5, '5a9a5a');
}});
await placeholder(root, 'fence', {width: 32, height: 16, shape: 'fill', color: '00000000', anchor: [16, 15], paint(fence) {
  for (const x of [1, 9, 17, 25]) fence.rect(x, 1, 5, 15, '9a7448');
  fence.rect(0, 4, 32, 2, '7a5a38'); fence.rect(0, 10, 32, 2, '7a5a38');
}});
await placeholder(root, 'villager', {width: 16, height: 28, shape: 'fill', color: '00000000', anchor: [8, 27], paint(villager) {
  villager.ellipse(8, 5, 4, 4, 'e8c09a'); villager.rect(4, 9, 8, 11, '4a6a9a'); villager.rect(5, 20, 2, 8, '3a3a46'); villager.rect(9, 20, 2, 8, '3a3a46');
}});
