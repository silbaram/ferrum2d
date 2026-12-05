#!/usr/bin/env node
// Art and sounds for the example site's "컷신" example: a harbour at dawn that the camera tours from the lighthouse to
// the open sea. World 1280 × 384 (the view shows 640 × 384), every picture shown at 2×. Texture coordinates below.
// harbour.png 640 × 192: x 0–200 a lighthouse on a rock, lamp at (96, 40); x 200–440 the pier and harbour houses,
// berth x 300–420 in the water in front of the pier, the steamer's water line at y 168;
// x 440–640 open sea, horizon y 120, half-risen sun at (560, 110).
// ship.png two 64 × 32 cells (128 × 32): a steamer facing right, water line y 28, funnel top (24, 2); the cells bob.
// gull.png two 12 × 8 cells (24 × 8): a gull, wings up and down.
// beam.png 64 × 24: the lighthouse beam, from the middle of its left edge (0, 12) spreading right and fading.
// Sounds, 22050 Hz mono 16-bit: horn.wav 1.4 s, a steamer horn of two low notes; bell.wav 1.0 s, one harbour bell.
import {rm, writeFile} from 'node:fs/promises';
import {exampleFolder} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('cutscene');
for (const old of ['signal.wav', 'station.png']) await rm(`${root}${old}`, {force: true});

// Placeholder art: replaced by the drawn harbour (docs/planning/codex-art/15-cutscene.md).
await placeholder(root, 'harbour', {width: 640, height: 192, shape: 'fill', color: '3a3550', paint(harbour) {
  for (let y = 0; y < 120; y++) {
    const t = y / 119;
    harbour.rect(0, y, 640, 1, [Math.round(84 + 150 * t), Math.round(70 + 70 * t), Math.round(128 + 30 * t), 255]);
  }
  harbour.ellipse(560, 110, 18, 18, 'ffd9a0');
  for (let y = 120; y < 192; y++) harbour.rect(0, y, 640, 1, [46, Math.round(70 + (y - 120) / 3), Math.round(110 + (y - 120) / 2), 255]);
  for (let x = 452; x < 640; x += 14) harbour.rect(x, 124 + (x % 5) * 3, 6, 1, 'ffcf9a');
  harbour.polygon([[20, 192], [40, 150], [150, 146], [190, 192]], '4a4250');
  harbour.polygon([[80, 150], [86, 50], [106, 50], [112, 150]], 'e8e0d8');
  for (let y = 62; y < 150; y += 24) harbour.rect(84, y, 26, 8, 'b84a4a');
  harbour.rect(84, 34, 24, 16, '3a3a48'); harbour.rect(90, 36, 12, 10, 'ffe9a8');
  harbour.polygon([[82, 34], [96, 22], [110, 34]], 'b84a4a');
  harbour.rect(200, 146, 240, 8, '6b4f3a');
  for (let x = 206; x < 440; x += 20) harbour.rect(x, 154, 4, 30, '4a3628');
  for (const [x, w, h, roof] of [[212, 40, 44, 'a85a4a'], [256, 34, 56, '5a6a8a'], [300, 44, 40, '8a5a6a'], [350, 38, 50, '6a7a5a']]) {
    harbour.rect(x, 146 - h, w, h, 'd8c4a8');
    harbour.polygon([[x - 3, 146 - h], [x + w / 2, 132 - h], [x + w + 3, 146 - h]], roof);
    harbour.rect(x + 6, 154 - h, 8, 8, 'ffd890'); harbour.rect(x + w - 14, 154 - h, 8, 8, '6a6070');
  }
  harbour.rect(300, 168, 120, 1, 'ffffff');
  harbour.rect(400, 120, 4, 26, '4a3628'); harbour.ellipse(402, 118, 5, 5, 'd0a040');
}});
await placeholder(root, 'ship', {width: 64, height: 32, columns: 2, shape: 'fill', color: '00000000', paint(ship) {
  for (const [cell, lift] of [[0, 0], [1, 1]]) {
    const x = cell * 64, y = -lift;
    ship.polygon([[x + 4, y + 20], [x + 60, y + 20], [x + 54, y + 29], [x + 10, y + 29]], '7a2e2e');
    ship.rect(x + 8, y + 26, 48, 2, '2a2a30');
    ship.rect(x + 14, y + 12, 34, 8, 'e8e4dc');
    for (let i = 0; i < 4; i++) ship.rect(x + 18 + i * 8, y + 14, 4, 3, '4a6a8a');
    ship.rect(x + 20, y + 2, 8, 10, 'c84a3a'); ship.rect(x + 20, y + 2, 8, 2, '2a2a30');
    ship.rect(x + 44, y + 4, 2, 8, '4a3628');
  }
}});
await placeholder(root, 'gull', {width: 12, height: 8, columns: 2, shape: 'fill', color: '00000000', paint(gull) {
  gull.rect(4, 4, 5, 2, 'f0f0f0'); gull.rect(9, 4, 2, 1, 'e0a030'); gull.line(1, 1, 5, 4, 'd8d8e0'); gull.line(7, 4, 10, 1, 'd8d8e0');
  gull.rect(16, 3, 5, 2, 'f0f0f0'); gull.rect(21, 3, 2, 1, 'e0a030'); gull.line(13, 6, 17, 4, 'd8d8e0'); gull.line(19, 4, 22, 7, 'd8d8e0');
}});
await placeholder(root, 'beam', {width: 64, height: 24, shape: 'fill', color: '00000000', anchor: [0, 12], paint(beam) {
  for (let x = 0; x < 64; x++) {
    const half = Math.round(1 + x * 10 / 63), alpha = Math.round(150 * (1 - x / 64));
    beam.rect(x, 12 - half, 1, 2 * half, [255, 236, 160, alpha]);
  }
}});

const RATE = 22050;
async function wav(name, seconds, sample) {
  const length = Math.round(seconds * RATE), wave = Buffer.alloc(44 + 2 * length);
  wave.write('RIFF', 0); wave.writeUInt32LE(wave.length - 8, 4); wave.write('WAVEfmt ', 8);
  wave.writeUInt32LE(16, 16); wave.writeUInt16LE(1, 20); wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(RATE, 24); wave.writeUInt32LE(RATE * 2, 28); wave.writeUInt16LE(2, 32); wave.writeUInt16LE(16, 34);
  wave.write('data', 36); wave.writeUInt32LE(length * 2, 40);
  for (let i = 0; i < length; i++) {
    const fade = Math.min(1, i / (0.02 * RATE), (length - 1 - i) / (0.05 * RATE));
    wave.writeInt16LE(Math.round(32767 * Math.max(-0.6, Math.min(0.6, fade * sample(i / RATE)))), 44 + i * 2);
  }
  await writeFile(root + name + '.wav', wave);
}
const tone = (frequency, t) => Math.sin(2 * Math.PI * frequency * t);
// Placeholder sound: two low notes a fifth apart, swelling and fading.
await wav('horn', 1.4, t => 0.32 * Math.min(1, t / 0.15) * Math.min(1, (1.4 - t) / 0.4)
  * (tone(98, t) + 0.6 * tone(147, t) + 0.25 * tone(196, t) + 0.15 * tone(294, t)));
// Placeholder sound: a struck bell, its partials dying away at different rates.
await wav('bell', 1.0, t => 0.4 * (Math.exp(-3 * t) * tone(660, t) + 0.5 * Math.exp(-4.5 * t) * tone(1590, t)
  + 0.3 * Math.exp(-6 * t) * tone(2340, t) + 0.2 * Math.exp(-2 * t) * tone(330, t)));
