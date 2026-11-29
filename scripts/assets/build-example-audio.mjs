import {writeFile} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('audio');
const room = image(root, 320, 192);
room.rect(0, 0, 320, 192, '1d3345');
for (let y = 12; y < 181; y += 10) for (let x = 10; x < 308; x += 10) room.point(x, y, '405d6b');
for (const radius of [30, 55, 78]) {
  for (let a = Math.PI; a < 2 * Math.PI; a += 0.013) {
    room.point(Math.round(160 + Math.cos(a) * radius), Math.round(135 + Math.sin(a) * radius), '558384');
  }
}
room.rect(159, 29, 1, 133, '4a7880');
room.rect(28, 161, 264, 1, '55767f');
await room.save('room');

const ear = image(root, 28, 24);
ear.rect(2, 9, 24, 11, '50657c');
ear.rect(4, 5, 20, 2, 'a1d6c7');
ear.rect(3, 7, 4, 13, 'a1d6c7');
ear.rect(21, 7, 4, 13, 'a1d6c7');
ear.rect(5, 13, 4, 9, '70b7ad');
ear.rect(19, 13, 4, 9, '70b7ad');
await ear.save('listener');
const beacon = image(root, 30, 24);
beacon.rect(1, 3, 28, 20, '476175');
beacon.rect(3, 5, 24, 16, 'bd815f');
beacon.rect(6, 7, 19, 12, '303e58');
for (const y of [9, 12, 15]) beacon.rect(8, y, 10, 1, 'b3d4ca');
beacon.rect(21, 10, 2, 4, 'ffe491');
await beacon.save('beacon');

// A quiet two-note signal with silent boundaries so it loops without a click.
const rate = 22050;
const samples = rate;
const wave = Buffer.alloc(44 + 2 * samples);
wave.write('RIFF', 0);
wave.writeUInt32LE(wave.length - 8, 4);
wave.write('WAVEfmt ', 8);
wave.writeUInt32LE(16, 16);
wave.writeUInt16LE(1, 20);
wave.writeUInt16LE(1, 22);
wave.writeUInt32LE(rate, 24);
wave.writeUInt32LE(rate * 2, 28);
wave.writeUInt16LE(2, 32);
wave.writeUInt16LE(16, 34);
wave.write('data', 36);
wave.writeUInt32LE(samples * 2, 40);
for (let i = 0; i < samples; i++) {
  const t = i / rate;
  let value = 0;
  for (const [start, hz] of [[0.06, 480], [0.33, 720]]) {
    const local = t - start;
    if (local < 0 || local > 0.19) continue;
    const envelope = Math.sin(Math.PI * local / 0.19) ** 2;
    value += Math.sin(Math.PI * 2 * hz * local) * envelope * 0.33;
  }
  wave.writeInt16LE(Math.round(32767 * value), 44 + i * 2);
}
await writeFile(root + 'beacon.wav', wave);
