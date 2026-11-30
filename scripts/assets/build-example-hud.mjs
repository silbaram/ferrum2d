import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('hud');
const room = image(root, 320, 192);
room.rect(0, 0, 320, 192, '173847');
room.rect(0, 113, 320, 79, '28465b');
for (const ring of [36, 54, 72]) {
  for (let a = 0; a < 2 * Math.PI; a += 0.012) {
    room.point(Math.round(211 + Math.cos(a) * ring), Math.round(107 + Math.sin(a) * ring), '477485');
  }
}
room.rect(210, 29, 1, 158, '6093a0');
room.rect(132, 106, 158, 1, '6093a0');
for (let x = 15; x < 305; x += 29) room.rect(x, 169, 10, 2, '61948f');
room.rect(202, 98, 19, 19, '173847');
room.rect(205, 101, 13, 13, '81c3bb');
room.rect(208, 104, 7, 7, 'fce3a4');
await room.save('radar');
