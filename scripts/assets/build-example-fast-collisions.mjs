import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('fast-collisions');
const range = image(root, 320, 192);
range.rect(0, 0, 320, 192, '182c3b');
range.rect(167, 24, 3, 144, '3d4354');
for (let i = 0; i < 3; i++) {
  const y = 56 + i * 40;
  range.rect(26, y - 13, 264, 26, '243f50');
  range.rect(26, y - 13, 264, 1, '466877');
  range.rect(26, y + 12, 264, 1, '466877');
  for (let x = 33; x < 282; x += 10) range.rect(x, y, 5, 1, '53808b');
  range.rect(63, y - 8, 20, 16, '366472');
  range.rect(79, y - 8, 3, 16, '75b3b2');
}
await range.save('range');
const wall = image(root, 6, 32);
wall.rect(0, 0, 6, 32, 'e1b47c');
for (let y = 2; y < 32; y += 6) wall.rect(1, y, 4, 2, '6e4756');
await wall.save('wall');
const ball = image(root, 12, 12);
for (let y = 1; y < 11; y++) for (let x = 1; x < 11; x++) {
  if (Math.hypot(x - 5.5, y - 5.5) <= 5) ball.point(x, y, y < 5 ? 'f7eabc' : 'f2ad6d');
}
await ball.save('ball');
