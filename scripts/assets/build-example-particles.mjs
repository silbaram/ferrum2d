import { exampleFolder, image } from './site-art-kit.mjs';

const root = await exampleFolder('particles');
const bench = image(root, 320, 192);
bench.rect(0, 0, 320, 192, '1f263a');
for (let y = 16; y < 174; y += 8) for (let x = 16; x < 305; x += 8) bench.point(x, y, '37445c');
bench.rect(24, 146, 272, 3, '5a6577');
bench.rect(24, 149, 272, 9, '333f54');
bench.rect(132, 126, 56, 20, '414f65');
bench.rect(140, 117, 40, 9, '6a758b');
bench.rect(149, 110, 22, 7, '8e9dae');
bench.rect(156, 109, 8, 6, 'c6d5cb');
bench.rect(137, 138, 46, 2, '97c5ac');
await bench.save('bench');
const spark = image(root, 12, 12);
for (let i = 0; i < 12; i++) {
  const half = Math.min(i, 11 - i, 3);
  spark.rect(5 - half, i, half * 2 + 2, 1, i >= 3 && i <= 8 ? 'fff4d2' : 'ffde9b');
}
await spark.save('spark');
const dust = image(root, 24, 24);
for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
  const falloff = Math.max(0, 1 - Math.hypot(x - 11.5, y - 11.5) / 12);
  dust.point(x, y, [211, 192, 167, Math.round(255 * Math.sqrt(falloff))]);
}
await dust.save('dust');
