import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('pixel-postprocess');
const horizon = image(root, 320, 192);
const clamp = value => Math.max(0, Math.min(255, Math.round(value)));
for (let y = 0; y < 192; y++) for (let x = 0; x < 320; x++) {
  const haze = Math.exp(-(((x - 225) / 145) ** 2) - ((y - 80) / 71) ** 2);
  const slope = y / 191, water = y >= 114;
  horizon.point(x, y, [clamp((water ? 24 : 21) + 122 * haze * (water ? .38 : 1)),
    clamp((water ? 39 : 37) + 65 * slope + 22 * haze),
    clamp((water ? 57 : 110) + 91 * slope - 44 * haze), 255]);
}
for (let y = 27; y < 72; y++) for (let x = 212; x < 257; x++) {
  if (Math.hypot(x - 234.5, y - 49.5) < 20) horizon.point(x, y, [255, 224 - y, 136, 255]);
}
const next = random(984);
for (let i = 0; i < 165; i++) {
  const x = Math.floor(next() * 320), y = 119 + Math.floor(next() * 73);
  horizon.rect(x, y, 2 + Math.floor(next() * 15), 1, i % 5 === 0 ? [243, 193, 130, 150] : [186, 203, 208, 75]);
}
await horizon.save('horizon');
const beacon = image(root, 100, 92);
beacon.rect(1, 78, 98, 9, '213644');
beacon.rect(6, 71, 88, 10, '354b61');
beacon.rect(6, 71, 88, 3, '657b80');
beacon.rect(41, 23, 18, 49, '263e4b');
beacon.rect(45, 24, 10, 47, '5ca6a5');
beacon.rect(45, 38, 10, 7, '377584');
beacon.rect(45, 58, 10, 7, '377584');
beacon.rect(38, 14, 24, 14, '203e4c');
beacon.rect(42, 17, 16, 7, 'ffc56d');
beacon.rect(47, 19, 6, 3, 'fff1b9');
beacon.rect(37, 12, 26, 3, '6ab8b0');
beacon.rect(44, 8, 12, 4, '6ab8b0');
beacon.rect(15, 61, 3, 10, '263e4b');
beacon.rect(12, 60, 9, 3, 'ffc56d');
beacon.rect(82, 61, 3, 10, '263e4b');
beacon.rect(79, 60, 9, 3, 'ffc56d');
await beacon.save('beacon');
