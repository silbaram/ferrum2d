#!/usr/bin/env node
// Art and sounds for the example site's "핀볼" example: a small night-harbor pinball table, "Lighthouse Cove".
// World 640 × 384, every picture shown at 1×. table.png 640 × 384 background: the playfield is x 184–432 with the
// plunger lane x 436–456 on the right; the rails below follow the colliders in the example's scene.json (center lines,
// 8 px wide). The left panel shows the lighthouse on its rocks, the right one the harbor; the HUD sits on their skies.
// props.png 256 × 96: (0, 0) buoy bumper and (32, 0) its lit frame, 32 × 32; (64, 0) lane lamp off and (80, 0) on,
// 16 × 16; (64, 16) ball 12 × 12; (76, 16) pivot bolt 12 × 12; (88, 16) plunger tip 18 × 10; (0, 32) left flipper and
// (0, 48) right flipper, 104 × 16 with the pivot in the middle; (112, 0) left slingshot, (146, 0) lit, (180, 0) right,
// (214, 0) lit, 34 × 68; (0, 64) a clear 4 × 4 cell for bodies drawn in the background.
// Sounds, 22050 Hz mono 16-bit: bell.wav (bumper buoy bell), snap.wav (slingshot), flip.wav (flipper), tick.wav (rail).
import {writeFile} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('pinball');
const next = random(5309);
const ink = '101624';

/** Rails as in scene.json: center lines, 4 px to each side. */
const RAILS = [
  [180, 44, 180, 404], [460, 44, 460, 404], [216, 12, 424, 12],
  [180, 48, 216, 12], [424, 12, 460, 48],
  [432, 100, 432, 404],
  [184, 278, 250, 326], [432, 278, 366, 326],
];
const POSTS = [251, 289, 327, 365];
const LANES = [270, 308, 346];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

const table = image(root, 640, 384);
// Night sky over both side panels, lighter toward the horizon, with stars.
for (let y = 0; y < 384; y++) {
  const sky = mix([12, 18, 40], [44, 58, 96], Math.min(1, y / 250));
  table.rect(0, y, 640, 1, [...sky, 255]);
}
for (let i = 0; i < 140; i++) {
  const x = Math.floor(next() * 640), y = Math.floor(next() * 210), bright = next();
  if (x > 150 && x < 490) continue;
  table.point(x, y, bright > 0.85 ? 'fff6d8' : [200, 214, 240, 80 + Math.floor(bright * 140)]);
}
// The sea along the bottom of the panels, with moonlit ripples.
for (let y = 262; y < 384; y++) {
  const deep = mix([34, 62, 98], [14, 28, 52], (y - 262) / 122);
  table.rect(0, y, 640, 1, [...deep, 255]);
}
for (let i = 0; i < 260; i++) {
  const x = Math.floor(next() * 640), y = 266 + Math.floor(next() * 116);
  table.rect(x, y, 3 + Math.floor(next() * 7), 1, [150, 190, 230, 40 + Math.floor(next() * 50)]);
}
// Moon over the harbor.
table.ellipse(560, 76, 14, 14, 'f2ecd0');
table.ellipse(565, 72, 11, 11, [44, 58, 96, 255]);

// Left panel: the lighthouse on its rocks, its beam sweeping out over the sea.
table.polygon([[96, 118], [0, 92], [0, 112]], [255, 236, 170, 36]);
table.polygon([[96, 118], [168, 70], [168, 100]], [255, 236, 170, 30]);
table.polygon([[20, 300], [40, 262], [70, 252], [112, 256], [140, 276], [156, 300], [156, 384], [10, 384]], '2a2f38');
table.polygon([[40, 262], [70, 252], [112, 256], [100, 268], [60, 272]], '3c4350');
for (let i = 0; i < 40; i++) table.rect(24 + Math.floor(next() * 126), 280 + Math.floor(next() * 100), 2 + Math.floor(next() * 4), 1, [70, 78, 92, 160]);
table.polygon([[84, 140], [108, 140], [114, 258], [78, 258]], 'e8e4da');
for (const y of [160, 200, 240]) table.polygon([[84 - (y - 140) * 0.075, y], [108 + (y - 140) * 0.075, y], [108 + (y + 16 - 140) * 0.075, y + 16], [84 - (y + 16 - 140) * 0.075, y + 16]], 'c23b33');
table.rect(98, 142, 8, 116, [0, 0, 0, 40]);
table.rect(80, 132, 32, 8, '2b3038');
table.rect(84, 112, 24, 20, '3a4048');
table.rect(86, 114, 20, 16, 'ffe48a');
table.rect(86, 114, 20, 3, 'fff6cc');
for (const x of [90, 96, 102]) table.rect(x, 114, 1, 16, '3a4048');
table.polygon([[82, 112], [96, 98], [110, 112]], 'c23b33');
table.rect(95, 94, 2, 5, '2b3038');
table.ellipse(96, 122, 22, 18, [255, 230, 140, 28]);
table.rect(88, 222, 6, 10, '2b3038');
table.rect(89, 223, 4, 8, 'ffd36a');

// Right panel: a stone pier with a lamp post and a moored boat.
table.polygon([[490, 282], [640, 270], [640, 300], [490, 306]], '5a5550');
table.rect(490, 300, 150, 6, '3c3934');
for (let x = 496; x < 640; x += 18) table.rect(x, 306, 6, 40, '3c3934');
for (let x = 492; x < 640; x += 12) table.line(x, 284 + Math.round((x - 490) * -0.08), x + 10, 283 + Math.round((x - 490) * -0.08), [120, 112, 100, 120]);
table.rect(600, 214, 3, 62, '2b3038');
table.rect(595, 206, 13, 10, '2b3038');
table.rect(597, 208, 9, 6, 'ffd36a');
table.ellipse(601, 211, 16, 14, [255, 220, 130, 26]);
table.polygon([[510, 318], [574, 318], [566, 334], [518, 334]], '8a3a2c');
table.rect(512, 316, 60, 3, 'e8e0cc');
table.rect(540, 286, 2, 32, 'd9d2c0');
table.polygon([[542, 288], [560, 312], [542, 312]], 'f2ecdc');
for (let i = 0; i < 6; i++) table.rect(514 + i * 10, 336 + (i % 2), 8, 1, [170, 200, 230, 70]);

// The cabinet: dark wood sides around the playfield.
table.rect(160, 0, 320, 384, '3b2618');
for (let y = 0; y < 384; y += 3) table.rect(160, y, 320, 1, [0, 0, 0, 22 + (y * 7) % 18]);
table.rect(160, 0, 2, 384, '6a4630');
table.rect(478, 0, 2, 384, '6a4630');

// The playfield: deep water from the lanes down to the drain, lighter toward the middle, with ripples.
const field = [[184, 50], [218, 16], [422, 16], [456, 50], [456, 384], [184, 384]];
table.polygon(field, '17406a');
for (let y = 0; y < 384; y++) for (let x = 176; x < 464; x++) {
  const glow = Math.max(0, 1 - Math.hypot((x - 308) / 150, (y - 170) / 190));
  if (glow > 0) table.point(x, y, [70, 150, 190, Math.round(70 * glow)]);
}
for (let i = 0; i < 230; i++) {
  const x = 186 + Math.floor(next() * 246), y = 20 + Math.floor(next() * 360);
  const w = 4 + Math.floor(next() * 9);
  table.line(x, y, x + w, y, [120, 200, 230, 46]);
  table.point(x + Math.floor(w / 2), y - 1, [160, 220, 240, 40]);
}
// The plunger lane: a darker channel with arrows pointing up.
table.rect(436, 100, 20, 284, '0f2a48');
for (let y = 150; y < 330; y += 36) {
  table.polygon([[446, y], [452, y + 8], [440, y + 8]], [255, 210, 110, 120]);
  table.rect(444, y + 8, 4, 8, [255, 210, 110, 90]);
}
// The plunger's spring under its tip (the tip is a sprite that moves).
table.rect(438, 372, 16, 12, '1a1a20');
for (let y = 373; y < 384; y += 3) table.line(439, y, 453, y + 1, 'b7b9bd');
// The drain: the water darkens toward the gap between the flippers.
for (let y = 330; y < 384; y++) table.rect(252, y, 112, 1, [6, 14, 28, Math.round(200 * (y - 330) / 54)]);
// Sand shoals under the inlane rails.
table.polygon([[184, 282], [250, 330], [250, 384], [184, 384]], 'c9a56a');
table.polygon([[432, 282], [366, 330], [366, 384], [432, 384]], 'c9a56a');
for (let i = 0; i < 160; i++) {
  const x = 186 + Math.floor(next() * 64), y = 300 + Math.floor(next() * 82);
  if (y > 282 + (x - 184) * 48 / 66 + 4) table.point(x, y, [150, 118, 70, 150]);
  const mx = 616 - x;
  if (y > 282 + (x - 184) * 48 / 66 + 4) table.point(mx, y, [150, 118, 70, 150]);
}
// A starfish and shells on each shoal.
const starfish = (cx, cy) => {
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + k * 2 * Math.PI / 5;
    table.line(cx, cy, Math.round(cx + Math.cos(a) * 5), Math.round(cy + Math.sin(a) * 5), 'e0704a');
  }
  table.ellipse(cx, cy, 1, 1, 'f08a5c');
};
starfish(204, 352); starfish(410, 362);
for (const [x, y] of [[226, 366], [214, 374], [394, 346], [424, 376]]) {
  table.ellipse(x, y, 2, 1, 'f2e6cc');
  table.point(x - 1, y, 'c9b48e');
}
// A compass rose between the bumpers and the flippers.
const rose = (cx, cy, r) => {
  table.ellipse(cx, cy, r, r, [230, 210, 150, 34]);
  table.ellipse(cx, cy, r - 3, r - 3, [23, 64, 106, 255]);
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    table.polygon([[cx + dx * r, cy + dy * r], [cx + dy * 5, cy - dx * 5], [cx - dy * 5, cy + dx * 5]], [235, 214, 160, 120]);
  }
  table.polygon([[cx, cy - r], [cx + 5, cy], [cx, cy], [cx - 5, cy]], [240, 120, 90, 150]);
};
rose(308, 236, 26);
// The lanes at the top: guides painted under the lamps.
for (const x of LANES) {
  table.rect(x - 9, 38, 18, 22, [8, 30, 54, 160]);
  table.polygon([[x, 64], [x + 4, 70], [x - 4, 70]], [255, 210, 110, 110]);
}

/** A rail along a center line: dark edge, brass face and a highlight on top. */
const rail = (x0, y0, x1, y1, half, face, light) => {
  const length = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / length, ny = (x1 - x0) / length;
  const ex = (x1 - x0) / length * half, ey = (y1 - y0) / length * half;
  const quad = h => [[x0 - ex + nx * h, y0 - ey + ny * h], [x1 + ex + nx * h, y1 + ey + ny * h], [x1 + ex - nx * h, y1 + ey - ny * h], [x0 - ex - nx * h, y0 - ey - ny * h]];
  table.polygon(quad(half + 1), ink);
  table.polygon(quad(half), face);
  table.line(Math.round(x0 - nx * (half - 1)), Math.round(y0 - ny * (half - 1)), Math.round(x1 - nx * (half - 1)), Math.round(y1 - ny * (half - 1)), light);
};
for (const [x0, y0, x1, y1] of RAILS) rail(x0, y0, x1, y1, 4, 'a87a3c', 'e6c27a');
for (const x of POSTS) rail(x, 34, x, 62, 2.5, 'c9cdd2', 'ffffff');
// Pegs where the posts meet the field.
for (const x of POSTS) { table.ellipse(x, 34, 3, 3, ink); table.ellipse(x, 34, 2, 2, 'e6c27a'); }
await table.save('table');

const props = image(root, 256, 96);
/** The buoy bumper seen from above: a red float with a white band and a dark bell cap; lit, it glows. */
const buoy = (ox, lit) => {
  const cx = ox + 16, cy = 16;
  if (lit) props.ellipse(cx, cy, 15, 15, [255, 236, 140, 120]);
  props.ellipse(cx, cy, 14, 14, ink);
  props.ellipse(cx, cy, 13, 13, lit ? 'ff6a4a' : 'c8362c');
  props.ellipse(cx, cy, 10, 10, lit ? 'fff6e0' : 'e8e0d2');
  props.ellipse(cx, cy, 7, 7, lit ? 'ff6a4a' : 'c8362c');
  props.ellipse(cx, cy, 4, 4, lit ? 'ffe48a' : '3a3f48');
  props.ellipse(cx - 1, cy - 1, 1, 1, lit ? 'ffffff' : '8a919c');
  for (const [dx, dy] of [[-9, -6], [-6, -9]]) props.point(cx + dx, cy + dy, lit ? 'ffffff' : 'ff9a80');
};
buoy(0, false); buoy(32, true);
/** A lane lamp in a brass bezel. */
const lamp = (ox, lit) => {
  props.ellipse(ox + 8, 8, 7, 7, ink);
  props.ellipse(ox + 8, 8, 6, 6, 'a87a3c');
  props.ellipse(ox + 8, 8, 4, 4, lit ? 'ffe066' : '5a4a26');
  if (lit) { props.ellipse(ox + 8, 8, 2, 2, 'fffbe6'); props.point(ox + 6, 6, 'ffffff'); }
  else props.point(ox + 6, 6, '8a7444');
};
lamp(64, false); lamp(80, true);
// Steel ball with a highlight.
props.ellipse(70, 22, 5, 5, '3c4450');
props.ellipse(70, 22, 4, 4, 'a9b2bd');
props.ellipse(69, 21, 2, 2, 'dfe6ee');
props.point(68, 20, 'ffffff');
// Pivot bolt.
props.ellipse(82, 22, 5, 5, ink);
props.ellipse(82, 22, 4, 4, 'c9a25a');
props.ellipse(82, 22, 2, 2, 'f0d898');
props.line(80, 22, 84, 22, '6a4a20');
// Plunger tip.
props.rect(88, 16, 18, 10, ink);
props.rect(89, 17, 16, 8, 'b8862e');
props.rect(89, 17, 16, 2, 'f0c870');
props.rect(89, 23, 16, 2, '7a5418');
/** A flipper with the pivot at the cell's middle (52, 8): round base, tapering arm, red rubber edge. */
const flipper = (oy, sign) => {
  const px = 52, py = oy + 8, tip = px + 46 * sign;
  const body = c => {
    props.ellipse(px, py, 6, 6, c);
    props.ellipse(tip, py, 3, 3, c);
    props.polygon([[px, py - 6], [tip, py - 3], [tip, py + 3], [px, py + 6]], c);
  };
  body(ink);
  props.ellipse(px, py, 5, 5, 'f4f1ea');
  props.ellipse(tip, py, 2, 2, 'f4f1ea');
  props.polygon([[px, py - 5], [tip, py - 2], [tip, py + 2], [px, py + 5]], 'f4f1ea');
  props.polygon([[px, py + 2], [tip, py + 1], [tip, py + 2], [px, py + 5]], 'd2402f');
  props.line(px, py - 4, tip, py - 2, 'ffffff');
  props.ellipse(px, py, 2, 2, 'c9a25a');
};
flipper(32, 1); flipper(48, -1);
/** A slingshot: a triangle with a rubber band along the face toward the middle. */
const sling = (ox, sign, lit) => {
  const cx = ox + 17, cy = 34;
  const p = [[cx - 14 * sign, cy - 31], [cx - 14 * sign, cy + 13], [cx + 14 * sign, cy + 31]];
  props.polygon(p, ink);
  const inner = [[cx - 12 * sign, cy - 26], [cx - 12 * sign, cy + 11], [cx + 9 * sign, cy + 25]];
  props.polygon(inner, '2c5a86');
  props.line(cx - 10 * sign, cy - 14, cx - 10 * sign, cy + 8, '6fa8d0');
  for (let i = 0; i < 4; i++) props.point(cx - 8 * sign + i * 2 * sign, cy + 4 + i * 2, 'e6c27a');
  // The band: from the top corner to the bottom corner along the face toward the field.
  const band = lit ? 'fff27a' : 'f4f1ea';
  for (const d of [0, 1]) props.line(cx - 14 * sign + d * sign, cy - 31 + d, cx + 14 * sign - d * sign, cy + 31 - d, band);
  props.line(cx - 12 * sign, cy - 29, cx + 12 * sign, cy + 29, lit ? 'ffffff' : 'd8d2c4');
  for (const [x, y] of [[cx - 14 * sign, cy - 31], [cx + 14 * sign, cy + 31], [cx - 14 * sign, cy + 13]]) {
    props.ellipse(x, y, 2, 2, ink); props.point(x, y, 'e6c27a');
  }
};
sling(112, 1, false); sling(146, 1, true); sling(180, -1, false); sling(214, -1, true);
await props.save('props');

// Particle sheet: 0 a spray drop, 1 a star spark.
const bits = image(root, 16, 8);
bits.ellipse(4, 4, 2, 2, 'bfeaff');
bits.point(3, 3, 'ffffff');
bits.line(12, 1, 12, 7, 'fff1a0');
bits.line(9, 4, 15, 4, 'fff1a0');
bits.point(12, 4, 'ffffff');
await bits.save('bits');

// Sounds: short and the same on every build.
const RATE = 22050;
async function wav(name, samples) {
  const wave = Buffer.alloc(44 + 2 * samples.length);
  wave.write('RIFF', 0); wave.writeUInt32LE(wave.length - 8, 4); wave.write('WAVEfmt ', 8);
  wave.writeUInt32LE(16, 16); wave.writeUInt16LE(1, 20); wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(RATE, 24); wave.writeUInt32LE(RATE * 2, 28); wave.writeUInt16LE(2, 32); wave.writeUInt16LE(16, 34);
  wave.write('data', 36); wave.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((value, i) => wave.writeInt16LE(Math.round(32767 * Math.max(-1, Math.min(1, value))), 44 + i * 2));
  await writeFile(root + name + '.wav', wave);
}
const normalize = (samples, peak) => { const max = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1; return samples.map(v => v * peak / max); };
/** Partials as [hz, gain, decay per second], a noise burst at the start, and short fades against clicks. */
function hit(seconds, partials, noise, seed) {
  const rng = random(seed), out = new Float64Array(Math.round(seconds * RATE));
  let low = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    let value = 0;
    for (const [hz, gain, decay] of partials) value += Math.sin(2 * Math.PI * hz * t) * gain * Math.exp(-t * decay);
    low += noise.smooth * ((rng() * 2 - 1) - low);
    value += low * noise.gain * Math.exp(-t * noise.decay);
    out[i] = value * Math.min(1, i / 30) * Math.min(1, (out.length - i) / 200);
  }
  return out;
}
// Buoy bell: a bright bell that rings on a little.
await wav('bell', normalize(hit(0.8, [[784, 0.8, 5], [1976, 0.5, 7], [2637, 0.3, 10], [3920, 0.15, 14]], {gain: 0.6, decay: 200, smooth: 0.8}, 7), 0.7));
// Slingshot: a rubber snap, a low thump under a quick noise burst.
await wav('snap', normalize(hit(0.18, [[210, 1, 30], [420, 0.4, 45]], {gain: 1.8, decay: 70, smooth: 0.5}, 23), 0.75));
// Flipper: a short wooden tock.
await wav('flip', normalize(hit(0.1, [[150, 1, 60], [360, 0.5, 80]], {gain: 1.4, decay: 120, smooth: 0.35}, 31), 0.7));
// Rail: a light metal tick.
await wav('tick', normalize(hit(0.08, [[2300, 0.6, 70], [3400, 0.3, 90]], {gain: 1, decay: 300, smooth: 0.9}, 53), 0.5));
