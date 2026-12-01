import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('asset-loading');
const dock = image(root, 320, 192);
dock.rect(0, 0, 320, 192, '18262c');
dock.rect(11, 18, 298, 157, '39464a');
dock.rect(13, 20, 294, 153, '26373e');
dock.rect(14, 144, 292, 28, '2c4047');
dock.rect(151, 56, 18, 83, '52616b');
dock.rect(154, 59, 12, 77, '202f39');
for (let x = 19; x < 307; x += 11) {
  dock.rect(x, 147, 6, 2, 'ac825b');
  dock.rect(x, 45, 1, 3, '51717b');
}
for (const x of [101, 218]) {
  dock.rect(x - 48, 48, 96, 97, '1b2b33');
  dock.rect(x - 48, 48, 96, 2, '52727b');
  dock.rect(x - 48, 142, 96, 2, '6d7c7e');
  dock.rect(x - 14, 35, 28, 4, 'b79365');
}
await dock.save('dock');
const slot = image(root, 80, 78);
slot.rect(5, 12, 70, 58, '24333c');
for (let x = 9; x <= 65; x += 8) {
  slot.rect(x, 15, 4, 1, '536a71');
  slot.rect(x, 65, 4, 1, '536a71');
}
for (let y = 19; y < 63; y += 8) {
  slot.rect(9, y, 1, 4, '536a71');
  slot.rect(69, y, 1, 4, '536a71');
}
slot.rect(33, 39, 14, 2, '536a71');
slot.rect(39, 33, 2, 14, '536a71');
await slot.save('slot');

for (const [name, shade, rim, glass] of [
  ['cargo-a', '4d9091', 'abc9b8', '83e4d0'],
  ['cargo-b', '9c6359', 'dfbc85', 'ffd2a1'],
]) {
  const cargo = image(root, 80, 78);
  cargo.rect(4, 65, 72, 7, '172931');
  cargo.rect(9, 15, 62, 51, '233641');
  cargo.rect(11, 17, 58, 44, shade);
  cargo.rect(12, 18, 55, 2, rim);
  for (const x of [13, 58]) {
    cargo.rect(x, 20, 9, 39, '333d42');
    for (let y = 23; y < 56; y += 6) cargo.rect(x + 2, y, 5, 2, shade);
  }
  cargo.rect(29, 26, 22, 24, '263b45');
  cargo.rect(32, 30, 16, 16, glass);
  cargo.rect(35, 33, 10, 3, rim);
  cargo.rect(30, 55, 20, 3, rim);
  await cargo.save(name);
}
