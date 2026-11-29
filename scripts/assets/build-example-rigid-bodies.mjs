import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('rigid-bodies');
const track = image(root, 320, 192);
track.rect(0, 0, 320, 192, '172c3d');
for (const top of [8, 89]) {
  track.rect(12, top, 296, 82, '243f51');
  for (let x = 22; x < 310; x += 20) track.rect(x, top + 13, 1, 62, '315265');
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
  crate.rect(13, 15, 10, 6, cap);
  for (const x of [6, 28]) for (const y of [7, 28]) crate.point(x, y, cap);
  await crate.save(name);
}
