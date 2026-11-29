import { exampleFolder, image } from './site-art-kit.mjs';

const root = await exampleFolder('mass-draw');
for (const [name, core, shade, light] of [
  ['mint', '54b7a3', '2c665f', 'b2f5cc'],
  ['amber', 'cc7954', '7e4949', 'ffe3a7'],
  ['violet', '8680d6', '4b477f', 'c8befc'],
]) {
  const tile = image(root, 12, 12);
  for (let y = 1; y <= 10; y++) {
    const cut = Math.max(0, Math.abs(5 - y) - 2);
    tile.rect(1 + cut, y, 10 - cut * 2, 1, y > 7 ? shade : core);
  }
  tile.rect(3, 3, 3, 1, light);
  tile.point(3, 4, light);
  await tile.save(name);
}
