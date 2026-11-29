import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('pixel-perfect');
const grid = image(root, 160, 96);
grid.rect(0, 0, 160, 96, '182f48');
for (let y = 12; y < 88; y++) {
  for (let x = 8; x < 152; x++) {
    if (x % 8 === 0 || y % 8 === 0) grid.point(x, y, '27495b');
  }
}
grid.rect(7, 11, 146, 1, '588593');
grid.rect(7, 87, 146, 1, '588593');
grid.rect(7, 11, 1, 77, '588593');
grid.rect(152, 11, 1, 77, '588593');
for (const y of [32, 64]) {
  grid.rect(34, y, 92, 1, '509080');
  for (let x = 34; x <= 126; x += 2) grid.rect(x, y + 1, 1, x % 8 === 2 ? 5 : 2, '509080');
}
await grid.save('grid');

const pointer = image(root, 28, 20);
pointer.rect(0, 4, 28, 12, '1e3048');
pointer.rect(2, 5, 24, 10, 'd7825a');
pointer.rect(3, 5, 22, 2, 'f3b575');
for (let x = 4; x < 24; x += 2) pointer.rect(x, 8, 1, 4, 'fce2a2');
pointer.rect(13, 15, 2, 5, 'f3b575');
await pointer.save('pointer');
const reference = image(root, 28, 20);
reference.rect(0, 4, 28, 12, '1e3048');
reference.rect(2, 5, 24, 10, '5eae9c');
reference.rect(3, 5, 22, 2, 'b0e5bd');
for (let x = 4; x < 24; x += 2) reference.rect(x, 8, 1, 4, 'b0e5bd');
reference.rect(13, 15, 2, 5, 'b0e5bd');
await reference.save('reference');
