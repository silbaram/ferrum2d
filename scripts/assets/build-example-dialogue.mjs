#!/usr/bin/env node
// Art for the example site's "대화와 퀘스트" example: two houses on a lane, the caretaker (keeper) and the neighbor.
// World 640 × 384, scene pictures shown at 2×. room.png, keeper.png and neighbor.png are drawn here and stay.
// portraits.png six 32 × 32 bust portraits (96 × 64): row 0 keeper, row 1 neighbor; columns 0 calm, 1 glad, 2 worried;
// transparent around, the bust cut off at the cell's bottom edge; matched to the figures' coat and hat colors.
// parcel.png 12 × 12: a parcel tied with string on the ground, foot at the bottom center (6, 11).
// room.png is 320 × 192 (top-left origin); keeper.png and neighbor.png are 24 × 36 figures placed by their centers.
// The page shows one portrait cell at a time in an 80 × 80 frame (52 × 52 on narrow screens).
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

const portraits = image(root, 96, 64);
for (let row = 0; row < 2; row++) for (let mood = 0; mood < 3; mood++) {
  const spring = mood === 1 ? -1 : 0;
  const x = mood * 32, y = row * 32;
  const poly = (points, color) => portraits.polygon(points.map(([u, v]) => [x + u, y + v]), color);
  const rect = (u, v, w, h, c) => portraits.rect(x + u, y + v, w, h, c);
  const line = (a, b, c, d, ink) => portraits.line(x + a, y + b, x + c, y + d, ink);
  const outline = '3c4449', hair = row ? '86595c' : '766757', skin = 'e6bf90';
  const coat = row ? 'd58168' : 'a7c496', fold = row ? '87555d' : '526e62';
  poly([[1,32],[3,27],[8,24],[12,23],[12,20],[21,20],[21,23],[27,25],[30,28],[32,32]], outline);
  poly([[2,32],[4,28],[9,25],[13,24],[20,24],[26,26],[29,28],[31,32]], fold);
  poly([[6,32],[8,26],[13,24],[20,24],[25,26],[27,32]], coat);
  poly([[11,24],[12,21],[20,20],[20,24],[17,27]], 'b4866a');
  poly([[13,21],[18,20],[19,24],[16,25],[13,24]], skin);
  if (row) {
    // The neighbour's rolled scarf stays readable below the jaw in every expression.
    poly([[10,23],[15,25],[21,22],[23,24],[17,28],[10,26]], 'cc955e');
    poly([[10,23],[15,24],[21,22],[22,24],[16,26],[11,25]], 'eeb777');
    poly([[19,26],[22,25],[23,31],[20,30]], 'eabe7b'); line(7,28,5,31,'b56f64');
  } else {
    poly([[10,24],[15,27],[12,29],[8,25]], 'cccf9e'); poly([[20,24],[23,25],[19,29],[16,27]], '7b9a7c');
    poly([[6,26],[8,25],[20,32],[16,32]], '795b4e'); line(7,26,16,31,'b38b62'); rect(14,29,3,2,'c4ac70');
  }
  // Three-quarter heads share a contour. The features and brows change independently.
  poly([[6,10],[9,6],[19,5],[24,9],[25,15],[23,19],[22,21],[19,23],[14,24],[10,22],[8,19],[5,17]], outline);
  poly([[7,10],[11,7],[19,7],[23,10],[24,15],[22,19],[21,21],[18,23],[14,23],[10,21],[8,18],[6,16]], hair);
  poly([[10,11],[14,9],[21,9],[23,12],[23,16],[24,17],[22,18],[21,20],[19,22],[14,22],[11,20],[10,17],[8,17],[8,14],[10,14]], 'bd9175');
  poly([[11,11],[15,9],[21,10],[22,12],[22,15],[23,17],[21,17],[20,20],[17,21],[14,21],[11,19],[11,16],[9,16],[9,14],[11,14]], skin);
  rect(8,14,2,2,'dcaa82'); rect(10,15,1,1,'a97b69');
  rect(14,17,2,1,'e6ae88'); rect(19,16,2,1,'c99577'); rect(19,15,1,1,'f2d1a1');
  if (row) {
    poly([[5,13],[5,8],[6,5],[10,3],[17,2],[22,5],[24,8],[24,10],[15,10],[10,12],[9,15],[7,15]], '654959');
    poly([[6,9],[7,5],[10,4],[16,3],[21,5],[23,8],[19,9],[13,9],[9,12]], '9e6471');
    poly([[8,7],[10,4],[16,3],[20,5],[16,5],[12,7]], 'bc8085'); rect(7,9,16,2,'835863'); rect(12,9,8,1,'ce9292');
    poly([[6,12],[9,11],[10,13],[9,16],[8,16],[9,19],[6,20],[4,18],[5,15]], hair);
    rect(7,16,1,2,'b47a6a'); rect(8,18,2,1,'ebbd7e');
  } else {
    poly([[2,11],[5,9],[8,7],[10,2],[16,1],[20,2],[22,7],[28,10],[27,12],[22,13],[13,12],[7,13],[3,13]], outline);
    poly([[6,9],[9,7],[11,3],[16,2],[19,3],[21,8],[25,10],[20,11],[12,10]], '526e62');
    poly([[10,6],[12,3],[16,2],[18,3],[14,4],[14,6]], '83977b');
    poly([[8,7],[14,6],[20,7],[22,9],[14,8],[7,10]], 'b59668');
    poly([[3,11],[8,9],[14,8],[22,9],[27,10],[24,11],[13,10],[6,12]], '6e876e');
    rect(9,13,2,2,'8d8269'); rect(10,17,1,2,'b1a18a'); rect(10,19,2,1,'a4957d');
  }
  if (mood === 0) {
    line(12,13,15,13,hair); line(19,12,21,12,hair);
    rect(14,15,2,2,outline); rect(20,14,2,2,outline); rect(16,19,4,1,'9e6a5e');
    portraits.point(x+20,y+18,'b5816a');
  } else if (mood === 1) {
    line(12,13+spring,15,12+spring,hair); line(19,12+spring,21,12+spring,hair);
    line(12,16,14,14,outline); line(14,14,16,15,outline); line(19,15,20,14,outline); line(20,14,22,14,outline);
    poly([[14,18],[17,19],[21,17],[20,20],[17,21],[15,20]], '985f58');
    rect(16,19,3,1,'f5d6ae');
    rect(12,17,2,1,'d99780');
  } else {
    line(12,14,15,12,hair); line(19,12,22,13,hair);
    rect(14,15,2,2,outline); rect(20,15,2,2,outline);
    rect(13,17,3,1,'d1a080'); line(16,20,18,18,'9b6b5e'); line(18,18,20,19,'9b6b5e');
  }
}
await portraits.save('portraits');

const parcel = image(root, 12, 12);
parcel.polygon([[0,4],[6,1],[12,3],[12,9],[6,12],[0,10]], '6e574e');
parcel.polygon([[1,4],[6,2],[11,3],[6,6]], 'd5b485');
parcel.polygon([[1,5],[6,7],[6,11],[1,9]], 'b38b63');
parcel.polygon([[7,7],[11,4],[11,8],[7,10]], '977253');
parcel.line(3,3,9,5,'f1d69b'); parcel.line(9,5,9,9,'d6b783');
parcel.line(3,6,9,3,'f1d69b'); parcel.line(3,6,3,10,'ddc291'); parcel.rect(5,4,2,1,'a18360');
await parcel.save('parcel');
