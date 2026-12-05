import {exampleFolder, image, random} from './site-art-kit.mjs';

// A small park for the "Layers and Draw Order" example. Every sprite has its own texture, so the example can
// tell the engine's draw commands apart by texture id. The world is 640 × 384 and every texture is drawn at 2×.
//
// Layer 0 ground (ground, with the notice board painted on), layer 1 flat props (the two postcards on the
// board and two flower beds), layer 2 standing things sorted by their feet (oak, pine, birch, lamp, bench and
// the walker), layer 3 foreground (leaves and grass).
//
// Standing sprites put their feet on the bottom edge of the texture, because the scene sets originY to 1.
const root = await exampleFolder('layers');
const rng = random(87);

/** Stamps a filled ellipse along a polyline, for paths. */
function brush(img, points, rx, ry, ink) {
  for (let i = 0; i + 1 < points.length; i++) {
    const [x0, y0] = points[i], [x1, y1] = points[i + 1];
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      img.ellipse(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), rx, ry, ink);
    }
  }
}

// --- Layer 0: ground --------------------------------------------------------------------------------------
{
  const g = image(root, 320, 192);
  g.rect(0, 0, 320, 192, '5f8f4e');
  for (let y = 0; y < 192; y++) {
    for (let x = 0; x < 320; x++) {
      const n = Math.sin(x / 9 + Math.sin(y / 7)) + Math.cos(y / 11 - x / 23);
      if (n > 1.35) g.point(x, y, '6a9a56');
      if (n < -1.45) g.point(x, y, '578548');
      const r = rng();
      if (r < 0.035) g.point(x, y, '527f44');
      else if (r < 0.05) g.point(x, y, '79a95f');
    }
  }
  // Grass blades.
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(rng() * 320), y = 50 + Math.floor(rng() * 142);
    g.point(x, y, '4c7a40'); g.point(x, y - 1, '4c7a40');
    if (rng() < 0.5) g.point(x + 1, y - 2, '82b264');
  }
  // The path, with a spur to the notice board.
  const path = [[150, 196], [146, 168], [150, 150], [166, 140], [204, 134], [250, 128], [290, 118], [326, 112]];
  const spur = [[150, 152], [128, 128], [100, 108], [78, 98]];
  brush(g, path, 10, 7, 'b48f5c'); brush(g, spur, 7, 5, 'b48f5c');
  brush(g, path, 9, 6, 'd2b07a'); brush(g, spur, 6, 4, 'd2b07a');
  for (let i = 0; i < 70; i++) {
    const at = Math.floor(rng() * (path.length - 1));
    const [a, b] = path[at], [c, d] = path[at + 1];
    const t = rng(), x = Math.round(a + (c - a) * t + (rng() - 0.5) * 12), y = Math.round(b + (d - b) * t + (rng() - 0.5) * 7);
    g.point(x, y, rng() < 0.5 ? 'e6cfa0' : 'bf9a64');
  }
  // Hedge along the back, with a stone edge in front of it.
  g.rect(0, 0, 320, 40, '2e5638');
  for (let x = -6; x < 330; x += 13) {
    const h = 38 + Math.round(4 * Math.sin(x / 17));
    g.ellipse(x, h, 9, 7, '2e5638');
    g.ellipse(x - 2, h - 3, 6, 4, '3d6b45');
    g.ellipse(x - 3, h - 5, 3, 2, '4f8350');
  }
  for (let i = 0; i < 220; i++) {
    const x = Math.floor(rng() * 320), y = Math.floor(rng() * 40);
    g.point(x, y, rng() < 0.5 ? '264a30' : '467a49');
  }
  for (let x = 0; x < 320; x++) {
    const h = 46 + Math.round(4 * Math.sin((x + 6) / 17));
    g.point(x, h, [32, 58, 34, 120]); g.point(x, h + 1, [32, 58, 34, 70]);
  }
  // Notice board: roof, posts, frame and cork. The postcards are separate sprites on layer 1.
  g.ellipse(76, 93, 46, 4, [24, 48, 26, 110]);
  for (const x of [36, 113]) { g.rect(x, 70, 4, 22, '5e3b24'); g.rect(x, 70, 1, 22, '8a5a36'); }
  g.polygon([[20, 9], [76, 0], [132, 9], [132, 12], [20, 12]], '8e3d2e');
  g.polygon([[22, 8], [76, 1], [130, 8], [130, 10], [22, 10]], 'b4553c');
  g.rect(24, 12, 104, 66, '5e3b24');
  g.rect(25, 13, 102, 64, '8a5a36');
  g.rect(28, 16, 96, 58, 'c69a63');
  for (let i = 0; i < 160; i++) g.point(28 + Math.floor(rng() * 96), 16 + Math.floor(rng() * 58), rng() < 0.6 ? 'b4874f' : 'd6ae78');
  g.rect(28, 16, 96, 1, [60, 36, 20, 120]);
  // A few rocks and clover patches.
  for (const [x, y] of [[20, 120], [306, 176], [248, 186], [64, 184], [210, 58]]) {
    g.ellipse(x, y + 1, 4, 2, [30, 50, 28, 110]); g.ellipse(x, y, 3, 2, '9a9a8a'); g.point(x - 1, y - 1, 'c4c4b2');
  }
  await g.save('ground');
}

// --- Layer 1: postcards and flower beds ------------------------------------------------------------------
for (const name of ['teal', 'amber']) {
  const c = image(root, 56, 42);
  c.rect(2, 4, 54, 38, [12, 24, 18, 120]);
  c.rect(0, 2, 54, 38, name === 'teal' ? 'c0d8ca' : 'f4d8a5');
  const sky = name === 'teal' ? '96cbca' : 'e99a67';
  c.rect(3, 5, 48, 25, sky);
  const shape = pts => pts.map(([u, v]) => [3 + u, 5 + v]);
  if (name === 'teal') {
    c.ellipse(41, 11, 3, 3, 'f6e9ac');
    c.polygon(shape([[0, 14], [9, 8], [13, 10], [21, 2], [30, 12], [36, 7], [48, 15], [48, 25], [0, 25]]), '397780');
    c.polygon(shape([[16, 6], [21, 2], [26, 7], [21, 5]]), 'f1f0d5');
    c.polygon(shape([[0, 18], [48, 17], [48, 25], [0, 25]]), '76b9ab');
    for (const [u, v, n] of [[5, 21, 7], [9, 22, 5], [42, 20, 7], [46, 22, 9]]) c.polygon(shape([[u, v - n], [u + n / 3, v], [u - n / 3, v]]), '25565a');
  } else {
    c.ellipse(40, 10, 5, 5, 'ffe3a1');
    c.polygon(shape([[0, 16], [8, 12], [14, 13], [20, 10], [33, 13], [40, 11], [48, 14], [48, 25], [0, 25]]), 'c97959');
    c.polygon(shape([[6, 21], [8, 11], [12, 6], [19, 5], [23, 9], [25, 21], [21, 21], [20, 13], [15, 11], [11, 14], [10, 21]]), 'a94f3e');
    c.polygon(shape([[0, 21], [48, 19], [48, 25], [0, 25]]), '864c41');
    for (const u of [33, 41]) { c.line(3 + u, 5 + 22, 3 + u, 5 + 16, '6e443b'); c.line(2 + u, 5 + 18, 2 + u, 5 + 19, '6e443b'); }
  }
  const ink = name === 'teal' ? '356872' : 'a95d45';
  for (let i = 0; i < 3; i++) c.line(4, 33 + i * 2, [20, 16, 18][i], 33 + i * 2, ink);
  c.ellipse(46, 34, 3, 3, ink); c.ellipse(46, 34, 2, 2, name === 'teal' ? 'c0d8ca' : 'f4d8a5');
  // Pin.
  c.ellipse(27, 3, 2, 2, name === 'teal' ? 'd04a4a' : '3a6fb0'); c.point(26, 2, 'ffffff');
  await c.save(name);
}
for (const [name, w, h, seed] of [['flowersA', 44, 20, 3], ['flowersB', 36, 16, 5]]) {
  const f = image(root, w, h);
  const r = random(seed);
  f.ellipse(w / 2, h / 2 + 1, w / 2 - 1, h / 2 - 2, [40, 56, 26, 110]);
  f.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 3, '6b4f35');
  for (let i = 0; i < w * 1.6; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const x = Math.round(w / 2 + Math.cos(a) * d * (w / 2 - 4)), y = Math.round(h / 2 + Math.sin(a) * d * (h / 2 - 4));
    f.point(x, y, '4f8a3f'); f.point(x, y - 1, '3f7433');
  }
  const petals = ['f2d45c', 'e8657a', 'f4f1e6', 'b48ae6'];
  for (let i = 0; i < w / 2; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const x = Math.round(w / 2 + Math.cos(a) * d * (w / 2 - 5)), y = Math.round(h / 2 - 1 + Math.sin(a) * d * (h / 2 - 5));
    const p = petals[Math.floor(r() * petals.length)];
    f.point(x, y, p); f.point(x - 1, y, p); f.point(x + 1, y, p); f.point(x, y - 1, p); f.point(x, y, 'f7e08a');
  }
  await f.save(name);
}

// --- Layer 2: standing things, feet on the bottom edge ----------------------------------------------------
const footShadow = (img, cx, rx) => img.ellipse(cx, img.height - 3, rx, 2, [22, 44, 20, 110]);
{
  const t = image(root, 56, 72);
  footShadow(t, 28, 16);
  t.polygon([[24, 69], [25, 44], [31, 44], [32, 69], [35, 70], [21, 70]], '6b4a2f');
  t.rect(25, 46, 2, 22, '8a6440'); t.rect(30, 48, 2, 21, '4c3220');
  t.line(31, 52, 38, 46, '6b4a2f'); t.line(25, 54, 19, 49, '6b4a2f');
  const clusters = [[28, 24, 22, 18], [14, 34, 12, 10], [42, 33, 13, 11], [28, 38, 17, 9], [20, 16, 11, 9], [37, 15, 12, 10]];
  for (const [x, y, rx, ry] of clusters) t.ellipse(x, y + 1, rx, ry, '3f6e3a');
  for (const [x, y, rx, ry] of clusters) t.ellipse(x - 1, y - 1, rx - 2, ry - 2, '55893f');
  for (const [x, y, rx, ry] of clusters) t.ellipse(x - 3, y - 3, Math.max(2, rx - 7), Math.max(2, ry - 6), '76a84c');
  for (const [x, y] of [[16, 10], [30, 12], [10, 28], [34, 26]]) t.ellipse(x, y, 2, 1, '9cc35f');
  for (let i = 0; i < 90; i++) {
    const x = 6 + Math.floor(rng() * 44), y = 4 + Math.floor(rng() * 42);
    const i4 = (y * 56 + x) * 4;
    if (t.pixels[i4 + 3] > 200 && y < 44) t.point(x, y, rng() < 0.5 ? '3f6e3a' : '6c9e48');
  }
  await t.save('oak');
}
{
  const t = image(root, 40, 76);
  footShadow(t, 20, 11);
  t.rect(18, 60, 5, 13, '5a3d27'); t.rect(18, 60, 1, 13, '7b5638');
  for (const [top, bottom, half] of [[2, 26, 9], [12, 40, 13], [24, 54, 16], [36, 64, 18]]) {
    t.polygon([[20, top], [20 + half, bottom], [20 - half, bottom]], '27523d');
    t.polygon([[20, top + 2], [20 + half - 3, bottom - 2], [20 - half + 2, bottom - 2]], '336a4a');
    t.polygon([[19, top + 4], [19 - half + 6, bottom - 4], [17, bottom - 5]], '4b8556');
  }
  for (let i = 0; i < 40; i++) {
    const x = 4 + Math.floor(rng() * 32), y = 4 + Math.floor(rng() * 58);
    if (t.pixels[(y * 40 + x) * 4 + 3] > 200 && y < 62) t.point(x, y, '1f4433');
  }
  await t.save('pine');
}
{
  const t = image(root, 40, 70);
  footShadow(t, 20, 12);
  t.rect(18, 30, 4, 38, 'e9e4d4'); t.rect(21, 30, 1, 38, 'c9c2ae');
  for (const [y, w] of [[34, 2], [40, 3], [47, 2], [53, 3], [60, 2], [64, 3]]) t.rect(18 + (y % 2), y, w, 1, '3a3a3a');
  t.line(21, 38, 27, 32, 'd8d2c0'); t.line(18, 44, 13, 38, 'd8d2c0');
  const clusters = [[20, 18, 15, 13], [10, 28, 9, 8], [30, 27, 9, 8], [20, 8, 9, 7]];
  for (const [x, y, rx, ry] of clusters) t.ellipse(x, y + 1, rx, ry, '5f8a3a');
  for (const [x, y, rx, ry] of clusters) t.ellipse(x - 1, y - 1, rx - 2, ry - 2, '86ab47');
  for (const [x, y, rx, ry] of clusters) t.ellipse(x - 2, y - 3, Math.max(2, rx - 6), Math.max(2, ry - 5), 'a6c45a');
  for (let i = 0; i < 50; i++) {
    const x = 2 + Math.floor(rng() * 36), y = 1 + Math.floor(rng() * 34);
    if (t.pixels[(y * 40 + x) * 4 + 3] > 200) t.point(x, y, rng() < 0.5 ? 'c3d873' : '5f8a3a');
  }
  await t.save('birch');
}
{
  const t = image(root, 16, 58);
  t.ellipse(8, 2 + 10, 7, 7, [255, 220, 130, 40]);
  t.ellipse(8, 2 + 10, 5, 5, [255, 225, 140, 50]);
  footShadow(t, 8, 5);
  t.rect(6, 54, 5, 2, '2f3b45');
  t.rect(7, 18, 3, 37, '2f3b45'); t.rect(7, 18, 1, 37, '4b5c6a');
  t.rect(4, 6, 9, 11, '2f3b45');
  t.rect(5, 7, 7, 9, 'ffe39a'); t.rect(5, 7, 2, 9, 'fff4cc');
  t.polygon([[3, 6], [8, 2], [13, 6]], '2f3b45');
  t.rect(4, 16, 9, 2, '2f3b45');
  await t.save('lamp');
}
{
  const t = image(root, 36, 22);
  footShadow(t, 18, 17);
  for (const x of [4, 30]) { t.rect(x, 12, 2, 8, '3a3a40'); }
  t.rect(1, 2, 34, 3, 'b07a45'); t.rect(1, 4, 34, 1, '7d5230');
  t.rect(1, 6, 34, 3, 'b07a45'); t.rect(1, 8, 34, 1, '7d5230');
  t.rect(0, 11, 36, 3, 'c48a52'); t.rect(0, 13, 36, 1, '7d5230');
  for (const x of [5, 30]) t.rect(x, 2, 2, 10, '3a3a40');
  await t.save('bench');
}

// The walker: 5 columns (idle, walk 1–4) × 3 rows (facing down, up, right), each frame 24 × 32.
{
  const W = 24, H = 32;
  const sheet = image(root, W * 5, H * 3);
  const skin = 'f1c9a5', hair = '5a3a2a', shirt = 'e07a4f', shirtDark = 'b85c38', pants = '3e4f73', shoes = '2b2b33', scarf = 'f5c84c';
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const ox = col * W, oy = row * H;
      const step = col === 0 ? 0 : col; // 1..4
      const bob = step === 1 || step === 3 ? -1 : 0;
      const px = (x, y, c) => sheet.point(ox + x, oy + y, c);
      const rect = (x, y, w, h, c) => sheet.rect(ox + x, oy + y, w, h, c);
      const ell = (x, y, rx, ry, c) => sheet.ellipse(ox + x, oy + y, rx, ry, c);
      ell(12, 30, 6, 1, [22, 44, 20, 110]);
      if (row === 2) {
        // Facing right: legs swing forward and back.
        const swing = [0, 2, 0, -2, 0][step];
        rect(10 + swing, 23 + bob, 3, 6 - bob, pants); rect(10 - swing, 23 + bob, 3, 6 - bob, '33425f');
        rect(10 + swing, 29, 4, 1, shoes); rect(10 - swing, 29, 4, 1, shoes);
        rect(8, 15 + bob, 8, 9, shirt); rect(8, 15 + bob, 2, 9, shirtDark);
        rect(11 - swing / 2, 16 + bob, 3, 6, shirtDark); rect(11 - swing / 2, 22 + bob, 3, 1, skin);
        ell(12, 10 + bob, 5, 5, skin);
        ell(11, 8 + bob, 5, 4, hair); rect(7, 8 + bob, 3, 5, hair);
        px(15, 10 + bob, '2b2b33'); px(16, 12 + bob, 'd9a785');
        rect(9, 14 + bob, 8, 2, scarf); rect(7, 15 + bob, 2, 3, scarf);
      } else {
        const lift = [0, 2, 0, 0, 0][step] , lift2 = [0, 0, 0, 2, 0][step];
        rect(9, 23 + bob, 3, 6 - lift - bob, pants); rect(13, 23 + bob, 3, 6 - lift2 - bob, pants);
        rect(9, 29 - lift, 3, 1, shoes); rect(13, 29 - lift2, 3, 1, shoes);
        rect(7, 15 + bob, 10, 9, shirt); rect(7, 15 + bob, 1, 9, shirtDark); rect(16, 15 + bob, 1, 9, shirtDark);
        const armL = [0, 1, 0, -1, 0][step];
        rect(5, 16 + bob + armL, 2, 6, shirtDark); rect(17, 16 + bob - armL, 2, 6, shirtDark);
        px(5, 22 + bob + armL, skin); px(6, 22 + bob + armL, skin); px(17, 22 + bob - armL, skin); px(18, 22 + bob - armL, skin);
        ell(12, 10 + bob, 5, 5, skin);
        if (row === 0) {
          ell(12, 7 + bob, 5, 3, hair); rect(7, 7 + bob, 2, 4, hair); rect(15, 7 + bob, 2, 4, hair);
          px(10, 11 + bob, '2b2b33'); px(14, 11 + bob, '2b2b33'); px(9, 12 + bob, 'eaa38a'); px(15, 12 + bob, 'eaa38a');
          rect(8, 14 + bob, 8, 2, scarf); rect(13, 16 + bob, 2, 3, scarf);
        } else {
          ell(12, 9 + bob, 5, 5, hair);
          rect(8, 14 + bob, 8, 2, scarf); rect(10, 16 + bob, 2, 3, scarf);
          rect(9, 17 + bob, 6, 5, '4f6b54'); rect(9, 17 + bob, 6, 1, '6e8f6f');
        }
      }
    }
  }
  await sheet.save('walker');
}

// --- Layer 3: foreground -----------------------------------------------------------------------------------
// An autumn maple branch reaching in from the top-right corner, in front of the pine, and tall grass in the
// bottom-left corner that hides the walker's legs.
{
  const t = image(root, 96, 64);
  const branch = '4a3020';
  t.line(95, 4, 60, 18, branch); t.line(95, 5, 60, 19, branch); t.line(95, 6, 61, 20, branch);
  t.line(60, 18, 30, 40, branch); t.line(60, 19, 31, 41, branch);
  t.line(72, 14, 64, 44, branch); t.line(46, 29, 40, 52, branch); t.line(84, 9, 90, 34, branch);
  const leaf = (x, y, r, tone) => {
    const [dark, mid, light] = [['8e3422', 'c8542e', 'e9824a'], ['9c4a1e', 'd9702f', 'f2a24c'], ['a3651d', 'e5a03a', 'f7cd62']][tone];
    t.polygon([[x, y - r], [x + r * 0.35, y - r * 0.35], [x + r, y - r * 0.2], [x + r * 0.45, y + r * 0.25], [x + r * 0.6, y + r], [x, y + r * 0.55],
      [x - r * 0.6, y + r], [x - r * 0.45, y + r * 0.25], [x - r, y - r * 0.2], [x - r * 0.35, y - r * 0.35]], dark);
    t.polygon([[x, y - r + 1], [x + r * 0.3, y - r * 0.3], [x + r - 1.5, y - r * 0.15], [x + r * 0.35, y + r * 0.2], [x, y + r * 0.4],
      [x - r * 0.35, y + r * 0.2], [x - r + 1.5, y - r * 0.15], [x - r * 0.3, y - r * 0.3]], mid);
    t.point(Math.round(x - r * 0.3), Math.round(y - r * 0.3), light); t.point(Math.round(x - r * 0.3) + 1, Math.round(y - r * 0.3), light);
    t.line(Math.round(x), Math.round(y - r * 0.6), Math.round(x), Math.round(y + r * 0.5), dark);
  };
  const r = random(23);
  const spots = [[88, 30], [70, 44], [62, 8], [52, 32], [38, 50], [28, 38], [80, 18], [44, 18], [92, 44], [18, 46], [58, 54], [74, 30], [34, 28], [86, 54]];
  for (const [x, y] of spots) leaf(x + Math.round((r() - 0.5) * 4), y + Math.round((r() - 0.5) * 4), 6 + Math.floor(r() * 3), Math.floor(r() * 3));
  await t.save('leaves');
}
{
  const t = image(root, 80, 32);
  const r = random(11);
  for (let i = 0; i < 150; i++) {
    const x = Math.floor(r() * 80), reach = 1 - Math.abs(x - 34) / 58;
    const h = 8 + Math.floor(r() * 22 * reach);
    const lean = Math.round((r() - 0.5) * 8);
    const ink = ['2a5228', '386a31', '4a823d', '5a9446'][Math.floor(r() * 4)];
    t.line(x, 31, x + lean, Math.max(0, 31 - h), ink);
    if (r() < 0.3) t.point(x + lean, Math.max(0, 31 - h), '7fb45c');
  }
  await t.save('grass');
}
