#!/usr/bin/env node
// Art for the example site's "되감기" example: a domino run on a science museum exhibit stand, seen from the side.
// World 640 × 384, every picture shown at 2×. room.png 320 × 192: the floor's top is texel row 172 (world 344), and the
// outer 8 texel columns on each side are the stand's dark posts. The upper ramp's top runs from world (40, 96) to
// (150, 170) and the lower ramp's from (380, 252) to (488, 344); both planks are 10 thick. The shelf is world x 136–392,
// y 170–182. The example gives these parts one fixed compound collider. A replay screen with a timeline sits at world
// x 232–608, y 12–44; the example draws the timeline over it. A desk bell stands in the right corner.
// dominoes.png one 5 × 22 cell: an ivory domino. balls.png two 10 × 10 cells: a steel ball and a red glass ball.
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('rewind');
const next = random(2718);

const room = image(root, 320, 192);
// Deep teal gallery wall with soft spotlights from above.
for (let y = 0; y < 172; y++) for (let x = 0; x < 320; x++) {
  let light = 0;
  for (const spot of [70, 170, 270]) light = Math.max(light, Math.max(0, 1 - Math.hypot((x - spot) / 70, (y - 10) / 150)));
  room.point(x, y, [26 + Math.round(30 * light), 52 + Math.round(34 * light), 58 + Math.round(34 * light), 255]);
}
for (let x = 8; x < 312; x += 38) room.rect(x, 0, 1, 172, [14, 34, 38, 120]);
for (let i = 0; i < 400; i++) room.point(Math.floor(next() * 320), Math.floor(next() * 170), [70, 110, 116, 40]);
// Spot lamps along the top.
for (const spot of [70, 170, 270]) {
  room.rect(spot - 4, 0, 8, 3, '20262a');
  room.rect(spot - 3, 3, 6, 2, '3a4248');
  room.rect(spot - 2, 5, 4, 1, 'fff2c0');
}

// The stand: a dark wooden plinth for a floor, and posts at both ends.
for (let y = 172; y < 192; y++) for (let x = 0; x < 320; x++) {
  const grain = Math.floor((x + (y % 4) * 11) / 23) % 3;
  room.point(x, y, [70 - grain * 5, 46 - grain * 3, 32 - grain * 2, 255]);
}
room.rect(0, 172, 320, 1, 'b08a5a');
room.rect(0, 173, 320, 1, '8a6440');
for (const left of [0, 312]) {
  room.rect(left, 0, 8, 172, '1a2428');
  room.rect(left + (left ? 0 : 6), 0, 2, 172, '0e1416');
  room.rect(left + (left ? 6 : 0), 0, 1, 172, '2e3c42');
}

// Planks: the two ramps and the shelf, oak with a lit top edge.
const plank = (top0, top1, thick) => {
  const [x0, y0] = top0, [x1, y1] = top1;
  const length = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / length, ny = -(x1 - x0) / length;
  const corners = [[x0, y0], [x1, y1], [x1 - nx * thick, y1 - ny * thick], [x0 - nx * thick, y0 - ny * thick]];
  room.polygon(corners.map(([x, y]) => [x / 2, y / 2]), 'a8703c');
  room.line(x0 / 2, y0 / 2, x1 / 2, y1 / 2, 'e0a868');
  room.line((x0 - nx * thick) / 2, (y0 - ny * thick) / 2, (x1 - nx * thick) / 2, (y1 - ny * thick) / 2, '5e3a1c');
};
plank([40, 96], [150, 170], 10);
plank([380, 252], [488, 344], 10);
room.rect(68, 85, 128, 6, 'a8703c');
room.rect(68, 85, 128, 1, 'e0a868');
room.rect(68, 90, 128, 1, '5e3a1c');
// Brass posts holding the ramps and the shelf.
for (const [x, top, bottom] of [[22, 52, 172], [100, 91, 172], [190, 91, 172]]) {
  room.rect(x, top, 2, bottom - top, '8a7030');
  room.rect(x, top, 1, bottom - top, 'c8a850');
}
room.rect(18, 50, 10, 2, '8a7030');

// Replay screen: a dark display in a steel bezel; the example draws the timeline on it.
room.rect(115, 5, 190, 18, '6a747a');
room.rect(116, 6, 188, 16, '0c1418');
room.rect(116, 6, 188, 1, '1e2a30');
room.rect(115, 5, 190, 1, 'a8b0b4');
room.rect(208, 23, 4, 4, '6a747a');

// Desk bell in the right corner: a brass dome on a dark base with a plunger.
room.rect(298, 168, 14, 4, '2a1e14');
room.rect(298, 168, 14, 1, '5a4430');
room.ellipse(305, 166, 6, 4, 'c89a38');
room.rect(299, 166, 13, 2, 'c89a38');
room.point(302, 163, 'fff0b0');
room.point(303, 163, 'f0d070');
room.rect(304, 160, 2, 3, '8a7030');
room.rect(303, 159, 4, 1, 'c8a850');

await room.save('room');

// Domino: ivory with a dark rim, a center bar and pips.
const dominoes = image(root, 5, 22);
dominoes.rect(0, 0, 5, 22, '3a3228');
dominoes.rect(1, 1, 3, 20, 'f4ead6');
dominoes.rect(1, 1, 1, 20, 'fffaf0');
dominoes.rect(1, 10, 3, 1, '6a5a48');
for (const [x, y] of [[2, 3], [2, 6], [2, 14], [2, 17]]) dominoes.point(x, y, '1a1612');
await dominoes.save('dominoes');

// Balls: polished steel, then red glass.
const balls = image(root, 20, 10);
const ball = (cx, deep, mid, light) => {
  for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
    const d = Math.hypot(x - 4.5, y - 4.5);
    if (d > 4.9) continue;
    const shade = Math.hypot(x - 3.2, y - 3.2) / 7;
    balls.point(cx + x, y, d > 4.1 ? deep : shade < 0.3 ? light : shade < 0.75 ? mid : deep);
  }
  balls.point(cx + 3, 2, 'ffffff');
};
ball(0, '4a5258', '9aa4ac', 'e4eaee');
ball(10, '8a1a22', 'd8403c', 'ff9a8a');
await balls.save('balls');
