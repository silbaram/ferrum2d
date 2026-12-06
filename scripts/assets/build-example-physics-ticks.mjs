#!/usr/bin/env node
// Art for the example site's "물리 틱과 보간" example: an air hockey table in an arcade, seen from above.
// World 640 × 384, every picture shown at 2×. table.png 320 × 192: the playing surface is texels 32–288 × 28–164
// (world 64–576 × 56–328), framed by a chrome rail 6 texels wide just outside it. Everything outside the playing surface
// is the arcade: the example cuts the four border strips out of table.png as the table's walls. A tick board with twelve
// lamps sits in the top border at texels 124–196 × 6–18; the example lights its lamps over the picture.
// pucks.png three 16 × 16 cells: red, teal and amber pucks.
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('physics-ticks');
const next = random(4711);

const table = image(root, 320, 192);
// Arcade carpet: deep navy with neon confetti.
for (let y = 0; y < 192; y++) for (let x = 0; x < 320; x++) {
  const glow = Math.max(0, 1 - Math.hypot((x - 160) / 220, (y - 96) / 140));
  table.point(x, y, [22 + Math.round(14 * glow), 20 + Math.round(10 * glow), 46 + Math.round(22 * glow), 255]);
}
const NEON = ['ff4fa0', '4fe0ff', 'ffd84f', '8a6bff'];
for (let i = 0; i < 260; i++) {
  const x = Math.floor(next() * 320), y = Math.floor(next() * 192), color = NEON[i % 4];
  if (next() < 0.5) table.rect(x, y, 2, 1, color); else table.rect(x, y, 1, 2, color);
}

// Table body: a dark cabinet with a drop shadow, then the chrome rail.
table.rect(18, 18, 290, 162, [0, 0, 0, 90]);
table.rect(14, 14, 292, 164, '1d2a44');
table.rect(14, 14, 292, 2, '3a5078');
table.rect(14, 176, 292, 2, '0f1626');
table.rect(26, 22, 268, 148, 'a8b4c4');
table.rect(26, 22, 268, 1, 'eef4fa');
table.rect(26, 22, 1, 148, 'dfe7f0');
table.rect(293, 22, 1, 148, '6e7a8a');
table.rect(26, 169, 268, 1, '6e7a8a');
table.rect(29, 25, 262, 142, '5e6a7c');

// Playing surface: pale ice with an air-hole grid, the center line and circle, and both goal creases.
for (let y = 28; y < 164; y++) for (let x = 32; x < 288; x++) {
  const shade = Math.round(8 * Math.hypot((x - 160) / 160, (y - 96) / 90));
  table.point(x, y, [214 - shade, 234 - shade, 244 - shade, 255]);
}
for (let y = 32; y < 162; y += 6) for (let x = 36; x < 286; x += 6) table.point(x, y, '9fb8c8');
table.rect(159, 28, 2, 136, 'd24a5a');
for (let a = 0; a < 360; a += 2) {
  const r = a * Math.PI / 180;
  table.point(Math.round(160 + 26 * Math.cos(r)), Math.round(96 + 26 * Math.sin(r)), 'd24a5a');
  // Goal creases: the halves of two circles that lie on the surface.
  const crease = Math.round(22 * Math.cos(r)), y = Math.round(96 + 22 * Math.sin(r));
  if (crease >= 0) table.point(32 + crease, y, '3a7ad8');
  if (crease <= 0) table.point(287 + crease, y, '3a7ad8');
}
table.rect(32, 28, 1, 136, 'e8f2f8');
table.rect(287, 28, 1, 136, 'e8f2f8');
table.rect(98, 28, 1, 136, '7aa0e0');
table.rect(221, 28, 1, 136, '7aa0e0');
// Goal slots cut into the end rails.
for (const x of [26, 291]) {
  table.rect(x, 80, 3, 32, '0a0e18');
  table.rect(x, 80, 3, 1, '3a4658');
}

// Tick board: a black panel with twelve dark lamps the example lights in turn.
table.rect(122, 2, 76, 12, '0b0f1a');
table.rect(122, 2, 76, 1, '3a4a6a');
table.rect(122, 13, 76, 1, '06080e');
for (let i = 0; i < 12; i++) {
  table.rect(126 + i * 6, 6, 4, 4, '2a1a16');
  table.point(126 + i * 6, 6, '4a2e24');
}
await table.save('table');

// Pucks: a colored disc with a dark rim, a lit top ring and a small center cap.
const pucks = image(root, 48, 16);
const PUCKS = [
  {rim: '7a1e26', body: 'd8404c', ring: 'ff8a8a', cap: 'b02a36'},
  {rim: '145a58', body: '2fb4ac', ring: '8af0e6', cap: '1f8a84'},
  {rim: '8a5a10', body: 'eea22e', ring: 'ffe08a', cap: 'c47e18'},
];
for (const [index, puck] of PUCKS.entries()) {
  const cx = index * 16;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d > 7.9) continue;
    const lit = Math.hypot(x - 6, y - 6);
    pucks.point(cx + x, y, d > 6.6 ? puck.rim : d > 5.4 && lit < 7.2 ? puck.ring : d < 2.4 ? puck.cap : puck.body);
  }
  pucks.point(cx + 5, 5, 'ffffff');
}
await pucks.save('pucks');
