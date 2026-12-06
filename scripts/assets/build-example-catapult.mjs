#!/usr/bin/env node
// Art for the example site's "투석기와 탑" game: a siege training yard at dusk, seen from the side.
// World 640 × 384, every picture shown at 2×. yard.png 320 × 192 background: the ground's top is texel row 172
// (world 344), and the tower's stone foundation is texels 195–305 × 160–172 (world 390–610 × 320–344). The catapult
// stands on the left: a forked wooden frame on a cart whose prong tips are at world (86, 242) and (114, 242); the stone
// waits between them at world (100, 248). The example gives the ground and the foundation one fixed body.
// tower.png 100 × 32: planks of 92, 76 and 60 × 5 texels in rows 0, 8 and 16, and a 6 × 30 post at x 92.
// props.png 32 × 16: a clay pot (0–10 × 0–14), a paper lantern (11–17 × 0–9), a stone (18–28 × 0–10), and particle
// pieces in row 11–14: clay shards (11–14), lantern sparks (15–18) and stone dust (19–22).
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('catapult');
const next = random(1453);

const yard = image(root, 320, 192);
// Dusk sky: deep violet above, warm orange at the horizon.
for (let y = 0; y < 172; y++) {
  const t = Math.min(1, y / 140);
  const r = Math.round(44 + (236 - 44) * t ** 1.4), g = Math.round(36 + (128 - 36) * t ** 1.8), b = Math.round(86 + (72 - 86) * t);
  for (let x = 0; x < 320; x++) yard.point(x, y, [r, g, b, 255]);
}
for (let i = 0; i < 40; i++) yard.point(Math.floor(next() * 320), Math.floor(next() * 50), [255, 240, 220, 120 + Math.floor(next() * 100)]);
// A low sun behind the hills.
yard.ellipse(232, 132, 18, 18, 'ffd890');
yard.ellipse(232, 132, 14, 14, 'fff0c0');
// Far hills and a castle on the left.
for (let x = 0; x < 320; x++) {
  const far = 132 + Math.round(6 * Math.sin(x / 23) + 4 * Math.sin(x / 9 + 1));
  for (let y = far; y < 172; y++) yard.point(x, y, '6a4060');
  const near = 148 + Math.round(5 * Math.sin(x / 31 + 2) + 3 * Math.sin(x / 13));
  for (let y = near; y < 172; y++) yard.point(x, y, '4a3048');
}
yard.rect(150, 112, 34, 26, '3a2440');
for (const [x, w, h] of [[146, 8, 34], [176, 8, 30], [161, 10, 40]]) {
  yard.rect(x, 138 - h, w, h, '3a2440');
  for (let i = 0; i < w; i += 3) yard.rect(x + i, 136 - h, 2, 2, '3a2440');
}
yard.rect(165, 104, 2, 6, 'ffd060');

// Ground: trampled grass over dirt.
for (let y = 172; y < 192; y++) for (let x = 0; x < 320; x++) {
  const n = Math.floor(next() * 3);
  yard.point(x, y, y < 175 ? [86 + n * 6, 112 + n * 6, 52, 255] : [104 - n * 6, 74 - n * 4, 48 - n * 3, 255]);
}
yard.rect(0, 172, 320, 1, 'a8c070');
for (let i = 0; i < 60; i++) yard.point(Math.floor(next() * 320), 170 + Math.floor(next() * 2), '6a8a40');

// The tower's stone foundation.
yard.rect(195, 160, 110, 12, '7a7a84');
for (let row = 0; row < 3; row++) {
  const y = 160 + row * 4;
  yard.rect(195, y, 110, 1, '9a9aa4');
  for (let x = 195 + (row % 2) * 6; x < 305; x += 12) yard.rect(x, y, 1, 4, '54545e');
}
yard.rect(195, 171, 110, 1, '44444c');

// The catapult: a forked frame on a two-wheeled cart, with a pile of stones beside it.
yard.rect(28, 156, 46, 6, '6e4424');
yard.rect(28, 156, 46, 1, 'a8703c');
for (const cx of [36, 66]) {
  yard.ellipse(cx, 166, 6, 6, '3a2414');
  yard.ellipse(cx, 166, 4, 4, '8a5a30');
  yard.rect(cx - 1, 165, 2, 2, '3a2414');
}
yard.rect(48, 132, 5, 25, '8a5a30');
yard.rect(48, 132, 1, 25, 'b07a44');
yard.polygon([[48, 134], [42, 121], [45, 120], [50, 131]], '8a5a30');
yard.polygon([[53, 134], [58, 121], [55, 120], [51, 131]], '8a5a30');
yard.rect(42, 119, 4, 3, '5a3a1c');
yard.rect(55, 119, 4, 3, '5a3a1c');
yard.line(30, 156, 48, 140, '6e4424');
for (const [x, y] of [[80, 168], [86, 168], [83, 165], [92, 169]]) {
  yard.ellipse(x, y, 3, 3, '6a6a70');
  yard.point(x - 1, y - 1, '9a9aa0');
}
await yard.save('yard');

// Tower timber: three planks and a post, with grain and dark ends.
const tower = image(root, 100, 32);
const timber = (x, y, w, h) => {
  tower.rect(x, y, w, h, 'b07a44');
  for (let i = 0; i < w * h / 6; i++) tower.point(x + Math.floor(next() * w), y + Math.floor(next() * h), '9a6636');
  tower.rect(x, y, w, 1, 'd8a46a');
  tower.rect(x, y + h - 1, w, 1, '6e4424');
  tower.rect(x, y, 1, h, '6e4424');
  tower.rect(x + w - 1, y, 1, h, '6e4424');
};
timber(0, 0, 92, 5);
timber(0, 8, 76, 5);
timber(0, 16, 60, 5);
timber(92, 0, 6, 30);
for (const y of [4, 25]) tower.rect(94, y, 2, 1, '3a3a40');
await tower.save('tower');

// Props: a clay pot, a paper lantern, a stone, and the particle pieces.
const props = image(root, 32, 16);
for (let y = 0; y < 14; y++) for (let x = 0; x < 10; x++) {
  const rim = y < 2 && x >= 2 && x <= 7, neck = y >= 2 && y < 4 && x >= 3 && x <= 6;
  const body = y >= 4 && ((x - 4.5) / 4.7) ** 2 + ((y - 8.6) / 5.2) ** 2 <= 1;
  if (!rim && !neck && !body) continue;
  const color = rim ? '8a4a2a' : y === 7 ? '8a4a2a' : x <= 2 ? 'e8a070' : x >= 7 ? '9a5230' : 'c8703f';
  props.point(x, y, color);
}
props.rect(13, 0, 2, 1, '3a2a1a');
props.rect(11, 1, 6, 7, 'e84a30');
props.rect(11, 1, 6, 1, '3a2a1a');
props.rect(11, 7, 6, 1, '3a2a1a');
props.rect(12, 2, 4, 5, 'ffb050');
props.rect(13, 3, 2, 3, 'fff0a0');
props.rect(13, 8, 2, 1, 'e8c040');
props.ellipse(23, 5, 5, 5, '6a6a72');
props.ellipse(22, 4, 3, 3, '8a8a94');
props.point(21, 2, 'c0c0c8');
props.rect(11, 11, 3, 3, 'c8703f');
props.point(11, 11, 'e8a070');
props.rect(15, 11, 3, 3, 'ffd060');
props.point(16, 12, 'ffffff');
props.rect(19, 11, 3, 3, 'a0a0a8');
await props.save('props');
