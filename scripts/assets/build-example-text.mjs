import {writeFile} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

// Original, deterministic art for the example site's "글자" example: a station hall with a departure board.
//
// station-font.png / .json: a pixel font in the Ferrum bitmap font format. Latin capitals and digits are 5 × 7,
// lowercase letters 5 × 9 with descenders, and 16 Hangul syllables 11 × 11, enough for the board's destinations
// and statuses. The line is 13 pixels tall; each glyph's offset puts the Latin baseline on the Hangul bottom row.
// A missing character draws the fallback glyph U+FFFD, a box with a question mark.
// hall.png: the 320 × 192 hall drawn at 2× in the 640 × 384 world.
// posts.png: the board's side posts, drawn over the scrolling line so it enters and leaves behind them.
// train.png: a 128 × 28 train seen from the side, nose to the left.
const root = await exampleFolder('text');

// --- Font --------------------------------------------------------------------------------------------------------
const bits = rows => rows.map(row => row.toString(2).padStart(5, '0'));
const LATIN = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14],
  D: [28, 18, 17, 17, 17, 18, 28], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 17, 10, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31],
  3: [31, 2, 4, 2, 1, 17, 14], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14],
  6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 2, 12],
  ':': [0, 12, 12, 0, 12, 12, 0], '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8],
  '-': [0, 0, 0, 31, 0, 0, 0], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4],
  '·': [0, 0, 0, 12, 12, 0, 0], '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8],
  '/': [1, 2, 2, 4, 8, 8, 16], "'": [12, 4, 8, 0, 0, 0, 0], '%': [24, 25, 2, 4, 8, 19, 3],
};
// Lowercase: nine rows, the last two below the baseline.
const LOWER = {
  a: [0, 0, 14, 1, 15, 17, 15, 0, 0], b: [16, 16, 22, 25, 17, 17, 30, 0, 0], c: [0, 0, 14, 16, 16, 17, 14, 0, 0],
  d: [1, 1, 13, 19, 17, 17, 15, 0, 0], e: [0, 0, 14, 17, 31, 16, 14, 0, 0], f: [6, 9, 8, 28, 8, 8, 8, 0, 0],
  g: [0, 0, 15, 17, 17, 15, 1, 17, 14], h: [16, 16, 22, 25, 17, 17, 17, 0, 0], i: [4, 0, 12, 4, 4, 4, 14, 0, 0],
  j: [2, 0, 6, 2, 2, 2, 2, 18, 12], k: [16, 16, 18, 20, 24, 20, 18, 0, 0], l: [12, 4, 4, 4, 4, 4, 14, 0, 0],
  m: [0, 0, 26, 21, 21, 17, 17, 0, 0], n: [0, 0, 22, 25, 17, 17, 17, 0, 0], o: [0, 0, 14, 17, 17, 17, 14, 0, 0],
  p: [0, 0, 30, 17, 17, 30, 16, 16, 16], q: [0, 0, 13, 19, 17, 15, 1, 1, 1], r: [0, 0, 22, 25, 16, 16, 16, 0, 0],
  s: [0, 0, 14, 16, 14, 1, 30, 0, 0], t: [8, 8, 28, 8, 8, 9, 6, 0, 0], u: [0, 0, 17, 17, 17, 19, 13, 0, 0],
  v: [0, 0, 17, 17, 17, 10, 4, 0, 0], w: [0, 0, 17, 17, 21, 21, 10, 0, 0], x: [0, 0, 17, 10, 4, 10, 17, 0, 0],
  y: [0, 0, 17, 17, 17, 15, 1, 17, 14], z: [0, 0, 31, 2, 4, 8, 31, 0, 0],
};
const HANGUL = {
  서: ['........#..', '..#.....#..', '..#.....#..', '..#.....#..', '.#.#..###..', '.#.#....#..', '#...#...#..', '#....#..#..', '........#..', '........#..', '........#..'],
  울: ['....###....', '...#...#...', '....###....', '###########', '.....#.....', '.....#.....', '.#########.', '.........#.', '.#########.', '.#.........', '.#########.'],
  부: ['..#.....#..', '..#.....#..', '..#######..', '..#.....#..', '..#.....#..', '..#######..', '...........', '###########', '.....#.....', '.....#.....', '.....#.....'],
  산: ['..#.....#..', '..#.....#..', '..#.....#..', '.#.#....###', '.#..#...#..', '#....#..#..', '........#..', '.#.........', '.#.........', '.#.........', '.########..'],
  대: ['.......#.#.', '#####..#.#.', '#......#.#.', '#......#.#.', '#......###.', '#......#.#.', '#......#.#.', '#####..#.#.', '.......#.#.', '.......#.#.', '.......#.#.'],
  전: ['........#..', '#####...#..', '..#.....#..', '.#.#..###..', '#...#...#..', '........#..', '........#..', '.#.........', '.#.........', '.#.........', '.########..'],
  강: ['........#..', '#####...#..', '....#...#..', '....#...###', '...#....#..', '..#.....#..', '........#..', '...#####...', '..#.....#..', '..#.....#..', '...#####...'],
  릉: ['.#########.', '.........#.', '.#########.', '.#.........', '.#########.', '...........', '###########', '...#####...', '..#.....#..', '..#.....#..', '...#####...'],
  정: ['........#..', '#####...#..', '..#.....#..', '.#.#..###..', '#...#...#..', '........#..', '........#..', '...#####...', '..#.....#..', '..#.....#..', '...#####...'],
  시: ['........#..', '..#.....#..', '..#.....#..', '..#.....#..', '.#.#....#..', '.#.#....#..', '#...#...#..', '#....#..#..', '........#..', '........#..', '........#..'],
  지: ['........#..', '######..#..', '...#....#..', '...#....#..', '..#.#...#..', '.#...#..#..', '#.....#.#..', '........#..', '........#..', '........#..', '........#..'],
  연: ['........#..', '.###....#..', '#...#.###..', '#...#...#..', '#...#.###..', '.###....#..', '........#..', '.#.........', '.#.........', '.#.........', '.########..'],
  출: ['.....#.....', '..#######..', '....#.#....', '..##...##..', '###########', '.....#.....', '.#########.', '.........#.', '.#########.', '.#.........', '.#########.'],
  발: ['#...#...#..', '#...#...#..', '#####...###', '#...#...#..', '#####...#..', '........#..', '.#########.', '.........#.', '.#########.', '.#.........', '.#########.'],
  행: ['..#....#.#.', '#####..#.#.', '.###...###.', '#...#..#.#.', '.###...#.#.', '.......#.#.', '...........', '...#####...', '..#.....#..', '..#.....#..', '...#####...'],
  분: ['..#.....#..', '..#######..', '..#.....#..', '..#######..', '###########', '.....#.....', '.....#.....', '.#.........', '.#.........', '.#.........', '.########..'],
};
const FALLBACK = ['#########', '#.......#', '#..###..#', '#.#...#.#', '#.....#.#', '#....#..#', '#...#...#', '#.......#', '#...#...#', '#.......#', '#########'];
const LINE = 13, HANGUL_SIZE = 11, FALLBACK_CHAR = '\uFFFD';

/** Every glyph as rows of '#' and '.', with where its top sits below the line's top. */
const glyphRows = [
  ...Object.entries(LATIN).map(([ch, rows]) => [ch, bits(rows).map(row => row.replaceAll('1', '#').replaceAll('0', '.')), 4]),
  ...Object.entries(LOWER).map(([ch, rows]) => [ch, bits(rows).map(row => row.replaceAll('1', '#').replaceAll('0', '.')), 4]),
  ...Object.entries(HANGUL).map(([ch, rows]) => [ch, rows, 0]),
  [FALLBACK_CHAR, FALLBACK, 0],
];
const CELL_W = 13, CELL_H = 15, PER_ROW = 16;
const fontImage = image(root, CELL_W * PER_ROW, CELL_H * Math.ceil(glyphRows.length / PER_ROW));
const glyphs = {' ': {uv: {u0: 0, v0: 0, u1: 0, v1: 0}, size: {width: 0, height: 0}, advance: 4}};
const round = v => Math.round(v * 1e6) / 1e6;
for (const [index, [ch, rows, top]] of glyphRows.entries()) {
  const x = (index % PER_ROW) * CELL_W + 1, y = Math.floor(index / PER_ROW) * CELL_H + 1;
  const width = rows[0].length, height = rows.length;
  rows.forEach((row, j) => [...row].forEach((cell, i) => { if (cell === '#') fontImage.point(x + i, y + j, 'ffffff'); }));
  glyphs[ch] = {
    uv: {u0: round(x / fontImage.width), v0: round(y / fontImage.height), u1: round((x + width) / fontImage.width), v1: round((y + height) / fontImage.height)},
    size: {width, height},
    offset: {x: 0, y: top},
    advance: width === HANGUL_SIZE ? HANGUL_SIZE + 1 : width + 1,
  };
}
await fontImage.save('station-font');
await writeFile(root + 'station-font.json', JSON.stringify({format: 'ferrum-bitmap-font', version: 1, lineHeight: LINE, fallback: FALLBACK_CHAR, glyphs}) + '\n');

// --- Hall --------------------------------------------------------------------------------------------------------
{
  const hall = image(root, 320, 192), next = random(41);
  // Wall: dark tiles, darker toward the ceiling.
  for (let y = 0; y < 150; y++) hall.rect(0, y, 320, 1, y < 40 ? '15232c' : '1b2c36');
  for (let y = 104; y < 150; y += 8) hall.rect(0, y, 320, 1, '17262f');
  for (let y = 104; y < 150; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < 320; x += 16) hall.rect(x, y, 1, 8, '17262f');
  // Ceiling lights.
  for (const x of [40, 160, 280]) { hall.rect(x - 20, 1, 40, 2, '2b3c46'); hall.rect(x - 18, 2, 36, 1, 'f4f0d8'); }
  // The departure board: a steel frame, a dark face with faint rows, and the scrolling line's band.
  hall.rect(6, 4, 308, 98, '56646e'); hall.rect(7, 5, 306, 1, '8a99a3'); hall.rect(6, 101, 308, 1, '2c353c');
  hall.rect(10, 8, 300, 90, '0b141b');
  // Header 8..21, column labels 22..30, four rows of 13 (26 world pixels, one line of 2× text) from 31.
  hall.rect(10, 8, 300, 13, '102230'); hall.rect(10, 21, 300, 1, '2b4252');
  hall.rect(14, 30, 292, 1, '22394a');
  for (const y of [44, 57, 70]) hall.rect(14, y, 292, 1, '13212b');
  hall.rect(10, 84, 300, 14, '160f0a'); hall.rect(10, 84, 300, 1, '2b4252');
  for (let i = 0; i < 90; i++) hall.point(12 + Math.floor(next() * 296), 23 + Math.floor(next() * 60), '0e1a22');
  // Hangers from the ceiling.
  for (const x of [60, 260]) hall.rect(x, 0, 2, 4, '56646e');
  // The notice board on the wall: a green board in a wooden frame.
  hall.rect(10, 104, 124, 46, '6b4a2e'); hall.rect(11, 105, 122, 1, '8c6440');
  hall.rect(13, 107, 118, 40, '23402f');
  for (let i = 0; i < 40; i++) hall.point(14 + Math.floor(next() * 116), 108 + Math.floor(next() * 38), '27463a');
  hall.rect(13, 146, 118, 1, '1a3024');
  // A bench and a clock column on the right of the wall.
  hall.rect(250, 126, 60, 4, '8a5a34'); hall.rect(250, 126, 60, 1, 'a8744a'); hall.rect(254, 130, 3, 10, '3a3330'); hall.rect(303, 130, 3, 10, '3a3330');
  hall.rect(250, 120, 60, 3, '9a673e');
  // Platform: concrete with the yellow safety line, then the track bed with rails and sleepers.
  hall.rect(0, 140, 320, 16, '7d8388'); hall.rect(0, 140, 320, 1, '9aa1a6');
  for (let x = 0; x < 320; x += 20) hall.rect(x, 141, 1, 15, '72787d');
  hall.rect(0, 152, 320, 3, 'e0b23a');
  for (let x = 0; x < 320; x += 4) hall.point(x, 153, 'c99a2a');
  hall.rect(0, 156, 320, 2, '4a4f54');
  hall.rect(0, 158, 320, 34, '3b3631');
  for (let i = 0; i < 300; i++) hall.point(Math.floor(next() * 320), 158 + Math.floor(next() * 34), next() < 0.5 ? '4a443d' : '2f2b27');
  for (let x = 2; x < 320; x += 10) hall.rect(x, 170, 6, 18, '5a4632');
  for (const y of [172, 184]) { hall.rect(0, y, 320, 2, '9aa3a8'); hall.rect(0, y + 2, 320, 1, '4f5559'); }
  await hall.save('hall');
}

// --- Posts over the scrolling line ---------------------------------------------------------------------------------
{
  const posts = image(root, 8, 16);
  posts.rect(0, 0, 8, 16, '56646e'); posts.rect(0, 0, 1, 16, '8a99a3'); posts.rect(7, 0, 1, 16, '2c353c');
  posts.rect(2, 3, 4, 1, '3c474f'); posts.rect(2, 12, 4, 1, '3c474f');
  await posts.save('posts');
}

// --- Train ---------------------------------------------------------------------------------------------------------
{
  const train = image(root, 128, 28);
  // Body: a rounded nose on the left, a long car behind it.
  train.polygon([[0, 22], [6, 6], [16, 2], [128, 2], [128, 24], [4, 24]], '1c2a33');
  train.polygon([[1, 21], [7, 7], [16, 3], [127, 3], [127, 23], [5, 23]], 'e8edf0');
  train.rect(5, 15, 123, 4, '2f6fb0'); train.rect(5, 19, 123, 1, 'c8382e');
  // Windscreen and windows.
  train.polygon([[5, 12], [9, 6], [18, 5], [18, 12]], '1f394c');
  train.rect(8, 7, 3, 1, '6aa0b8');
  for (let x = 24; x < 124; x += 12) { train.rect(x, 6, 8, 6, '1f394c'); train.rect(x, 6, 8, 1, '6aa0b8'); }
  // Door, headlight, and wheels.
  train.rect(70, 5, 1, 18, 'aab4ba'); train.rect(78, 5, 1, 18, 'aab4ba');
  train.rect(3, 17, 3, 2, 'fff4c8');
  for (const x of [14, 30, 96, 112]) { train.ellipse(x, 25, 4, 2, '22282c'); train.rect(x - 1, 24, 2, 1, '5d636d'); }
  train.rect(4, 24, 122, 1, '22282c');
  await train.save('train');
}
