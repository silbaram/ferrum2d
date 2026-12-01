import {writeFile} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('cutscene');
const room = image(root, 480, 192);
room.rect(0, 0, 480, 192, '20213d');
room.rect(0, 129, 480, 63, '2d3658');
for (let i = 0; i < 118; i++) room.point((i * 157) % 480, 12 + (i * 31) % 112, i % 4 ? '596a89' : 'acb3d3');
for (let x = 0; x < 480; x += 16) {
  room.rect(x, 148 + (x % 64) / 16, 12, 1, '535d79');
  room.rect(x + 5, 176, 6, 1, '424d6c');
}
for (const [x, body, glow] of [[102, '456286', '91e0e1'], [352, '765080', 'ffb4d5']]) {
  room.rect(x - 11, 84, 22, 60, body);
  room.rect(x - 16, 142, 32, 5, body);
  room.rect(x - 7, 91, 14, 18, glow);
  room.rect(x - 3, 80, 6, 6, glow);
  room.rect(x - 18, 111, 5, 2, glow);
  room.rect(x + 13, 111, 5, 2, glow);
}
await room.save('station');

const rate = 22050, samples = Math.round(rate * 0.4);
const wave = Buffer.alloc(44 + samples * 2);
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
  const envelope = Math.sin(Math.PI * i / samples) ** 2;
  wave.writeInt16LE(Math.round(3200 * envelope * (Math.sin(2 * Math.PI * 530 * t) + .4 * Math.sin(2 * Math.PI * 795 * t))), 44 + i * 2);
}
await writeFile(root + 'signal.wav', wave);
