import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('layers');
const mat = image(root, 320, 192);
const rng = random(87);
// A field map under two hand-printed postcards. Its quiet contours stay legible around either card.
mat.rect(0, 0, 320, 192, '233b39');
for (let y = 0; y < 192; y++) {
  for (let x = 0; x < 320; x++) {
    const h = 9 * Math.sin(x / 31 + Math.sin(y / 26)) + 7 * Math.cos(y / 18 - x / 71) + x / 14 + y / 22;
    if (Math.floor(h * 3) % 9 === 0) mat.point(x, y, '35504a');
    if (rng() < 0.025) mat.point(x, y, [153, 171, 136, 35]);
  }
}
for (let x = 7; x < 320; x += 32) mat.rect(x, 0, 1, 192, [183, 184, 134, 24]);
for (let y = 8; y < 192; y += 32) mat.rect(0, y, 320, 1, [183, 184, 134, 24]);
for (const [x, y] of [[29, 39], [279, 151]]) {
  mat.ellipse(x, y, 13, 13, '738573');
  mat.ellipse(x, y, 12, 12, '263d39');
  mat.polygon([[x, y - 16], [x + 4, y + 3], [x, y], [x - 4, y + 3]], 'ccae71');
  mat.polygon([[x, y + 13], [x + 3, y - 1], [x, y + 1], [x - 3, y - 1]], '81958a');
}
await mat.save('mat');

// Each texture is one card and its shadow; the scene places the two cards so that they overlap.
for (const name of ['teal', 'amber']) {
  const x = 0, y = 0;
  const card = image(root, 140, 104);
  const shape = (pts, c) => card.polygon(pts.map(([a, b]) => [x + a + 5, y + b + 5]), c);
  const stroke = (x0, y0, x1, y1, c) => card.line(x + 5 + x0, y + 5 + y0, x + 5 + x1, y + 5 + y1, c);
  card.rect(x + 3, y + 3, 137, 101, [12, 24, 32, 155]);
  card.rect(x, y, 137, 101, name === 'teal' ? 'c0d8ca' : 'f4d8a5');
  card.rect(x + 5, y + 5, 127, 77, name === 'teal' ? '96cbca' : 'e99a67');
  if (name === 'teal') {
    card.ellipse(x + 103, y + 18, 9, 9, 'f6e9ac');
    shape([[0, 42], [23, 24], [31, 30], [53, 7], [77, 35], [91, 20], [127, 46], [127, 73], [0, 73]], '397780');
    shape([[36, 24], [53, 7], [68, 25], [55, 19], [51, 22], [50, 17]], 'f1f0d5');
    shape([[0, 39], [16, 33], [47, 52], [78, 43], [98, 50], [127, 39], [127, 65], [0, 65]], '518c8a');
    shape([[0, 55], [127, 52], [127, 77], [0, 77]], '76b9ab');
    for (let i = 0; i < 48; i++) {
      const u = Math.floor(rng() * 118), v = 55 + Math.floor(rng() * 21);
      stroke(u, v, u + 2 + Math.floor(rng() * 5), v, 'b0d5bc');
    }
    for (const [u, v, n] of [[12, 63, 20], [5, 65, 13], [19, 65, 11], [113, 58, 21], [123, 62, 25], [106, 60, 11]]) {
      shape([[u, v - n], [u + n / 3, v], [u - n / 3, v]], '25565a');
    }
    stroke(0, 66, 71, 53, '284d50');
    stroke(0, 67, 71, 54, '294e50');
    for (let u = 3; u < 65; u += 10) {
      const v = Math.round(65 - u * 0.18);
      stroke(u, v + 2, u, 76, '375d5b');
    }
  } else {
    card.ellipse(x + 101, y + 24, 13, 13, 'ffe3a1');
    shape([[0, 44], [20, 36], [32, 36], [37, 29], [51, 29], [55, 37], [83, 40], [94, 33], [110, 33], [127, 40], [127, 76], [0, 76]], 'c97959');
    shape([[0, 62], [15, 48], [19, 29], [25, 19], [43, 14], [55, 18], [60, 29], [66, 32], [72, 52], [87, 66], [127, 59], [127, 77], [0, 77]], 'a94f3e');
    shape([[15, 48], [19, 29], [25, 19], [43, 14], [55, 18], [52, 22], [33, 23], [28, 34], [25, 46]], 'f4b170');
    shape([[31, 55], [35, 36], [41, 29], [47, 28], [53, 34], [56, 49], [61, 54]], 'e99a67');
    shape([[31, 55], [33, 48], [42, 42], [52, 40], [56, 49], [61, 54]], 'c97959');
    shape([[0, 64], [16, 57], [44, 56], [61, 51], [88, 57], [105, 54], [127, 57], [127, 77], [0, 77]], 'cf7751');
    shape([[0, 70], [32, 65], [64, 61], [86, 64], [109, 63], [127, 60], [127, 77], [0, 77]], '864c41');
    shape([[48, 77], [65, 71], [89, 68], [71, 67], [95, 65], [100, 66], [84, 67], [99, 68], [71, 73], [65, 77]], 'f1b578');
    for (const u of [9, 107, 118]) {
      stroke(u, 68, u, 54, '6e443b'); stroke(u - 3, 57, u - 3, 61, '6e443b');
      stroke(u - 3, 61, u, 62, '6e443b');
    }
  }
  const ink = name === 'teal' ? '356872' : 'a95d45';
  for (let i = 0; i < 3; i++) card.line(x + 8, y + 87 + i * 3, x + [40, 32, 35][i], y + 87 + i * 3, ink);
  card.ellipse(x + 119, y + 91, 6, 6, ink);
  card.ellipse(x + 119, y + 91, 4, 4, name === 'teal' ? 'c0d8ca' : 'f4d8a5');
  card.line(x + 116, y + 93, x + 121, y + 89, ink);
  await card.save(name);
}
