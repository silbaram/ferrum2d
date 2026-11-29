import { exampleFolder, image } from './site-art-kit.mjs';

const root = await exampleFolder('physics-queries');
const floor = image(root, 320, 192);
floor.rect(0, 0, 320, 192, '172c3b');
for (let y = 8; y < 192; y += 8) {
  for (let x = 8; x < 320; x += 8) floor.point(x, y, '315263');
}
for (const y of [51, 96, 143]) floor.rect(14, y, 292, 1, '3a5867');
await floor.save('floor');
for (const [name, color, edge] of [
  ['block', 'ad7055', 'f0bf8d'],
  ['disk', '589f90', 'b1e5ad'],
  ['pillar', '625f9e', 'b7abe8'],
]) {
  const panel = image(root, 32, 32);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5);
      if (name === 'disk' && d >= 16) continue;
      const border = name === 'disk' ? d > 13 : x < 2 || x > 29 || y < 2 || y > 29;
      panel.point(x, y, border ? edge : color);
    }
  }
  panel.rect(11, 15, 10, 2, edge);
  panel.rect(15, 11, 2, 10, edge);
  await panel.save(name);
}
