import {exampleFolder, image, random} from './site-art-kit.mjs';

// A craft desk for the "Drawing a Sprite" example. The world is 640 × 384 and both textures are drawn at 2×.
//
// sheet.png is one 128 × 64 sticker sheet of 4 × 2 cells, 32 × 32 each. Every sticker on the desk is a sprite
// that picks one cell with `frame`, so a cell spans u 0.25 and v 0.5:
//   row 0: robot, drone, crate, plant
//   row 1: rocket, star, jar, tape (drawn as a 9-slice: 6 px ends, 10 px empty above and below)
// Each cell keeps its outer pixels transparent, so a rotated or scaled sprite never picks up its neighbor.
// Standing stickers (robot, crate, plant, jar) stand on the cell's bottom edge.
//
// desk.png is the 320 × 192 background: a wooden desk, a cutting mat, and the paper the sheet lies on.
// The sheet sprite covers the paper's cells at texture pixels (20, 114)–(148, 178), world (40, 228)–(296, 356).
//
// note.png is a 24 × 24 memo drawn for a 9-slice: a 4 px left border, 6 px right and bottom borders around a folded
// bottom-right corner, and a 7 px header band on top. Only the plain paper in the middle and the band's middle
// columns are alike, so the example can stretch the memo to any size and keep the corners as drawn.
//
// primitive-rect.png, primitive-circle.png and primitive-point.png are plain white shapes. A primitive visual
// (kind "primitive") draws with the texture registered under DATA_SCENE_PRIMITIVE_TEXTURES[shape], tinted by its
// color, and the host has to load those textures; the example loads these.
const root = await exampleFolder('sprite');
const rng = random(23);
const OUT = '1d2a33';

/** A filled rectangle with a one-pixel dark outline around it. */
const boxed = (img, x, y, w, h, fill) => { img.rect(x - 1, y - 1, w + 2, h + 2, OUT); img.rect(x, y, w, h, fill); };

// --- Sticker sheet -------------------------------------------------------------------------------------------
{
  const s = image(root, 128, 64);
  const cell = (column, row) => ({
    rect: (x, y, w, h, c) => s.rect(column * 32 + x, row * 32 + y, w, h, c),
    point: (x, y, c) => s.point(column * 32 + x, row * 32 + y, c),
    line: (x0, y0, x1, y1, c) => s.line(column * 32 + x0, row * 32 + y0, column * 32 + x1, row * 32 + y1, c),
    ellipse: (x, y, rx, ry, c) => s.ellipse(column * 32 + x, row * 32 + y, rx, ry, c),
    polygon: (points, c) => s.polygon(points.map(([x, y]) => [column * 32 + x, row * 32 + y]), c),
  });

  // Robot: the site's mascot, standing on the bottom edge.
  {
    const c = cell(0, 0);
    boxed(c, 14, 2, 4, 2, 'f2b866'); c.point(14, 2, 'ffe0a3');
    boxed(c, 15, 5, 2, 2, '8fa3ad');
    boxed(c, 9, 7, 14, 9, 'd8e1e5'); c.rect(9, 15, 14, 1, 'b4c2c9');
    c.rect(11, 9, 10, 5, '22323d');
    c.rect(12, 10, 2, 2, '7ef0d8'); c.rect(18, 10, 2, 2, '7ef0d8'); c.point(12, 10, 'd8fff6'); c.point(18, 10, 'd8fff6');
    boxed(c, 7, 10, 1, 3, '8fa3ad'); boxed(c, 24, 10, 1, 3, '8fa3ad');
    boxed(c, 5, 18, 2, 7, '9fb3bd'); boxed(c, 25, 18, 2, 7, '9fb3bd');
    c.rect(5, 24, 2, 1, '7ee0d0'); c.rect(25, 24, 2, 1, '7ee0d0');
    boxed(c, 8, 17, 16, 9, '4f7d96'); c.rect(8, 17, 16, 1, '6a9bb3'); c.rect(8, 25, 16, 1, '3f6578');
    boxed(c, 13, 20, 6, 3, '7ef0d8'); c.rect(15, 21, 2, 1, 'd8fff6');
    boxed(c, 11, 27, 3, 2, '3a4a55'); boxed(c, 18, 27, 3, 2, '3a4a55');
    boxed(c, 10, 29, 5, 1, '7ee0d0'); boxed(c, 17, 29, 5, 1, '7ee0d0');
  }

  // Drone: two blurred rotors over a round body, centered in its cell.
  {
    const c = cell(1, 0);
    c.ellipse(7, 9, 5, 1, [207, 231, 240, 150]); c.ellipse(25, 9, 5, 1, [207, 231, 240, 150]);
    c.rect(4, 9, 6, 1, [236, 248, 252, 200]); c.rect(22, 9, 6, 1, [236, 248, 252, 200]);
    boxed(c, 8, 13, 16, 2, '5c6f7c');
    boxed(c, 6, 11, 2, 2, '8fa3ad'); boxed(c, 24, 11, 2, 2, '8fa3ad');
    c.rect(11, 21, 1, 3, OUT); c.rect(20, 21, 1, 3, OUT); c.rect(9, 24, 5, 1, OUT); c.rect(18, 24, 5, 1, OUT);
    c.ellipse(16, 16, 7, 5, OUT); c.ellipse(16, 16, 6, 4, '5c7a8c'); c.ellipse(15, 14, 3, 1, '86a6b8');
    c.point(16, 13, 'ff6b5e');
    boxed(c, 15, 19, 2, 1, '7ef0d8');
  }

  // Crate: pale planks, so a tint shows its own color.
  {
    const c = cell(2, 0);
    boxed(c, 5, 8, 22, 22, 'efe3cb');
    for (const y of [13, 19, 25]) c.rect(5, y, 22, 1, 'cfbc9a');
    for (let i = 0; i < 40; i++) c.point(6 + Math.floor(rng() * 20), 9 + Math.floor(rng() * 20), 'e0d1b4');
    c.rect(5, 8, 22, 2, 'c9ad82'); c.rect(5, 28, 22, 2, 'c9ad82'); c.rect(5, 8, 2, 22, 'c9ad82'); c.rect(25, 8, 2, 22, 'c9ad82');
    for (let i = 0; i < 2; i++) c.line(7 + i, 27, 24, 10 + i, 'c9ad82');
    c.line(8, 27, 24, 11, 'fbf3e2');
    for (const [x, y] of [[6, 9], [25, 9], [6, 28], [25, 28]]) c.point(x, y, '5a4a3a');
  }

  // Potted plant: a round bush with three flowers over a clay pot.
  {
    const c = cell(3, 0);
    c.ellipse(16, 12, 9, 8, OUT); c.ellipse(16, 12, 8, 7, '4f9a4a');
    c.ellipse(19, 15, 5, 3, '3f7f3c'); c.ellipse(13, 9, 3, 2, '6fbf5f');
    for (const [x, y] of [[11, 12], [19, 7], [21, 13]]) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.point(x + dx, y + dy, 'f28bb0');
      c.point(x, y, 'ffe08a');
    }
    c.polygon([[9, 22], [23, 22], [22, 31], [10, 31]], OUT);
    c.polygon([[10, 23], [22, 23], [21, 30], [11, 30]], 'c4673f');
    c.rect(18, 23, 3, 7, 'a95534');
    boxed(c, 9, 20, 14, 2, 'd9774f'); c.rect(9, 20, 14, 1, 'e89670');
  }

  // Rocket: nose up, flame at the bottom.
  {
    const c = cell(0, 1);
    c.polygon([[12, 16], [6, 25], [13, 23]], OUT); c.polygon([[20, 16], [26, 25], [19, 23]], OUT);
    c.polygon([[12, 18], [8, 24], [12, 22]], 'd9574a'); c.polygon([[20, 18], [24, 24], [20, 22]], 'd9574a');
    c.polygon([[16, 1], [21, 9], [21, 24], [11, 24], [11, 9]], OUT);
    c.polygon([[16, 2], [20, 9], [20, 23], [12, 23], [12, 9]], 'e8ecef');
    c.polygon([[16, 2], [20, 9], [12, 9]], 'd9574a');
    c.rect(18, 10, 2, 13, 'c3ccd2');
    c.ellipse(16, 14, 3, 3, OUT); c.ellipse(16, 14, 2, 2, '5fd4e0'); c.point(15, 13, 'd8fff6');
    c.rect(13, 23, 6, 2, '5c6f7c');
    c.polygon([[13, 25], [19, 25], [16, 31]], 'f2b866'); c.polygon([[14, 25], [18, 25], [16, 29]], 'fff1c9');
  }

  // Star: five points with a lit upper half.
  {
    const c = cell(1, 1);
    const star = (outer, inner, dy = 0) => Array.from({length: 10}, (_, i) => {
      const angle = -Math.PI / 2 + i * Math.PI / 5, radius = i % 2 ? inner : outer;
      return [16 + Math.cos(angle) * radius, 17 + dy + Math.sin(angle) * radius];
    });
    c.polygon(star(14.4, 6.6), OUT);
    c.polygon(star(13, 5.6), 'f6c445');
    c.polygon(star(8, 3.4, -2), 'ffe39a');
    c.point(13, 12, 'fffbe8');
  }

  // Jar: see-through glass with marbles inside, standing on the bottom edge.
  {
    const c = cell(2, 1), glass = [191, 230, 242, 90], rim = [29, 42, 51, 215];
    c.rect(8, 12, 16, 18, glass); c.rect(9, 11, 14, 1, glass); c.rect(12, 9, 8, 2, glass);
    c.rect(7, 12, 1, 18, rim); c.rect(24, 12, 1, 18, rim); c.rect(8, 30, 16, 1, rim);
    c.point(8, 11, rim); c.point(23, 11, rim); c.rect(9, 10, 3, 1, rim); c.rect(20, 10, 3, 1, rim);
    c.rect(11, 9, 1, 1, rim); c.rect(20, 9, 1, 1, rim);
    for (const [x, y, color] of [[12, 27, 'e8574a'], [17, 27, '4fb0e0'], [14, 23, 'f2c445'], [20, 24, '7ee0a0'], [11, 20, 'c58cf0']]) {
      c.ellipse(x, y, 2, 2, color); c.point(x - 1, y - 1, 'ffffff');
    }
    c.rect(10, 13, 2, 14, [255, 255, 255, 120]);
    boxed(c, 11, 5, 10, 3, 'a7b1b8'); c.rect(11, 5, 10, 1, 'cfd7dc');
  }

  // Tape: translucent paper tape with torn ends. The middle columns are all alike, so a 9-slice can stretch them.
  {
    const c = cell(3, 1);
    const teeth = [0, 2, 4, 2, 0, 2, 4, 2, 0, 2, 4, 2];
    for (let row = 0; row < 12; row++) {
      const y = 10 + row, color = row === 0 || row === 11 ? [214, 184, 118, 225] : row === 3 || row === 8 ? [228, 199, 132, 212] : [240, 214, 148, 212];
      const left = 1 + teeth[row], right = 30 - teeth[(row + 2) % 12];
      c.rect(left, y, right - left + 1, 1, color);
    }
  }
  await s.save('sheet');
}

// --- Desk ----------------------------------------------------------------------------------------------------
{
  const d = image(root, 320, 192);
  const planks = ['6e4b33', '734f36', '6a4830', '704d34'];
  for (let y = 0; y < 192; y++) {
    const plank = Math.floor(y / 24);
    for (let x = 0; x < 320; x++) {
      if (y % 24 === 23) { d.point(x, y, '3d2a1d'); continue; }
      const grain = Math.sin(x / 13 + plank * 7 + Math.sin(y * 0.9 + x / 40) * 1.5);
      d.point(x, y, grain > 0.82 ? '7d5a3e' : grain < -0.86 ? '5e3f2b' : planks[plank % 4]);
    }
  }

  // Cutting mat: rounded corners, a fine grid, rulers along two edges and angle guides in a corner.
  const mat = {x: 10, y: 8, w: 300, h: 176};
  const rounded = (x, y, w, h, r, ink) => {
    for (let j = 0; j < h; j++) {
      const inset = j < r ? r - Math.round(Math.sqrt(r * r - (r - j - 0.5) ** 2)) : j >= h - r ? r - Math.round(Math.sqrt(r * r - (j - (h - r) + 0.5) ** 2)) : 0;
      d.rect(x + inset, y + j, w - 2 * inset, 1, ink);
    }
  };
  rounded(mat.x + 2, mat.y + 3, mat.w, mat.h, 6, [30, 18, 10, 150]);
  rounded(mat.x, mat.y, mat.w, mat.h, 6, '2b5f51');
  rounded(mat.x + 2, mat.y + 2, mat.w - 4, mat.h - 4, 5, '2e6656');
  const inside = (x, y) => x >= mat.x + 4 && x < mat.x + mat.w - 4 && y >= mat.y + 4 && y < mat.y + mat.h - 4;
  for (let y = mat.y + 4; y < mat.y + mat.h - 4; y++) {
    for (let x = mat.x + 4; x < mat.x + mat.w - 4; x++) {
      const gx = (x - 14) % 32 === 0, gy = (y - 12) % 32 === 0;
      if (gx || gy) d.point(x, y, '3f806d');
      else if ((x - 14) % 8 === 0 || (y - 12) % 8 === 0) d.point(x, y, '33705f');
      else if (rng() < 0.02) d.point(x, y, '2a5d4f');
    }
  }
  for (let x = mat.x + 6; x < mat.x + mat.w - 6; x += 4) {
    const long = (x - 14) % 32 === 0 ? 5 : (x - 14) % 8 === 0 ? 3 : 1;
    d.rect(x, mat.y + 3, 1, long, '9fd0bf');
  }
  for (let y = mat.y + 6; y < mat.y + mat.h - 6; y += 4) {
    const long = (y - 12) % 32 === 0 ? 5 : (y - 12) % 8 === 0 ? 3 : 1;
    d.rect(mat.x + 3, y, long, 1, '9fd0bf');
  }
  for (let i = 0; i < 120; i += 2) {
    for (const [x, y] of [[190 + i, 180 - i], [222 + i, 180 - i]]) if (inside(x, y)) d.point(x, y, '4a8f7b');
  }
  for (const radius of [26, 42, 58]) {
    for (let a = 0; a < 90; a += 2.2) {
      const t = a * Math.PI / 180, x = Math.round(305 - Math.cos(t) * radius), y = Math.round(179 - Math.sin(t) * radius);
      if (inside(x, y)) d.point(x, y, '4a8f7b');
    }
  }

  // The sticker sheet's paper, with dashed cut lines between the cells.
  d.rect(19, 113, 134, 70, [14, 34, 28, 170]);
  d.rect(17, 111, 134, 70, 'f1e8d3');
  for (let i = 0; i < 260; i++) d.point(17 + Math.floor(rng() * 134), 111 + Math.floor(rng() * 70), 'e9dec5');
  const dash = (x0, y0, x1, y1) => {
    const steps = Math.max(x1 - x0, y1 - y0);
    for (let i = 0; i <= steps; i++) if (i % 4 < 2) d.point(x0 + (x1 > x0 ? i : 0), y0 + (y1 > y0 ? i : 0), 'cdbf9e');
  };
  for (const x of [19, 52, 84, 116, 148]) dash(x, 113, x, 178);
  for (const y of [113, 146, 178]) dash(19, y, 148, y);
  await d.save('desk');
}

// --- Memo for the 9-slice ------------------------------------------------------------------------------------
{
  const n = image(root, 24, 24);
  const PAPER = 'fdf0c2', EDGE = 'c9b27a', BAND = 'e8735f', BAND_DARK = 'c4574a', FLAP = 'eadb9f', FLAP_EDGE = 'b89f62';
  n.rect(1, 0, 22, 24, OUT); n.rect(0, 1, 24, 22, OUT);
  n.rect(1, 1, 22, 22, PAPER);
  // Header band: the top border (rows 0–6) holds it, so stretching keeps its thickness.
  n.rect(1, 1, 22, 5, BAND); n.rect(1, 6, 22, 1, BAND_DARK); n.rect(2, 2, 20, 1, 'f39a87');
  // A shaded rim along the left side and the bottom.
  n.rect(1, 7, 1, 15, EDGE); n.rect(2, 22, 15, 1, EDGE);
  // Folded bottom-right corner, all inside the 6 × 6 corner: the paper is cut along the diagonal and the flap
  // folds back over it, so its right angle sits at (18, 18).
  for (let y = 18; y < 24; y++) for (let x = 18; x < 24; x++) {
    const d = (x - 18) + (y - 18);
    if (d > 5) n.point(x, y, [0, 0, 0, 0]);
    else if (d === 5) n.point(x, y, OUT);
    else n.point(x, y, x === 18 || y === 18 ? FLAP_EDGE : FLAP);
  }
  await n.save('note');
}

// --- White shapes for primitive visuals ----------------------------------------------------------------------
{
  const rect = image(root, 2, 2);
  rect.rect(0, 0, 2, 2, 'ffffff');
  await rect.save('primitive-rect');
  const point = image(root, 2, 2);
  point.rect(0, 0, 2, 2, 'ffffff');
  await point.save('primitive-point');
  const circle = image(root, 16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x - 7.5) ** 2 + (y - 7.5) ** 2 <= 64) circle.point(x, y, 'ffffff');
  await circle.save('primitive-circle');
}
