// robot.png: 80 × 72, 4 × 3 cells of 20 × 24, foot pivot (10,23); see site-walker.
// yard.png: 320 × 192, 20 × 12 tiles of 16 px from top left, pad at (168,120). Display at 2×.
// stamp.png: 64 × 16, four 16 × 16 gear prints, centred in each cell.
// flag.png: 24 × 20, two 12 × 20 flutter poses, pole foot (2,19).
// ring.png: 48 × 48, centred at (23.5,23.5). dust.png: 36 × 12, three 12 × 12 puffs at ground level.
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('input');
await drawWalker(root, 'robot');
const ink = '1d2a33', next = random(3226);
const yard = image(root, 320, 192);

function wall(x, y) {
  yard.rect(x, y, 16, 16, '364a53');
  yard.rect(x + 1, y, 15, 8, '819598');
  yard.rect(x + 1, y, 15, 2, 'bac3b7');
  yard.rect(x, y + 8, 16, 2, '4a6168');
  yard.rect(x, y + 10, 16, 4, '617980');
  yard.rect(x + 6, y + 10, 1, 4, '415963');
  yard.rect(x + 1, y + 2, 2, 2, '9caeac');
}
function crate(x, y) {
  yard.rect(x, y, 16, 16, '35434a');
  yard.rect(x + 1, y + 1, 14, 5, 'e2b477');
  yard.rect(x + 1, y + 6, 14, 9, 'a36b4d');
  for (const dx of [2, 7, 12]) yard.rect(x + dx, y + 6, 1, 8, '764e40');
  yard.line(x + 2, y + 13, x + 13, y + 6, '543e37');
  yard.line(x + 2, y + 12, x + 13, y + 5, 'e6bd7d');
  yard.rect(x + 1, y + 13, 14, 2, 'c68e5f');
}
for (let row = 0; row < 12; row++) {
  for (let col = 0; col < 20; col++) {
    const x = col * 16, y = row * 16;
    if (row === 0 || row === 11 || col === 0 || col === 19) {
      wall(x, y);
      continue;
    }
    yard.rect(x, y, 16, 16, 'adb9b3');
    yard.rect(x + 1, y + 1, 15, 15, ['c4cec3','c8d0c5','c6cec3'][Math.floor(next() * 3)]);
    yard.point(x + 3, y + 3, 'aebab3');
  }
}
// Rubber lane. Keep its upper-left part quiet underneath the translucent input overlay.
yard.rect(48, 32, 224, 32, '89aaa8');
yard.rect(48, 33, 224, 29, 'a6c2b8');
yard.rect(48, 49, 224, 13, '94b6af');
for (const y of [48, 61]) yard.rect(48, y, 224, 1, 'd8e3d1');
yard.rect(52, 49, 2, 12, 'f5f1d9');
for (let y = 35; y < 61; y += 3) yard.rect(262 + ((y - 35) % 2) * 3, y, 3, 3, 'faf2d8');
for (let x = 74; x < 256; x += 27) {
  yard.polygon([[x,50],[x+4,50],[x+9,55],[x+4,60],[x,60],[x+5,55]], 'f9f4dc');
}
yard.rect(32, 96, 80, 64, '929d99');
yard.rect(33, 97, 78, 61, 'f0e4c9');
for (const x of [35, 106]) for (const y of [99, 154]) yard.rect(x, y, 3, 2, 'c7bfa9');
for (const [r,c] of [[23,'647d80'],[21,'bed1c4'],[18,'72999a'],[16,'a9bfb5'],[12,'729696'],[10,'b8ccc1'],[4,'e8d9aa']]) {
  yard.ellipse(168, 120, r, r, c);
}
yard.rect(208, 96, 80, 64, '97a277');
yard.rect(210, 98, 76, 60, 'c4cb91');
for (let x = 216; x < 286; x += 16) for (let y = 104; y < 158; y += 16) {
  yard.rect(x - 2, y, 5, 1, 'a9b583');
  yard.rect(x, y - 2, 1, 5, 'a9b583');
}
for (const [col,row] of [[17,1],[18,1],[1,10],[18,10]]) crate(col * 16, row * 16);
await yard.save('yard');

const stamps = image(root, 64, 16);
for (const [i,color] of ['5bb5d0','ec9754','df87aa','9ac868'].entries()) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const dx = x - 7.5, dy = y - 7.5, r = Math.hypot(dx,dy);
    const edge = Math.cos(8 * Math.atan2(dy,dx)) > 0 ? 7.8 : 6;
    if (r >= 2.5 && r < edge) stamps.point(16 * i + x, y, color);
  }
}
await stamps.save('stamp');
const flag = image(root, 24, 20);
for (const x of [0, 12]) {
  const dip = x === 0 ? 0 : 2;
  flag.rect(x + 2, 1, 1, 19, ink);
  flag.rect(x + 3, 2, 1, 16, 'cebd97');
  flag.polygon([[x+3,2],[x+8,3+dip],[x+12,2+dip],[x+11,10+dip],[x+7,11],[x+3,9]], '924f42');
  flag.polygon([[x+3,2],[x+8,3+dip],[x+11,2+dip],[x+10,8+dip],[x+7,9],[x+3,8]], 'ee9b64');
  flag.rect(x + 2, 0, 2, 2, 'f5cf80');
}
await flag.save('flag');
const ring = image(root, 48, 48);
for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
  const r = Math.hypot(x - 23.5, y - 23.5);
  if (r >= 22 && r < 24) ring.point(x,y,'ffffff');
}
await ring.save('ring');
const dust = image(root, 36, 12);
for (const [i,puffs] of [
  [[5,8,4,2],[8,6,2,2]],
  [[3,7,2,2],[8,5,2,2],[10,9,1,1]],
  [[1,6,1,1],[8,2,1,1],[10,8,1,1]],
].entries()) {
  for (const [x,y,rx,ry] of puffs) {
    dust.ellipse(i * 12 + x,y,rx,ry,['c4aa8c','dbc6a7','e5d8bc'][i]);
    dust.point(i * 12 + x,y - ry,'f2e2c6');
  }
}
await dust.save('dust');
