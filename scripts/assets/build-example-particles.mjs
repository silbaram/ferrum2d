import { exampleFolder, image } from './site-art-kit.mjs';

const root = await exampleFolder('particles');
const bench = image(root, 320, 192);
// The dark chimney behind the nozzle leaves the live plume easy to read.
bench.rect(0, 0, 320, 192, '333a46');
for (let y = 0; y < 170; y += 11) {
  for (let x = (y % 22 ? -15 : 0); x < 320; x += 30) {
    bench.rect(x + 1, y + 1, 28, 9, (x + y) % 3 ? '414451' : '484853');
    bench.rect(x + 3, y + 1, 23, 1, '50505a');
  }
}
bench.ellipse(160, 93, 78, 74, '715953');
bench.ellipse(160, 93, 70, 68, '252d3a');
bench.rect(82, 93, 156, 57, '715953');
bench.rect(90, 93, 140, 57, '252d3a');
for (let i = 0; i < 12; i++) {
  const a = Math.PI * i / 11;
  bench.line(160 + Math.round(70 * Math.cos(a)), 93 - Math.round(69 * Math.sin(a)),
    160 + Math.round(78 * Math.cos(a)), 93 - Math.round(75 * Math.sin(a)), '3c3a43');
}
for (const x of [25, 276]) {
  bench.rect(x, 22, 12, 120, '251f2d'); bench.rect(x + 2, 23, 8, 119, '9c6452');
  bench.rect(x + 3, 24, 2, 117, 'c38966');
  for (const y of [38, 80, 121]) { bench.rect(x - 3, y, 18, 6, '533f42'); bench.rect(x - 2, y, 16, 2, 'b28165'); }
}
bench.rect(0, 149, 320, 43, '3d404a'); bench.rect(0, 147, 320, 3, 'a6806a');
for (let x = 0; x < 320; x += 17) {
  bench.line(x, 151, x - 12, 171, '2a323e');
  bench.line(x - 12, 172, x - 12, 192, '343b47');
}
bench.polygon([[113, 155], [126, 144], [134, 121], [144, 117], [176, 117], [186, 121], [194, 144], [207, 155]], '282d37');
bench.polygon([[120, 152], [131, 139], [135, 123], [185, 123], [190, 140], [200, 152]], '935f4b');
bench.rect(140, 117, 40, 7, 'c18b64'); bench.rect(146, 112, 28, 5, '8d6861');
bench.ellipse(160, 112, 15, 4, 'eeb37a'); bench.ellipse(160, 111, 10, 2, '3f3942');
bench.rect(140, 130, 40, 14, '564047');
for (let x = 143; x < 178; x += 6) {
  bench.rect(x, 132, 3, 10, 'e18b55'); bench.rect(x, 137, 3, 5, 'f2b56b');
}
bench.rect(111, 153, 98, 4, 'b38366');
for (const x of [123, 193]) bench.ellipse(x, 150, 2, 2, 'ddba87');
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
