#!/usr/bin/env node
// Art for the example site's "쌓기와 접촉" example: a freight weighing room seen from the side.
// World 640 × 384, every picture shown at 2×. room.png 320 × 192 background: the floor's top is texel row 172 (world
// 344), and the outer 8 texel columns on each side are brick pillars. The platform scale's checker plate spans texels
// x 68–164, rows 160–166 (world 136–328, 320–332); the example cuts it, the floor and the two pillars out of room.png as
// the fixed bodies. The housing under the plate is only drawn. The dial on its post is centered at texel (32, 100)
// (world 64, 200) with radius 20; its scale runs from 0 at the lower left, clockwise through 240°, to 60 at the lower right,
// and the example draws the needle. crates.png two 16 × 16 cells: 0 a wooden crate marked 5, 1 a steel crate marked 15,
// the mass of each.
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('stacking');
const next = random(4127), ink = '23292e';

/** 3 × 5 pixel digits. */
const DIGITS = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'],
};
const digits = (picture, text, x, y, color) => {
  for (const [n, char] of [...text].entries()) {
    DIGITS[char].forEach((row, j) => [...row].forEach((bit, i) => { if (bit === '1') picture.point(x + n * 4 + i, y + j, color); }));
  }
};

const room = image(root, 320, 192);
// Painted plaster above a tiled dado, lit from the window on the right.
for (let y = 0; y < 172; y++) for (let x = 0; x < 320; x++) {
  const light = Math.max(0, 1 - Math.hypot((x - 250) / 230, (y - 50) / 170));
  if (y < 118) room.point(x, y, [150 + Math.round(36 * light), 158 + Math.round(30 * light), 142 + Math.round(20 * light), 255]);
  else room.point(x, y, [86 + Math.round(26 * light), 112 + Math.round(22 * light), 108 + Math.round(18 * light), 255]);
}
for (let i = 0; i < 700; i++) room.rect(Math.floor(next() * 320), Math.floor(next() * 116), 1 + Math.floor(next() * 2), 1, [120, 124, 108, 40]);
for (let y = 122; y < 172; y += 10) room.rect(0, y, 320, 1, [52, 72, 70, 150]);
for (let y = 122, row = 0; y < 172; y += 10, row++) for (let x = row % 2 * 7; x < 320; x += 14) room.rect(x, y, 1, 10, [52, 72, 70, 120]);
room.rect(0, 116, 320, 3, '5a4a3a');
room.rect(0, 116, 320, 1, '8c7558');

// Wooden plank floor.
for (let y = 172; y < 192; y++) for (let x = 0; x < 320; x++) {
  const plank = Math.floor((x + (Math.floor((y - 172) / 5) % 2) * 23) / 46);
  room.point(x, y, [116 - (plank % 3) * 7, 84 - (plank % 3) * 5, 56 - (plank % 3) * 4, 255]);
}
for (let y = 177; y < 192; y += 5) room.rect(0, y, 320, 1, '5a3e28');
for (let y = 172, row = 0; y < 192; y += 5, row++) for (let x = (row % 2) * 23; x < 320; x += 46) room.rect(x, y, 1, 5, '5a3e28');
room.rect(0, 172, 320, 1, 'c09a6a');
room.rect(0, 173, 320, 1, '7a5a3c');

// A tall window on the right with the yard outside.
room.rect(226, 18, 64, 82, '4a3a2c');
for (let y = 21; y < 97; y++) for (let x = 229; x < 287; x++) room.point(x, y, [150 + Math.round((97 - y) * 0.9), 196 + Math.round((97 - y) * 0.4), 222, 255]);
room.polygon([[229, 80], [244, 70], [258, 76], [274, 66], [287, 74], [287, 97], [229, 97]], '7fa36c');
room.polygon([[229, 88], [250, 82], [287, 86], [287, 97], [229, 97]], '5f8a52');
room.rect(256, 21, 3, 76, '4a3a2c');
room.rect(229, 57, 58, 3, '4a3a2c');
room.rect(224, 98, 68, 4, '6b5440');
room.rect(224, 98, 68, 1, '9c8060');
for (let y = 22; y < 56; y += 6) room.rect(230, y, 2, 3, [255, 255, 255, 90]);

// A pallet of sacks against the wall in the back.
room.rect(184, 160, 34, 4, '8a6a44');
room.rect(184, 164, 34, 1, '5a4630');
for (const x of [185, 199, 213]) room.rect(x, 165, 4, 7, '6e5434');
for (const [x, y] of [[184, 148], [200, 148], [192, 137]]) {
  room.ellipse(x + 8, y + 6, 8, 6, 'b8a47a');
  room.rect(x + 2, y + 5, 12, 1, '9c8a62');
  room.point(x + 8, y + 1, '9c8a62');
}

// Brick pillars at both ends.
for (const left of [0, 312]) {
  for (let y = 0; y < 172; y++) for (let x = left; x < left + 8; x++) room.point(x, y, (y % 6 === 5 || (x - left + (Math.floor(y / 6) % 2) * 4) % 8 === 0) ? '5a3a30' : '9a5a44');
  room.rect(left === 0 ? 7 : 312, 0, 1, 172, [0, 0, 0, 60]);
}

// The platform scale: a riveted housing on the floor and the checker plate on top (the plate is a body).
room.rect(72, 166, 92, 6, '3e4852');
room.rect(72, 166, 92, 1, '6e7a84');
for (const x of [76, 116, 156]) { room.point(x, 168, 'b2bcc2'); room.point(x + 2, 168, 'b2bcc2'); }
room.rect(76, 170, 84, 2, '2b3238');
room.rect(68, 160, 96, 6, '7d8a93');
room.rect(68, 160, 96, 1, 'c4cdd2');
room.rect(68, 165, 96, 1, '4c565e');
for (let x = 70; x < 162; x += 4) for (let y = 161; y < 165; y += 2) room.point(x + ((y - 161) / 2 % 2) * 2, y, '9aa7af');
// The conduit from the housing to the dial's post.
room.rect(34, 167, 38, 2, '3e4852');
room.rect(34, 167, 38, 1, '6e7a84');

// The dial on its post: a white face with ticks every 5 over 240°, longer every 10, and red ticks from 50.
room.rect(30, 118, 5, 54, '3e4852');
room.rect(31, 118, 1, 54, '7a8690');
room.rect(26, 168, 13, 4, '2b3238');
room.ellipse(32, 100, 22, 22, '2b3238');
room.ellipse(32, 100, 21, 21, '8a949c');
room.ellipse(32, 100, 19, 19, 'f2eee2');
for (let value = 0; value <= 60; value += 5) {
  const angle = (-120 + value * 4) * Math.PI / 180, inner = value % 10 === 0 ? 13 : 15;
  const at = r => [Math.round(32 + r * Math.sin(angle)), Math.round(100 - r * Math.cos(angle))];
  room.line(...at(inner), ...at(18), value >= 50 ? 'c4443a' : ink);
}
digits(room, '0', 24, 102, ink);
digits(room, '60', 35, 102, ink);
room.ellipse(32, 100, 2, 2, ink);

await room.save('room');

// Crates: a nailed wooden crate (5) and a riveted steel case (15).
const crates = image(root, 32, 16);
crates.rect(1, 1, 14, 14, 'c08850');
for (const y of [5, 10]) crates.rect(1, y, 14, 1, '8a5a32');
crates.line(2, 13, 13, 2, '8a5a32');
crates.rect(1, 1, 14, 1, 'e0aa6c');
crates.rect(9, 8, 6, 7, 'd09a62');
digits(crates, '5', 10, 9, '4a2e18');
crates.rect(0, 0, 16, 1, '4a2e18'); crates.rect(0, 15, 16, 1, '4a2e18');
crates.rect(0, 0, 1, 16, '4a2e18'); crates.rect(15, 0, 1, 16, '4a2e18');
for (const [x, y] of [[2, 2], [13, 2], [2, 13]]) crates.point(x, y, '4a2e18');

crates.rect(16, 0, 16, 16, '2c343b');
crates.rect(17, 1, 14, 14, '7c8b96');
crates.rect(17, 1, 14, 1, 'b8c4cb');
crates.rect(17, 14, 14, 1, '55626b');
for (const [x, y] of [[18, 2], [29, 2], [18, 13], [29, 13]]) crates.point(x, y, 'd8e0e4');
for (let x = 18; x < 30; x += 3) crates.polygon([[x, 3], [x + 2, 3], [x + 1, 5], [x - 1, 5]], 'e0b440');
crates.rect(21, 8, 9, 7, '9aa8b2');
digits(crates, '15', 22, 9, '2c343b');
await crates.save('crates');
