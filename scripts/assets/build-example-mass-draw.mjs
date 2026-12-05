import {exampleFolder, image, random} from './site-art-kit.mjs';

// A reef tank for the "Drawing Many Sprites" example. The world is 640 × 384 and every texture is drawn at 2×.
//
// Four kinds of fish, each 12 × 8 pixels in a 14 × 10 cell with a transparent edge, so a scaled sprite never
// picks up its neighbor. Two tail frames face left, then the same two face right:
//   mint.png, amber.png, violet.png, coral.png   one kind each, 56 × 10 (u 0.25 per frame)
//   school.png                                    all four kinds in one atlas, 56 × 40 (a row per kind, v 0.25)
// The atlas holds exactly the same pixels as the four strips, so the picture does not change between them.
// reef.png is the 320 × 192 background: water, light rays, sand, rocks and weed.
const root = await exampleFolder('mass-draw');
const rng = random(41);
const OUT = '15232e';

/** One fish facing left, as rows of palette letters; the tail rows differ between the two frames. */
const KINDS = {
  mint: {body: '5fd1b8', belly: 'c4f5e6', fin: '389c87', mark: '2f7f71'},
  amber: {body: 'f29a3a', belly: 'ffe0b0', fin: 'c4651f', mark: 'fff4e0'},
  violet: {body: 'a77be0', belly: 'dcc8fa', fin: '7550b0', mark: 'f3e8ff'},
  coral: {body: 'ef6f7f', belly: 'ffd0c8', fin: 'f2c445', mark: 'b8404f'},
};
// . empty, o outline, b body, l belly, f fin, m marking, e eye. Head on the left.
const SHAPES = {
  mint: [
    ['....ooo.....', '..oobbbo...o', '.obebbbbo.of', 'obbbbbbbbofo', 'ollllllbbofo', '.olllllbo.of', '..ooooo....o', '............'],
    ['....ooo.....', '..oobbbo....', '.obebbbbo...', 'obbbbbbbbooo', 'ollllllbboff', '.olllllbo.oo', '..ooooo.....', '............'],
  ],
  amber: [
    ['...ooooo....', '..obmbbmo..o', '.oemlbbmbooo', 'obbmbbbmbbfo', 'obbmlllmbofo', '.oomllbmo.oo', '...ooooo....', '............'],
    ['...ooooo....', '..obmbbmo...', '.oemlbbmbo.o', 'obbmbbbmbbfo', 'obbmlllmboff', '.oomllbmo.oo', '...ooooo....', '............'],
  ],
  violet: [
    ['....oo......', '...ofbo.....', '..obbbbo..o.', '.oebmbbbbofo', 'obbmlllbbbfo', '.olmllbbo.o.', '..ofbbo.....', '...oo.......'],
    ['....oo......', '...ofbo.....', '..obbbbo....', '.oebmbbbbooo', 'obbmlllbbbff', '.olmllbbo.oo', '..ofbbo.....', '...oo.......'],
  ],
  coral: [
    ['............', '...ooooo...o', '.oobbmbbo.of', 'oebbbmbbbofo', 'olllllmbbofo', '.ooollbbo.of', '....ooo....o', '............'],
    ['............', '...ooooo....', '.oobbmbbo...', 'oebbbmbbbooo', 'olllllmbboff', '.ooollbbo.oo', '....ooo.....', '............'],
  ],
};

/** Draws one 12 × 8 frame at (x, y); `mirror` turns it to face right. */
function fish(img, x, y, kind, frame, mirror) {
  const colors = {o: OUT, b: KINDS[kind].body, l: KINDS[kind].belly, f: KINDS[kind].fin, m: KINDS[kind].mark, e: 'f7fbff'};
  SHAPES[kind][frame].forEach((row, j) => [...row].forEach((letter, i) => {
    if (letter === '.') return;
    img.point(x + (mirror ? 11 - i : i), y + j, colors[letter]);
    if (letter === 'e') img.point(x + (mirror ? 11 - i : i) + (mirror ? -1 : 1), y + j, OUT);
  }));
}

const kinds = Object.keys(KINDS);
const atlas = image(root, 56, 40);
for (const [row, kind] of kinds.entries()) {
  const strip = image(root, 56, 10);
  for (let cell = 0; cell < 4; cell++) {
    fish(strip, cell * 14 + 1, 1, kind, cell % 2, cell >= 2);
    fish(atlas, cell * 14 + 1, row * 10 + 1, kind, cell % 2, cell >= 2);
  }
  await strip.save(kind);
}
await atlas.save('school');

// --- Reef ----------------------------------------------------------------------------------------------------
{
  const r = image(root, 320, 192);
  const mix = (a, b, t) => [0, 2, 4].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t));
  for (let y = 0; y < 192; y++) {
    const [red, green, blue] = mix('3a9cbc', '0f3a58', y / 191);
    for (let x = 0; x < 320; x++) {
      const dither = (x * 7 + y * 13) % 4 === 0 && (y % 12) < 6 ? 6 : 0;
      r.point(x, y, [red + dither, green + dither, blue + dither, 255]);
    }
  }
  // Light rays from the surface.
  for (const [start, width] of [[40, 14], [96, 9], [168, 18], [236, 11], [286, 8]]) {
    for (let y = 0; y < 150; y++) {
      const left = Math.round(start + y * 0.45), alpha = Math.round(40 * (1 - y / 150));
      r.rect(left, y, width, 1, [200, 240, 255, alpha]);
    }
  }
  // Surface shimmer.
  for (let x = 0; x < 320; x++) if (Math.sin(x / 5) + Math.sin(x / 11) > 0.6) r.point(x, 1 + (x % 3 === 0 ? 1 : 0), [220, 248, 255, 120]);
  // Far rocks, then sand with ripples.
  for (const [cx, w, h] of [[30, 40, 26], [120, 54, 20], [210, 36, 30], [290, 50, 24]]) r.ellipse(cx, 170, w, h, '1d4b5f');
  for (let y = 162; y < 192; y++) {
    for (let x = 0; x < 320; x++) {
      const edge = 166 + Math.round(Math.sin(x / 17) * 3 + Math.sin(x / 7) * 1.5);
      if (y < edge) continue;
      const ripple = Math.sin(x / 6 + y * 1.3) > 0.85;
      r.point(x, y, y === edge ? 'e9d6a0' : ripple ? 'c7ad74' : rng() < 0.05 ? 'b99d66' : 'd8c08a');
    }
  }
  // Weed: wavy stalks.
  for (const [base, height, color] of [[14, 70, '3f8f4a'], [22, 52, '4fa85a'], [74, 46, '3f8f4a'], [150, 64, '4fa85a'], [158, 40, '3f8f4a'],
    [248, 76, '3f8f4a'], [256, 56, '4fa85a'], [304, 48, '4fa85a']]) {
    for (let y = 0; y < height; y++) {
      const x = base + Math.round(Math.sin(y / 7 + base) * 2.2);
      r.rect(x, 172 - y, 3, 1, color);
      if (y % 9 === 4) r.rect(x + (y % 18 === 4 ? 3 : -3), 172 - y, 3, 2, color);
    }
  }
  // Rocks and corals on the sand.
  for (const [cx, cy, w, h] of [[52, 176, 16, 9], [196, 178, 22, 10], [288, 177, 14, 8]]) {
    r.ellipse(cx, cy, w + 1, h + 1, '22313a'); r.ellipse(cx, cy, w, h, '56656d'); r.ellipse(cx - w / 3, cy - h / 3, w / 3, h / 4, '7b8a90');
  }
  for (const [cx, color, light] of [[110, 'e9707a', 'ffb0b0'], [226, 'f29a3a', 'ffd28a']]) {
    for (const [dx, h] of [[-6, 14], [-2, 20], [3, 17], [7, 11]]) {
      r.rect(cx + dx, 176 - h, 3, h, color); r.rect(cx + dx, 176 - h, 3, 1, light); r.ellipse(cx + dx + 1, 176 - h, 2, 2, color);
    }
  }
  for (let i = 0; i < 18; i++) r.point(Math.floor(rng() * 320), 172 + Math.floor(rng() * 18), 'f4ead0');
  await r.save('reef');
}
