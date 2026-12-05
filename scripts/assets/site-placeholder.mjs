// Placeholder art: flat plates with the final file's size, cells and anchors, used until the drawn art lands.
// Each build-example-*.mjs that still needs art calls placeholder() inside a "Placeholder art" block.
import {image} from './site-art-kit.mjs';

const shade = (hex, amount) => hex.match(/../g)
  .map(part => Math.max(0, Math.min(255, Math.round(parseInt(part, 16) * amount))).toString(16).padStart(2, '0')).join('');

/**
 * Writes `name`.png: `columns × rows` cells of `width × height` px. `shape` is "plate" (rounded rectangle),
 * "disc" (ellipse) or "fill" (the whole cell, with a 16 px check so it reads as a stand-in). Each cell shows
 * its index as small pips, so animation frames differ, and `anchor` ([x, y] inside a cell) as a light dot.
 * `color` and `shape` may also be arrays with one entry per cell, for sheets of different things.
 * `paint(sheet)` may mark places the example depends on (walls, spouts) before the file is written.
 */
export async function placeholder(root, name, {width, height, columns = 1, rows = 1, color: colors = '6f8796', shape: shapes = 'plate', anchor, paint}) {
  const sheet = image(root, width * columns, height * rows);
  const pick = (value, index) => Array.isArray(value) ? value[index % value.length] : value;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = column * width, y = row * height, index = row * columns + column;
      const color = pick(colors, index), shape = pick(shapes, index);
      const rim = shade(color, 0.55), light = shade(color, 1.35);
      if (shape === 'fill') {
        sheet.rect(x, y, width, height, color);
        for (let j = 0; j < height; j += 16) for (let i = ((j / 16) % 2) * 16; i < width; i += 32) sheet.rect(x + i, y + j, Math.min(16, width - i), Math.min(16, height - j), shade(color, 0.92));
      } else if (shape === 'disc') {
        const rx = Math.max(1, Math.floor(width / 2) - 1), ry = Math.max(1, Math.floor(height / 2) - 1);
        sheet.ellipse(x + Math.floor(width / 2), y + Math.floor(height / 2), rx, ry, rim);
        if (rx > 1 && ry > 1) sheet.ellipse(x + Math.floor(width / 2), y + Math.floor(height / 2), rx - 1, ry - 1, color);
      } else {
        sheet.rect(x + 1, y, width - 2, height, rim);
        sheet.rect(x, y + 1, width, height - 2, rim);
        if (width > 2 && height > 2) sheet.rect(x + 1, y + 1, width - 2, height - 2, color);
      }
      for (let pip = 0; pip <= index && pip < 8; pip++) {
        if (width >= 6 && height >= 6) sheet.point(x + 2 + pip * 2, y + 2, light);
      }
      if (anchor) {
        sheet.point(x + anchor[0], y + anchor[1], 'ffffff');
        sheet.point(x + Math.max(0, anchor[0] - 1), y + anchor[1], light);
      }
    }
  }
  paint?.(sheet);
  await sheet.save(name);
}
