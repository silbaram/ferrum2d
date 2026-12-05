#!/usr/bin/env node
// Art and sounds for the example site's "소리" example: a forest clearing seen from above. World 640 × 384, every
// picture shown at 2×. clearing.png 320 × 192: the brook enters at the top edge at x 236–260 and bends down to the
// right edge near (320, 150); the campfire's stone ring at (64, 128) without the fire; the bird's tree crown around
// (232, 40) with the branch tip at (240, 46); grass and a footpath in the middle, dark forest at the edges.
// campfire.png two 24 × 24 cells (logs and flame). bird.png two 16 × 16 cells (0 beak shut, 1 singing).
// ripple.png three 24 × 24 cells: 0 empty, 1 and 2 faint rings (the sound marker shown while playing).
// scout.png: the shared four-direction walker (scout).
// Sounds, 22050 Hz mono 16-bit: stream.wav and fire.wav are 2.0 s loops whose end runs into their start;
// bird.wav is 3.0 s with three chirps in the first 0.9 s and silence after, so its loop sings every three seconds.
// The clearing's origin is top left. campfire.png (48 × 24), bird.png (32 × 16) and ripple.png (72 × 24) are
// horizontal strips whose cells are centered on their sound sources; scout.png 80 × 72 is 4 × 3 cells of 20 × 24 with
// the foot pivot at (10, 23).
import {rm, writeFile} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('audio');
for (const old of ['beacon.png', 'beacon.wav', 'listener.png', 'room.png']) await rm(`${root}${old}`, {force: true});

const clearing = image(root, 320, 192), next = random(11442);
const brook = y => 248 + 72 * (y / 150) ** 1.58 + Math.sin(y / 14) * 2;
const path = x => 130 + 26 * Math.sin((x - 12) / 62) - 0.15 * (x - 150);
const choose = colors => colors[Math.floor(next() * colors.length)];
for (let y = 0; y < 192; y++) {
  const water = brook(y);
  for (let x = 0; x < 320; x++) {
    const bank = Math.abs(x - water) - 12, trail = Math.abs(y - path(x)) - 9;
    const hill = Math.sin(x * 0.05 + Math.sin(y / 14)) + Math.cos(y * 0.08 - x * 0.018);
    const dapple = Math.hypot((x - 145) / 156, (y - 102) / 100);
    let ink;
    if (bank < -2) ink = ['528a94', '4e9198', '609e9d'][Math.min(2, Math.floor((hill + 2) * 0.74))];
    else if (bank < 0) ink = '8bb7a5';
    else if (bank < 2) ink = '8e9780';
    else if (bank < 4) ink = '597c6c';
    else if (trail < -1) ink = hill < 0 ? 'b9ac82' : 'bfaf85';
    else if (trail < 1) ink = 'a5a07b';
    else if (dapple > 1) ink = hill < 0 ? '496b59' : '56795f';
    else ink = hill < -0.8 ? '799766' : hill > 0.75 ? '9baa74' : '8da16d';
    clearing.point(x, y, ink);
  }
}
for (let i = 0; i < 1650; i++) {
  const x = Math.floor(next() * 320), y = Math.floor(next() * 192);
  if (Math.abs(x - brook(y)) < 11) {
    clearing.rect(x, y, 2 + Math.floor(next() * 5), 1, choose(['77b4b0', '467f8a', 'a1c9b7']));
  } else if (Math.abs(y - path(x)) < 9) {
    clearing.rect(x, y, 2, 1, choose(['d2bf96', 'af9e79']));
  } else {
    clearing.line(x, y, x - 1, y - 2, choose(['748d64', 'a7b77f', '889866']));
    if (i % 5 === 0) clearing.point(x + 1, y - 1, 'b8bf84');
    if (i % 32 === 0) {
      clearing.rect(x, y - 2, 2, 1, choose(['dfcd91', 'c4b6b3', 'd8c5a0']));
      clearing.point(x + 2, y, 'dccc96');
    }
  }
}
function rock(x, y, r) {
  clearing.ellipse(x + 1, y + 1, r + 1, Math.max(2, r - 1), '517a73');
  clearing.ellipse(x, y, r, Math.max(2, r - 1), '787e75');
  clearing.polygon([[x - r, y], [x - r + 2, y - r + 2], [x + 1, y - r + 1], [x + r, y - 1], [x + 1, y + 1]], 'a9ab91');
  clearing.rect(x - r + 2, y - r + 2, Math.max(1, r - 1), 1, 'c3c0a1');
}
for (const [y, offset, r] of [[11, 8, 3], [27, -13, 5], [31, -7, 3], [54, 12, 4], [82, -10, 3], [106, 10, 5], [116, -12, 4], [133, -7, 3]]) {
  const x = Math.round(brook(y)) + offset;
  rock(x, y, r); clearing.rect(x - r, y + r + 1, r + 2, 1, 'c0d6bc');
}
function oak(x, y, r, bright) {
  const shadow = '34594f', deep = bright ? '416d59' : '345a50';
  const mid = bright ? '6b9466' : '517d60', light = bright ? '92ae73' : '729466';
  clearing.ellipse(x + 3, y + 6, r + 2, Math.round(r * 0.74), [44, 68, 59, 88]);
  clearing.ellipse(x, y, r, Math.round(r * 0.8), shadow);
  for (const [u, v, scale] of [[0.52, 0.15, 0.53], [-0.49, 0.26, 0.53], [0.03, 0.42, 0.55], [0.46, -0.28, 0.58], [-0.07, -0.32, 0.64], [-0.57, -0.13, 0.45]]) {
    const cx = x + Math.round(u * r), cy = y + Math.round(v * r), size = Math.round(r * scale);
    clearing.ellipse(cx, cy, size, Math.round(size * 0.8), deep);
    clearing.ellipse(cx - 1, cy - 2, size - 1, Math.max(1, Math.round(size * 0.7)), mid);
    for (let i = 0; i < size; i++) {
      const angle = next() * Math.PI * 2, distance = Math.sqrt(next()) * (size - 2);
      const tx = cx - 1 + Math.round(Math.cos(angle) * distance), ty = cy - 3 + Math.round(Math.sin(angle) * distance * 0.65);
      clearing.rect(tx, ty, 2 + Math.floor(next() * 2), 1, ty < cy - 2 ? light : deep);
      if (i % 3 === 0) clearing.rect(tx + 1, ty - 1, 2, 1, mid);
    }
  }
}
const trees = [];
for (let y = -6; y < 200; y += 19) for (let x = -3; x < 330; x += 22) {
  const tx = x + Math.floor(next() * 9) - 4, ty = y + Math.floor(next() * 7), r = 14 + Math.floor(next() * 7);
  const edge = Math.hypot((tx - 148) / 149, (ty - 103) / 94);
  if (edge < 0.98 || Math.abs(tx - brook(Math.max(0, ty))) < r + 10 || Math.abs(ty - path(tx)) < r) continue;
  trees.push([tx, ty, r, next() > 0.65]);
}
trees.push([230, 35, 23, true]);
trees.sort((a, b) => a[1] - b[1]).forEach(tree => oak(...tree));
// The bare fork protrudes from the bird tree and ends at the perch.
clearing.line(220, 48, 230, 51, '5e5549'); clearing.line(229, 51, 240, 46, '5e5549');
clearing.line(223, 48, 230, 50, 'a19470'); clearing.line(230, 50, 239, 46, 'a19470');
clearing.line(234, 48, 235, 44, '83765c');
clearing.ellipse(64, 128, 15, 10, 'ad9d79'); clearing.ellipse(64, 128, 12, 7, '786c5b');
for (let i = 0; i < 12; i++) {
  const a = i * Math.PI / 6;
  rock(64 + Math.round(13 * Math.cos(a)), 128 + Math.round(8 * Math.sin(a)), i % 3 === 0 ? 3 : 2);
}
await clearing.save('clearing');

const fire = image(root, 48, 24);
for (const x of [0, 24]) {
  for (const [ax, ay, bx, by] of [[5, 19, 19, 15], [5, 15, 18, 20]]) {
    for (let dy = 0; dy < 3; dy++) fire.line(x + ax, ay + dy, x + bx, by + dy, ['a16d4f', '745047', '453c3a'][dy]);
    fire.ellipse(x + bx, by + 1, 2, 2, '685045'); fire.rect(x + bx - 1, by, 2, 2, 'd59865');
  }
  const flame = points => points.map(([u, v]) => [x + u, v]);
  fire.polygon(flame(x ? [[5,15],[8,11],[7,6],[10,9],[13,1],[16,6],[14,11],[19,8],[18,15],[15,19],[9,19]] :
    [[5,15],[8,7],[10,10],[12,6],[11,2],[16,6],[15,12],[18,10],[19,15],[15,19],[9,19]]), 'ce6441');
  fire.polygon(flame([[7,15],[10,10],[11,13],[14,6],[16,9],[14,14],[17,12],[16,16],[13,18],[10,18]]), 'ffac54');
  fire.polygon(flame([[9,16],[12,13],[13,10],[14,14],[15,15],[13,17],[10,17]]), 'ffe593');
  fire.point(x + (x ? 18 : 7), 4, 'f7b560');
}
await fire.save('campfire');
const songbird = image(root, 32, 16);
for (const x of [0, 16]) {
  songbird.rect(x + 7, 11, 1, 3, '795f51'); songbird.rect(x + 10, 11, 1, 3, '795f51');
  songbird.polygon([[x, 8], [x + 4, 8], [x + 7, 5], [x + 11, 5], [x + 13, 8], [x + 11, 12], [x + 7, 13], [x + 4, 11], [x + 1, 12]], '374c57');
  songbird.ellipse(x + 8, 9, 4, 3, 'c57b56');
  songbird.ellipse(x + 10, 6, 3, 3, 'b95f4e');
  songbird.rect(x + 8, 4, 3, 1, 'ea9670'); songbird.point(x + 11, 6, '202e37');
  songbird.polygon([[x + 2, 10], [x + 5, 7], [x + 9, 7], [x + 7, 10]], '62848a');
  songbird.rect(x + 5, 8, 3, 1, '9ba99e'); songbird.rect(x + 8, 11, 3, 1, 'edc28d');
  songbird.rect(x + 13, x ? 5 : 7, 3, 1, 'dcad63'); if (x) songbird.rect(x + 13, 8, 2, 1, 'dcad63');
}
await songbird.save('bird');
const ripple = image(root, 72, 24);
for (const [cell, radii] of [[1, [4.6, 8.5]], [2, [7.2, 10.8]]]) {
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const d = Math.hypot(x - 11.5, y - 11.5);
    for (const [i, radius] of radii.entries()) {
      const coverage = 1 - Math.abs(radius - d) / 0.8;
      if (coverage > 0) ripple.point(24 * cell + x, y, [195, 237, 249, Math.round(coverage * (i ? 115 : 172))]);
    }
  }
}
await ripple.save('ripple');
await drawWalker(root, 'scout', 'scout');

const RATE = 22050;
async function wav(name, samples) {
  const wave = Buffer.alloc(44 + 2 * samples.length);
  wave.write('RIFF', 0); wave.writeUInt32LE(wave.length - 8, 4); wave.write('WAVEfmt ', 8);
  wave.writeUInt32LE(16, 16); wave.writeUInt16LE(1, 20); wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(RATE, 24); wave.writeUInt32LE(RATE * 2, 28); wave.writeUInt16LE(2, 32); wave.writeUInt16LE(16, 34);
  wave.write('data', 36); wave.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((value, i) => wave.writeInt16LE(Math.round(32767 * Math.max(-0.6, Math.min(0.6, value))), 44 + i * 2));
  await writeFile(root + name + '.wav', wave);
}
/** Makes `seconds` of sound that loops: the source runs a little longer and its tail is blended into the start. */
function loop(seconds, source) {
  const length = Math.round(seconds * RATE), blend = Math.round(0.12 * RATE);
  const raw = source(length + blend), out = new Float64Array(length);
  for (let i = 0; i < length; i++) out[i] = raw[i];
  for (let i = 0; i < blend; i++) out[i] = raw[i] * (i / blend) + raw[length + i] * (1 - i / blend);
  return out;
}
const normalize = (samples, peak) => { const max = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1; return samples.map(v => v * peak / max); };

await wav('stream', normalize(loop(2, length => {
  const rng = random(301), out = new Float64Array(length);
  let low = 0, band = 0;
  const bubbles = Array.from({length: 9}, () => ({at: Math.floor(rng() * length), hz: 500 + rng() * 700}));
  for (let i = 0; i < length; i++) {
    const noise = rng() * 2 - 1;
    low += 0.08 * (noise - low); band += 0.3 * (low - band);
    let value = (low - band) * 1.6 + low * 0.5;
    for (const bubble of bubbles) {
      const t = (i - bubble.at) / RATE;
      if (t >= 0 && t < 0.05) value += Math.sin(Math.PI * 2 * bubble.hz * (1 + 6 * t) * t) * Math.exp(-t * 70) * 0.5;
    }
    out[i] = value;
  }
  return out;
}), 0.5));
await wav('fire', normalize(loop(2, length => {
  const rng = random(77), out = new Float64Array(length);
  let rumble = 0;
  const pops = Array.from({length: 22}, () => ({at: Math.floor(rng() * length), size: 0.3 + rng() * 0.7}));
  for (let i = 0; i < length; i++) {
    rumble += 0.02 * ((rng() * 2 - 1) - rumble);
    let value = rumble * 3;
    for (const pop of pops) {
      const t = (i - pop.at) / RATE;
      if (t >= 0 && t < 0.02) value += (rng() * 2 - 1) * Math.exp(-t * 300) * pop.size;
    }
    out[i] = value;
  }
  return out;
}), 0.5));
const bird = new Float64Array(3 * RATE);
for (const start of [0.04, 0.32, 0.6]) {
  let phase = 0;
  for (let i = 0; i < 0.16 * RATE; i++) {
    const t = i / RATE, hz = 2600 + 1800 * Math.sin(Math.PI * t / 0.16);
    phase += Math.PI * 2 * hz / RATE;
    bird[Math.round(start * RATE) + i] += Math.sin(phase) * Math.sin(Math.PI * t / 0.16) ** 2 * 0.45;
  }
}
await wav('bird', bird);
