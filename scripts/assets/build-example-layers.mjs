import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('layers');
const mat = image(root, 320, 192);
mat.rect(0, 0, 320, 192, '263447');
for (let y = 8; y < 192; y += 8) {
  for (let x = 8; x < 320; x += 8) mat.point(x, y, '42566a');
}
mat.rect(159, 20, 2, 152, '3d5265');
mat.rect(52, 95, 216, 2, '3d5265');
await mat.save('mat');

for (const [name, x, y, base, light, ink] of [
  ['teal', 3, 4, '418e91', 'adf0d3', '246477'],
  ['amber', 31, 24, 'cf845c', 'ffe1a3', '9f5b50'],
]) {
  const card = image(root, 128, 104);
  card.rect(x + 4, y + 5, 91, 73, '172637');
  card.rect(x, y, 91, 73, base);
  card.rect(x + 2, y + 2, 87, 69, light);
  card.rect(x + 5, y + 5, 81, 63, base);
  card.rect(x + 11, y + 11, 69, 48, ink);
  for (let dx = -20; dx <= 20; dx++) {
    const dh = name === 'teal' ? 20 - Math.abs(dx) : Math.floor(Math.sqrt(400 - dx * dx));
    card.rect(x + 45 + dx, y + 34 - dh, 1, dh * 2 + 1, light);
  }
  card.rect(x + 11, y + 62, 20, 2, light);
  card.rect(x + 68, y + 62, 12, 2, light);
  await card.save(name);
}
