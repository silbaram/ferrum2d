import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('interaction');
const floor = image(root, 320, 192);
floor.rect(0, 0, 320, 192, '182639');
for (let y = 0; y < 192; y += 16) {
  for (let x = y % 32; x < 320; x += 32) floor.rect(x, y, 16, 16, '1c2d42');
}
floor.rect(10, 53, 300, 51, '30465a');
floor.rect(10, 57, 300, 43, '24394b');
for (let x = 18; x < 304; x += 12) floor.rect(x, 78, 5, 1, '475c70');
floor.rect(140, 104, 40, 69, '24394b');
await floor.save('floor');
const zone = image(root, 68, 45);
zone.rect(0, 0, 68, 45, '46825e');
zone.rect(2, 2, 64, 41, '28635d');
for (let i = 4; i < 68; i += 8) zone.rect(i, 34, 4, 5, '70a889');
zone.rect(30, 14, 8, 14, '98c6a7');
zone.rect(27, 19, 14, 4, '98c6a7');
await zone.save('zone');
for (const [name, color, light] of [['operator', '287f9b', 'b0f5ff'], ['switch', '9b6530', 'ffcf6b'], ['door', '67588d', 'd0b6fc']]) {
  const tall = name === 'door';
  const panel = image(root, 24, tall ? 34 : 24);
  panel.rect(2, 4, 20, tall ? 29 : 19, '111c29');
  panel.rect(3, 2, 18, tall ? 29 : 18, color);
  panel.rect(5, 4, 14, 2, light);
  if (tall) {
    panel.rect(6, 8, 5, 21, '413955');
    panel.rect(13, 8, 5, 21, '413955');
    panel.rect(11, 15, 2, 7, light);
  } else {
    panel.rect(7, 8, 10, 7, light);
    panel.rect(9, 10, 2, 3, '25304c');
    panel.rect(13, 10, 2, 3, '25304c');
  }
  await panel.save(name);
}
