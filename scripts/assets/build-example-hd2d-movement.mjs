#!/usr/bin/env node
// Art for the example site's "공간과 이동" example: a small terraced courtyard in an HD-2D spatial scene, shown at 1×.
// explorer.png 26 × 36 and beacon-*.png 16 × 25 are drawn here. The scenery billboards stand on the terrain with their
// anchor at the bottom centre: pine.png 32 × 48 a pine tree, lamp.png 16 × 40 a street lamp (the lamp bright),
// crates.png 24 × 24 stacked crates, sign.png 20 × 24 a blank signpost. Same outline and shading as explorer.png.
import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('hd2d-movement');
const explorer = image(root, 26, 36);
explorer.rect(5, 8, 16, 25, '18283a');
explorer.rect(7, 4, 12, 15, '18283a');
explorer.rect(9, 3, 8, 2, '18283a');
explorer.rect(8, 6, 10, 9, 'edbe7d');
explorer.rect(8, 8, 10, 5, 'f4deac');
explorer.rect(8, 13, 10, 4, '31465a');
explorer.rect(10, 13, 6, 2, 'b8f1e6');
explorer.rect(7, 19, 12, 10, 'c87d4b');
explorer.rect(10, 19, 6, 4, 'f9ca80');
explorer.rect(9, 26, 8, 2, '233143');
explorer.rect(3, 20, 5, 9, '304b61');
explorer.rect(18, 20, 5, 9, '304b61');
explorer.rect(4, 21, 3, 2, 'e8b475');
explorer.rect(19, 21, 3, 2, 'e8b475');
for (const x of [6, 15]) {
  explorer.rect(x, 29, 5, 7, '18283a');
  explorer.rect(x, 32, 5, 2, '52747e');
}
await explorer.save('explorer');
for (const [id, color] of [['beacon-low', 'a9e3d6'], ['beacon-high', 'ffcf87']]) {
  const marker = image(root, 16, 25);
  marker.rect(6, 7, 4, 15, '294551');
  marker.rect(3, 22, 10, 3, '263746');
  marker.rect(2, 2, 12, 9, '18283a');
  marker.rect(4, 3, 8, 6, color);
  marker.rect(6, 4, 4, 2, 'fffae1');
  await marker.save(id);
}

const pine = image(root, 32, 48);
pine.rect(12, 32, 7, 16, '2f3f40');
pine.rect(14, 33, 3, 15, '96745a');
pine.line(17, 37, 15, 41, 'c08e67');
for (const [x, top, half, bottom] of [[16, 13, 15, 38], [15, 7, 12, 30], [16, 2, 9, 22], [15, 0, 5, 11]]) {
  pine.polygon([[x, top], [x + half, bottom - 3], [x + half, bottom - 1], [x + 4, bottom - 2], [x + 2, bottom], [x - 5, bottom - 2], [x - half, bottom - 1]], '263f43');
  pine.polygon([[x, top + 2], [x + half - 2, bottom - 4], [x + 4, bottom - 5], [x + 2, bottom - 2], [x - 4, bottom - 5], [x - half + 2, bottom - 3]], '466e63');
  // The highlight crosses itself on the narrow top tier; keep it on the needles, not the bare canvas.
  const bare = pine.pixels.filter((_, i) => i % 4 === 3).map(alpha => alpha === 0);
  pine.polygon([[x, top + 2], [x - 1, bottom - 8], [x - 5, bottom - 6], [x - 4, bottom - 9], [x - half + 3, bottom - 5]], '729885');
  bare.forEach((empty, i) => empty && pine.pixels.fill(0, i * 4, i * 4 + 4));
}
await pine.save('pine');

const lamp = image(root, 16, 40);
lamp.rect(6, 16, 4, 22, '26393d');
lamp.line(7, 18, 7, 36, '76918c');
lamp.rect(4, 36, 8, 4, '43595b');
lamp.rect(5, 36, 6, 1, '96a59a');
lamp.ellipse(8, 11, 7, 9, 'ffc86b16');
lamp.polygon([[1, 7], [14, 7], [12, 16], [9, 19], [6, 19], [3, 16]], '304247');
lamp.polygon([[4, 8], [12, 8], [11, 15], [8, 17], [5, 15]], 'e6a556');
lamp.rect(6, 9, 4, 6, 'fff2af');
lamp.rect(8, 9, 1, 7, 'edca7a');
lamp.polygon([[1, 7], [3, 5], [6, 3], [7, 1], [9, 1], [10, 4], [14, 6], [15, 8], [1, 8]], '41575b');
lamp.line(3, 6, 7, 3, '839590');
lamp.rect(6, 19, 4, 2, 'a39a77');
await lamp.save('lamp');

const crates = image(root, 24, 24);
function crate(x, y, w, h) {
  crates.rect(x, y, w, h, '373d3c');
  crates.rect(x + 1, y + 1, w - 2, h - 2, 'af7954');
  crates.rect(x + 2, y + 2, w - 4, h - 5, '795a46');
  crates.line(x + 2, y + 1, x + w - 3, y + 1, 'ddb57b');
  crates.line(x + 2, y + h - 3, x + w - 3, y + 2, 'd3a471');
  crates.line(x + 2, y + h - 2, x + w - 4, y + 3, '9d724e');
  for (const i of [1, w - 2])
    crates.point(x + i, y + h - 2, '514941');
}
crate(0, 13, 13, 11);
crate(12, 12, 12, 12);
crate(5, 2, 13, 11);
await crates.save('crates');

const sign = image(root, 20, 24);
sign.rect(8, 2, 5, 22, '354043');
sign.rect(9, 3, 2, 21, 'a87b54');
sign.polygon([[1, 2], [15, 2], [20, 7], [15, 12], [1, 12]], '384347');
sign.polygon([[2, 3], [15, 3], [18, 7], [14, 10], [2, 10]], 'bd9364');
sign.line(3, 4, 14, 4, 'e5bd82');
sign.line(5, 7, 11, 7, 'ac8259');
sign.point(3, 8, '615244');
await sign.save('sign');
