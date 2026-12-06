#!/usr/bin/env node
// Art for the example site's "상호작용과 트리거" example: inside a farm barn seen from above. World 640 × 384, every
// picture shown at 2×. barn.png 320 × 192 (texture px): wooden floor, 8 px walls on all four sides, a dividing wall at
// x 200–208 from y 8 to 184 with an opening at y 72–120 (the gate stands there). Left room: hay at x 12–68, y 12–44 and
// stalls along the bottom at x 12–100, y 160–184. Right room: a workbench along the top at x 216–300, y 10–34, sacks
// at x 284–312, y 150–184 and a round rug centered at (264, 96).
// lever.png two 16 × 16 cells (0 down, 1 up). gate.png two 8 × 48 cells (0 shut, 1 swung open, thin).
// chest.png two 16 × 16 cells (0 shut, 1 open with a glow inside). sign.png 16 × 16 blank board.
// plate.png two 24 × 24 cells (0 raised, 1 pressed). key.png 8 × 8. lamp.png two 8 × 8 cells (0 red, 1 green).
// worker.png: the shared four-direction walker (courier).
// The background's origin is top left. The two-state sheets run left to right (lever and chest 32 × 16, gate 16 × 48,
// plate 48 × 24, lamp 16 × 8), and every prop is placed by its cell center; the signpost ends at (8, 15). worker.png
// 80 × 72 is 4 × 3 cells of 20 × 24 with the foot pivot at (10, 23).
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('interaction');
for (const old of ['door', 'floor', 'operator', 'switch', 'zone']) await rm(`${root}${old}.png`, {force: true});

const barn = image(root, 320, 192), next = random(12966), ink = '34333b';
const pick = colors => colors[Math.floor(next() * colors.length)];
barn.rect(0, 0, 320, 192, '766153');
// Staggered floorboards, with short grain lines interrupted at the end of each plank.
for (let y = 5; y < 192; y += 9) {
  for (let x = -Math.floor(next() * 48); x < 320;) {
    const w = 31 + Math.floor(next() * 45);
    barn.rect(x + 1, y + 1, w - 1, 8, pick(['aa8968', 'ae8d6c', 'a88769', 'b39170', 'ac8a69']));
    barn.rect(x + 2, y + 1, w - 3, 1, 'bc9d7b');
    for (let i = 0; i < 3; i++) {
      const xx = x + 3 + Math.floor(next() * (w - 15)), yy = y + 3 + Math.floor(next() * 5);
      barn.rect(xx, yy, 4 + Math.floor(next() * 8), 1, [122, 91, 71, 48]);
    }
    if (next() < 0.35) {
      const xx = x + Math.floor(w / 2);
      barn.line(xx - 4, y + 4, xx - 1, y + 3, '9b7b60'); barn.rect(xx, y + 4, 3, 1, '94755c');
      barn.line(xx + 3, y + 5, xx + 9, y + 4, '9e7e60');
    }
    x += w;
  }
}
function verticalBeam(x, y, h) {
  barn.rect(x + 7, y + 1, 3, h, [77, 64, 56, 75]);
  barn.rect(x, y, 8, h, ink); barn.rect(x + 1, y, 5, h, '87654f'); barn.rect(x + 1, y, 1, h, 'b38c65');
  for (let v = 2; v < h - 1; v += 24) {
    barn.rect(x, y + v, 8, 3, '586064'); barn.rect(x + 1, y + v, 6, 1, '8a8e84'); barn.point(x + 5, y + v + 1, '384149');
  }
}
function beam(y) {
  barn.rect(0, y, 320, 8, ink); barn.rect(0, y + 1, 320, 5, '896950');
  barn.rect(0, y + 1, 320, 1, 'bc946d'); barn.rect(0, y + 4, 320, 1, '755640');
  for (let x = 8; x < 320; x += 38) {
    barn.rect(x, y, 5, 8, '4c5559'); barn.rect(x, y + 1, 5, 1, '8f968a'); barn.point(x + 2, y + 4, 'b5ac94');
  }
}
beam(0); beam(184);
verticalBeam(0, 0, 192); verticalBeam(312, 0, 192);
verticalBeam(200, 8, 64); verticalBeam(200, 120, 64);
barn.rect(8, 8, 192, 2, [86, 66, 57, 91]);
// Bales show compacted ends and two bands of twine.
function bale(x, y, w, h) {
  barn.rect(x + 1, y + 2, w, h, '806b4c');
  barn.rect(x, y + 1, w, h - 1, 'b89551'); barn.rect(x + 2, y, w - 4, h - 2, 'd6b665');
  barn.rect(x + 2, y, w - 5, 1, 'ebd28a');
  for (let i = 0; i < w; i++) {
    const xx = x + 2 + Math.floor(next() * (w - 6)), yy = y + 2 + Math.floor(next() * (h - 3));
    barn.line(xx, yy, xx + 2, yy - 1, pick(['c9a95c', 'f0d285', 'ad904d']));
  }
  for (const f of [0.27, 0.71]) {
    const u = Math.floor(w * f);
    barn.rect(x + u, y, 2, h, 'a68550'); barn.rect(x + u, y + 1, 1, h - 2, 'e5ce93');
  }
}
bale(13, 13, 23, 14); bale(38, 12, 27, 15); bale(15, 28, 27, 13); bale(45, 29, 18, 13);
for (let x = 12; x < 100; x += 22) {
  barn.rect(x, 160, 22, 24, '715d4d'); barn.rect(x + 3, 165, 18, 16, 'a08863');
  for (let i = 0; i < 20; i++) {
    const u = x + 3 + Math.floor(next() * 13), v = 167 + Math.floor(next() * 13);
    barn.line(u, v, u + 3, v - 1, 'c2a774');
  }
  barn.rect(x, 160, 4, 24, '674c40'); barn.rect(x, 160, 2, 23, 'bc9067');
  barn.rect(x + 4, 162, 17, 3, '856246'); barn.rect(x + 4, 162, 17, 1, 'ba926a');
}
barn.rect(99, 160, 3, 24, '755641');
// Workbench: vice, hand saw, hammer, and a small bank of parts drawers.
barn.rect(218, 13, 83, 21, '705a4e'); barn.rect(218, 24, 4, 10, '5d5049'); barn.rect(293, 24, 4, 10, '5d5049');
barn.rect(216, 10, 84, 18, '594c44'); barn.rect(217, 11, 82, 14, 'b49069');
for (let y = 12; y < 24; y += 5) barn.rect(218, y, 80, 1, 'caab7e');
barn.rect(217, 25, 82, 2, '8c684d');
barn.rect(221, 15, 10, 10, '58666a'); barn.rect(220, 14, 12, 3, '859293');
barn.rect(222, 20, 11, 2, '90958b'); barn.rect(226, 22, 1, 5, '3e4b53');
barn.polygon([[239, 21], [255, 14], [255, 18], [242, 23]], 'b0b5a6'); barn.line(253, 17, 260, 14, '765843');
barn.line(261, 22, 268, 16, '785d46'); barn.line(266, 14, 270, 18, '626e70');
for (const x of [275, 286]) {
  barn.rect(x, 12, 10, 10, '876950'); barn.rect(x + 1, 13, 8, 3, 'a58463'); barn.rect(x + 4, 15, 3, 1, 'd0ba8c');
}
// Rug's pattern frames the pressure plate that will be laid over it.
for (const [r, c] of [[23, '816758'], [22, '9a6355'], [20, 'c48c69'], [19, '9c6657'], [16, 'b87b62']]) barn.ellipse(264, 96, r, r, c);
for (let i = 0; i < 20; i++) {
  const a = i * Math.PI / 10, x = 264 + Math.round(18 * Math.cos(a)), y = 96 + Math.round(18 * Math.sin(a));
  barn.rect(x, y, 2, 1, 'd8aa7a');
}
function sack(x, y, r) {
  barn.ellipse(x + 1, y + 2, r, r, '7e6a55'); barn.ellipse(x, y, r, r, 'bb9f75');
  barn.ellipse(x - 1, y - 1, r - 2, r - 2, 'cfb68a'); barn.rect(x - 3, y - r - 1, 6, 3, 'b59b73');
  barn.rect(x - 3, y - r + 1, 6, 2, '82694f'); barn.line(x - 2, y - r + 3, x - r + 2, y, 'b59a70');
  barn.line(x + 2, y - r + 3, x + 4, y + 1, 'b59a70');
}
sack(293, 162, 8); sack(304, 168, 7); sack(291, 176, 7);
await barn.save('barn');

const lever = image(root, 32, 16), gate = image(root, 16, 48), chest = image(root, 32, 16);
for (let i = 0; i < 2; i++) {
  const x = i * 16, v = i ? 3 : 13;
  lever.rect(x + 3, 2, 10, 12, ink); lever.rect(x + 4, 3, 8, 10, '728387');
  lever.rect(x + 5, 3, 6, 1, 'adbbb1'); lever.rect(x + 6, 5, 4, 6, '475259');
  lever.ellipse(x + 8, 8, 2, 2, 'd0ae81'); lever.line(x + 8, 8, x + 8, v, 'b6c7bd');
  lever.ellipse(x + 8, v, 3, 2, '624647'); lever.rect(x + 6, v - 1, 4, 2, i ? '96ba85' : 'd8846b');
  lever.point(x + 6, v - 1, 'dfc195');
  chest.rect(x + 1, 7, 14, 8, '493d39'); chest.rect(x + 2, 8, 12, 6, 'ae7950');
  chest.rect(x + 2, 12, 12, 1, '8b5e45');
  if (i) {
    chest.rect(x + 1, 2, 14, 5, '5c4940'); chest.rect(x + 2, 3, 12, 3, 'a27955');
    chest.rect(x + 2, 7, 12, 3, '695343'); chest.ellipse(x + 8, 8, 4, 1, 'deb77b');
    chest.rect(x + 7, 7, 2, 2, 'ffde94'); chest.point(x + 10, 5, 'efd496');
  } else {
    chest.rect(x + 1, 5, 14, 4, '7a5643'); chest.rect(x + 2, 4, 12, 3, 'b7855b');
    chest.rect(x + 3, 4, 10, 1, 'd2a472');
  }
  for (const u of [3, 11]) {
    chest.rect(x + u, 10, 2, 4, '687477'); chest.rect(x + u, i ? 3 : 5, 2, i ? 3 : 4, '87918b');
  }
  chest.rect(x + 7, 10, 2, 2, 'dfbd79');
}
gate.rect(0, 0, 8, 48, '51473e'); gate.rect(1, 1, 6, 46, 'a17a56');
for (let y = 2; y < 48; y += 7) {
  gate.rect(1, y, 6, 1, 'c69c6d'); gate.rect(1, y + 5, 6, 1, '70543f');
}
gate.line(1, 40, 6, 8, '826248');
for (const y of [4, 39]) {
  gate.rect(0, y, 8, 4, '536269'); gate.rect(1, y, 6, 1, '94a097'); gate.point(5, y + 2, 'b6ae8d');
}
gate.rect(8, 0, 8, 4, '6c5646'); gate.rect(9, 0, 6, 2, 'bb9167'); gate.rect(9, 3, 2, 2, '5a6364');
await lever.save('lever'); await gate.save('gate'); await chest.save('chest');
const sign = image(root, 16, 16);
sign.rect(7, 6, 3, 10, '685044'); sign.rect(7, 9, 1, 6, 'b68b60');
sign.polygon([[1, 2], [13, 2], [15, 5], [14, 9], [2, 10], [1, 8]], '705644');
sign.polygon([[2, 3], [12, 3], [14, 5], [13, 8], [2, 8]], 'cda673');
sign.rect(3, 3, 9, 1, 'e3bf8a'); sign.rect(3, 6, 7, 1, 'bd986a');
sign.point(3, 5, '967454'); sign.point(12, 6, '967454');
await sign.save('sign');
const plate = image(root, 48, 24);
for (let i = 0; i < 2; i++) {
  const x = i * 24, y = i ? 2 : 0;
  const shape = (size, top, color) => plate.polygon([[x + 5, top], [x + 19, top], [x + 22, top + 3],
    [x + 22, top + size - 3], [x + 19, top + size], [x + 5, top + size], [x + 2, top + size - 3], [x + 2, top + 3]], color);
  shape(18, 4, '424a50'); shape(17, 2 + y, i ? '74837f' : '9ba69d');
  plate.rect(x + 6, 3 + y, 12, 1, i ? '93a29b' : 'c6c8ae');
  plate.polygon([[x + 12, 5 + y], [x + 18, 10 + y], [x + 12, 15 + y], [x + 6, 10 + y]], '59696c');
  plate.polygon([[x + 12, 7 + y], [x + 16, 10 + y], [x + 12, 13 + y], [x + 8, 10 + y]], i ? '8bb39f' : 'c2a677');
  for (const u of [5, 18]) for (const v of [5, 15]) plate.point(x + u, v + y, '44565c');
}
await plate.save('plate');
const key = image(root, 8, 8), lamp = image(root, 16, 8);
// A brass key lying diagonally: ring bow at the top right, shaft down to the left, bit at its end.
const keyInk = {o: '5a4030', g: 'e2b85e', l: 'fbe59a', d: 'a97c3f'};
for (const [v, row] of ['....ooo.', '...olggo', '...og.go', '..oggldo', '.ogdooo.', 'ogdo....', 'odggo...', '.ooo....'].entries()) {
  for (let u = 0; u < 8; u++) if (keyInk[row[u]]) key.point(u, v, keyInk[row[u]]);
}
await key.save('key');
for (const x of [0, 8]) {
  lamp.ellipse(x + 4, 4, 3, 3, '43525b'); lamp.rect(x + 2, 1, 4, 1, '8d9690');
  lamp.ellipse(x + 4, 4, 2, 2, x ? '7cb594' : 'b15f5b'); lamp.rect(x + 3, 3, 2, 1, x ? 'c2df9e' : 'e99a78');
}
await lamp.save('lamp');
await drawWalker(root, 'worker', 'courier');
