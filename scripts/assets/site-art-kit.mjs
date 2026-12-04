// Pixel drawing helpers for the example site's own art (scripts/assets/build-example-*.mjs).
// Everything is drawn in code and written as PNG, so the same script always gives the same files.
import {mkdir, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {encodePngRgba} from '../tools/pack-textures.mjs';

/** The public folder of one example, created if missing. */
export async function exampleFolder(id) {
  const root = fileURLToPath(new URL(`../../examples/site/public/examples/${id}/`, import.meta.url));
  await mkdir(root, {recursive: true});
  return root;
}

/** An RGBA image. Colors are "rrggbb" strings or [r, g, b, a] arrays. */
export function image(root, width, height) {
  const pixels = new Uint8Array(width * height * 4);
  const color = value => typeof value === 'string'
    ? [...value.matchAll(/[0-9a-f]{2}/gi)].map(v => parseInt(v[0], 16)).concat(255).slice(0, 4)
    : value;
  /** Source-over blend, so translucent layers build up. */
  const point = (x, y, c) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const [r, g, b, a] = color(c), i = (y * width + x) * 4, src = a / 255, dst = pixels[i + 3] / 255;
    const out = src + dst * (1 - src);
    if (out <= 0) return;
    for (const [k, v] of [[0, r], [1, g], [2, b]]) pixels[i + k] = Math.round((v * src + pixels[i + k] * dst * (1 - src)) / out);
    pixels[i + 3] = Math.round(out * 255);
  };
  const rect = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) point(i, j, c); };
  const line = (x0, y0, x1, y1, ink) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i++) {
      const t = steps ? i / steps : 0;
      point(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), ink);
    }
  };
  const polygon = (vertices, ink) => {
    const rows = vertices.map(([, y]) => y);
    for (let y = Math.max(0, Math.floor(Math.min(...rows))); y < Math.min(height, Math.max(...rows)); y++) {
      const scan = y + 0.5;
      const crossings = [];
      for (let i = 0; i < vertices.length; i++) {
        const [x0, y0] = vertices[i], [x1, y1] = vertices[(i + 1) % vertices.length];
        if ((y0 > scan) !== (y1 > scan)) crossings.push(x0 + (scan - y0) * (x1 - x0) / (y1 - y0));
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i + 1 < crossings.length; i += 2) {
        const left = Math.max(0, Math.ceil(crossings[i] - 0.5));
        rect(left, y, Math.min(width, Math.ceil(crossings[i + 1] - 0.5)) - left, 1, ink);
      }
    }
  };
  const ellipse = (cx, cy, rx, ry, ink) => {
    for (let y = -ry; y <= ry; y++) {
      const span = Math.floor(rx * Math.sqrt(1 - (y / ry) ** 2));
      rect(cx - span, cy + y, 2 * span + 1, 1, ink);
    }
  };
  return {width, height, pixels, point, rect, line, polygon, ellipse,
    save: name => writeFile(root + name + '.png', encodePngRgba(width, height, pixels))};
}

/** Small seeded generator (mulberry32) so random details are the same on every build. */
export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
