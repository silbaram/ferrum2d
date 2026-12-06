#!/usr/bin/env node
// Art for the example site's "차량" example: a farm road over rolling hills on a bright afternoon, seen from the side.
// The course is 2560 × 384 world units and every picture is shown at 2×, so hills.png is 1280 × 192. Its ground
// follows ROAD below: key points joined by half a cosine and sampled every 16 world units, then straight between the
// samples. The example builds its ground pieces from the same ROAD, so keep the two in step. A start sign stands at
// x 70 and the checkered finish flag at x 1220 (world 140 and 2440), with a numbered post every 25 m and a stack of
// hay bales closing each end.
// truck.png 48 × 24: a cargo truck facing right, its origin at the center (24, 12). The open bed's floor top is at
// y 12 from x 1 to 28 behind a low side panel and tailgate (y 9–12, the tailgate at x 1–4); the cab spans x 25–47 from
// y 1, and the chassis rail runs along y 16–18. The wheel arches are centered at x 9 and 39.
// wheel.png 12 × 12 tire with a spoked rim, hub.png 4 × 4 axle cap, crate.png and iron.png 12 × 12 cargo crates.
// The example draws the suspension springs and the wheels' ground marks over the picture itself.
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('vehicle');
const next = random(4127), ink = '263038';
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const hex = c => [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];

/** The road in world units, the same list as ROAD in examples/site/src/examples/vehicle/index.ts. */
const ROAD = [[0, 320], [170, 320], [200, 315], [230, 320], [262, 314], [294, 320], [324, 315], [354, 320], [440, 320],
  [760, 252], [800, 248], [840, 252], [880, 246], [920, 252], [980, 250], [1200, 330], [1260, 330], [1320, 310],
  [1380, 330], [1440, 330], [1500, 306], [1560, 330], [1640, 330], [1780, 288], [1800, 286], [1810, 304], [1880, 312],
  [1940, 298], [2000, 312], [2060, 296], [2120, 312], [2160, 312], [2380, 258], [2560, 258]];
function eased(x) {
  let i = 0;
  while (i < ROAD.length - 2 && ROAD[i + 1][0] <= x) i++;
  const [x0, y0] = ROAD[i], [x1, y1] = ROAD[i + 1], t = (x - x0) / (x1 - x0);
  return y0 + (y1 - y0) * (1 - Math.cos(Math.PI * t)) / 2;
}
const SURFACE = Array.from({length: 161}, (_, i) => [i * 16, Math.round(eased(i * 16) * 10) / 10]);
/** Ground height in texels at a texel column, along the same straight pieces as the colliders. */
function groundAt(tx) {
  const x = (tx + 0.5) * 2, i = Math.min(159, Math.floor(x / 16));
  const [x0, y0] = SURFACE[i], [x1, y1] = SURFACE[i + 1];
  return (y0 + (y1 - y0) * (x - x0) / (x1 - x0)) / 2;
}

const W = 1280, H = 192;
const hills = image(root, W, H);
for (let y = 0; y < H; y++) hills.rect(0, y, W, 1, [...mix(hex('78b0d8'), hex('d5eae6'), Math.min(1, y / 130)), 255]);
// Soft clouds drift over the whole course.
for (let i = 0; i < 26; i++) {
  const cx = Math.floor(next() * W), cy = 12 + Math.floor(next() * 46), w = 4 * (3 + Math.floor(next() * 5));
  for (let k = 0; k < 4; k++) hills.ellipse(cx + k * (w / 4) - w / 2, cy - (k % 2), w / 4 + 2, 3 + (k % 2), [255, 255, 255, 120]);
  hills.rect(cx - w / 2 - 2, cy + 3, w + 6, 1, [255, 255, 255, 90]);
}
// Far blue ridges, then nearer green hills with hedges, trees and a farm or two.
const band = (seed, base, amp, color, rough) => {
  const r = random(seed), tops = [];
  let drift = 0;
  for (let x = 0; x < W; x++) {
    drift = Math.max(-6, Math.min(6, drift + (r() - 0.5) * rough));
    const y = Math.round(base - amp * (0.5 + 0.5 * Math.sin(x / 47 + seed)) * (0.6 + 0.4 * Math.sin(x / 131 + seed * 3)) + drift);
    hills.rect(x, y, 1, H - y, color);
    tops.push(y);
  }
  return tops;
};
band(3, 100, 34, '9db8c8', 0.6);
const mid = band(8, 122, 26, '8fb377', 0.4);
for (let x = 0; x < W; x++) hills.rect(x, mid[x], 1, 1, 'a9c98a');
for (let i = 0; i < 70; i++) {
  const x = Math.floor(next() * W), y = mid[x];
  if (i % 5 === 0) {
    hills.rect(x - 1, y - 7, 2, 7, '6e5a46');
    hills.ellipse(x, y - 9, 4, 4, '5f8a4e');
    hills.ellipse(x - 1, y - 10, 2, 2, '7aa45f');
  } else hills.ellipse(x, y - 1, 2 + (i % 3), 2, '76a062');
}
for (const fx of [210, 640, 1010]) {
  const y = mid[fx];
  hills.rect(fx - 9, y - 10, 18, 10, 'b5655a');
  hills.polygon([[fx - 11, y - 10], [fx, y - 17], [fx + 11, y - 10]], '7a4a43');
  hills.rect(fx - 3, y - 6, 5, 6, '5b3a36');
  hills.rect(fx + 4, y - 8, 3, 3, 'f0d48a');
  hills.rect(fx + 12, y - 14, 4, 14, 'c9c1a8');
  hills.ellipse(fx + 13, y - 14, 2, 1, 'a39c86');
}
for (let x = 0; x < W; x += 3) hills.rect(x, mid[x] + 4 + (x % 7 === 0 ? 1 : 0), 1, 1, [70, 110, 70, 90]);
// The road: a grassy rim over packed dirt with stones, darker with depth.
for (let x = 0; x < W; x++) {
  const top = groundAt(x), start = Math.floor(top);
  for (let y = start; y < H; y++) {
    const d = y - top;
    let c;
    if (d < 1) c = '8cc05a';
    else if (d < 3) c = '6ea446';
    else if (d < 4) c = '4f7d3a';
    else c = [...mix(hex('9a7650'), hex('5f4434'), Math.min(1, (d - 4) / 60)), 255];
    hills.point(x, y, c);
  }
  if (x % 4 === 1) hills.point(x, start - 1, [140, 192, 90, 160]);
}
for (let i = 0; i < 900; i++) {
  const x = Math.floor(next() * W), y = Math.floor(groundAt(x)) + 5 + Math.floor(next() * 80);
  if (y < H) hills.rect(x, y, 1 + Math.floor(next() * 3), 1, next() < 0.5 ? '7d5d41' : 'b08a5e');
}
for (let i = 0; i < 40; i++) {
  const x = Math.floor(next() * W), y = Math.floor(groundAt(x)) + 8 + Math.floor(next() * 60);
  if (y < H - 3) { hills.ellipse(x, y, 2, 1, '8c8478'); hills.point(x - 1, y - 1, 'b3ab9b'); }
}
// Distance posts every 25 m (400 world units), each with one more notch than the last.
for (let k = 1; k <= 5; k++) {
  const x = k * 200, y = Math.floor(groundAt(x));
  hills.rect(x - 1, y - 12, 3, 12, ink);
  hills.rect(x, y - 11, 1, 11, 'e9e1c8');
  for (let n = 0; n < k; n++) hills.rect(x - 1, y - 10 + n * 2, 3, 1, 'c0563f');
}
// Start sign with an arrow, and the checkered finish flag.
{
  const x = 70, y = Math.floor(groundAt(x));
  hills.rect(x, y - 22, 2, 22, '6e5640');
  hills.polygon([[x - 6, y - 24], [x + 8, y - 24], [x + 12, y - 20], [x + 8, y - 16], [x - 6, y - 16]], ink);
  hills.polygon([[x - 5, y - 23], [x + 8, y - 23], [x + 11, y - 20], [x + 8, y - 17], [x - 5, y - 17]], 'e7c76c');
  hills.rect(x - 2, y - 20, 8, 1, '8a6a3a');
}
{
  const x = 1220, y = Math.floor(groundAt(x));
  hills.rect(x, y - 34, 2, 34, ink);
  hills.rect(x, y - 33, 1, 33, 'd9d9d0');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) hills.rect(x + 2 + c * 2, y - 33 + r * 2, 2, 2, (r + c) % 2 ? ink : 'f4f2e8');
  hills.rect(x + 2, y - 25, 12, 1, [0, 0, 0, 60]);
}
// Hay bales close both ends of the road.
for (const x0 of [0, 1272]) {
  const y = Math.floor(groundAt(x0 + 4));
  for (let r = 0; r < 3; r++) {
    hills.rect(x0, y - 8 - r * 8, 8, 8, '8f7436');
    hills.rect(x0 + 1, y - 7 - r * 8, 6, 6, 'd6b85c');
    hills.rect(x0 + 1, y - 5 - r * 8, 6, 1, 'b89a46');
  }
}
await hills.save('hills');

// The truck, facing right: open bed at the back, cab at the front.
const truck = image(root, 48, 24);
truck.rect(1, 9, 3, 7, ink);
truck.rect(2, 10, 1, 5, 'c75a3f');
truck.rect(1, 12, 27, 4, ink);
truck.rect(2, 13, 25, 2, 'c75a3f');
truck.rect(2, 13, 25, 1, 'e07a56');
for (const x of [6, 12, 18, 24]) truck.point(x, 14, '8e3f30');
truck.rect(4, 9, 22, 3, ink);
truck.rect(5, 10, 20, 1, 'b14f38');
for (const x of [9, 15, 21]) truck.point(x, 10, '8e3f30');
truck.polygon([[25, 16], [25, 3], [27, 1], [37, 1], [43, 7], [47, 8], [47, 16]], ink);
truck.polygon([[26, 15], [26, 4], [28, 2], [36, 2], [42, 8], [46, 9], [46, 15]], 'd8663f');
truck.polygon([[29, 4], [35, 4], [39, 8], [29, 8]], '9fd0dc');
truck.rect(29, 4, 2, 4, 'cfeaf0');
truck.rect(26, 9, 20, 1, 'a94b33');
truck.rect(32, 10, 3, 1, ink);
truck.rect(44, 10, 2, 2, 'f6e08c');
truck.rect(26, 2, 2, 13, 'b85237');
truck.rect(0, 16, 48, 2, ink);
truck.rect(1, 16, 46, 1, '4a5560');
for (const cx of [9, 39]) {
  truck.rect(cx - 8, 15, 16, 2, ink);
  truck.rect(cx - 7, 15, 14, 1, '5e6a73');
}
truck.rect(46, 13, 2, 3, 'b9c2c4');
truck.rect(0, 14, 1, 2, 'e05a4a');
await truck.save('truck');

const wheel = image(root, 12, 12);
for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
  const dx = x + 0.5 - 6, dy = y + 0.5 - 6, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  if (r > 6) continue;
  let c = r > 5.3 ? ink : r > 3.4 ? (Math.floor((a + Math.PI) / (Math.PI / 6)) % 2 ? '3b434a' : '4a545c') : r > 3 ? '2f363c' : '9aa6aa';
  if (r <= 3 && r > 1 && Math.abs(Math.sin(2 * a)) < 0.35) c = '6c777c';
  wheel.point(x, y, c);
}
wheel.point(4, 4, 'd7dddc');
wheel.rect(5, 5, 2, 2, '4b555b');
await wheel.save('wheel');

const hub = image(root, 4, 4);
hub.rect(1, 0, 2, 4, ink); hub.rect(0, 1, 4, 2, ink);
hub.rect(1, 1, 2, 2, 'c9a44a');
hub.point(1, 1, 'f1d98a');
await hub.save('hub');

/** A 12 × 12 crate: a dark rim, planks or plates, and corner bolts. */
async function crate(name, face, light, band, bolt) {
  const box = image(root, 12, 12);
  box.rect(0, 0, 12, 12, ink);
  box.rect(1, 1, 10, 10, face);
  box.rect(1, 1, 10, 1, light);
  box.rect(1, 5, 10, 2, band);
  box.rect(1, 10, 10, 1, [0, 0, 0, 50]);
  for (const [x, y] of [[2, 2], [9, 2], [2, 9], [9, 9]]) box.point(x, y, bolt);
  await box.save(name);
}
await crate('crate', 'c8955a', 'e2b47a', '3f7f86', '6d5844');
await crate('iron', '6f7c86', '9aa7b0', '4a545c', 'd2d9dc');
