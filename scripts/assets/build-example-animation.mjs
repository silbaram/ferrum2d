import { exampleFolder, image, random } from './site-art-kit.mjs';

const root = await exampleFolder('animation');
const observatory = image(root, 320, 192);
observatory.rect(0, 0, 320, 192, '1b2540');
const rng = random(243);
for (let i = 0; i < 195; i++) {
  observatory.point(Math.floor(rng() * 320), Math.floor(rng() * 132), rng() > .85 ? 'e5cba2' : '424e74');
}
for (let x = 0; x < 320; x++) {
  const horizon = Math.floor(149 - 15 * Math.sin(x / 40) - 8 * Math.cos(x / 17));
  observatory.rect(x, horizon, 1, 192 - horizon, '28334f');
}
observatory.rect(0, 172, 320, 20, '1f283c');
for (let x = 0; x < 320; x += 16) observatory.point(x, 172, '72819a');
observatory.rect(112, 160, 96, 7, '637088');
observatory.rect(118, 167, 84, 13, '3c4860');
await observatory.save('observatory');

const size = 60;
const sheet = image(root, size * 6, size * 2);
for (let clip = 0; clip < 2; clip++) {
  for (let frame = 0; frame < 6; frame++) {
    const rect = (x, y, w, h, color) => sheet.rect(frame * size + x, clip * size + y, w, h, color);
    const glow = [8, 10, 14, 18, 13, 10][frame];
    const spread = glow + (clip ? 6 : 0);
    for (let y = -spread; y <= spread; y++) {
      for (let x = -spread; x <= spread; x++) {
        const d = Math.hypot(x, y) / spread;
        if (d < 1) rect(30 + x, 24 + y, 1, 1, [clip ? 255 : 101, clip ? 157 : 225, clip ? 91 : 245, Math.round(105 * (1 - d))]);
      }
    }
    rect(19, 33, 22, 16, '243048');
    rect(22, 35, 16, 12, '7b8a9a');
    rect(24, 48, 12, 10, 'acb8bc');
    rect(17, 56, 26, 4, '4e5b76');
    rect(24, 22, 12, 13, clip ? 'fac684' : '8bdfeb');
    rect(26, 24, 8, 9, 'fff4d9');
    const wing = [7, 9, 12, 15, 12, 9][frame];
    rect(22 - wing, 29, wing, 3, 'a6b3c1');
    rect(38, 29, wing, 3, 'a6b3c1');
    if (frame === 2 || frame === 3) {
      rect(30, 7, 1, 5, 'fff2ac');
      rect(28, 9, 5, 1, 'fff2ac');
    }
  }
}
await sheet.save('beacon-sheet');
