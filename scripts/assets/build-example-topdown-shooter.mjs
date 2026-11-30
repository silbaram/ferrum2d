import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('topdown-shooter');
// Four tiles and eight operator frames with the UVs used by the original Game Spec.
const arena = image(root, 256, 64);
for (const [i, base, border] of [[0, '182c3c', '264154'], [1, '213e50', '36586a'], [2, '285560', '457478'], [3, '56454a', '997666']]) {
  const x = i * 64;
  arena.rect(x, 0, 64, 64, base);
  arena.rect(x + 1, 1, 62, 2, border);
  arena.rect(x + 1, 61, 62, 2, border);
  arena.rect(x + 1, 3, 2, 58, border);
  arena.rect(x + 61, 3, 2, 58, border);
  for (const j of [7, 55]) for (const y of [7, 55]) arena.rect(x + j, y, 2, 2, border);
  if (i === 2) for (let y = 14; y < 52; y += 10) arena.rect(x + 28, y, 8, 2, 'c5aa62');
  if (i === 3) {
    arena.rect(x + 5, 10, 54, 44, '344658');
    for (let y = 14; y < 56; y += 8) arena.rect(x + 13, y, 38, 3, '607285');
    for (let j = 8; j < 58; j += 10) arena.rect(x + j, 57, 4, 2, 'dcb575');
  }
}
await arena.save('arena');

const player = image(root, 128, 64);
for (let row = 0; row < 2; row++) {
  for (let col = 0; col < 4; col++) {
    const x = col * 32, y = row * 32;
    player.rect(x + 4, y + 10, 23, 18, '13303b');
    player.rect(x + 6, y + 9, 20, 15, '438b91');
    player.rect(x + 11, y + 7, 12, 12, '7bcaca');
    player.rect(x + 11, y + 9, 11, 4, 'c3fff3');
    player.rect(x + 22, y + 16, 8, 4, 'f6d790');
    if (row === 1) {
      player.rect(x + 7, y + 25 + (col % 2), 5, 3, '7bcaca');
      player.rect(x + 19, y + 26 - (col % 2), 4, 3, '7bcaca');
    }
  }
}
await player.save('player');

const drone = image(root, 32, 32);
drone.rect(5, 10, 22, 12, '352936');
drone.rect(8, 8, 16, 16, 'd58062');
drone.rect(11, 12, 10, 8, '864c54');
drone.rect(12, 14, 8, 3, 'ffe2a0');
drone.rect(2, 11, 4, 10, 'ec9664');
drone.rect(26, 11, 4, 10, 'ec9664');
await drone.save('enemy');

const bullet = image(root, 16, 16);
bullet.rect(2, 6, 12, 4, 'eab963');
bullet.rect(5, 5, 8, 6, 'ffedb5');
bullet.rect(8, 7, 5, 2, 'fffbe7');
await bullet.save('bullet');
