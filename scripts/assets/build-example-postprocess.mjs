#!/usr/bin/env node
// Art for the example site's "화면 후처리" example: a neon arcade street on a rainy night. World 640 × 384, every
// picture shown at 2×. Bloom only spreads from bright pixels, so the street stays dark and only the neon, a few lit
// windows and the car lamps are bright.
// street.png 320 × 192 background: unlit building windows with a few warm ones, the arcade front at x 112–208,
// y 64–144 with an empty sign space at the top and the door at x 144–176, the pavement, and the wet road at y 150–192
// with long reflections under the signs and puddles. neon.png four 48 × 24 cells in two rows (192 × 48): row 0 lit,
// row 1 the same tubes switched off; 0 pink heart, 1 yellow star, 2 sky-blue cocktail glass, 3 green arrow pointing
// left; tube cores near white, the tube color outside them, transparent around. car.png two 48 × 16 cells (96 × 16):
// red and teal cars driving right, a very bright headlamp at the right end and a red tail lamp at the left.
// drop.png 8 × 8: one rain streak down the middle (particles are drawn square).
// street coordinates begin at the top left. Signs and raindrops use cell centers; wheels touch car cell row 15.
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('postprocess');
await rm(`${root}skyline.png`, {force: true});

const street = image(root, 320, 192), next = random(10235);
const ink = '17212e';
street.rect(0, 0, 320, 192, '1d2335');
for (let x = -6; x < 320;) {
  const w = 13 + Math.floor(next() * 15), h = Math.floor(next() * 23);
  street.rect(x, h, w, 120, '2c3247');
  for (let y = h + 3; y < 50; y += 7) for (let u = 3; u < w - 3; u += 5) {
    street.rect(x + u, y, 2, 3, next() < 0.14 ? '736466' : '373d50');
  }
  x += w + 2;
}
const signs = [[136, 68], [26, 36], [250, 34], [220, 106]];
const overlapsSign = (x, y, w, h) => signs.some(([u, v]) => x < u + 48 && u < x + w && y < v + 24 && v < y + h);
function windows(x, y, w, h, lit) {
  street.rect(x - 2, y - 2, w + 4, h + 5, ink);
  street.rect(x, y, w, h, lit ? 'dfad82' : '384358');
  street.polygon([[x, y], [x + w - 3, y], [x, y + h - 3]], lit ? 'f8c896' : '46536a');
  street.rect(x + Math.floor(w / 2), y, 1, h, '242c3b');
  street.rect(x, y + 3, w, 1, lit ? '6d5554' : '283144');
  street.rect(x - 3, y + h, w + 6, 2, '475164');
}
for (const [x, w, top, masonry] of [[-8, 102, 14, '34364c'], [113, 94, 40, '42384b'], [219, 108, 11, '303c4b']]) {
  street.rect(x, top, w, 144 - top, masonry);
  street.rect(x - 3, top, w + 6, 2, '576071'); street.rect(x - 2, top + 2, w + 4, 4, '232c3b');
  for (let y = top + 9; y < 138; y += 9) {
    street.line(x, y, x + w - 1, y, [25, 29, 43, 72]);
    for (let xx = x + 3 + ((y % 2) * 9); xx < x + w; xx += 18) street.rect(xx, y + 1, 1, 8, [25, 29, 43, 52]);
  }
  for (let y = top + 10; y + 10 < 137; y += 22) for (let xx = x + 8; xx + 10 < x + w - 3; xx += 21) {
    if (overlapsSign(xx - 3, y - 2, 18, 17) || (x === 113 && y > 60)) continue;
    windows(xx, y, 11, 12, next() < 0.115);
  }
  for (const xx of [x + 1, x + w - 5]) {
    street.rect(xx, top + 6, 2, 138 - top, '212c3b'); street.rect(xx, top + 6, 1, 137 - top, '536071');
  }
}
// Rooftop tanks and parapets break the outline of the building row.
for (const [x, y, w] of [[8, 3, 13], [284, 2, 16], [134, 31, 14]]) {
  street.rect(x + 2, y + 4, w - 4, 8, '293344'); street.rect(x, y + 1, w, 6, '364354');
  street.rect(x, y, w, 1, '53606d'); street.rect(x + 1, y + 4, w - 2, 1, '212e3e');
}
// Shutter and shop with an inset entrance, game cabinets visible through its side windows.
for (const [x, w] of [[1, 25], [31, 45], [279, 36]]) {
  street.rect(x, 112, w, 32, ink); street.rect(x + 2, 116, w - 4, 26, '404455');
  for (let y = 118; y < 140; y += 3) street.rect(x + 3, y, w - 6, 1, '303646');
  street.rect(x - 1, 111, w + 2, 4, '514657');
}
street.rect(110, 64, 100, 80, '302b3e');
street.rect(112, 65, 96, 28, '635068'); street.rect(114, 67, 92, 25, '392d41');
for (const x of [116, 202]) for (const y of [69, 87]) street.rect(x, y, 2, 2, '78616d');
street.rect(108, 94, 104, 7, '3a3548'); street.rect(109, 94, 102, 2, '876575');
street.rect(111, 100, 98, 2, '1e2332');
for (const x of [114, 180]) {
  street.rect(x, 107, 26, 34, '75596d'); street.rect(x + 2, 109, 22, 28, '252e43');
  street.polygon([[x + 4, 134], [x + 5, 125], [x + 7, 122], [x + 6, 115], [x + 16, 115], [x + 17, 122], [x + 18, 126], [x + 15, 135]], '695076');
  street.rect(x + 8, 117, 7, 4, '6699a2'); street.rect(x + 7, 124, 9, 1, 'be7a89');
  street.line(x + 5, 119, x + 12, 111, '4c536a'); street.rect(x + 21, 109, 1, 27, '45475c');
  street.rect(x, 137, 26, 3, '564859');
}
street.rect(144, 106, 32, 38, '90667c'); street.rect(146, 108, 28, 36, ink);
for (const x of [147, 161]) {
  street.rect(x, 109, 12, 33, '533e58'); street.rect(x + 1, 110, 10, 21, '5a4c67');
  street.line(x + 1, 122, x + 10, 113, '6e6078'); street.rect(x + 2, 133, 8, 7, '403449');
}
street.rect(157, 124, 1, 7, 'c4978f'); street.rect(162, 124, 1, 7, 'c4978f');
for (const [x, y] of signs.slice(1)) {
  street.rect(x, y, 48, 24, '242936'); street.rect(x + 1, y + 1, 46, 1, '4c4c5b');
  street.rect(x + 1, y + 22, 46, 1, '333847');
  for (const px of [x + 2, x + 45]) street.rect(px, y + 3, 1, 1, '627077');
}
street.rect(0, 144, 320, 6, '4b4c5e');
for (let x = 3; x < 320; x += 18) street.line(x + 2, 144, x, 149, '343e50');
street.rect(0, 150, 320, 1, '737582'); street.rect(0, 151, 320, 41, '242e40');
for (const [x, y, w] of [[7, 165, 26], [92, 183, 29], [188, 174, 21], [305, 186, 26]]) {
  street.ellipse(x, y, w, 2, '313d50'); street.rect(x - w + 4, y + 1, w, 1, '49566a');
}
for (const [x, rgb] of [[160, [158, 76, 117]], [50, [149, 118, 74]], [274, [72, 137, 153]], [244, [65, 128, 109]]]) {
  for (let y = 152; y < 192; y++) {
    const t = (y - 152) / 40, width = 2 + 13 * t;
    for (let j = 0; j < 2; j++) {
      const xx = x + Math.round((next() - 0.5) * width * 2 + Math.sin(y * 0.8) * 2);
      street.rect(xx, y, 2 + Math.floor(next() * (4 + width)), 1, [...rgb, Math.round(38 + next() * (116 - t * 46))]);
    }
  }
}
for (let x = -20; x < 320; x += 41) street.rect(x, 171, 16, 1, '5b5d66');
for (let i = 0; i < 110; i++) {
  const x = Math.floor(next() * 320), y = 153 + Math.floor(next() * 37);
  street.rect(x, y, 1 + Math.floor(next() * 5), 1, [119, 129, 149, 44]);
}
await street.save('street');

// Distance to a continuous bent tube yields a thin white core, coloured glass and a soft halo.
const neon = image(root, 192, 48);
const designs = [
  {rgb: [255, 72, 144], paths: [[[24, 20], [12, 11], [10, 7], [12, 4], [16, 3], [20, 4], [24, 8], [28, 4], [32, 3], [36, 4], [38, 7], [36, 11], [24, 20]]]},
  {rgb: [255, 202, 64], paths: [[[24, 2], [27, 9], [36, 9], [29, 14], [32, 21], [24, 17], [16, 21], [19, 14], [12, 9], [21, 9], [24, 2]]]},
  {rgb: [62, 209, 255], paths: [[[12, 5], [37, 5], [25, 15], [12, 5]], [[25, 15], [25, 20]], [[19, 21], [31, 21]], [[28, 8], [34, 2]], [[18, 8], [27, 8]]]},
  {rgb: [75, 245, 155], paths: [[[7, 12], [21, 3], [21, 8], [39, 8], [39, 16], [21, 16], [21, 21], [7, 12]]]},
];
for (const [i, {rgb, paths}] of designs.entries()) {
  for (let y = 0; y < 24; y++) for (let x = 0; x < 48; x++) {
    let distance = Infinity;
    for (const path of paths) for (let j = 1; j < path.length; j++) {
      const [ax, ay] = path[j - 1], [bx, by] = path[j], dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      distance = Math.min(distance, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    }
    if (distance > 2.6) continue;
    const core = Math.max(0, 1 - distance / 1.05);
    const color = rgb.map(v => Math.round(v + (255 - v) * core * 0.94));
    neon.point(i * 48 + x, y, [...color, Math.round(255 * Math.min(1, (2.8 - distance) / 1.5) ** 2)]);
    if (distance <= 1.15) neon.point(i * 48 + x, 24 + y, rgb.map(v => Math.round(31 + v * (0.09 + 0.08 * core))).concat(255));
  }
}
await neon.save('neon');

const cars = image(root, 96, 16);
for (const [x, paint, shade, light] of [[0, 'a84e5f', '6a344b', 'd47979'], [48, '3e888c', '305360', '69aca7']]) {
  const part = (coords, color) => cars.polygon(coords.map(([u, v]) => [x + u, v]), color);
  part([[0, 8], [2, 6], [8, 6], [15, 1], [28, 1], [34, 6], [44, 7], [47, 9], [47, 13], [44, 14], [2, 14], [0, 12]], '202733');
  part([[1, 8], [9, 7], [15, 2], [28, 2], [34, 7], [44, 8], [46, 10], [46, 12], [2, 12]], paint);
  part([[11, 7], [16, 3], [21, 3], [21, 7]], '43556a');
  part([[23, 3], [27, 3], [32, 7], [23, 7]], '8eabb2');
  cars.rect(x + 15, 1, 13, 1, light); cars.rect(x + 2, 8, 42, 1, light);
  cars.rect(x + 1, 12, 45, 1, shade); cars.rect(x + 17, 9, 3, 1, ink);
  cars.rect(x + 38, 8, 6, 1, 'b5a89f'); cars.rect(x + 44, 8, 4, 2, 'fff3c8');
  cars.rect(x, 8, 3, 2, 'ff655f');
  for (const wheel of [9, 37]) {
    cars.ellipse(x + wheel, 12, 3, 3, '1b2330'); cars.ellipse(x + wheel, 12, 2, 2, '485363');
    cars.rect(x + wheel - 1, 11, 2, 2, '93a1a6'); cars.point(x + wheel, 12, '596675');
  }
}
await cars.save('car');
const drop = image(root, 8, 8);
for (let y = 0; y < 8; y++) drop.point(3, y, [201, 224, 248, Math.round(35 + 205 * y / 7)]);
await drop.save('drop');
