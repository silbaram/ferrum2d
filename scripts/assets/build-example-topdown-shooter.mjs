#!/usr/bin/env node
// Art for the example site's "탑다운 슈터" game demo. arena, player, enemy and bullet are drawn here with the UVs the
// original Game Spec uses. The arena has four 64 × 64 tiles in a row (256 × 64), and the player has eight 32 × 32
// cells in two rows (128 × 64). Enemy (32 × 32) and bullet (16 × 16) are single sprites. Frames are centred.
// The following particle textures are displayed at 1× over the arena:
// explosion.png four 32 × 32 cells (128 × 32): a drone bursting, flash → fireball → smoke → scattering.
// scorch.png 32 × 32: a scorch mark left on the floor, translucent and fading toward its edge.
// muzzle.png 16 × 16: a muzzle flash. All particle frames pivot about their centres.
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('topdown-shooter');
// Four tiles and eight operator frames with the UVs used by the original Game Spec.
const arena = image(root, 256, 64);
for (const [i, base, border] of [[0, '182c3c', '264154'], [1, '213e50', '36586a'], [2, '285560', '457478'], [3, '56454a', '997666']]) {
  const x = i * 64;
  arena.rect(x, 0, 64, 64, base);
  arena.rect(x + 1, 1, 62, 2, border);
  arena.rect(x + 1, 61, 62, 2, border);
  arena.rect(x + 1, 3, 2, 58, border);
  arena.rect(x + 61, 3, 2, 58, border);
  for (const j of [7, 55]) for (const y of [7, 55]) arena.rect(x + j, y, 2, 2, border);
  if (i === 2) for (let y = 14; y < 52; y += 10) arena.rect(x + 28, y, 8, 2, 'c5aa62');
  if (i === 3) {
    arena.rect(x + 5, 10, 54, 44, '344658');
    for (let y = 14; y < 56; y += 8) arena.rect(x + 13, y, 38, 3, '607285');
    for (let j = 8; j < 58; j += 10) arena.rect(x + j, 57, 4, 2, 'dcb575');
  }
}
await arena.save('arena');

const player = image(root, 128, 64);
for (let row = 0; row < 2; row++) {
  for (let col = 0; col < 4; col++) {
    const x = col * 32, y = row * 32;
    player.rect(x + 4, y + 10, 23, 18, '13303b');
    player.rect(x + 6, y + 9, 20, 15, '438b91');
    player.rect(x + 11, y + 7, 12, 12, '7bcaca');
    player.rect(x + 11, y + 9, 11, 4, 'c3fff3');
    player.rect(x + 22, y + 16, 8, 4, 'f6d790');
    if (row === 1) {
      player.rect(x + 7, y + 25 + (col % 2), 5, 3, '7bcaca');
      player.rect(x + 19, y + 26 - (col % 2), 4, 3, '7bcaca');
    }
  }
}
await player.save('player');

const drone = image(root, 32, 32);
drone.rect(5, 10, 22, 12, '352936');
drone.rect(8, 8, 16, 16, 'd58062');
drone.rect(11, 12, 10, 8, '864c54');
drone.rect(12, 14, 8, 3, 'ffe2a0');
drone.rect(2, 11, 4, 10, 'ec9664');
drone.rect(26, 11, 4, 10, 'ec9664');
await drone.save('enemy');

const bullet = image(root, 16, 16);
bullet.rect(2, 6, 12, 4, 'eab963');
bullet.rect(5, 5, 8, 6, 'ffedb5');
bullet.rect(8, 7, 5, 2, 'fffbe7');
await bullet.save('bullet');

// Each burst silhouette fits a cell, including the separated embers in the final frame.
const boom = image(root, 128, 32);
function burst(cx, cy, radii, fill) {
  const vertices = radii.map((r, i) => {
    const angle = i * Math.PI * 2 / radii.length - Math.PI / 2;
    return [cx + Math.round(r * Math.cos(angle)), cy + Math.round(r * Math.sin(angle))];
  });
  boom.polygon(vertices, fill);
}
burst(16, 16, [15, 4, 12, 6, 16, 5, 11, 4, 15, 6, 12, 5, 14, 4, 10, 5], 'ee9752');
burst(16, 16, [11, 3, 8, 4, 12, 3, 8, 3, 10, 4, 8, 3, 12, 3, 8, 3], 'fff4bf');
for (const [x, y, rx, ry] of [[43, 18, 8, 7], [53, 18, 9, 8], [48, 11, 8, 8], [44, 12, 6, 5]]) {
  boom.ellipse(x, y, rx, ry, 'ad5c47');
  boom.ellipse(x, y - 1, rx - 1, ry - 2, 'f19148');
}
boom.ellipse(48, 15, 7, 6, 'ffd076');
boom.ellipse(46, 14, 3, 3, 'fff0ad');
for (const [x, y] of [[36, 8], [58, 6], [60, 24], [39, 26]])
  boom.rect(x, y, 2, 2, 'ffcf83');
for (const [x, y, rx, ry] of [[74, 18, 8, 6], [86, 18, 7, 7], [80, 10, 8, 7], [75, 12, 5, 5]]) {
  boom.ellipse(x, y, rx, ry, '51515bdb');
  boom.ellipse(x - 1, y - 2, rx - 2, ry - 2, '887b7adb');
}
for (const [x, y] of [[71, 8], [83, 14], [88, 22], [76, 18]])
  boom.line(x, y, x + 2, y - 1, 'f1a169');
for (const [x, y, r] of [[101, 11, 3], [108, 6, 3], [115, 5, 2], [122, 14, 3], [116, 23, 3], [104, 25, 2]]) {
  boom.ellipse(x, y, r, r, '63707b89');
  boom.line(x - 1, y - 1, x + 1, y - 2, '988986a1');
}
for (const [x, y] of [[101, 19], [119, 8], [111, 25], [90, 5]])
  boom.point(x, y, 'ffc788');
await boom.save('explosion');

const scorch = image(root, 32, 32);
const next = random(2909);
for (let y = 1; y < 31; y++)
  for (let x = 1; x < 31; x++) {
    const dx = x - 15.5, dy = y - 15.5, angle = Math.atan2(dy, dx);
    const edge = 13 + Math.sin(angle * 5) * 1.3 + Math.cos(angle * 8);
    const t = Math.max(0, 1 - Math.hypot(dx, dy) / edge);
    if (t > 0)
      scorch.point(x, y, [27, 21, 30, Math.round((130 + 35 * next()) * t ** 1.3)]);
  }
await scorch.save('scorch');

const flash = image(root, 16, 16);
flash.polygon([[8, 0], [10, 5], [14, 3], [11, 7], [16, 9], [11, 10], [12, 14], [9, 11], [7, 16], [6, 11], [1, 13], [4, 9], [0, 6], [6, 6]], 'f2a15b');
flash.polygon([[8, 2], [9, 6], [12, 5], [10, 8], [13, 9], [9, 10], [7, 13], [7, 10], [4, 11], [6, 8], [3, 7], [7, 7]], 'fff1b4');
flash.rect(7, 7, 3, 3, 'fffce2');
await flash.save('muzzle');
