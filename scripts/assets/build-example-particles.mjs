#!/usr/bin/env node
// Art for the example site's "파티클" example: a festival plaza at night. World 640 × 384, every picture shown at 2×.
// plaza.png 320 × 192 background: the campfire's stone ring centered at (56, 160), the fountain's basin at (160, 152)
// with its nozzle tip at (160, 124), the right house's chimney top at (270, 64), open night sky above y 60, and a
// lantern string straight along y 44. particles.png eight 8 × 8 cells, white or light gray because the example tints
// them: soft dot, four-point star, smoke puff, droplet, snowflake, petal, ember, thin ring. logs.png 24 × 12 campfire
// logs, bottom center (12, 11). lantern.png two 8 × 12 cells (flicker), hook (4, 0). rocket.png 8 × 8 with the rocket
// body 4 wide in the middle, pointing up (particles are drawn square).
// plaza uses the top-left origin. particles.png (64 × 8) and rocket.png are sampled about their cell centers;
// lantern.png is a horizontal 16 × 12 strip. All sheets run left to right.
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('particles');
for (const old of ['bench', 'dust', 'spark']) await rm(`${root}${old}.png`, {force: true});

const plaza = image(root, 320, 192), next = random(8210);
const ink = '233042';
const pick = colors => colors[Math.floor(next() * colors.length)];
for (let y = 0; y < 140; y++) {
  const t = y / 139;
  plaza.rect(0, y, 320, 1, [Math.round(22 + 72 * t), Math.round(28 + 44 * t), Math.round(59 + 45 * t), 255]);
}
for (let i = 0; i < 34; i++) {
  const x = Math.floor(next() * 320), y = 2 + Math.floor(next() * 54);
  plaza.point(x, y, pick(['8494b5', 'bcc2d3', '7080a9']));
  if (i % 9 === 0) {
    plaza.rect(x - 1, y, 3, 1, '8597ba');
    plaza.rect(x, y - 1, 1, 3, '8597ba');
    plaza.point(x, y, 'e9dac8');
  }
}
plaza.line(0, 44, 319, 44, '8a7770');
// The silhouette starts below the fireworks, leaving the cord exposed against the sky.
for (let x = -4; x < 325;) {
  const w = 14 + Math.floor(next() * 18), y = 76 + Math.floor(next() * 18);
  plaza.rect(x, y + 4, w, 44, '454361');
  plaza.polygon([[x - 3, y + 5], [x + w / 2, y - 7], [x + w + 2, y + 5]], '403e59');
  for (let u = 3; u < w - 2; u += 7) plaza.rect(x + u, y + 8, 2, 4, pick(['88726e', '51516e', '69607a']));
  x += w;
}
function house(x, eaves, width, ridge, roof, tile, plaster) {
  plaza.rect(x, eaves, width, 136 - eaves, ink);
  plaza.rect(x + 2, eaves + 2, width - 4, 132 - eaves, plaster);
  plaza.polygon([[x - 5, eaves], [x + 9, ridge], [x + width - 10, ridge], [x + width + 4, eaves]], roof);
  for (let y = ridge + 3; y < eaves - 1; y += 4) {
    const inset = Math.ceil(14 * (1 - (y - ridge) / (eaves - ridge)));
    for (let xx = x + inset + (y % 3); xx < x + width - inset - 4; xx += 7) {
      plaza.rect(xx, y, 5, 1, tile);
    }
  }
  plaza.rect(x - 4, eaves, width + 8, 3, ink);
  plaza.rect(x + 3, eaves + 3, 3, 133 - eaves, '554654');
  for (let xx = x + 10; xx < x + width - 10; xx += 17) {
    plaza.rect(xx - 1, eaves + 6, 10, 13, ink);
    plaza.rect(xx, eaves + 7, 8, 10, 'edaa74');
    plaza.rect(xx, eaves + 9, 8, 6, 'e9c28b');
    plaza.rect(xx + 4, eaves + 7, 1, 10, '69535a');
    plaza.rect(xx, eaves + 11, 8, 1, '69535a');
    plaza.rect(xx - 2, eaves + 18, 12, 2, '615061');
  }
}
house(-14, 106, 65, 85, '58475e', '73556d', '9a8386');
house(98, 103, 52, 86, '495873', '61728b', '887d89');
house(165, 98, 65, 78, '615069', '806079', 'a68c8c');
house(246, 99, 78, 76, '48536e', '636b86', 'ac9291');
plaza.rect(265, 65, 11, 20, '584958');
plaza.rect(266, 66, 7, 14, '936a69');
for (let y = 68; y < 79; y += 4) plaza.rect(265, y, 10, 1, '6c525c');
plaza.rect(263, 64, 15, 3, 'ac8380'); plaza.rect(265, 64, 11, 1, ink);
// Stone courses widen towards the viewer, with irregular joints and a few warm chips.
plaza.rect(0, 131, 320, 61, '554c5e');
for (let y = 131, row = 0; y < 192; row++) {
  const h = 3 + Math.floor((y - 131) / 14);
  for (let x = -Math.floor(next() * 15); x < 320;) {
    const w = 9 + h + Math.floor(next() * (6 + h));
    plaza.rect(x + 1, y + 1, w - 1, h - 1, pick(['716476', '736777', '7e6e7a', '686174', '786a79']));
    if (row > 2) plaza.rect(x + 2, y + 1, 3 + Math.floor(next() * 6), 1, '8e7b82');
    x += w;
  }
  y += h;
}
function stall(x, y, w, colors) {
  plaza.ellipse(x + Math.floor(w / 2), y + 37, Math.floor(w / 2) + 4, 3, '574c5b');
  plaza.rect(x + 2, y + 5, w - 4, 26, '3b3748');
  for (const post of [x + 2, x + w - 5]) {
    plaza.rect(post, y, 3, 37, '544352'); plaza.rect(post, y + 12, 1, 21, 'aa7867');
  }
  plaza.rect(x + 3, y + 23, w - 6, 12, '97645c');
  for (let u = 5; u < w - 8; u += 7) {
    plaza.rect(x + u, y + 25, 5, 8, '7e5355');
    plaza.ellipse(x + u + 2, y + 21, 3, 2, pick(['dfab75', 'c77768', 'a6ad7f']));
    plaza.point(x + u + 1, y + 20, 'ebbe87');
  }
  plaza.rect(x + 1, y + 23, w - 2, 2, 'd3a276');
  for (let u = 0; u < w; u += 8) {
    const i = (u / 8) % 2;
    plaza.polygon([[x + u + 3, y], [x + u + 11, y], [x + u + 8, y + 9], [x + u, y + 9]], colors[i]);
    plaza.rect(x + u, y + 9, 8, 3, colors[i + 2]);
    plaza.rect(x + u + 1, y + 12, 6, 1, colors[i + 2]);
  }
  plaza.rect(x + 2, y - 1, w + 1, 2, 'e2b285');
}
stall(5, 99, 56, ['c36b6e', 'e2b589', '994e60', 'b6927f']);
stall(70, 106, 40, ['539694', 'c5ba90', '3e717c', 'a29a85']);
stall(206, 103, 40, ['bd756a', 'd4a76d', '96586a', 'b58569']);
// Fountain's octagonal lip and the bronze nozzle are independent of the spray.
plaza.ellipse(161, 158, 39, 5, '544c60');
plaza.polygon([[124, 149], [137, 143], [183, 143], [196, 149], [194, 156], [180, 161], [140, 161], [126, 156]], ink);
plaza.polygon([[126, 150], [139, 146], [182, 146], [194, 150], [192, 155], [179, 159], [141, 159], [128, 155]], '829298');
plaza.polygon([[124, 149], [136, 143], [184, 143], [196, 149], [183, 155], [139, 155]], 'b8bcac');
plaza.polygon([[128, 149], [138, 145], [182, 145], [192, 149], [182, 152], [139, 152]], '426a7e');
for (const x of [136, 147, 174, 182]) plaza.rect(x, 149, 5, 1, '76a2a6');
plaza.ellipse(160, 149, 9, 2, '364e60');
plaza.ellipse(160, 147, 8, 2, 'a6a497');
plaza.polygon([[156, 146], [158, 138], [156, 134], [157, 129], [163, 129], [164, 134], [162, 138], [164, 146]], '697d86');
plaza.rect(158, 130, 2, 15, 'bdbaa2');
plaza.ellipse(160, 131, 8, 2, '9b9e97'); plaza.rect(157, 126, 6, 5, '859393');
plaza.rect(158, 124, 4, 3, 'c8ad83'); plaza.rect(159, 124, 2, 1, '4b4a55');
plaza.ellipse(56, 160, 14, 4, '3d3a43');
for (let i = 0; i < 12; i++) {
  const a = i * Math.PI / 6, x = 56 + Math.round(12 * Math.cos(a)), y = 160 + Math.round(3 * Math.sin(a));
  plaza.ellipse(x, y, 2, 1, '77737b'); plaza.rect(x - 1, y - 1, 2, 1, 'a39a97');
}
await plaza.save('plaza');

const cells = image(root, 64, 8);
for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
  const r = Math.hypot(x - 3.5, y - 3.5);
  if (r < 3.9) cells.point(x, y, [255, 255, 255, Math.round(255 * Math.min(1, (3.9 - r) / 2.2))]);
  if (Math.abs(r - 3.2) < 0.57) cells.point(56 + x, y, [255, 255, 255, 225]);
}
// Four-point star: two 2-pixel arms crossing at the cell center, light gray tips.
cells.rect(11, 0, 2, 8, 'ffffff'); cells.rect(8, 3, 8, 2, 'ffffff'); cells.rect(10, 2, 4, 4, 'ffffff');
for (const [x, y, w, h] of [[11, 0, 2, 1], [11, 7, 2, 1], [8, 3, 1, 2], [15, 3, 1, 2]]) cells.rect(x, y, w, h, 'd7dce3');
for (const [x, y, r] of [[18, 4, 2], [20, 3, 3], [22, 5, 1]]) cells.ellipse(x, y, r, r, 'c7cbd2');
cells.ellipse(20, 2, 2, 2, 'e9edf0'); cells.rect(17, 3, 3, 2, 'e1e5ea');
cells.polygon([[28, 0], [31, 5], [30, 7], [27, 8], [25, 6], [25, 4]], 'd7e2ea');
cells.rect(26, 4, 2, 2, 'ffffff');
// Eight-armed snowflake, symmetric about (35, 3).
for (const [y, row] of ['...#...', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '...#...'].entries()) {
  for (let x = 0; x < 7; x++) if (row[x] === '#') cells.point(32 + x, y, 'f2f5f8');
}
cells.point(35, 3, 'ffffff');
cells.polygon([[41, 2], [43, 0], [46, 1], [47, 3], [45, 6], [41, 7]], 'f1e8ec');
cells.line(42, 5, 45, 2, 'ffffff');
cells.line(50, 5, 53, 2, 'd7d8d7'); cells.rect(50, 4, 2, 2, 'ffffff');
await cells.save('particles');

const logs = image(root, 24, 12);
for (const [x, y, endX, endY] of [[3, 8, 18, 2], [5, 3, 20, 8], [7, 9, 17, 5]]) {
  for (let dy = 0; dy < 3; dy++) logs.line(x, y + dy, endX, endY + dy, ['a2775d', '81554b', '483c40'][dy]);
  logs.ellipse(x, y + 1, 2, 2, '5f4543'); logs.rect(x - 1, y, 2, 2, 'd69f72'); logs.point(x, y + 1, '946348');
}
await logs.save('logs');
const lamp = image(root, 16, 12);
for (const x of [0, 8]) {
  lamp.rect(x + 4, 0, 1, 3, 'b8aa91');
  lamp.ellipse(x + 4, 6, 3, 4, 'a14f59'); lamp.ellipse(x + 4, 6, 2, 3, x ? 'ffca80' : 'f6a264');
  lamp.rect(x + 3, 5, 3, 2, x ? 'ffe5a1' : 'f9bd75');
  lamp.rect(x + 2, 2, 5, 1, '71535a'); lamp.rect(x + 2, 9, 5, 1, '85515a');
  lamp.rect(x + 4, 10, 1, 2, 'dc8d61');
}
await lamp.save('lantern');
const rocket = image(root, 8, 8);
rocket.rect(3, 0, 2, 2, 'ffffff'); rocket.rect(2, 2, 4, 4, 'dedee4'); rocket.rect(3, 2, 2, 4, 'ffffff');
rocket.line(2, 4, 5, 2, 'a3b5c3'); rocket.rect(3, 6, 2, 1, '959da8'); rocket.point(4, 7, 'f2d39d');
await rocket.save('rocket');
