#!/usr/bin/env node
// Art for the example site's "대화와 퀘스트" example: two houses on a lane, the caretaker (keeper) and the neighbor.
// World 640 × 384, every picture shown at 2×. room.png, keeper.png and neighbor.png are drawn here and stay.
// portraits.png six 32 × 32 bust portraits (96 × 64): row 0 keeper, row 1 neighbor; columns 0 calm, 1 glad, 2 worried;
// transparent around, the bust cut off at the cell's bottom edge; matched to the figures' coat and hat colors.
// parcel.png 12 × 12: a parcel tied with string on the ground, foot at the bottom center (6, 11).
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('dialogue');
const room = image(root, 320, 192);
const rng = random(310);
for (let y = 0; y < 192; y++) {
  const t = y / 191;
  room.rect(0, y, 320, 1, [Math.round(104 + 122 * t), Math.round(139 + 59 * t), Math.round(161 - 34 * t), 255]);
}
room.ellipse(216, 25, 12, 12, 'f5dbab');
for (let x = 0; x < 320; x++) {
  const y = Math.round(62 + 9 * Math.cos(x / 45) + 5 * Math.sin(x / 16));
  room.rect(x, y, 1, 192 - y, '839a91');
}
room.rect(0, 94, 320, 98, '71876c');
room.polygon([[0, 128], [113, 115], [214, 118], [319, 103], [320, 154], [138, 141], [0, 168]], 'c1a484');
for (let i = 0; i < 500; i++) {
  const x = Math.floor(rng() * 319), y = 99 + Math.floor(rng() * 93);
  room.rect(x, y, 1 + Math.floor(rng() * 3), 1, [67, 78, 67, 47]);
}
for (const [x, roof, shade] of [[13, '9f6858', '704e50'], [227, '5b787c', '425b64']]) {
  room.rect(x + 9, 49, 63, 51, 'dabb91');
  room.rect(x + 53, 52, 19, 48, 'bf9c7d');
  room.rect(x + 53, 21, 7, 21, shade); room.rect(x + 51, 20, 11, 3, roof);
  room.polygon([[x, 54], [x + 22, 31], [x + 57, 31], [x + 79, 54]], shade);
  room.polygon([[x + 2, 51], [x + 21, 29], [x + 54, 29], [x + 37, 51]], roof);
  room.polygon([[x + 36, 51], [x + 55, 29], [x + 76, 51]], 'c4ac8d');
  for (const u of [16, 48]) {
    room.rect(x + u, 62, 12, 15, '54666a'); room.rect(x + u + 2, 64, 8, 11, 'edc487');
    room.line(x + u + 6, 64, x + u + 6, 74, '7b7569'); room.rect(x + u - 2, 77, 16, 2, shade);
  }
  room.rect(x + 32, 77, 11, 23, shade); room.rect(x + 33, 79, 8, 21, '8c765f');
  room.rect(x + 29, 98, 18, 3, 'c9b49b');
  for (let u = 1; u < 70; u += 8) { room.rect(x + u, 101, 3, 8, shade); }
  room.rect(x + 1, 103, 70, 2, roof);
}
await room.save('room');

for (const [id, coat, fold, cap] of [['keeper', 'a7c496', '526e62', '526e62'], ['neighbor', 'd58168', '87555d', '9e6471']]) {
  const figure = image(root, 24, 36);
  figure.ellipse(12, 33, 10, 2, [48, 52, 52, 115]);
  figure.rect(7, 27, 4, 7, '354550'); figure.rect(14, 27, 4, 7, '354550');
  figure.polygon([[7, 17], [16, 17], [20, 27], [18, 29], [5, 29]], fold);
  figure.polygon([[8, 17], [15, 17], [17, 26], [7, 26]], coat);
  figure.rect(7, 8, 11, 11, '9a755e'); figure.rect(9, 9, 9, 8, 'e6bf90');
  figure.point(11, 12, '424852'); figure.point(16, 12, '424852');
  if (id === 'keeper') {
    figure.polygon([[4, 10], [7, 7], [9, 3], [16, 3], [18, 7], [21, 9]], cap);
    figure.rect(8, 6, 9, 2, 'b59668');
    figure.line(8, 19, 15, 25, '76574d'); figure.rect(13, 23, 7, 5, 'b1855c');
  } else {
    figure.ellipse(11, 6, 6, 4, cap); figure.rect(5, 8, 13, 2, cap);
    figure.rect(8, 16, 8, 3, 'eeb777'); figure.rect(14, 18, 3, 5, 'eeb777');
    figure.rect(6, 21, 3, 6, coat);
  }
  await figure.save(id);
}

// Placeholder art: replaced by the drawn portraits and parcel (docs/planning/codex-art/14-dialogue.md).
await placeholder(root, 'portraits', {width: 32, height: 32, columns: 3, rows: 2, shape: 'disc',
  color: ['a7c496', 'c4dcb0', '8aa47a', 'd58168', 'eaa088', 'b06650'], paint(sheet) {
    for (let row = 0; row < 2; row++) for (let column = 0; column < 3; column++) {
      const x = column * 32, y = row * 32;
      sheet.rect(x + 10, y + 8, 12, 12, 'e6bf90');
      sheet.point(x + 13, y + 13, '424852'); sheet.point(x + 18, y + 13, '424852');
      if (column === 1) sheet.rect(x + 13, y + 17, 6, 1, '8a4a3a');
      else if (column === 2) { sheet.rect(x + 14, y + 17, 4, 1, '8a4a3a'); sheet.rect(x + 12, y + 10, 3, 1, '6a4a3a'); sheet.rect(x + 17, y + 10, 3, 1, '6a4a3a'); }
      else sheet.rect(x + 14, y + 17, 4, 1, '8a4a3a');
      sheet.rect(x + 8, y + 4, 16, 4, row ? '9e6471' : '526e62');
    }
  }});
await placeholder(root, 'parcel', {width: 12, height: 12, color: 'b08a5a', anchor: [6, 11], paint(parcel) {
  parcel.rect(5, 1, 2, 10, '5a3a20'); parcel.rect(1, 5, 10, 2, '5a3a20');
}});
