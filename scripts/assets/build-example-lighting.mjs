#!/usr/bin/env node
// Art for the example site's "조명" example: an underground crypt seen from the side. World 640 × 384, every picture
// shown at 2×. Each lit picture has a normal map of the same size, both taken from one height field so they agree:
// RGB = (n + 1) × 127.5, normal Y points up while PNG rows go down. crypt.png 320 × 192 background: stone bricks with
// sunken mortar, a raised sun-and-compass panel 96 × 64 centered at (160, 72), arched niches at (64, 80) and (256, 80),
// and flagstones at y 160–192. pillar.png 24 × 96 round column standing on row 95. chest.png 24 × 16 iron-banded chest.
// torch.png three 8 × 16 cells: a wall bracket and its flame near (4, 4), drawn without a normal map so it stays
// bright. crypt-normal.png, pillar-normal.png and chest-normal.png match their color images in size and anchor: the
// crypt's origin is top left, the pillar's foot is (12, 95), and the chest is centered.
import {rm} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('lighting');
for (const old of ['ceramic', 'ceramic-normal', 'room']) await rm(`${root}${old}.png`, {force: true});

// Each sample is a height in pixels and a stone, metal or wood pigment. Paint and normals
// use the same relief. Beyond the edge of a sprite only its bevel drops to zero.
const materials = {
  seam: [46, 53, 60], stone: [101, 109, 111], trim: [132, 144, 140], shadow: [62, 77, 83],
  inner: [49, 61, 70], tile: [111, 118, 119], slate: [77, 102, 109], bronze: [172, 139, 90],
  gold: [212, 177, 110], cyan: [96, 157, 151], wood: [144, 88, 57], iron: [85, 103, 111],
};
async function relief(name, width, height, sample) {
  const color = image(root, width, height), normal = image(root, width, height);
  const field = Array.from({length: height}, (_, y) => Array.from({length: width}, (_, x) => sample(x, y)));
  const elevation = (x, y) => field[Math.max(0, Math.min(height - 1, y))][Math.max(0, Math.min(width - 1, x))]?.[0] ?? 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (!field[y][x]) continue;
    const [, material, tone = 0] = field[y][x];
    const nx = (elevation(x - 1, y) - elevation(x + 1, y)) / 2;
    const ny = (elevation(x, y + 1) - elevation(x, y - 1)) / 2;
    const length = Math.hypot(nx, ny, 1);
    const grain = (x * 3 + y * 11 + Math.floor(x / 4) * 7) % 11 < 2 ? -3 : 0;
    const shade = tone + grain + 9 * (ny - nx) / length;
    color.point(x, y, materials[material].map(v => Math.round(v + shade)).concat(255));
    normal.point(x, y, [nx, ny, 1].map(n => Math.round((n / length + 1) * 127.5)).concat(255));
  }
  await color.save(name);
  await normal.save(name + '-normal');
}
function blocks(x, y, w, h, material) {
  const row = Math.floor(y / h), offset = (row % 2) * Math.floor(w / 2);
  const col = Math.floor((x + offset) / w), u = (x + offset) % w, v = y % h;
  const bevel = Math.min(u, v, w - 1 - u, h - 1 - v);
  const tone = ((col * 13 + row * 19) % 17) - 9;
  if (u === 0 || v === 0) return [-1, 'seam', tone / 3];
  return [Math.min(3, bevel + 0.6), material, tone + (v === 1 ? 8 : v === h - 1 ? -6 : 0)];
}
function arch(x, y, cx) {
  const dx = x - cx, spring = 73, sill = 112;
  const radius = y < spring ? Math.hypot(dx, y - spring) : Math.abs(dx);
  if (radius > 26 || y > sill + 3) return;
  if (y >= sill - 1) return [5 - (y - sill) * 0.6, 'trim', y === sill + 3 ? -18 : 0];
  if (radius >= 18) {
    const angle = Math.atan2(y - spring, dx);
    const joint = y < spring ? Math.abs(Math.sin(angle * 9)) < 0.08 : (y - spring) % 11 === 0;
    if (joint) return [1, 'shadow'];
    return [3 + Math.min(2.5, radius - 18, 26 - radius), 'trim', Math.floor((angle + 4) * 7) % 3 * 4 - 6];
  }
  const [h] = blocks(x, y, 16, 8, 'inner');
  return [-6 + h * 0.26, 'inner', -10 + ((18 - radius) / 18) * 8 + (h < 0 ? -7 : 0)];
}
function panel(x, y) {
  const dx = x - 159.5, dy = y - 71.5;
  const edge = Math.min(47.5 - Math.abs(dx), 31.5 - Math.abs(dy));
  if (edge < 0) return;
  if (edge === 0) return [3, 'shadow'];
  if (edge <= 3) return [5 + edge, 'trim', 12 - 4 * edge];
  if (edge === 4 || edge === 6) return [6, 'bronze'];
  const u = Math.abs(dx), v = Math.abs(dy);
  if (u > 33 && v > 17) {
    const a = Math.abs(u - 38.5) + Math.abs(v - 22.5);
    if (a <= 3) return [11 - 0.7 * a, 'gold'];
    if (a === 5) return [7, 'bronze'];
  }
  const r = Math.hypot(dx, dy), angle = Math.atan2(dy, dx);
  if (r < 8) return [12 + Math.sqrt(64 - r * r), r < 5 ? 'gold' : 'bronze'];
  // Eight compass points with a ridge down the middle of each blade.
  const octant = Math.round(angle / (Math.PI / 4)), localAngle = angle - octant * Math.PI / 4;
  const along = r * Math.cos(localAngle), across = r * Math.sin(localAngle), tip = octant % 2 ? 19 : 24;
  const half = (tip - along) * 0.25;
  if (half > 0 && Math.abs(across) <= half) return [10 + (half - Math.abs(across)) * 1.7, across < 0 ? 'bronze' : 'gold'];
  if (Math.abs(r - 23) < 0.85 || Math.abs(r - 18) < 0.7) return [8.5, 'bronze'];
  if (r > 19 && r < 22 && Math.abs(Math.sin(angle * 16)) < 0.14) return [8, 'trim'];
  if (u > 26 && v < 8 && Math.abs((u - 26) * 0.63 - v) < 1) return [8, 'cyan'];
  return [5, 'slate', r > 25 ? -5 : 2];
}
await relief('crypt', 320, 192, (x, y) => {
  if (y >= 160) {
    const row = y < 165 ? 0 : y < 173 ? 1 : y < 184 ? 2 : 3;
    const top = [160, 165, 173, 184][row], height = [5, 8, 11, 15][row];
    return blocks(x + (row % 2) * 17, y - top, 26 + 7 * row, height, 'tile');
  }
  const carving = panel(x, y) ?? arch(x, y, 64) ?? arch(x, y, 256);
  if (carving) return carving;
  if (y >= 138 && y < 158) {
    if ([138, 139, 154, 155].includes(y)) return [5, 'trim'];
    if (y === 140 || y > 155) return [0, 'shadow'];
    const diamond = Math.abs(x % 16 - 8) + Math.abs(y - 147);
    return diamond === 5 ? [4, 'trim', -8] : [2, 'slate', -5];
  }
  if (y === 11 || y === 14 || y === 16) return [4, 'trim', -10];
  return blocks(x, y, 31, 13, 'stone');
});
await relief('pillar', 24, 96, (x, y) => {
  const dx = Math.abs(x - 11.5);
  if (y < 15 || y > 80) {
    const d = Math.min(y, 95 - y), half = d < 4 ? 11.5 : d < 8 ? 10.5 : 8.5;
    if (dx > half) return;
    const lip = [0, 3, 6, 10, 13].includes(d);
    return [6 + Math.sqrt(Math.max(0, half ** 2 - dx ** 2)) * 0.65 + (lip ? 1.8 : 0), lip ? 'trim' : 'stone', -dx * 0.8];
  }
  const radius = 7.5 + 0.6 * Math.sin((y - 15) / 67 * Math.PI);
  if (dx > radius) return;
  const flute = [6, 10, 15].includes(x);
  return [2 + Math.sqrt(radius ** 2 - dx ** 2) - (flute ? 0.7 : 0), 'trim', -dx * 3 + (flute ? -13 : 0)];
});
await relief('chest', 24, 16, (x, y) => {
  const dx = Math.abs(x - 11.5);
  if (dx > 10.5 || y > 14 || (y < 4 && dx > 7.5 + y) || y < 1) return;
  const lid = y < 8 ? Math.sqrt(Math.max(0, 36 - (y - 6) ** 2)) : 2;
  if (dx > 9.5 || y === 14) return [1, 'shadow'];
  if (x >= 10 && x <= 13 && y >= 7 && y <= 10) return [8, 'gold', x === 12 && y === 9 ? -55 : 0];
  if (x === 4 || x === 5 || x === 18 || x === 19 || y === 7 || y === 12) return [lid + 3, 'iron', y === 5 || y === 13 ? 35 : 0];
  return [lid + 1, 'wood', (y % 3 === 0 ? -12 : 3) + (x < 10 ? 6 : -4)];
});
const torch = image(root, 24, 16);
for (let i = 0; i < 3; i++) {
  const x = i * 8, sway = [0, 1, -1][i];
  torch.rect(x + 2, 9, 4, 6, '343c48'); torch.rect(x + 3, 10, 2, 6, '73554d');
  torch.rect(x + 1, 7, 6, 3, '664956'); torch.rect(x + 2, 7, 4, 1, 'd4a66d');
  torch.polygon([[x + 1, 6], [x + 3, 3], [x + 3 + sway, 0], [x + 5, 2], [x + 7, 5], [x + 6, 8], [x + 2, 8]], 'f87a41');
  torch.polygon([[x + 2, 6], [x + 4 + sway, 2], [x + 6, 5], [x + 5, 7], [x + 3, 7]], 'ffc768');
  torch.rect(x + 3, 5, 2, 2, 'fff2ac');
}
await torch.save('torch');
