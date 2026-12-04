import {exampleFolder, image, random} from './site-art-kit.mjs';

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
