#!/usr/bin/env node
// Art for the example site's "조명과 그림자" example: a stone court at dusk in an HD-2D spatial scene, shown at 1×.
// lantern.glb (the hidden shadow volume) and lamp.png 24 × 54 are drawn here. Three more billboards cast shadows, their
// anchor at the bottom centre and their silhouettes crisp: tree.png 32 × 48 a round-leaved tree, fence.png 32 × 16 a
// wooden fence whose gaps between the rails are transparent (so the shadow shows them), villager.png 16 × 28 a villager.
import {writeFile} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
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

const tree = image(root, 32, 48);
tree.polygon([[12, 47], [14, 41], [14, 26], [8, 21], [9, 19], [16, 24], [21, 18], [23, 20], [18, 29], [18, 41], [21, 47], [21, 48], [12, 48]], '35494a');
tree.rect(15, 27, 2, 18, '907555');
tree.line(16, 35, 19, 27, 'af8864');
for (const [x, y, rx, ry] of [[8, 21, 8, 8], [22, 20, 9, 9], [16, 11, 10, 11], [7, 13, 6, 7], [15, 23, 10, 8]]) {
  tree.ellipse(x, y, rx, ry, '314d4b');
  tree.ellipse(x, y - 1, rx - 1, ry - 2, '597663');
  tree.ellipse(x - 1, y - 3, rx - 3, ry - 4, '729078');
}
for (const [x, y] of [[6, 13], [9, 20], [14, 5], [16, 16], [25, 16], [13, 25]]) {
  tree.line(x, y, x + 3, y - 1, '98a080');
}
await tree.save('tree');

const fence = image(root, 32, 16);
for (const y of [5, 10]) {
  fence.rect(0, y, 32, 3, '564e46');
  fence.rect(0, y, 32, 1, 'b29a74');
}
for (const x of [2, 13, 25]) {
  fence.polygon([[x, 3], [x + 2, 0], [x + 5, 3], [x + 5, 16], [x, 16]], '3e4946');
  fence.rect(x + 1, 3, 3, 13, '977c5b');
  fence.rect(x + 1, 3, 1, 12, 'c1a27a');
  fence.point(x + 2, 6, '4f5349');
  fence.point(x + 2, 11, '4f5349');
}
await fence.save('fence');

const villager = image(root, 16, 28);
villager.rect(4, 21, 4, 7, '35444a');
villager.rect(9, 21, 4, 7, '35444a');
villager.rect(3, 26, 4, 2, '635546');
villager.rect(10, 26, 4, 2, '635546');
villager.polygon([[5, 10], [11, 10], [14, 13], [15, 20], [12, 21], [12, 24], [3, 24], [4, 19], [1, 19], [2, 13]], '3b4950');
villager.polygon([[5, 11], [11, 11], [13, 14], [11, 17], [12, 22], [4, 22], [5, 16], [3, 15]], '6e8283');
villager.rect(6, 12, 3, 5, 'b7825c');
villager.line(11, 15, 7, 21, 'c4a582');
villager.rect(1, 18, 3, 3, 'b99271');
villager.rect(12, 18, 3, 3, 'cda381');
villager.ellipse(8, 7, 5, 5, '524b46');
villager.rect(5, 5, 7, 6, 'cc9e78');
villager.rect(6, 6, 6, 3, 'dfb892');
villager.point(10, 7, '455054');
villager.ellipse(7, 4, 6, 3, '4f6066');
villager.rect(2, 4, 13, 2, '86928a');
await villager.save('villager');
