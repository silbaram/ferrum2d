#!/usr/bin/env node
// Art for the example site's "바람과 부력" example: a small harbor basin seen in cross-section. World 640 × 384,
// every picture shown at 2×. harbor.png 320 × 192 background: sky and a harbor town above texel row 84, a far quay
// wall down to the water line at row 104, the underwater view to row 176 and the basin bed below. The stone quays
// fill columns 0–35 and 284–319 from row 84 down; the example cuts those bands out as the quay bodies.
// water.png 248 × 72 translucent water drawn in front of the floating things (world x 72–568, y 208–352).
// barrel.png 18 × 12, crate.png 17 × 13, log.png 48 × 10, ice.png 15 × 13, stone.png 13 × 13: the five things,
// centered on their bodies. fan.png 192 × 32: eight 24 × 32 cells, four blade positions of the fan blowing right and
// the same four mirrored for the fan blowing left; the fan's foot is at the bottom center of a cell.
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('buoyancy');
const next = random(7340), ink = '27313b';
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// --- Background -------------------------------------------------------------------------------------------------
const bay = image(root, 320, 192);
const skyTop = [104, 158, 186], skyLow = [226, 216, 184];
for (let y = 0; y < 104; y++) {
  const c = mix(skyTop, skyLow, Math.min(1, y / 84));
  bay.rect(0, y, 320, 1, [...c, 255]);
}
// Soft clouds made of overlapping lumps.
for (const [cx, cy, w] of [[58, 18, 30], [176, 11, 24], [262, 26, 34]]) {
  for (let i = 0; i < 7; i++) {
    const x = cx + Math.round((i - 3) * w / 7), r = 3 + Math.round(4 * Math.sin((i + 0.5) / 7 * Math.PI));
    bay.ellipse(x, cy - Math.floor(r / 2), r + 2, r, [246, 240, 222, 200]);
  }
  bay.rect(cx - w / 2 - 2, cy, w + 4, 2, [214, 210, 196, 160]);
}
// Distant hills and the harbor town on the far quay.
for (let x = 0; x < 320; x++) {
  const h = 62 + Math.round(5 * Math.sin(x / 23) + 3 * Math.sin(x / 9 + 1));
  bay.rect(x, h, 1, 84 - h, [128, 150, 140, 255]);
  bay.point(x, h, [150, 170, 154, 255]);
}
const houses = [[44, 16, 18, 'b46a4f'], [62, 12, 13, 'c8b59a'], [76, 20, 22, '8d6e5a'], [120, 14, 16, 'a35c48'],
  [136, 18, 12, 'd1c3a4'], [156, 12, 18, '7d8b8f'], [206, 22, 20, '9a7058'], [230, 14, 14, 'c9b79c'], [246, 12, 17, 'aa5f4a']];
for (const [x, w, h, roof] of houses) {
  const top = 80 - h;
  bay.rect(x, top, w, h, ink);
  bay.rect(x + 1, top + 1, w - 2, h - 1, 'd9ccb0');
  bay.rect(x + 1, top + 1, 2, h - 1, 'c3b597');
  bay.polygon([[x - 2, top + 1], [x + w / 2, top - 7], [x + w + 2, top + 1]], ink);
  bay.polygon([[x - 1, top + 1], [x + w / 2, top - 6], [x + w + 1, top + 1]], roof);
  for (let wx = x + 3; wx < x + w - 3; wx += 5) for (let wy = top + 4; wy < 77; wy += 6) {
    bay.rect(wx, wy, 2, 3, '4f5b66');
    bay.point(wx, wy, '8fa3ad');
  }
}
// A harbor crane and a lighthouse.
bay.rect(176, 40, 3, 40, ink);
bay.rect(177, 41, 1, 38, 'b17a45');
bay.line(170, 42, 200, 36, ink);
bay.line(170, 43, 200, 37, 'c68b4d');
bay.line(196, 38, 196, 54, '4b4f52');
bay.rect(194, 54, 5, 4, '6c5f4e');
bay.rect(290, 34, 9, 46, ink);
for (let y = 35; y < 80; y++) bay.rect(291, y, 7, 1, Math.floor((y - 35) / 7) % 2 ? 'efe7d6' : 'c2543f');
bay.rect(289, 28, 11, 6, ink);
bay.rect(290, 29, 9, 4, 'f6d37a');
bay.polygon([[288, 28], [294, 22], [301, 28]], '7a3b35');
// Far quay wall that meets the water line.
bay.rect(0, 80, 320, 24, '6e665c');
bay.rect(0, 80, 320, 2, 'a89c86');
for (let y = 82, row = 0; y < 104; y += 6, row++) {
  bay.rect(0, y + 5, 320, 1, '585148');
  for (let x = row % 2 * 9; x < 320; x += 18) bay.rect(x, y, 1, 6, '585148');
}
for (let i = 0; i < 120; i++) bay.point(Math.floor(next() * 320), 82 + Math.floor(next() * 22), [148, 140, 122, 120]);
// Iron mooring rings hanging from small plates.
for (const x of [98, 168, 238]) {
  bay.rect(x - 2, 86, 5, 3, '4a4740');
  bay.point(x, 87, '8c877a');
  for (let y = 88; y <= 96; y++) for (let dx = -4; dx <= 4; dx++) {
    const r = Math.hypot(dx, y - 92.5);
    if (r > 2.6 && r < 3.9) bay.point(x + dx, y, dx + (y - 92.5) < -1 ? '8a8378' : '35332f');
  }
}
// Underwater: darker with depth, light shafts from the surface, weeds and stones on the bed.
const shallow = [74, 140, 156], deep = [28, 64, 84];
for (let y = 104; y < 176; y++) bay.rect(0, y, 320, 1, [...mix(shallow, deep, (y - 104) / 72), 255]);
for (const x of [70, 128, 186, 244]) {
  for (let y = 105; y < 170; y++) {
    const w = 3 + Math.floor((y - 104) / 9), shift = Math.floor((y - 104) * 0.35);
    bay.rect(x + shift, y, w, 1, [196, 232, 226, Math.round(26 * (1 - (y - 104) / 66))]);
  }
}
bay.rect(0, 104, 320, 1, [208, 238, 232, 255]);
for (let x = 0; x < 320; x += 7) bay.rect(x + (x % 3), 106, 3, 1, [176, 220, 216, 150]);
// The basin bed: sand, pebbles and weed.
bay.rect(0, 176, 320, 16, '8a7656');
bay.rect(0, 176, 320, 1, 'b7a079');
for (let i = 0; i < 160; i++) bay.point(Math.floor(next() * 320), 177 + Math.floor(next() * 15), next() < 0.5 ? '9e8963' : '6f5f47');
for (let i = 0; i < 18; i++) {
  const x = 40 + Math.floor(next() * 240), w = 3 + Math.floor(next() * 4);
  bay.ellipse(x, 177, w, 2, '6d6c66');
  bay.rect(x - w + 1, 176, w, 1, '9a9992');
}
for (const [x, h] of [[52, 18], [58, 12], [104, 22], [150, 14], [214, 20], [221, 13], [266, 17]]) {
  for (let y = 0; y < h; y++) {
    const sway = Math.round(1.5 * Math.sin(y / 3 + x));
    bay.point(x + sway, 175 - y, y % 3 ? '3f7a4c' : '5d9a5c');
    if (y % 4 === 1) bay.point(x + sway + 1, 175 - y, '4f8b57');
  }
}
// A few bubbles.
for (const [x, y] of [[96, 150], [98, 141], [232, 160], [231, 152], [233, 145]]) {
  bay.point(x, y, [214, 240, 236, 200]);
  bay.point(x + 1, y - 1, [240, 255, 250, 160]);
}
// Stone quays on both sides, cut away to show their blocks, with planks and a bollard on top.
for (const x0 of [0, 284]) {
  bay.rect(x0, 84, 36, 92, '7f7566');
  for (let y = 88, row = 0; y < 176; y += 8, row++) {
    bay.rect(x0, y + 7, 36, 1, '5c5448');
    for (let x = x0 + (row % 2) * 6; x < x0 + 36; x += 12) bay.rect(x, y, 1, 8, '5c5448');
    for (let x = x0 + (row % 2) * 6 + 1; x < x0 + 36; x += 12) bay.rect(x, y, Math.min(11, x0 + 36 - x), 1, '978c78');
  }
  for (let i = 0; i < 60; i++) bay.point(x0 + Math.floor(next() * 36), 88 + Math.floor(next() * 86), [168, 158, 138, 130]);
  // Green slime and darker wet stone below the water line.
  bay.rect(x0, 104, 36, 72, [30, 72, 88, 110]);
  for (let x = x0; x < x0 + 36; x++) bay.rect(x, 104, 1, 1 + (x * 7 % 3), [70, 120, 74, 220]);
  bay.rect(x0, 84, 36, 4, ink);
  bay.rect(x0, 84, 36, 3, 'a17a4f');
  bay.rect(x0, 84, 36, 1, 'c79c66');
  for (let x = x0 + 5; x < x0 + 36; x += 9) bay.point(x, 85, '6e5038');
}
for (const x0 of [0, 284]) bay.rect(x0 === 0 ? 35 : 284, 84, 1, 92, ink);
// Mooring bollards near the outer edges, clear of the fans.
for (const x of [6, 312]) {
  bay.rect(x - 2, 77, 5, 7, ink);
  bay.rect(x - 1, 78, 3, 6, '4d5157');
  bay.rect(x - 3, 77, 7, 2, ink);
  bay.rect(x - 2, 77, 5, 1, '6f757b');
}
await bay.save('harbor');

// --- Water in front of the things ---------------------------------------------------------------------------------
const water = image(root, 248, 72);
for (let y = 0; y < 72; y++) {
  const t = y / 71;
  water.rect(0, y, 248, 1, [...mix([86, 162, 176], [34, 84, 104], t), Math.round(78 + 70 * t)]);
}
water.rect(0, 0, 248, 1, [220, 246, 240, 235]);
for (let x = 0; x < 248; x += 11) water.rect(x + (x % 4), 1, 4, 1, [190, 232, 228, 160]);
for (let i = 0; i < 26; i++) {
  const y = 3 + Math.floor(next() * 22), x = Math.floor(next() * 240);
  water.rect(x, y, 3 + Math.floor(next() * 6), 1, [170, 220, 220, 46]);
}
await water.save('water');

// --- The five things ----------------------------------------------------------------------------------------------
const barrel = image(root, 18, 12);
barrel.polygon([[1, 2], [4, 0], [14, 0], [17, 2], [18, 6], [17, 10], [14, 12], [4, 12], [1, 10], [0, 6]], ink);
barrel.polygon([[2, 2], [4, 1], [14, 1], [16, 2], [17, 6], [16, 10], [14, 11], [4, 11], [2, 10], [1, 6]], 'a8703f');
for (const [y, c] of [[2, 'c99159'], [3, 'b98049'], [5, '96613a'], [8, '8b5733'], [10, '7a4a2d']]) barrel.rect(3, y, 12, 1, c);
barrel.rect(3, 1, 12, 1, 'dcaa6c');
for (const x of [4, 13]) {
  barrel.rect(x, 1, 2, 10, '4f545a');
  barrel.rect(x, 1, 1, 10, '8b939a');
}
barrel.rect(0, 5, 1, 2, '6b4a32');
barrel.point(17, 6, 'd7b07a');
await barrel.save('barrel');

const crate = image(root, 17, 13);
crate.rect(0, 0, 17, 13, ink);
crate.rect(1, 1, 15, 11, 'c79a5e');
crate.rect(1, 1, 15, 2, 'a87842');
crate.rect(1, 10, 15, 2, 'a87842');
crate.rect(1, 1, 2, 11, 'a87842');
crate.rect(14, 1, 2, 11, 'a87842');
crate.rect(1, 1, 15, 1, 'e0b878');
crate.line(3, 9, 13, 3, '8e6334');
crate.line(3, 10, 13, 4, 'b5864d');
crate.rect(4, 6, 2, 1, 'd9b27a');
crate.rect(10, 7, 3, 1, 'd9b27a');
for (const [x, y] of [[2, 2], [14, 2], [2, 10], [14, 10]]) crate.point(x, y, '544232');
await crate.save('crate');

const log = image(root, 48, 10);
log.polygon([[1, 1], [44, 0], [47, 2], [48, 5], [47, 8], [44, 10], [1, 9], [0, 5]], ink);
log.polygon([[1, 2], [44, 1], [46, 2], [47, 5], [46, 8], [44, 9], [1, 8], [1, 5]], '7c5434');
for (let x = 2; x < 43; x++) {
  log.point(x, 2, x % 5 ? '97683f' : '6b452a');
  log.point(x, 7, x % 4 ? '64422a' : '533722');
}
for (const [x, w, y] of [[5, 7, 4], [15, 9, 5], [28, 6, 4], [36, 5, 6], [9, 4, 6], [22, 5, 3]]) log.rect(x, y, w, 1, y % 2 ? '5f3f27' : '8e6039');
log.ellipse(44, 5, 3, 4, 'd8b27a');
log.ellipse(44, 5, 2, 2, 'c29a63');
log.point(44, 5, '9c7647');
log.rect(14, 0, 3, 2, '4f7d3f');
log.point(15, 0, '6fa058');
await log.save('log');

const ice = image(root, 15, 13);
ice.polygon([[1, 0], [13, 0], [15, 2], [15, 12], [14, 13], [1, 13], [0, 11], [0, 1]], '3e6d85');
ice.polygon([[1, 1], [13, 1], [14, 2], [14, 11], [13, 12], [1, 12], [1, 11], [1, 1]], 'b7e6ef');
ice.rect(1, 1, 13, 2, 'e6fbfc');
ice.rect(1, 9, 13, 3, '96cfdf');
ice.rect(12, 1, 2, 11, '9fd6e3');
ice.line(4, 4, 8, 8, '7cb7cc');
ice.line(8, 8, 7, 11, '7cb7cc');
ice.point(3, 3, 'ffffff');
ice.point(4, 2, 'ffffff');
await ice.save('ice');

const stone = image(root, 13, 13);
for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
  const dx = x - 6, dy = y - 6, r = Math.hypot(dx, dy);
  if (r > 6.4) continue;
  const light = -(dx + dy) / 9;
  stone.point(x, y, r > 5.5 ? ink : light > 0.45 ? 'b9b5aa' : light > 0 ? '8f8b80' : light > -0.45 ? '716d64' : '59564f');
}
for (const [x, y] of [[4, 7], [8, 4], [7, 9]]) stone.point(x, y, '5e5a52');
stone.point(3, 3, 'd8d3c4');
stone.rect(6, 10, 3, 1, '6b8a4e');
await stone.save('stone');

// --- The fan: four blade positions, then the same mirrored ----------------------------------------------------------
const fan = image(root, 192, 32);
function drawFan(cell, step, mirror) {
  const ox = cell * 24;
  const put = (x, y, c) => fan.point(ox + (mirror ? 23 - x : x), y, c);
  const fill = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, c); };
  // Stand: a wooden post on a cross foot.
  fill(4, 30, 16, 2, ink);
  fill(5, 30, 14, 1, '8a6440');
  fill(10, 17, 4, 13, ink);
  fill(11, 17, 2, 13, 'a37548');
  fill(11, 17, 1, 13, 'c4935f');
  // The fan head in three-quarter view: a ring facing right, with the motor housing behind it.
  const cx = 12, cy = 10;
  for (let y = 0; y < 21; y++) for (let x = 0; x < 24; x++) {
    const ex = (x - cx) / 6.5, ey = (y - cy) / 10;
    const r = Math.hypot(ex, ey);
    if (r <= 1.06 && r > 0.86) put(x, y, r > 0.98 ? ink : x > cx ? '9aa4a6' : 'c9d0cc');
  }
  fill(2, 7, 4, 7, ink);
  fill(3, 8, 3, 5, '5f6d73');
  fill(3, 8, 3, 1, '8b9aa0');
  // Blades: three, turning by a quarter of their spacing each cell, squeezed by the view.
  for (let b = 0; b < 3; b++) {
    const angle = step * Math.PI / 6 + b * 2 * Math.PI / 3;
    for (let t = 0.15; t < 0.92; t += 0.04) {
      for (let s = -0.22; s <= 0.22; s += 0.05) {
        const a = angle + s * (1 - t * 0.4);
        const x = Math.round(cx + Math.cos(a) * t * 5.6), y = Math.round(cy + Math.sin(a) * t * 8.6);
        put(x, y, s > 0.1 ? 'e9c27a' : s < -0.1 ? 'a8772f' : 'd6a656');
      }
    }
  }
  fill(11, 9, 3, 3, ink);
  put(12, 10, 'e6d3a8');
  // Cage wires across the ring.
  for (let y = 2; y < 19; y += 4) for (let x = 7; x < 18; x++) {
    const ex = (x - cx) / 6.5, ey = (y - cy) / 10;
    if (Math.hypot(ex, ey) < 0.86 && x % 2 === 0) put(x, y, [214, 222, 220, 150]);
  }
}
for (let step = 0; step < 4; step++) {
  drawFan(step, step, false);
  drawFan(4 + step, step, true);
}
await fan.save('fan');
