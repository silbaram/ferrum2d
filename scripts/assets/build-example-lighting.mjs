import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('lighting');
const room = image(root, 320, 192);
const rng = random(193);
room.rect(0, 0, 320, 192, '42535a');
// Woven lining and stitched corners of an instrument case.
for (let y = 0; y < 192; y++) for (let x = 0; x < 320; x++) {
  if ((x + (y % 4 < 2 ? 0 : 2)) % 6 === 0) room.point(x, y, '47595d');
}
for (const [x, y, dx, dy] of [[10, 9, 1, 1], [309, 9, -1, 1], [10, 182, 1, -1], [309, 182, -1, -1]]) {
  room.polygon([[x, y], [x + dx * 42, y], [x, y + dy * 42]], '89745c');
  room.line(x, y + dy * 42, x + dx * 42, y, 'ccad7f');
  room.ellipse(x + dx * 7, y + dy * 7, 2, 2, 'cfb487');
}
room.ellipse(160, 90, 73, 73, '28373d');
room.ellipse(160, 88, 71, 71, '9c896c');
room.ellipse(160, 88, 69, 69, '2e4147');
for (let i = 0; i < 28; i++) {
  const x = 18 + i * 10;
  room.rect(x, 174, 5, 1, '9e9781');
  room.rect(x, 18, 5, 1, '9e9781');
}
await room.save('room');

const size = 160, mid = (size - 1) / 2, radius = 77;
const color = image(root, size, size), normal = image(root, size, size);
// The relief is shared by the engraving and its normals. Heights are in texture pixels.
function surface(x, y) {
  const r = Math.hypot(x, y);
  const angle = Math.atan2(y, x) + Math.PI / 2;
  const sector = Math.round(angle / (Math.PI / 4));
  const delta = angle - sector * Math.PI / 4;
  const along = r * Math.cos(delta), across = Math.abs(r * Math.sin(delta));
  const tip = sector % 2 === 0 ? 53 : 35;
  const facet = 9 * (1 - along / tip) - across;
  const rim = Math.max(0, 1 - Math.abs(r - 72) / 4);
  const ring = Math.max(0, 1 - Math.abs(r - 60) / 1.6);
  const tick = r > 62 && r < (Math.cos(12 * angle) > .98 ? 70 : 66) && Math.abs(Math.sin(24 * angle)) < .22;
  let ink = '46959a';
  if (r > 68 || ring > 0 || tick) ink = 'dfb575';
  else if (r > 61) ink = '335e68';
  else if (facet > 0) ink = sector % 2 === 0 ? 'eed5a1' : '8fc3b7';
  const height = 7 * (1 - Math.min(1, r / radius) ** 2) + 5 * rim + 1.8 * ring
    + (tick ? 1 : 0) + Math.max(0, facet) * 1.6 + Math.max(0, 5 - r) * .7;
  return {height, ink};
}
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
  const dx = x - mid, dy = y - mid;
  if (Math.hypot(dx, dy) > radius) continue;
  color.point(x, y, surface(dx, dy).ink);
  if (rng() < .13) color.point(x, y, [251, 225, 183, 22]);
  const nx = (surface(dx - 1, dy).height - surface(dx + 1, dy).height) / 2;
  // OpenGL normal Y points up; PNG rows increase down.
  const ny = (surface(dx, dy + 1).height - surface(dx, dy - 1).height) / 2;
  const length = Math.hypot(nx, ny, 1);
  normal.point(x, y, [nx, ny, 1].map(n => Math.round((n / length + 1) * 127.5)).concat(255));
}
await color.save('ceramic');
await normal.save('ceramic-normal');
