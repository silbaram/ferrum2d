import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('destructible-terrain');
const quarry = image(root, 320, 192);
quarry.rect(0, 0, 320, 192, '20343b');
quarry.rect(0, 127, 320, 65, '304445');
quarry.rect(0, 152, 320, 40, '283d3e');
const next = random(726);
for (let i = 0; i < 240; i++) {
  const x = Math.floor(next() * 320), y = Math.floor(next() * 192);
  quarry.rect(x, y, 2 + Math.floor(next() * 4), 1, y < 127 ? '2e4850' : '3e5654');
}
quarry.rect(19, 68, 2, 103, '65756a');
quarry.rect(299, 68, 2, 103, '65756a');
for (let y = 68; y < 172; y += 8) {
  quarry.rect(19, y, 7, 1, '65756a');
  quarry.rect(294, y, 7, 1, '65756a');
}
quarry.rect(31, 167, 258, 3, '15282e');
await quarry.save('quarry');
// The runtime replaces the mask texture with the authoritative native occupancy.
const floor = image(root, 128, 48);
floor.rect(0, 0, 128, 48, '7a9a65');
await floor.save('floor');
const ball = image(root, 24, 24);
for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
  if (Math.hypot(x - 11.5, y - 11.5) < 11.7) ball.point(x, y, '5e3f35');
  if (Math.hypot(x - 11.5, y - 10.5) < 9.8) ball.point(x, y, y < 11 ? 'ffcf7e' : 'ec985b');
}
ball.rect(7, 5, 5, 2, 'fff2b7');
await ball.save('ball');
