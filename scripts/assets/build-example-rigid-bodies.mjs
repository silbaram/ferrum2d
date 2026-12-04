import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('rigid-bodies');
const track = image(root, 320, 192);
track.rect(0, 0, 320, 192, '263642');
// Two instrument lanes share the same ruler origin and scale.
for (const [floor, edge] of [[80, 'bc8960'], [161, '68a698']]) {
  track.rect(10, floor - 72, 300, 71, '192d39');
  track.rect(10, floor - 72, 300, 2, '465b60');
  for (let u = -2; u < 16; u++) {
    const x = 43 + u * 16;
    track.rect(x, floor - 70, 1, 70, '29404b');
    track.rect(x, floor - (u % 2 ? 5 : 9), 1, u % 2 ? 5 : 9, '729094');
    if (u % 2 === 0) track.rect(x - 1, floor - 69, 3, 2, '557079');
  }
  track.line(43, floor - 62, 43, floor - 3, '6d7a79');
  track.polygon([[39, floor - 65], [48, floor - 65], [43, floor - 60]], edge);
  track.rect(10, floor - 69, 3, 65, edge);
  for (let x = 17; x < 307; x += 28) {
    track.polygon([[x, floor + 8], [x + 4, floor + 8], [x + 12, floor + 15], [x + 8, floor + 15]], '49565b');
  }
}
await track.save('track');
const rail = image(root, 1, 8);
rail.rect(0, 0, 1, 3, '5b8b88');
rail.rect(0, 3, 1, 5, '3d5e65');
await rail.save('rail');

for (const [name, body, cap, rim] of [
  ['amber', 'cf7f56', 'f6cd8e', '744945'],
  ['mint', '55aa96', 'a1e8be', '346762'],
]) {
  const crate = image(root, 36, 36);
  crate.rect(1, 1, 34, 34, rim);
  crate.rect(3, 3, 30, 30, body);
  crate.rect(3, 3, 30, 3, cap);
  crate.rect(6, 10, 24, 1, rim);
  crate.rect(6, 25, 24, 2, rim);
  for (const [a, b] of [[7, 27], [27, 7]]) {
    crate.line(6, a, 29, b, rim); crate.line(6, a - 1, 29, b - 1, cap);
  }
  crate.ellipse(18, 17, 6, 6, rim);
  if (name === 'amber') crate.polygon([[18, 12], [22, 20], [14, 20]], cap);
  else crate.rect(15, 14, 6, 6, cap);
  for (const x of [6, 28]) for (const y of [7, 28]) crate.point(x, y, cap);
  await crate.save(name);
}
