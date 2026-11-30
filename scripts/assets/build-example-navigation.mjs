import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('navigation');
const floor = image(root, 320, 192);
floor.rect(0, 0, 320, 192, '192c32');
floor.rect(31, 23, 258, 146, '609482');
for (let row = 0; row < 9; row++) {
  for (let col = 0; col < 16; col++) {
    const x = 32 + col * 16, y = 24 + row * 16;
    floor.rect(x, y, 15, 15, (row + col) % 2 ? '27434a' : '304f52');
    floor.point(x + 7, y + 7, '4b7371');
  }
}
await floor.save('floor');
const scout = image(root, 20, 20);
scout.rect(4, 3, 12, 14, '1a2635');
scout.rect(3, 6, 14, 9, '8ed4c8');
scout.rect(7, 5, 6, 10, 'a9ebe0');
scout.rect(7, 8, 2, 3, '354e6a');
scout.rect(11, 8, 2, 3, '354e6a');
scout.rect(6, 15, 8, 2, 'ffe3a1');
await scout.save('scout');
