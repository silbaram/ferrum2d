#!/usr/bin/env node
// Art for the example site's "공간과 이동" example: a small terraced courtyard in an HD-2D spatial scene, shown at 1×.
// explorer.png 26 × 36 and beacon-*.png 16 × 25 are drawn here. The scenery billboards stand on the terrain with their
// anchor at the bottom centre: pine.png 32 × 48 a pine tree, lamp.png 16 × 40 a street lamp (the lamp bright),
// crates.png 24 × 24 stacked crates, sign.png 20 × 24 a blank signpost. Same outline and shading as explorer.png.
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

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

// Placeholder art: replaced by the drawn scenery (docs/planning/codex-art/23-hd2d-movement.md).
await placeholder(root, 'pine', {width: 32, height: 48, shape: 'fill', color: '00000000', anchor: [16, 47], paint(pine) {
  pine.rect(14, 38, 4, 10, '5a3a24');
  for (const [y, half] of [[4, 5], [12, 9], [20, 12], [28, 15]]) pine.polygon([[16 - half, y + 12], [16, y], [16 + half, y + 12]], '2f6a3e');
}});
await placeholder(root, 'lamp', {width: 16, height: 40, shape: 'fill', color: '00000000', anchor: [8, 39], paint(lamp) {
  lamp.rect(7, 10, 2, 30, '3a4652'); lamp.rect(4, 37, 8, 3, '2a3440');
  lamp.rect(3, 2, 10, 9, '2a3440'); lamp.rect(5, 4, 6, 5, 'ffe7a0');
}});
await placeholder(root, 'crates', {width: 24, height: 24, shape: 'fill', color: '00000000', anchor: [12, 23], paint(crates) {
  crates.rect(1, 12, 12, 12, '9a6a3a'); crates.rect(12, 12, 11, 12, '8a5a30'); crates.rect(6, 1, 12, 11, 'a8763e');
  for (const [x, y, w] of [[1, 17, 12], [12, 17, 11], [6, 6, 12]]) crates.rect(x, y, w, 1, '5a3a20');
}});
await placeholder(root, 'sign', {width: 20, height: 24, shape: 'fill', color: '00000000', anchor: [10, 23], paint(sign) {
  sign.rect(9, 10, 2, 14, '5a3a24'); sign.rect(1, 2, 18, 9, 'b08a5a'); sign.rect(1, 2, 18, 1, 'd8b880');
}});
