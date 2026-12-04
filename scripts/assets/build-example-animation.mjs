import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('animation');
const sky = image(root, 320, 192);
const rng = random(243);
const stops = [[0, [26, 38, 75]], [62, [82, 88, 135]], [99, [194, 136, 144]], [129, [250, 200, 150]]];
for (let y = 0; y < 130; y++) {
  const next = stops.findIndex(([row]) => row > y);
  const [start, a] = stops[next < 0 ? 3 : next - 1], [end, b] = stops[next < 0 ? 3 : next];
  const t = (y - start) / Math.max(1, end - start);
  sky.rect(0, y, 320, 1, a.map((ch, i) => Math.round(ch + (b[i] - ch) * t)).concat(255));
}
for (let i = 0; i < 120; i++) {
  const x = Math.floor(rng() * 320), y = Math.floor(rng() * 85);
  sky.point(x, y, i % 6 ? 'aaaac9' : 'fff4cc');
  if (i % 22 === 0) { sky.line(x - 1, y, x + 1, y, 'dedbd4'); sky.line(x, y - 2, x, y + 2, 'dedbd4'); }
}
sky.ellipse(253, 77, 15, 15, 'ffe6af');
for (const [h, amplitude, period, ink] of [[105, 14, 26, 'ae879b'], [122, 12, 21, '8a748d'], [137, 13, 37, '645e7d']]) {
  for (let x = 0; x < 320; x++) {
    const y = Math.round(h + amplitude * Math.sin(x / period + h) + 6 * Math.cos(x / 11));
    sky.rect(x, y, 1, 192 - y, ink);
  }
}
for (const [x, y, w] of [[15, 120, 46], [69, 131, 42], [231, 117, 31], [293, 125, 47]]) {
  sky.ellipse(x, y, w, 3, 'c5a2a8');
  sky.ellipse(x - 7, y - 2, Math.floor(w / 2), 4, 'c5a2a8');
}
sky.polygon([[0, 163], [26, 142], [58, 139], [67, 148], [101, 151], [120, 165], [210, 164], [237, 152], [273, 151], [286, 143], [320, 145], [320, 192], [0, 192]], '42435e');
// The small neighboring dome establishes the scale of the instrument.
sky.ellipse(44, 139, 18, 17, '383d56');
sky.rect(25, 139, 37, 15, '454861'); sky.rect(24, 139, 40, 2, 'ca9889');
sky.line(43, 123, 49, 138, 'b48a87'); sky.line(43, 123, 58, 138, '917686');
sky.rect(43, 117, 1, 7, 'e4b997');
for (const x of [30, 38, 46, 54]) sky.rect(x, 144, 3, 5, 'd6ad8d');
sky.rect(0, 168, 320, 24, '262e46');
sky.rect(0, 167, 320, 2, '72677b');
for (let x = -4; x < 320; x += 27) {
  sky.rect(x, 153, 2, 15, '32374f');
  sky.line(x, 154, x + 27, 154, '716575');
}
sky.polygon([[96, 163], [112, 155], [208, 155], [224, 163], [224, 171], [96, 171]], '5d5567');
sky.rect(97, 163, 126, 2, 'dda183');
sky.rect(108, 165, 104, 8, '37394d');
for (const x of [111, 204]) sky.rect(x, 165, 4, 8, '9b7372');
await sky.save('observatory');

const size = 60;
const sheet = image(root, 6 * size, 2 * size);
for (let clip = 0; clip < 2; clip++) {
  for (let frame = 0; frame < 6; frame++) {
    const x = frame * size, y = clip * size;
    const poly = (points, ink) => sheet.polygon(points.map(([a, b]) => [x + a, y + b]), ink);
    const line = (a, b, c, d, ink) => sheet.line(x + a, y + b, x + c, y + d, ink);
    const round = (a, b, rx, ry, ink) => sheet.ellipse(x + a, y + b, rx, ry, ink);
    const metal = 'b48561', trim = 'f4ce8d', edge = '363b50', glass = clip ? 'f6a257' : '70c7bc';
    poly([[18, 58], [21, 54], [25, 53], [27, 40], [34, 40], [36, 53], [40, 54], [43, 58]], edge);
    poly([[24, 54], [28, 43], [31, 43], [30, 54]], metal);
    line(21, 55, 39, 55, trim); line(18, 58, 42, 58, metal);
    // A rotating cage and an opening pair of reflector wings have distinct silhouettes.
    const width = (clip ? [6, 14, 24, 21, 14, 6] : [17, 13, 7, 3, 8, 14])[frame];
    for (const side of [-1, 1]) {
      const elbow = 30 + side * width, tip = 30 + side * (width + 2);
      const high = clip ? [13, 14, 20, 17, 15, 13][frame] : 16;
      poly([[30, 39], [elbow, 31], [tip, high], [elbow - 3 * side, high + 2], [elbow - 4 * side, 28], [30, 35]], edge);
      line(30, 37, elbow, 30, metal); line(elbow, 30, tip, high, trim);
      if (clip) poly([[tip, high + 2], [elbow - side * 2, 28], [32 - side * 2, 32]], 'cf8159');
    }
    round(30, 32, 5, 11, edge);
    poly([[30, 12], [36, 23], [34, 30], [30, 34], [25, 30], [24, 23]], glass);
    poly([[30, 12], [30, 32], [26, 28], [25, 23]], clip ? 'ffd493' : 'b3f0d9');
    line(25, 33, 35, 33, metal); round(30, 40, 5, 4, edge); round(30, 40, 3, 2, metal);
    if (frame === 2) {
      poly([[30, 0], [32, 7], [40, 9], [32, 11], [30, 18], [28, 11], [20, 9], [28, 7]], 'fff0b3');
      line(30, 4, 30, 13, 'ffffff');
    }
  }
}
await sheet.save('beacon-sheet');
