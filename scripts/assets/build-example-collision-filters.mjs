#!/usr/bin/env node
// Art for the example site's "충돌 분류와 마스크" example: a marble sorter in a glass workshop, seen from the side.
// World 640 × 384, every picture shown at 2×. room.png 320 × 192 background: the floor's top is texel row 172 (world 344),
// and the outer 8 texel columns on each side are the workshop's timber posts. The rolling shelf is texel rows 56–60
// (world 112–120) from texel x 12 to 260, with three openings at texel x 75–103, 135–163 and 195–223 where the gates sit
// (the gates are sprites). Under each opening stands a jar whose walls are 3 texels wide from texel row 98 (world 196)
// down to the floor: red at texel x 69–117, blue 129–177, yellow 189–237, and a green end jar at 256–308 under the shelf's
// end. The funnel above the shelf's start feeds the marbles. The example cuts the shelf, the jar walls, the floor and the
// posts out of room.png as fixed bodies. gates.png four 28 × 4 cells: red, blue, yellow and green glass in a brass frame.
// marbles.png five 8 × 8 cells: red, blue, yellow and green glass marbles, then a pale ghost marble.
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('collision-filters');
const next = random(9133);

const GLASS = {
  red: {deep: 'a8262e', mid: 'e0453f', light: 'ff9a86'},
  blue: {deep: '1f4fa0', mid: '3f86e0', light: '9fd0ff'},
  yellow: {deep: 'b07a10', mid: 'f0c030', light: 'fff0a0'},
  green: {deep: '1f7a3a', mid: '3fbf5c', light: 'a8f0b4'},
};

const room = image(root, 320, 192);
// Warm plaster above a plank wainscot, lit from the upper right.
for (let y = 0; y < 172; y++) for (let x = 0; x < 320; x++) {
  const light = Math.max(0, 1 - Math.hypot((x - 240) / 260, (y - 30) / 190));
  if (y < 124) room.point(x, y, [176 + Math.round(30 * light), 160 + Math.round(26 * light), 132 + Math.round(18 * light), 255]);
  else room.point(x, y, [104 + Math.round(22 * light), 76 + Math.round(16 * light), 52 + Math.round(10 * light), 255]);
}
for (let i = 0; i < 600; i++) room.rect(Math.floor(next() * 320), Math.floor(next() * 122), 1 + Math.floor(next() * 2), 1, [130, 112, 88, 36]);
for (let x = 0; x < 320; x += 12) room.rect(x, 124, 1, 48, [60, 40, 26, 140]);
room.rect(0, 122, 320, 3, '6b4a2e');
room.rect(0, 122, 320, 1, 'a07850');

// Plank floor.
for (let y = 172; y < 192; y++) for (let x = 0; x < 320; x++) {
  const plank = Math.floor((x + (Math.floor((y - 172) / 5) % 2) * 19) / 38);
  room.point(x, y, [112 - (plank % 3) * 6, 82 - (plank % 3) * 5, 56 - (plank % 3) * 4, 255]);
}
for (let y = 177; y < 192; y += 5) room.rect(0, y, 320, 1, '583c26');
room.rect(0, 172, 320, 1, 'c09a6a');

// A shelf of finished jars of marbles high on the wall, and a window.
room.rect(150, 8, 70, 40, '4a3a2c');
for (let y = 11; y < 45; y++) for (let x = 153; x < 217; x++) room.point(x, y, [160 + Math.round((45 - y) * 1.2), 200 + Math.round((45 - y) * 0.5), 226, 255]);
room.rect(184, 11, 2, 34, '4a3a2c');
room.rect(153, 27, 64, 2, '4a3a2c');
room.rect(148, 47, 74, 3, '6b5440');
room.rect(236, 30, 70, 3, '6b4a2e');
room.rect(236, 30, 70, 1, 'a07850');
for (const [x, color] of [[240, 'red'], [254, 'blue'], [268, 'yellow'], [282, 'green'], [294, 'red']]) {
  room.rect(x, 20, 9, 10, [220, 236, 240, 120]);
  room.rect(x, 19, 9, 1, '8a8f94');
  for (let i = 0; i < 6; i++) room.point(x + 1 + Math.floor(next() * 7), 23 + Math.floor(next() * 6), GLASS[color].mid);
}

// Timber posts at both ends.
for (const left of [0, 312]) {
  room.rect(left, 0, 8, 172, '6e4a2c');
  room.rect(left + (left ? 0 : 6), 0, 2, 172, '4e321c');
  for (let y = 10; y < 172; y += 37) room.rect(left + 2, y, 4, 1, '8a6038');
}

// The funnel that feeds the shelf: a copper hopper on a bracket, open over the shelf's start.
room.polygon([[14, 14], [42, 14], [32, 40], [24, 40]], 'b8743a');
room.polygon([[16, 16], [40, 16], [31, 38], [25, 38]], '7a4a24');
room.rect(14, 13, 28, 2, 'e0a060');
room.rect(24, 40, 9, 6, 'b8743a');
room.rect(24, 40, 2, 6, 'e0a060');
room.rect(8, 22, 8, 2, '3a3e44');
for (let i = 0; i < 7; i++) {
  const color = Object.values(GLASS)[i % 4];
  room.rect(19 + i * 3, 17 + (i % 2) * 3, 2, 2, color.mid);
  room.point(19 + i * 3, 17 + (i % 2) * 3, color.light);
}

// The rolling shelf: oak planks on brass brackets, with three openings for the gates.
const SHELF = [[12, 75], [103, 135], [163, 195], [223, 260]];
for (const [from, to] of SHELF) {
  room.rect(from, 56, to - from, 4, 'b07a44');
  room.rect(from, 56, to - from, 1, 'e0b070');
  room.rect(from, 59, to - from, 1, '6e4424');
  room.rect(from, 56, 1, 4, '6e4424');
  room.rect(to - 1, 56, 1, 4, '6e4424');
}
for (const x of [20, 118, 178, 240]) {
  room.rect(x, 60, 2, 8, 'a08040');
  room.line(x + 1, 67, x + 7, 61, 'a08040');
}

// Jars under the openings, with a colored band, and the end jar under the shelf's end.
const JARS = [[69, 117, 'red'], [129, 177, 'blue'], [189, 237, 'yellow'], [256, 308, 'green']];
for (const [left, right, color] of JARS) {
  const glass = GLASS[color];
  room.rect(left + 3, 98, right - left - 6, 74, [210, 232, 236, 46]);
  room.rect(left, 98, 3, 74, [190, 220, 226, 210]);
  room.rect(right - 3, 98, 3, 74, [190, 220, 226, 210]);
  room.rect(left + 1, 98, 1, 74, [255, 255, 255, 200]);
  room.rect(right - 2, 98, 1, 74, [255, 255, 255, 120]);
  room.rect(left - 1, 96, 5, 2, '8a8f94');
  room.rect(right - 4, 96, 5, 2, '8a8f94');
  room.rect(left + 3, 150, right - left - 6, 6, glass.deep);
  room.rect(left + 3, 150, right - left - 6, 1, glass.light);
  room.rect(left + 3, 155, right - left - 6, 1, [0, 0, 0, 60]);
  room.rect(left, 170, right - left, 2, '6e7a84');
}

await room.save('room');

// Gates: a brass frame around colored glass, one cell per color.
const gates = image(root, 112, 4);
for (const [index, color] of ['red', 'blue', 'yellow', 'green'].entries()) {
  const x = index * 28, glass = GLASS[color];
  gates.rect(x, 0, 28, 4, 'a07a30');
  gates.rect(x + 1, 1, 26, 2, glass.mid);
  gates.rect(x + 1, 1, 26, 1, glass.light);
  for (const post of [9, 18]) gates.rect(x + post, 0, 1, 4, 'd0a848');
  gates.rect(x, 0, 28, 1, 'e0c070');
}
await gates.save('gates');

// Marbles: a lit glass ball with a swirl, then a pale see-through ghost.
const marbles = image(root, 40, 8);
const ball = (cx, ink) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const d = Math.hypot(x - 3.5, y - 3.5);
    if (d > 3.9) continue;
    const shade = Math.hypot(x - 2.5, y - 2.5) / 5.5;
    marbles.point(cx + x, y, d > 3.2 ? ink.edge : shade < 0.35 ? ink.light : shade < 0.75 ? ink.mid : ink.deep);
  }
};
for (const [index, color] of ['red', 'blue', 'yellow', 'green'].entries()) {
  const glass = GLASS[color];
  ball(index * 8, {...glass, edge: glass.deep});
  marbles.point(index * 8 + 4, 4, glass.light);
  marbles.point(index * 8 + 5, 5, glass.light);
  marbles.point(index * 8 + 2, 2, 'ffffff');
}
ball(32, {deep: [200, 214, 230, 90], mid: [220, 232, 244, 110], light: [250, 252, 255, 150], edge: [240, 246, 255, 200]});
marbles.point(34, 2, [255, 255, 255, 220]);
await marbles.save('marbles');
