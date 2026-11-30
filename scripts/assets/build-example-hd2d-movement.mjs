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
