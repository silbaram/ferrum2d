#!/usr/bin/env node
// Art for the example site's "무게중심" example: a toy maker's workshop seen from the side. World 640 × 384, every
// picture shown at 2×. workshop.png 320 × 192 background: wall, window and toy shelves above texel row 168, the floor
// boards below it; the example cuts the floor band out as the floor body. ramp.png 110 × 40 wooden test ramp, a right
// triangle with its tall side on the left (world 190–410 × 256–336). toy.png 30 × 52 roly-poly toy: a round belly of
// radius 13 centered at (15, 26), a head of radius 7.5 centered 18 above it; the rows below the belly stay empty so the
// picture turns about the belly's center. cart.png 26 × 34 handcart with chocked wheels, a crate and a sack.
// mark.png 16 × 8: two 8 × 8 cells, the center-of-mass symbol and the same symbol lit for the picked thing.
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('center-of-mass');
const next = random(4021), ink = '27313b';
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// --- Background -------------------------------------------------------------------------------------------------
const room = image(root, 320, 192);
for (let y = 0; y < 168; y++) for (let x = 0; x < 320; x++) {
  const light = Math.max(0, 1 - Math.hypot((x - 210) / 190, (y - 40) / 150));
  room.point(x, y, [...mix([92, 104, 96], [150, 158, 132], light), 255]);
}
// Wallpaper stripes and a wainscot rail.
for (let x = 4; x < 320; x += 12) room.rect(x, 0, 2, 120, [255, 246, 214, 18]);
for (let i = 0; i < 400; i++) room.point(Math.floor(next() * 320), Math.floor(next() * 120), [60, 66, 58, 26]);
room.rect(0, 120, 320, 48, '6f5a45');
room.rect(0, 120, 320, 3, 'a5845c');
room.rect(0, 123, 320, 1, '4f3f31');
for (let x = 0; x < 320; x += 40) {
  room.rect(x + 3, 127, 34, 37, '624f3d');
  room.rect(x + 3, 127, 34, 1, '86694c');
  room.rect(x + 3, 163, 34, 1, '4a3b2e');
}
// A window with morning light.
room.rect(216, 14, 70, 64, ink);
room.rect(218, 16, 66, 60, '9fc7d2');
for (let y = 16; y < 76; y++) room.rect(218, y, 66, 1, [...mix([170, 210, 220], [214, 230, 214], (y - 16) / 60), 255]);
for (let y = 58; y < 66; y++) for (let x = 218; x < 284; x++) if (Math.hypot((x - 262) / 30, (y - 66) / 8) <= 1) room.point(x, y, '9cb98c');
room.rect(218, 66, 66, 10, '8fae80');
room.rect(250, 16, 2, 60, '7a5a3e');
room.rect(218, 45, 66, 2, '7a5a3e');
room.rect(213, 76, 76, 4, 'a5845c');
room.rect(213, 79, 76, 1, '5a4634');
for (let y = 80; y < 120; y++) {
  const spread = Math.floor((y - 80) * 0.7);
  room.rect(222 - spread, y, 60 + spread, 1, [255, 240, 196, Math.round(26 * (120 - y) / 40)]);
}
// Toy shelves on the left wall.
const shelf = (x, y, w) => {
  room.rect(x, y, w, 3, ink);
  room.rect(x, y, w, 2, 'b58a5a');
  room.rect(x + 3, y + 3, 2, 5, '6b5038');
  room.rect(x + w - 5, y + 3, 2, 5, '6b5038');
};
shelf(14, 46, 92);
shelf(14, 86, 92);
// Wooden blocks, a ball, a top and a little horse on the shelves.
for (const [x, c, l] of [[20, 'c8573f', 'e07b60'], [29, '4f7fb0', '79a6cf'], [38, 'd9a441', 'efc66c']]) {
  room.rect(x, 37, 8, 9, ink);
  room.rect(x + 1, 38, 6, 7, c);
  room.rect(x + 1, 38, 6, 1, l);
}
room.rect(24, 28, 8, 9, ink);
room.rect(25, 29, 6, 7, '5f9b63');
room.rect(25, 29, 6, 1, '86c08a');
room.ellipse(62, 40, 5, 5, ink);
room.ellipse(62, 40, 4, 4, 'd2553f');
room.rect(58, 39, 9, 2, 'f0d9a0');
room.point(60, 37, 'f6b29e');
room.polygon([[80, 34], [92, 34], [86, 45]], ink);
room.polygon([[81, 35], [91, 35], [86, 43]], '8a5fa8');
room.rect(85, 30, 2, 5, '6b5038');
room.rect(81, 36, 10, 1, 'c9a3dd');
// The horse: body, head, legs and a rocker.
room.rect(28, 70, 18, 8, ink);
room.rect(29, 71, 16, 6, 'c9925a');
room.rect(42, 64, 8, 9, ink);
room.rect(43, 65, 6, 7, 'c9925a');
room.point(47, 67, ink);
room.rect(41, 64, 2, 7, '6b4a2e');
for (const x of [30, 41]) room.rect(x, 78, 2, 5, '8a5f3a');
room.line(26, 84, 34, 83, '8a5f3a'); room.line(34, 83, 44, 83, '8a5f3a'); room.line(44, 83, 50, 81, '8a5f3a');
// Stacked rings and a drum on the lower shelf.
for (const [w, c] of [[14, 'd2553f'], [12, 'd9a441'], [10, '5f9b63'], [8, '4f7fb0']]) {
  const y = 85 - (14 - w) * 1.5 - 3;
  room.rect(70 - w / 2, y, w, 3, ink);
  room.rect(71 - w / 2, y, w - 2, 2, c);
}
room.rect(69, 68, 2, 18, '6b5038');
room.rect(84, 72, 16, 14, ink);
room.rect(85, 73, 14, 12, 'c8573f');
room.rect(85, 73, 14, 2, 'f0d9a0');
room.rect(85, 83, 14, 2, 'f0d9a0');
room.line(85, 75, 98, 82, 'f0d9a0');
// A pegboard with tools between the shelves and the window.
room.rect(128, 30, 64, 52, ink);
room.rect(129, 31, 62, 50, '8a6f4f');
for (let y = 34; y < 80; y += 4) for (let x = 132; x < 190; x += 4) room.point(x, y, '5d4936');
room.line(138, 38, 138, 62, 'a3a698'); room.rect(136, 36, 5, 4, '929b94');
room.line(150, 36, 146, 60, 'bc9061'); room.polygon([[144, 36], [156, 34], [157, 38], [146, 40]], '9aa397');
room.rect(164, 40, 18, 3, 'a5865c'); for (let x = 166; x < 182; x += 3) room.rect(x, 43, 1, 6, '8d9997');
room.ellipse(176, 66, 7, 7, '6b7a76'); room.ellipse(176, 66, 4, 4, '8a6f4f');
// The floor: workbench boards.
room.rect(0, 168, 320, 24, '6b4f38');
room.rect(0, 168, 320, 2, 'c49a68');
room.rect(0, 170, 320, 3, '9a7250');
for (let y = 175; y < 192; y += 6) room.rect(0, y, 320, 1, '563f2e');
for (let i = 0; i < 70; i++) {
  const y = 171 + Math.floor(next() * 20);
  room.rect(Math.floor(next() * 320), y, 3 + Math.floor(next() * 9), 1, y % 2 ? '7b5b41' : '8a6649');
}
for (let x = 30; x < 320; x += 64) room.point(x, 177 + (x % 3) * 6, '3f2f23');
await room.save('workshop');

// --- The test ramp --------------------------------------------------------------------------------------------------
const ramp = image(root, 110, 40);
ramp.polygon([[0, 0], [110, 40], [0, 40]], ink);
ramp.polygon([[1, 2], [107, 40], [1, 40]], 'b58757');
for (let x = 2; x < 106; x++) {
  const top = Math.ceil(x * 40 / 110) + 2;
  ramp.point(x, top, 'd9ac74');
  if (top + 1 < 40) ramp.point(x, top + 1, 'c49565');
}
for (let y = 10; y < 40; y += 7) {
  const end = Math.floor(y * 110 / 40) - 4;
  ramp.rect(2, y, Math.max(0, end), 1, '93693f');
}
ramp.rect(1, 2, 2, 38, 'a07446');
for (const [x, y] of [[5, 34], [30, 34], [55, 34], [5, 20]]) ramp.point(x, y, '5a4030');
await ramp.save('ramp');

// --- The roly-poly toy --------------------------------------------------------------------------------------------
const toy = image(root, 30, 52);
const belly = (x, y) => Math.hypot(x + 0.5 - 15, y + 0.5 - 26);
const head = (x, y) => Math.hypot(x + 0.5 - 15, y + 0.5 - 8);
for (let y = 0; y < 40; y++) for (let x = 0; x < 30; x++) {
  const b = belly(x, y), h = head(x, y);
  if (b <= 13) {
    const shade = (x - 15) * 0.6 + (y - 26) * 0.4;
    toy.point(x, y, b > 12 ? ink : shade < -4 ? 'e66a4f' : shade > 4 ? 'a63a2e' : 'cf4f3c');
  } else if (h <= 7.5) toy.point(x, y, h > 6.6 ? ink : 'f3d7b6');
}
// Hair, face, cheeks and the belly's painted flower.
for (let y = 1; y < 6; y++) for (let x = 8; x < 23; x++) if (head(x, y) <= 6.6 && y < 4 + Math.abs(x - 15) * 0.25) toy.point(x, y, '2f2a2e');
toy.point(12, 8, ink); toy.point(18, 8, ink);
toy.rect(14, 11, 3, 1, 'a63a2e');
toy.point(11, 10, 'f19c8c'); toy.point(19, 10, 'f19c8c');
toy.rect(9, 14, 13, 2, ink);
toy.rect(10, 14, 11, 1, 'f0c75e');
for (const [x, y] of [[15, 24], [13, 26], [17, 26], [15, 28]]) toy.ellipse(x, y, 1, 1, 'f6e2a3');
toy.point(15, 26, 'f0a33a');
toy.rect(8, 33, 15, 1, 'e66a4f');
toy.point(10, 18, 'f4a08c'); toy.point(11, 17, 'f4a08c');
await toy.save('toy');

// --- The handcart -------------------------------------------------------------------------------------------------
const cart = image(root, 26, 34);
// Two chocked wheels, the axle, the bed, a crate and a sack of goods on top.
for (const cx of [5, 20]) {
  for (let y = 26; y < 34; y++) for (let x = cx - 4; x <= cx + 4; x++) {
    const r = Math.hypot(x - cx, y - 29.5);
    if (r > 4.2) continue;
    cart.point(x, y, r > 3.3 ? ink : r < 1.2 ? 'd8cfb4' : (x + y) % 3 === 0 ? '84878a' : '6c6f72');
  }
}
cart.polygon([[0, 34], [0, 31], [2, 31], [3, 34]], '9a6c40');
cart.polygon([[26, 34], [26, 31], [24, 31], [23, 34]], '9a6c40');
cart.rect(0, 22, 26, 5, ink);
cart.rect(1, 23, 24, 3, 'a87842');
cart.rect(1, 23, 24, 1, 'd0a066');
for (const x of [6, 13, 20]) cart.point(x, 25, '6e4c2c');
cart.rect(1, 9, 24, 13, ink);
cart.rect(2, 10, 22, 11, 'c99b5f');
cart.rect(2, 10, 22, 1, 'e3bd80');
cart.rect(2, 10, 2, 11, 'a87842'); cart.rect(22, 10, 2, 11, 'a87842');
cart.line(4, 19, 21, 11, '9c6f3d');
cart.line(4, 20, 21, 12, 'b9884f');
for (const [x, y] of [[3, 11], [22, 11], [3, 19], [22, 19]]) cart.point(x, y, '5a4030');
cart.polygon([[5, 9], [4, 4], [7, 1], [19, 1], [22, 4], [21, 9]], ink);
cart.polygon([[6, 8], [5, 4], [8, 2], [18, 2], [21, 4], [20, 8]], '8fae78');
cart.rect(7, 2, 11, 1, 'b7cf9c');
cart.rect(12, 0, 2, 3, 'd6c79a');
cart.line(6, 6, 20, 6, '6f8f5e');
cart.point(9, 4, 'b7cf9c'); cart.point(16, 5, 'b7cf9c');
await cart.save('cart');

// --- The center-of-mass mark --------------------------------------------------------------------------------------
const mark = image(root, 16, 8);
for (const [cell, light, dark] of [[0, 'f3efe2', '27313b'], [1, 'ffd27a', '27313b']]) {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const dx = x + 0.5 - 4, dy = y + 0.5 - 4, r = Math.hypot(dx, dy);
    if (r > 4) continue;
    const quarter = (dx < 0) === (dy < 0);
    mark.point(cell * 8 + x, y, r > 3.2 ? ink : quarter ? dark : light);
  }
}
await mark.save('mark');
