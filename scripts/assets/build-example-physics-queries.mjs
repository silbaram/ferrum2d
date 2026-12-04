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
  if (name === 'disk') {
    for (const radius of [10, 6, 2]) {
      panel.ellipse(16, 16, radius, radius, edge);
      if (radius > 2) panel.ellipse(16, 16, radius - 1, radius - 1, color);
    }
  } else if (name === 'block') {
    panel.polygon([[4, 5], [11, 5], [27, 21], [27, 28], [21, 28], [4, 11]], edge);
    panel.line(6, 23, 23, 6, edge);
    for (const u of [4, 26]) for (const v of [4, 26]) panel.rect(u, v, 2, 2, '4e5053');
  } else {
    panel.rect(5, 5, 22, 22, '4a5175');
    for (const v of [8, 13, 18, 23]) {
      panel.line(8, v, 24, v, edge); panel.line(8, v + 1, 23, v + 1, color);
    }
  }
  await panel.save(name);
}
