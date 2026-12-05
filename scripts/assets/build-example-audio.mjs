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
import {rm, writeFile} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('audio');
for (const old of ['beacon.png', 'beacon.wav', 'listener.png', 'room.png']) await rm(`${root}${old}`, {force: true});

// Placeholder art: replaced by the drawn clearing (docs/planning/codex-art/11-audio.md).
await placeholder(root, 'clearing', {width: 320, height: 192, color: '3f6a3a', shape: 'fill', paint(clearing) {
  clearing.rect(0, 0, 320, 12, '1f3a24'); clearing.rect(0, 180, 320, 12, '1f3a24');
  clearing.rect(0, 0, 14, 192, '1f3a24'); clearing.rect(306, 0, 14, 192, '1f3a24');
  for (let y = 0; y < 150; y++) {
    const x = 248 + Math.round(72 * (y / 150) ** 1.6);
    clearing.rect(x - 12, y, 24, 1, '3a78a8'); clearing.rect(x - 3, y, 6, 1, '6aa6d0');
  }
  clearing.ellipse(64, 128, 13, 11, '5e5a54'); clearing.ellipse(64, 128, 9, 7, '2e2a24');
  clearing.ellipse(232, 40, 24, 20, '24502a'); clearing.rect(232, 44, 10, 3, '5a4028');
  for (let x = 40; x < 280; x++) clearing.rect(x, 150 + Math.round(10 * Math.sin(x / 30)), 1, 5, '8a7a50');
}});
await placeholder(root, 'campfire', {width: 24, height: 24, columns: 2, color: 'e0782a', shape: 'disc', paint(fire) {
  for (const x of [0, 24]) { fire.rect(x + 4, 16, 16, 4, '6a4426'); fire.rect(x + 9, 4 + x / 12, 6, 10, 'ffd27a'); }
}});
await placeholder(root, 'bird', {width: 16, height: 16, columns: 2, color: 'd04a3a', shape: 'disc', paint(bird) {
  bird.rect(13, 7, 3, 1, 'f0c040'); bird.rect(29, 6, 3, 1, 'f0c040'); bird.rect(29, 8, 3, 1, 'f0c040');
}});
const ripple = image(root, 72, 24);
for (const [cell, radii] of [[1, [5, 10]], [2, [7, 11]]]) {
  for (const radius of radii) for (let a = 0; a < Math.PI * 2; a += 0.02) {
    ripple.point(cell * 24 + 12 + Math.round(Math.cos(a) * radius), 12 + Math.round(Math.sin(a) * radius), [220, 240, 255, radius > 9 ? 90 : 150]);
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
