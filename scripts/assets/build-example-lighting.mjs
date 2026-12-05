#!/usr/bin/env node
// Art for the example site's "조명" example: an underground crypt seen from the side. World 640 × 384, every picture
// shown at 2×. Each lit picture has a normal map of the same size, both taken from one height field so they agree:
// RGB = (n + 1) × 127.5, normal Y points up while PNG rows go down. crypt.png 320 × 192 background: stone bricks with
// sunken mortar, a raised sun-and-compass panel 96 × 64 centered at (160, 72), arched niches at (64, 80) and (256, 80),
// and flagstones at y 160–192. pillar.png 24 × 96 round column standing on row 95. chest.png 24 × 16 iron-banded chest.
// torch.png three 8 × 16 cells: a wall bracket and its flame, drawn without a normal map so it stays bright.
import {rm} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('lighting');
for (const old of ['ceramic', 'ceramic-normal', 'room']) await rm(`${root}${old}.png`, {force: true});

/** Saves a picture and its normal map from one height field and one color function. */
async function relief(name, width, height, heightAt, colorAt) {
  const color = image(root, width, height), normal = image(root, width, height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const ink = colorAt(x, y);
    if (!ink) continue;
    color.point(x, y, ink);
    const nx = (heightAt(x - 1, y) - heightAt(x + 1, y)) / 2;
    // OpenGL normal Y points up; PNG rows increase down.
    const ny = (heightAt(x, y + 1) - heightAt(x, y - 1)) / 2;
    const length = Math.hypot(nx, ny, 1);
    normal.point(x, y, [nx, ny, 1].map(n => Math.round((n / length + 1) * 127.5)).concat(255));
  }
  await color.save(name);
  await normal.save(`${name}-normal`);
}

// Placeholder art: replaced by the drawn crypt (docs/planning/codex-art/09-lighting.md).
const inPanel = (x, y) => Math.abs(x - 160) < 48 && Math.abs(y - 72) < 32;
const niche = (x, y) => [64, 256].some(cx => Math.abs(x - cx) < 18 && y > 62 && y < 112 && (y > 80 || Math.hypot(x - cx, y - 80) < 18));
const cryptHeight = (x, y) => {
  if (y >= 160) return (x % 32 === 0 || y === 160 ? 0 : 2);
  if (niche(x, y)) return -4;
  if (inPanel(x, y)) {
    const r = Math.hypot(x - 160, y - 72), spoke = Math.abs(Math.sin(Math.atan2(y - 72, x - 160) * 4)) < 0.2;
    return 3 + (r < 12 ? 3 : 0) + (Math.abs(r - 24) < 2 ? 2 : 0) + (spoke && r < 28 ? 1.5 : 0);
  }
  const row = Math.floor(y / 12), offset = row % 2 ? 12 : 0;
  return y % 12 === 0 || (x + offset) % 24 === 0 ? 0 : 2;
};
await relief('crypt', 320, 192, cryptHeight, (x, y) => {
  if (y >= 160) return y === 160 || x % 32 === 0 ? '3a3530' : '6a625a';
  if (niche(x, y)) return '2a2622';
  if (inPanel(x, y)) return cryptHeight(x, y) > 4 ? 'b0a070' : '8a8070';
  return cryptHeight(x, y) === 0 ? '3a3632' : '6e665c';
});
await relief('pillar', 24, 96, (x, y) => (x < 0 || x > 23 ? 0 : 6 * Math.sqrt(Math.max(0, 1 - ((x - 11.5) / 12) ** 2))) + (y < 6 || y > 89 ? 1 : 0),
  (x, y) => (y < 6 || y > 89 ? '8a8478' : '7a7468'));
await relief('chest', 24, 16, (x, y) => (x < 1 || x > 22 || y < 1 || y > 14 ? 0 : 3) + (x === 6 || x === 17 ? 1 : 0),
  (x, y) => (x === 6 || x === 17 ? '505860' : y < 6 ? '8a5a30' : '7a4a28'));
await placeholder(root, 'torch', {width: 8, height: 16, columns: 3, color: ['ffb040', 'ffc860', 'ff9830'], paint(torch) {
  for (let cell = 0; cell < 3; cell++) torch.rect(cell * 8 + 3, 8, 2, 8, '5a4a3a');
}});
