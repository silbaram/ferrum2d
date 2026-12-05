#!/usr/bin/env node
// Art for the example site's "레벨 스트리밍" example: a world seen from above, cut into 3 × 3 chunks that the example
// loads and releases as a traveller walks. Each chunk is 320 × 192 shown at 2× (640 × 384 world units, one screen),
// and the nine together make one 960 × 576 map. Files are chunk-<column>-<row>.png:
//   row 0: snowy mountains, mountain pass, glacier lake
//   row 1: forest, village (the start), windmill fields
//   row 2: swamp, river mouth, beach
// The seams match: a road runs east–west along y 96 of the middle row, and a river runs north–south along x 160 of the
// middle column (a bridge where it meets the road in the village).
// Chunk origins are top-left. robot.png is an 80 × 72 sheet of 20 × 24 cells, feet at (10, 23), displayed at 2×.
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('level-streaming');
for (const old of ['center.png', 'east.png', 'ground.png', 'overview.png', 'west.png']) await rm(`${root}${old}`, {force: true});
await drawWalker(root, 'robot');

// Paint in map coordinates (960 × 576). Only the window into the landscape changes between files.
const land = [
  ['c7dacf', 'b3b7a2', 'c0dad8'],
  ['769774', '9bb179', 'c6b878'],
  ['697f71', '9ea880', 'd8c398'],
].map(row => row.map(hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16))));
const blend = (a, b, t) => a + (b - a) * t;
function terrainTint(x, y) {
  const column = Math.max(0, Math.min(2, (x - 148 + 20 * Math.sin(y / 45)) / 320));
  const row = Math.max(0, Math.min(2, (y - 96 + 14 * Math.sin(x / 51)) / 192));
  const c = Math.floor(column), r = Math.floor(row);
  const nextC = Math.min(c + 1, 2), nextR = Math.min(r + 1, 2);
  const grain = Math.round((Math.sin(x / 23 + Math.sin(y / 11)) + Math.cos(y / 17 + x / 39)) * 1.4) * 2;
  return [0, 1, 2].map(i => Math.round(blend(blend(land[r][c][i], land[r][nextC][i], column - c), blend(land[nextR][c][i], land[nextR][nextC][i], column - c), row - r) + grain)).concat(255);
}
const riverX = y => Math.round(480 + 11 * Math.sin(Math.PI * y / 96));
const roadY = x => Math.round(288 + 9 * Math.sin(Math.PI * x / 160));
const coastY = x => 537 + 10 * Math.cos(x / 38) + (780 - x) * 0.19 - 81 * Math.exp(-((x - 502) ** 2) / 9500);
const ink = '35484a';
async function drawChunk(column, row) {
  const chunk = image(root, 320, 192);
  const ox = 320 * column, oy = 192 * row;
  const rect = (x, y, w, h, color) => chunk.rect(x - ox, y - oy, w, h, color);
  const oval = (x, y, w, h, color) => chunk.ellipse(x - ox, y - oy, w, h, color);
  const line = (x, y, u, v, color) => chunk.line(x - ox, y - oy, u - ox, v - oy, color);
  const poly = (vertices, color) => chunk.polygon(vertices.map(([x, y]) => [x - ox, y - oy]), color);
  const rng = random(2207);
  for (let y = oy; y < oy + 192; y++) {
    for (let x = ox; x < ox + 320; x += 4)
      rect(x, y, 4, 1, terrainTint(x, y));
  }
  // Broken cartographic hatching makes the plateaus readable beneath the traveller.
  for (let i = 0; i < 6200; i++) {
    const x = Math.floor(rng() * 960), y = Math.floor(rng() * 576);
    const length = 2 + Math.floor(rng() * 5);
    line(x, y, x + length, y - 1, i % 3 ? '405a5536' : 'fff1b845');
  }
  function peak(x, y, size) {
    const h = Math.round(size * 0.8);
    oval(x + 4, y, size, 4, '60808750');
    poly([[x - size, y], [x - 12, y - h + 14], [x, y - h], [x + 7, y - h + 8], [x + size, y]], '677e84');
    poly([[x, y - h], [x + 7, y - h + 8], [x + size, y], [x + 16, y - 3], [x + 4, y - 15]], '506979');
    poly([[x - 22, y - h + 23], [x, y - h], [x + 7, y - h + 8], [x + 16, y - h + 16], [x + 8, y - h + 13], [x + 6, y - h + 18], [x - 2, y - h + 9], [x - 13, y - h + 21], [x - 12, y - h + 16]], 'e6eee0');
    line(x - size + 6, y - 3, x - 17, y - h + 21, '92a6a4');
    line(x + 10, y - 16, x + 19, y - 7, '768b90');
    for (const [dx, dy] of [[-12, 14], [-5, 18], [7, 19], [13, 24]]) {
      const length = Math.round(size / 7);
      const direction = dx < 0 ? -1 : 1;
      line(x + dx, y - h + dy, x + dx + direction * length, y - h + dy + length, dx < 0 ? 'a6bcba' : '81969b');
    }
  }
  // Low snowfields tie the high peaks together into a range.
  for (const [x, y, r] of [[12, 73, 62], [100, 66, 80], [172, 69, 68], [257, 60, 82], [61, 141, 70], [158, 136, 97], [251, 122, 65]]) {
    oval(x, y, r, 16, 'c8dacf');
    oval(x - 4, y - 2, r - 6, 12, 'd7e3d7');
  }
  for (const [x, y, s] of [[-5, 70, 53], [75, 58, 43], [134, 81, 68], [227, 68, 53], [330, 57, 51], [387, 78, 40], [567, 65, 49], [668, 52, 36], [41, 139, 63], [125, 127, 41], [195, 146, 72], [275, 115, 46], [365, 137, 43], [588, 132, 51]])
    peak(x, y, s);
  // Glacial terraces, with open gaps and a shore gradient.
  for (const [rx, ry, c] of [[116, 53, '8ba7ab'], [112, 50, 'dce7d6'], [108, 48, '9bc8c6'], [98, 42, '74abb6'], [82, 32, '6395a6']]) {
    const rim = Array.from({ length: 64 }, (_, i) => {
      const a = i * Math.PI / 32, r = 1 + .08 * Math.sin(3 * a + .7) + .05 * Math.cos(5 * a);
      return [810 + Math.round(rx * r * Math.cos(a)), 102 + Math.round(ry * r * Math.sin(a))];
    });
    poly(rim, c);
  }
  for (let i = 0; i < 27; i++) {
    const x = 731 + Math.floor(rng() * 143), y = 79 + Math.floor(rng() * 45);
    line(x, y, x + 5 + Math.floor(rng() * 11), y, 'd6e9dd');
  }
  function tree(x, y, size) {
    oval(x + 2, y, size, 3, '344e534f');
    rect(x - 2, y - 9, 4, 9, '645441');
    for (const [dy, w] of [[2, size], [8, size - 2], [13, size - 4]]) {
      poly([[x - w, y - dy - 2], [x, y - dy - 14], [x + w, y - dy - 2], [x + 3, y - dy], [x - 3, y - dy]], '385753');
      poly([[x - w + 1, y - dy - 3], [x, y - dy - 13], [x - 1, y - dy - 5]], '699078');
    }
  }
  for (let i = 0; i < 85; i++) {
    const x = 4 + Math.floor(rng() * 345), y = 178 + Math.floor(i * 2.6);
    if (Math.abs(y - roadY(x)) > 17)
      tree(x, y, 7 + Math.floor(rng() * 4));
  }
  // Ploughed fields and the mill lie on either side of the through road.
  for (const [x, y, w, h] of [[666, 214, 103, 46], [805, 207, 100, 52], [639, 318, 88, 47], [794, 323, 143, 47]]) {
    rect(x, y, w, h, '8e8660');
    rect(x + 2, y + 2, w - 4, h - 4, 'cfb773');
    for (let j = 5; j < h - 4; j += 6) {
      line(x + 3, y + j, x + w - 4, y + j, 'b09a65');
      for (let i = 6; i < w - 5; i += 7)
        line(x + i, y + j - 1, x + i + 2, y + j - 3, 'ebd18b');
    }
  }
  // Marsh pools, islets and rushes.
  for (let i = 0; i < 18; i++) {
    const x = 17 + Math.floor(rng() * 303), y = 416 + Math.floor(rng() * 161), w = 9 + Math.floor(rng() * 28);
    oval(x, y, w, 7, '9cab86');
    oval(x, y, w - 2, 5, '527d7c');
    line(x - w + 3, y, x - w + 9, y, '91bca7');
    for (let j = 0; j < 3; j++)
      line(x + w - j * 2, y - 2, x + w - j * 2 - 1, y - 8 + j, '536642');
  }
  // Sand shelf and water are continuous across the two coastal chunks.
  for (let x = ox; x < ox + 320; x++) {
    const shore = Math.round(coastY(x));
    for (const [dy, c] of [[-4, 'ddc997'], [0, 'ece0b0'], [2, 'a4ccc0'], [6, '77a7a6'], [13, '608f9b']])
      rect(x, shore + dy, 1, Math.max(0, 576 - shore - dy), c);
  }
  for (let y = oy; y < oy + 192; y++) {
    const cx = riverX(y), width = Math.round(12 + Math.max(0, y - 388) * 0.29);
    for (let x = cx - width; x <= cx + width; x++) {
      const edge = width - Math.abs(x - cx);
      const coast = coastY(x);
      if (y > coast + 7)
        continue;
      const color = edge < 2 && y < coast - 2 ? '879779' : edge < 4 && y < coast ? 'd8ceb0'
        : edge < 7 || y > coast + 2 ? '94bcaf' : '628f99';
      rect(x, y, 1, 1, color);
    }
    if (y % 9 === 3 && y < coastY(cx))
      rect(cx - 5 + (y % 4), y, 6, 1, 'bbd4c3');
  }
  for (let x = ox; x < ox + 320; x++) {
    const y = roadY(x);
    rect(x, y - 7, 1, 15, '8e8d6e');
    rect(x, y - 6, 1, 13, 'd6bd8f');
    rect(x, y - 4, 1, 9, 'ddca9e');
    if (x % 17 === 0)
      rect(x, y + 3, 2, 1, 'ad9979');
  }
  // A trail threads the pass beside the water, marked by three cairns.
  for (let y = 0; y < roadY(426) - 5; y++) {
    const x = Math.round(426 + 11 * Math.sin(y / 24));
    rect(x, y, 8, 1, 'b6a481');
    rect(x + 1, y, 5, 1, 'd8c8a6');
  }
  for (const [x, y] of [[420, 105], [443, 105], [403, 183]]) {
    oval(x, y, 6, 2, '627475');
    rect(x - 4, y - 4, 8, 4, '869391');
    rect(x - 2, y - 8, 5, 4, 'ccd0b9');
    rect(x - 1, y - 9, 3, 1, 'eef1d9');
  }
  function cottage(x, y, roof) {
    oval(x + 2, y + 2, 16, 4, '485e554a');
    rect(x - 12, y - 14, 25, 16, ink);
    rect(x - 11, y - 13, 23, 14, 'd2bd95');
    rect(x + 7, y - 14, 5, 15, 'b29978');
    rect(x - 8, y - 23, 4, 9, '6d6260');
    poly([[x - 16, y - 13], [x - 6, y - 27], [x + 9, y - 27], [x + 16, y - 13], [x + 16, y - 10], [x - 16, y - 10]], ink);
    poly([[x - 14, y - 13], [x - 5, y - 25], [x + 8, y - 25], [x + 14, y - 13]], roof);
    line(x - 4, y - 24, x + 7, y - 24, 'e2bd8f');
    rect(x - 8, y - 8, 5, 5, '597981');
    rect(x + 1, y - 8, 5, 9, '746554');
  }
  for (const [x, y, roof] of [[366, 256, 'a76e59'], [401, 250, '717e84'], [543, 253, 'a76e59'], [595, 267, 'b38155'], [374, 329, 'b38155'], [424, 347, 'a76e59'], [543, 336, '717e84'], [591, 348, 'a76e59']])
    cottage(x, y, roof);
  for (const [x, y] of [[348, 265], [563, 261], [385, 344], [568, 352]]) {
    line(x, y + 1, x + 16, y + 1, '988b6c');
    for (let i = 0; i <= 16; i += 8)
      rect(x + i, y - 1, 2, 5, 'a19470');
  }
  rect(453, 279, 55, 18, '665b4b');
  for (let x = 454; x <= 505; x += 5)
    rect(x, 281, 4, 14, 'c3a377');
  for (const y of [278, 296]) {
    rect(451, y, 59, 2, '715d4a');
    for (const x of [452, 466, 492, 507])
      rect(x, y - 2, 2, 5, 'e0c497');
  }
  // Mill sails have open wooden frames, readable over the grain.
  const mx = 777, my = 241;
  poly([[mx - 11, my + 25], [mx - 6, my - 8], [mx + 7, my - 8], [mx + 13, my + 25]], '8b795f');
  poly([[mx - 8, my + 23], [mx - 4, my - 8], [mx + 3, my - 8], [mx + 6, my + 23]], 'e4d3a6');
  poly([[mx - 11, my - 7], [mx, my - 17], [mx + 12, my - 7]], '865446');
  rect(mx - 1, my + 15, 5, 10, ink);
  for (let n = 0; n < 4; n++) {
    const angle = n * Math.PI / 2 + 0.38;
    const p = (u, v) => [mx + Math.round(u * Math.cos(angle) - v * Math.sin(angle)), my + Math.round(u * Math.sin(angle) + v * Math.cos(angle))];
    poly([p(3, 0), p(22, 0), p(21, 5), p(7, 5)], 'f0ddb0');
    line(...p(0, 0), ...p(24, 0), '705c4b');
    for (let k = 8; k < 23; k += 5)
      line(...p(k, 0), ...p(k, 4), '9c8965');
  }
  oval(mx, my, 2, 2, ink);
  // Oyster stakes, a fishing skiff and a striped beacon mark the estuary.
  for (const [x, y] of [[530, 483], [536, 496], [544, 506], [551, 515]]) {
    rect(x, y - 4, 2, 6, '726d57');
    line(x - 2, y + 3, x + 3, y + 3, 'a4c1a8');
  }
  poly([[462, 512], [467, 508], [481, 510], [477, 514], [466, 516]], '564f48');
  line(466, 512, 477, 511, 'd2ad75');
  const lx = 859, ly = 465;
  oval(lx + 3, ly, 12, 3, 'b7a17f');
  poly([[lx - 7, ly], [lx - 4, ly - 25], [lx + 4, ly - 25], [lx + 7, ly]], 'e6ddba');
  rect(lx - 5, ly - 11, 11, 5, 'ae7663');
  rect(lx - 5, ly - 29, 10, 6, ink);
  rect(lx - 2, ly - 28, 4, 3, 'efc879');
  poly([[lx - 7, ly - 29], [lx, ly - 35], [lx + 7, ly - 29]], '966956');
  for (let i = 0; i < 125; i++) {
    const x = 595 + Math.floor(rng() * 365), y = 421 + Math.floor(rng() * 155);
    if (y > coastY(x) + 10)
      line(x, y, x + 5, y, 'c4d5bf');
    else if (y < coastY(x) - 9) {
      line(x, y, x + 2, y - 3, 'a49870');
      line(x + 2, y, x + 4, y - 2, 'b5a579');
    }
  }
  await chunk.save(`chunk-${column}-${row}`);
}
for (let row = 0; row < 3; row++)
  for (let column = 0; column < 3; column++)
    await drawChunk(column, row);
