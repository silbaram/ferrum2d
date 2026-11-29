import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('lighting');
const room = image(root, 320, 192);
room.rect(0, 0, 320, 192, '243443');
room.rect(15, 15, 290, 162, '283d4b');
for (let x = 25; x < 300; x += 12) {
  for (let y = 26; y < 175; y += 12) room.point(x, y, '486171');
}
room.rect(95, 150, 130, 4, '708796');
room.rect(102, 154, 116, 18, '416071');
room.rect(108, 160, 104, 1, '9ab5b2');
await room.save('room');

const color = image(root, 96, 96);
const normal = image(root, 96, 96);
for (let y = 0; y < 96; y++) {
  for (let x = 0; x < 96; x++) {
    const nx = (x - 47.5) / 44;
    // OpenGL normal Y points up; PNG rows increase down.
    const ny = (47.5 - y) / 44;
    const d2 = nx * nx + ny * ny;
    if (d2 >= 1) continue;
    const nz = Math.sqrt(1 - d2);
    const grain = (x + y) % 4 === 0 ? 10 : 0;
    color.point(x, y, d2 > 0.92 ? '4e9da3' : [87 + grain, 159 + grain, 164 + grain, 255]);
    normal.point(x, y, [nx, ny, nz].map(value => Math.round((value * 0.5 + 0.5) * 255)).concat(255));
  }
}
await color.save('ceramic');
await normal.save('ceramic-normal');
