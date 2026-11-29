import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('postprocess');
const skyline = image(root, 320, 192);
for (let y = 0; y < 192; y++) skyline.rect(0, y, 320, 1, [31 + (y >> 2), 41 + (y >> 2), 73 + (y >> 2), 255]);
const rng = random(911);
for (let i = 0; i < 130; i++) skyline.point(Math.floor(rng() * 320), Math.floor(rng() * 130), '8c91ac');
for (let y = 32; y < 100; y++) for (let x = 130; x < 198; x++) {
  if ((x - 164) ** 2 + (y - 66) ** 2 < 34 ** 2) skyline.point(x, y, y > 64 && y % 7 === 0 ? 'eda179' : 'ffcc8f');
}
const neon = ['53f2e2', 'f992bc', 'fbe09b'];
for (let x = 0; x < 320;) {
  const w = 11 + Math.floor(rng() * 22);
  const top = 99 + Math.floor(rng() * 49);
  skyline.rect(x, top, w, 192 - top, '182c49');
  skyline.rect(x, top, w, 1, '54637c');
  for (let col = x + 4; col < x + w - 3; col += 6) for (let row = top + 5; row < 171; row += 8) {
    if (rng() > 0.4) skyline.rect(col, row, 2, 4, neon[Math.floor(rng() * neon.length)]);
  }
  x += w + 2;
}
skyline.rect(0, 174, 320, 18, '122537');
skyline.rect(0, 174, 320, 1, '608b9f');
skyline.rect(0, 182, 320, 1, '2e708a');
for (let x = 12; x < 313; x += 20) skyline.rect(x, 187, 10, 1, '9c9ba3');
await skyline.save('skyline');
