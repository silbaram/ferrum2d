import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('level-streaming');
const ground = image(root, 320, 192);
ground.rect(0, 0, 320, 192, '223941');
ground.rect(0, 136, 320, 56, '233334');
const next = random(1412);
for (let i = 0; i < 540; i++) {
  const x = Math.floor(next() * 320), y = Math.floor(next() * 192);
  ground.rect(x, y, 2 + Math.floor(next() * 4), 1, y < 136 ? '29444c' : '33454a');
}
for (let y = 140; y < 192; y += 13) ground.rect(0, y, 320, 1, '42575b');
ground.rect(0, 131, 320, 2, '86937f');
ground.rect(91, 63, 138, 71, '344f51');
ground.rect(99, 66, 122, 66, '273d44');
for (const x of [88, 224]) {
  ground.rect(x, 103, 8, 28, '1e2f36');
  ground.rect(x + 1, 105, 6, 3, 'e0a26e');
}
await ground.save('ground');

const overview = image(root, 320, 192);
overview.rect(0, 0, 320, 192, '1a2e37');
overview.rect(10, 13, 300, 164, '45616b');
overview.rect(12, 15, 296, 160, '1d3945');
overview.rect(24, 96, 273, 3, '63848b');
const sites = [[58, 'ce996b'], [160, '86c6bc'], [262, 'ad97d3']];
for (const [x, color] of sites) {
  overview.rect(x - 26, 65, 52, 64, '315363');
  overview.rect(x - 23, 68, 46, 58, '203943');
  overview.rect(x - 13, 84, 26, 26, color);
  overview.rect(x - 9, 88, 18, 18, '263d49');
  overview.rect(x - 4, 93, 8, 8, color);
}
await overview.save('overview');

for (const [i, [id, w, h, shade, light]] of [
  ['west', 48, 36, 'b3724f', 'ffd798'],
  ['center', 64, 48, '438888', '9bebd0'],
  ['east', 96, 72, '8067a2', 'e5c8f3'],
].entries()) {
  const dock = image(root, w, h);
  const sx = w / 48, sy = h / 36;
  const rect = (x, y, a, b, color) => dock.rect(Math.round(x * sx), Math.round(y * sy), Math.round(a * sx), Math.round(b * sy), color);
  rect(2, 31, 44, 4, '17292f');
  rect(4, 13, 40, 19, '182d3a');
  rect(7, 14, 34, 16, shade);
  rect(8, 15, 32, 2, light);
  rect(12, 20, 24, 7, '253e47');
  for (let x = 14; x <= 32; x += 6) rect(x, 22, 3, 3, light);
  rect(15, 10, 18, 4, shade);
  if (i === 0) {
    rect(24, 7, 2, 5, shade);
    rect(21, 3, 10, 5, light);
    rect(20, 2, 2, 4, shade);
  } else if (i === 1) {
    rect(21, 6, 6, 6, light);
    rect(23, 2, 2, 5, light);
  } else {
    rect(15, 5, 5, 7, light);
    rect(22, 1, 5, 11, light);
    rect(30, 6, 5, 6, light);
  }
  await dock.save(id);
}
