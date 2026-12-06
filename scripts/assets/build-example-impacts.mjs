#!/usr/bin/env node
// Art and sounds for the example site's "충돌 충격과 효과" example: a loading-dock storeroom seen from the side.
// World 640 × 384, every picture shown at 2×. dock.png 320 × 192 background: the floor's top is texel row 172 (world
// 344), the outer 8 texel columns on each side are steel columns, and a steel rack shelf's deck spans x 240–312,
// rows 120–126 (world 480–624, 240–252). The example cuts the floor, the two columns and the shelf deck out of dock.png
// as the fixed bodies. crates.png three 16 × 16 cells, centered: 0 wooden crate, 1 steel case, 2 glass case.
// bits.png three 8 × 8 particle cells: 0 a wood splinter, 1 a spark, 2 a glass shard.
// Sounds, 22050 Hz mono 16-bit, one short hit each: thud.wav (wood), clang.wav (steel), clink.wav (glass).
// The storeroom has a roller shutter, a hoist beam, a hanging lamp and handling signs; the middle of the room stays
// plain so the crates and the hit marks read clearly.
import {writeFile} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('impacts');
const next = random(9187), ink = '262c33';

const dock = image(root, 320, 192);
// Corrugated steel above, concrete block below, both lit from the lamp in the middle.
for (let y = 0; y < 172; y++) for (let x = 0; x < 320; x++) {
  const light = Math.max(0, 1 - Math.hypot((x - 168) / 190, (y - 30) / 150));
  const ridge = x % 6 === 0 ? -9 : x % 6 === 1 ? 7 : x % 6 === 4 ? -3 : 0;
  if (y < 118) dock.point(x, y, [72 + ridge + Math.round(34 * light), 86 + ridge + Math.round(28 * light), 98 + ridge + Math.round(18 * light), 255]);
  else dock.point(x, y, [118 + Math.round(30 * light), 112 + Math.round(26 * light), 101 + Math.round(16 * light), 255]);
}
for (let y = 124, row = 0; y < 172; y += 8, row++) {
  dock.rect(0, y, 320, 1, [70, 64, 58, 120]);
  for (let x = row % 2 * 12; x < 320; x += 24) dock.rect(x, y, 1, 8, [70, 64, 58, 100]);
}
dock.rect(0, 116, 320, 2, '59606a');
dock.rect(0, 118, 320, 1, 'a7a399');
for (let i = 0; i < 520; i++) dock.rect(Math.floor(next() * 320), 120 + Math.floor(next() * 52), 1 + Math.floor(next() * 3), 1, [64, 58, 52, 40]);
for (let i = 0; i < 260; i++) dock.rect(Math.floor(next() * 320), Math.floor(next() * 116), 1, 1 + Math.floor(next() * 3), [40, 50, 60, 36]);

// Roller shutter on the left with its hood, guide rails and a striped bottom bar.
dock.rect(18, 26, 96, 9, '39424c');
dock.rect(19, 27, 94, 6, '6b7783');
dock.rect(19, 27, 94, 1, '9aa6ad');
for (const x of [20, 108]) { dock.rect(x, 35, 4, 137, '3a434c'); dock.rect(x + 1, 35, 1, 137, '87929a'); }
for (let y = 35; y < 162; y += 5) {
  dock.rect(24, y, 84, 5, '8c949a');
  dock.rect(24, y, 84, 1, 'b4bbbc');
  dock.rect(24, y + 4, 84, 1, '626b73');
}
for (let x = 24; x < 108; x += 8) dock.polygon([[x, 162], [x + 4, 162], [x + 8, 171], [x + 4, 171]], 'e0b440');
dock.rect(24, 162, 84, 10, [30, 30, 30, 90]);
for (let x = 24; x < 108; x += 8) dock.polygon([[x, 162], [x + 4, 162], [x + 8, 172], [x + 4, 172]], 'd6a93a');
dock.rect(60, 150, 12, 3, '4b535b');
dock.rect(61, 150, 10, 1, 'a8afb0');

// Hoist beam along the top with a trolley and a hanging hook over the middle of the room.
dock.rect(0, 6, 320, 3, '2d343c');
dock.rect(0, 9, 320, 4, '58626c');
dock.rect(0, 9, 320, 1, '9aa3a8');
dock.rect(0, 13, 320, 2, '2d343c');
for (let x = 4; x < 320; x += 20) dock.point(x, 11, 'c5c9c4');
dock.rect(186, 15, 16, 6, '3a424b');
dock.rect(187, 16, 14, 3, 'c58a32');
dock.rect(187, 16, 14, 1, 'e8b45c');
for (let y = 21; y < 48; y += 3) { dock.rect(193, y, 2, 2, '9aa0a0'); dock.point(193, y + 2, '575e62'); }
dock.polygon([[190, 48], [197, 48], [197, 52], [195, 56], [192, 56], [192, 53], [190, 52]], '3a424b');
dock.rect(191, 49, 5, 2, 'd8a347');

// The lamp hangs from the beam and throws a soft cone.
dock.rect(140, 15, 1, 14, '2d343c');
dock.polygon([[132, 29], [149, 29], [154, 35], [127, 35]], '3c5248');
dock.rect(130, 34, 22, 2, 'f5dca0');
for (let y = 36; y < 110; y++) {
  const spread = Math.floor((y - 34) * 0.55) + 10;
  dock.rect(141 - spread, y, spread * 2, 1, [252, 226, 160, Math.round(26 * (110 - y) / 74)]);
}

// Handling signs: this side up, fragile (a glass), and keep dry (an umbrella) — pictures only, no words.
const sign = (x, y) => { dock.rect(x, y, 18, 18, ink); dock.rect(x + 1, y + 1, 16, 16, 'e4dcc4'); dock.rect(x + 1, y + 15, 16, 2, 'c8bea2'); };
sign(132, 64);
for (const ax of [137, 143]) { dock.rect(ax, 69, 1, 9, '2b2b2b'); dock.polygon([[ax - 2, 71], [ax + 0.5, 67], [ax + 3, 71]], '2b2b2b'); }
dock.rect(135, 78, 12, 1, '2b2b2b');
sign(156, 64);
dock.polygon([[160, 67], [170, 67], [169, 72], [166, 74], [164, 74], [161, 72]], '2b2b2b');
dock.rect(164, 74, 2, 4, '2b2b2b');
dock.rect(161, 78, 8, 1, '2b2b2b');
dock.line(163, 68, 165, 71, 'e4dcc4');
sign(180, 64);
dock.polygon([[183, 73], [184, 69], [189, 66], [194, 69], [195, 73]], '2b2b2b');
dock.rect(189, 73, 1, 5, '2b2b2b');
dock.rect(187, 77, 2, 1, '2b2b2b');
for (let i = 0; i < 4; i++) dock.point(184 + i * 3, 79 - (i % 2), '4d7fb0');

// A clipboard and a wall clock between the shutter and the signs.
dock.rect(122, 92, 12, 15, '6a4c32');
dock.rect(123, 94, 10, 12, 'e9e4d2');
dock.rect(126, 91, 4, 3, 'a7a7a2');
for (let y = 97; y < 105; y += 2) dock.rect(124, y, 7 - (y % 4), 1, '8a8679');
dock.ellipse(222, 48, 9, 9, ink);
dock.ellipse(222, 48, 8, 8, 'ebe6d6');
for (let i = 0; i < 12; i++) dock.point(222 + Math.round(6.5 * Math.cos(i * Math.PI / 6)), 48 + Math.round(6.5 * Math.sin(i * Math.PI / 6)), '6d6a60');
dock.line(222, 48, 222, 43, '2b2b2b');
dock.line(222, 48, 226, 50, '2b2b2b');

// Steel rack on the right: two posts and a deck at rows 120–126, with stored cartons on a lower shelf.
for (const px of [242, 304]) {
  dock.rect(px, 92, 6, 80, ink);
  dock.rect(px + 1, 92, 4, 80, '2f6f9e');
  dock.rect(px + 1, 92, 1, 80, '5b97c2');
  for (let y = 96; y < 172; y += 6) dock.point(px + 3, y, '173a55');
}
dock.rect(244, 92, 62, 3, 'c46a2c');
dock.rect(244, 92, 62, 1, 'e9934f');
for (const [cx, w, h] of [[252, 14, 12], [268, 18, 16], [289, 12, 10]]) {
  dock.rect(cx, 172 - h - 18, w, h, '7a5a3a');
  dock.rect(cx + 1, 172 - h - 17, w - 2, h - 2, 'b48a5a');
  dock.rect(cx + w / 2 - 1, 172 - h - 17, 2, h - 2, 'd8b077');
}
dock.rect(244, 154, 62, 3, 'c46a2c');
dock.rect(244, 154, 62, 1, 'e9934f');
// The deck itself: steel plate with an orange beam front, rows 120–126.
dock.rect(240, 120, 72, 6, ink);
dock.rect(240, 120, 72, 2, 'b9c1c4');
dock.rect(240, 122, 72, 3, 'c46a2c');
dock.rect(240, 122, 72, 1, 'e9934f');
for (let px = 244; px < 312; px += 10) dock.point(px, 123, '7a3d16');

// Concrete floor with a painted safety line and expansion joints.
dock.rect(0, 172, 320, 20, '8f8a80');
dock.rect(0, 172, 320, 1, 'c7c1b2');
dock.rect(0, 173, 320, 2, 'd9b33e');
dock.rect(0, 175, 320, 1, '7d6a2c');
for (let x = 20; x < 320; x += 60) dock.rect(x, 176, 1, 16, '6e6a62');
for (let i = 0; i < 300; i++) dock.rect(Math.floor(next() * 320), 176 + Math.floor(next() * 16), 1 + Math.floor(next() * 2), 1, next() < .5 ? '99948a' : '807b72');
dock.rect(0, 186, 320, 6, [40, 38, 34, 60]);

// Steel columns at both ends.
for (const cx of [0, 312]) {
  dock.rect(cx, 0, 8, 192, ink);
  dock.rect(cx + 1, 0, 6, 192, '5c6670');
  dock.rect(cx + 2, 0, 1, 192, '96a1a8');
  dock.rect(cx + 6, 0, 1, 192, '3c444c');
  for (let y = 18; y < 192; y += 30) { dock.rect(cx, y, 8, 3, '444d56'); dock.point(cx + 2, y + 1, 'b8c0c2'); dock.point(cx + 5, y + 1, 'b8c0c2'); }
}
await dock.save('dock');

// Crates: wood, steel, glass; 16 × 16 each, dark outline, lit from the upper left.
const crates = image(root, 48, 16);
// Wood: four planks, a frame and a diagonal brace.
crates.rect(0, 0, 16, 16, '3a2a1e');
crates.rect(1, 1, 14, 14, 'a8743f');
for (const y of [4, 8, 11]) crates.rect(1, y, 14, 1, '7f5530');
for (let y = 1; y < 15; y++) if (y % 3 === 1) crates.point(1 + (y * 5) % 13, y, 'c08a52');
crates.line(2, 13, 13, 2, '6a4426');
crates.line(3, 13, 13, 3, 'd8a568');
for (const [fx, fy, w, h] of [[1, 1, 14, 2], [1, 13, 14, 2], [1, 1, 2, 14], [13, 1, 2, 14]]) crates.rect(fx, fy, w, h, 'c99358');
crates.rect(1, 1, 14, 1, 'e6b578');
crates.rect(1, 1, 1, 14, 'e6b578');
for (const [px, py] of [[2, 2], [13, 2], [2, 13], [13, 13]]) crates.point(px, py, '5b3d24');
// Steel case: riveted plate with a hazard band.
crates.rect(16, 0, 16, 16, '22292f');
crates.rect(17, 1, 14, 14, '8293a0');
crates.rect(17, 1, 14, 1, 'c4cfd5');
crates.rect(17, 1, 1, 14, 'b1bec6');
crates.rect(30, 1, 1, 14, '5a6874');
crates.rect(17, 14, 14, 1, '5a6874');
for (let i = 0; i < 14; i += 4) crates.polygon([[17 + i, 6], [19 + i, 6], [21 + i, 10], [19 + i, 10]], '2b2b2b');
crates.rect(17, 6, 14, 4, [226, 182, 58, 255]);
for (let i = -2; i < 16; i += 4) crates.polygon([[17 + i, 10], [19 + i, 10], [23 + i, 6], [21 + i, 6]].map(([px, py]) => [Math.max(17, Math.min(31, px)), py]), '2e2e2e');
crates.rect(17, 5, 14, 1, '5a6874');
crates.rect(17, 10, 14, 1, 'aab6bd');
for (const [px, py] of [[19, 3], [28, 3], [19, 12], [28, 12]]) { crates.point(px, py, 'e1e7ea'); crates.point(px + 1, py + 1, '4d5963'); }
// Glass case: thin frame, pale glass with highlights and two bottles inside.
crates.rect(32, 0, 16, 16, '254650');
crates.rect(33, 1, 14, 14, 'a9dce4');
crates.rect(33, 9, 14, 6, '93ccd6');
for (const bx of [36, 42]) {
  crates.rect(bx, 7, 3, 7, '5fa48f');
  crates.rect(bx + 1, 5, 1, 2, '5fa48f');
  crates.point(bx, 8, '9fdcc4');
}
crates.line(34, 6, 38, 2, 'f4fdfd');
crates.line(34, 8, 40, 2, 'e1f6f8');
crates.line(41, 13, 45, 9, 'e1f6f8');
crates.rect(33, 1, 14, 1, '5b93a1');
crates.rect(33, 14, 14, 1, '3f7482');
crates.rect(33, 1, 1, 14, '5b93a1');
crates.rect(46, 1, 1, 14, '3f7482');
await crates.save('crates');

// Particle cells, drawn in their own colors (the presets keep a white tint).
const bits = image(root, 24, 8);
bits.line(1, 6, 6, 1, 'b47a42');
bits.line(2, 6, 6, 2, 'e0ad6c');
bits.point(1, 7, '6e4a2a');
bits.rect(11, 2, 2, 4, 'fff1a8');
bits.rect(10, 3, 4, 2, 'fff1a8');
bits.rect(11, 3, 2, 2, 'ffffff');
bits.point(9, 3, 'ffb340'); bits.point(14, 4, 'ffb340'); bits.point(12, 1, 'ffb340'); bits.point(11, 6, 'ffb340');
bits.polygon([[17, 1], [23, 2], [19, 7]], 'bfeef4');
bits.line(18, 1, 22, 2, 'ffffff');
bits.line(18, 2, 19, 6, '7fc3cf');
await bits.save('bits');

// Sounds: short hits, each the same on every build.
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
/** Partials as [hz, gain, decay per second], a noise burst at the start, and a short fade-in against clicks. */
function hit(seconds, partials, noise, seed) {
  const rng = random(seed), out = new Float64Array(Math.round(seconds * RATE));
  let low = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    let value = 0;
    for (const [hz, gain, decay] of partials) value += Math.sin(2 * Math.PI * hz * t) * gain * Math.exp(-t * decay);
    low += noise.smooth * ((rng() * 2 - 1) - low);
    value += low * noise.gain * Math.exp(-t * noise.decay);
    out[i] = value * Math.min(1, i / 40) * Math.min(1, (out.length - i) / 200);
  }
  return out;
}
// Wood: a low body knock with a dull noise burst.
await wav('thud', normalize(hit(0.32, [[92, 1, 22], [148, 0.6, 30], [231, 0.25, 45]], {gain: 2.2, decay: 38, smooth: 0.18}, 41), 0.8));
// Steel: inharmonic partials that ring on.
await wav('clang', normalize(hit(0.9, [[523, 0.7, 6], [1287, 0.55, 8], [2134, 0.35, 11], [3311, 0.2, 16], [140, 0.4, 25]], {gain: 1.2, decay: 90, smooth: 0.7}, 97), 0.75));
// Glass: bright, short partials with a crisp tick.
await wav('clink', normalize(hit(0.45, [[2489, 0.8, 14], [3907, 0.5, 18], [5633, 0.35, 26], [1716, 0.25, 20]], {gain: 1.6, decay: 260, smooth: 0.9}, 13), 0.7));
