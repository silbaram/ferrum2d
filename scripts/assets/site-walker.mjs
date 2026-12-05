// name.png: 80 × 72, four 20 × 24 poses across (idle, left, dip, right).
// Rows face down, up, right. Mirror the right row for left. Feet pivot at (10,23).
// The antenna reaches y=0 (y=1 on the dip). Display each cell at 40 × 48.
import {image} from './site-art-kit.mjs';

/**
 * Colors and antenna lamp of each variant; no variant keeps the base robot. Each variant also adds a small mark below:
 * the guard a cap band and a gold badge, the thief a mask over the eyes, the courier a backpack, the scout a shoulder lens.
 */
const VARIANTS = {
  guard: {torso: '294163', trim: '59738a', head: 'a4b4c3', lamp: ['d34e48', 'ffad78']},
  thief: {torso: '372d46', trim: '756281', head: '8a8f9a', lamp: ['639950', 'bef69a']},
  courier: {torso: 'b9663e', trim: 'eda964', head: 'afbab2', lamp: ['e7a632', 'fff09b']},
  scout: {torso: '536c51', trim: 'd3bd8f', head: 'a7b4a0', lamp: ['45a4c5', 'a6f3ff']},
};

export async function drawWalker(root, name, variant) {
  const sheet = image(root.endsWith('/') ? root : root + '/', 80, 72);
  const paint = VARIANTS[variant] ?? {torso: '447995', trim: '81b2bc', head: 'a6babe'};
  const ink = '1d2a33';
  for (let row = 0; row < 3; row++) {
    for (let pose = 0; pose < 4; pose++) {
      const bob = Number(pose === 2);
      const stride = [0, 1, 0, -1][pose];
      const rect = (x, y, w, h, color) => sheet.rect(pose * 20 + x, row * 24 + y, w, h, color);
      const plate = (x, y, w, h, color) => {
        rect(x + 1, y, w - 2, h, ink);
        rect(x, y + 1, w, h - 2, ink);
        rect(x + 1, y + 1, w - 2, h - 2, color);
      };
      function boot(x, sole, shade) {
        rect(x + 1, 18, 3, sole - 18, ink);
        rect(x + 1, sole - 3, 2, 2, shade);
        rect(x, sole - 1, 5, 2, ink);
        rect(x + 1, sole - 1, 4, 1, '96c8c5');
      }
      function arm(x, swing) {
        plate(x, 13 + bob + swing, 4, 7, 'a3b6b7');
        rect(x + 1, 15 + bob + swing, 2, 1, 'dae4d9');
      }

      const side = row === 2;
      boot(side ? 8 - stride * 3 : 4, 23 - Number(stride === -1), '40546a');
      boot(side ? 9 + stride * 3 : 12, 23 - Number(stride === 1), '506779');
      arm(side ? 12 : 1, -stride);
      plate(side ? 6 : 4, 12 + bob, side ? 9 : 13, 8, paint.torso);
      rect(side ? 7 : 6, 13 + bob, side ? 6 : 9, 2, paint.trim);
      if (row === 1) {
        rect(7, 15 + bob, 7, 4, '344e62');
        rect(8, 16 + bob, 5, 1, '7899a6');
      } else {
        rect(side ? 13 : 7, 16 + bob, side ? 2 : 6, 3, 'b56c43');
        rect(side ? 13 : 7, 16 + bob, side ? 2 : 6, 2, 'ffc478');
      }
      arm(side ? 5 : 16, stride);
      rect(10, bob, 2, 5, '5e8993');
      rect(9, bob, 3, 2, paint.lamp?.[0] ?? 'eb954e');
      rect(9, bob, 2, 1, paint.lamp?.[1] ?? 'ffda89');
      plate(3, 3 + bob, 15, 10, paint.head);
      rect(5, 4 + bob, 10, 7, 'd4ded9');
      rect(5, 4 + bob, 9, 1, 'f0f3e3');
      if (row === 1) {
        rect(6, 7 + bob, 8, 4, '91a9af');
        rect(7, 7 + bob, 6, 2, 'becdc9');
        rect(7, 10 + bob, 5, 1, '66838d');
      } else {
        const x = side ? 12 : 5;
        rect(x, 6 + bob, side ? 6 : 11, 5, '233b4b');
        rect(x + 1, 7 + bob, side ? 4 : 9, 3, '66bacb');
        rect(x + (side ? 3 : 1), 7 + bob, 2, 2, 'bdf5ed');
        if (!side) rect(x + 7, 7 + bob, 2, 2, 'bdf5ed');
        if (side) plate(5, 7 + bob, 5, 5, '76969f');
      }
      if (variant === 'guard') {
        rect(5, 3 + bob, 11, 2, '394d68');
        rect(side ? 6 : 3, 5 + bob, side ? 13 : 15, 1, ink);
        if (row === 0) {
          rect(12, 14 + bob, 3, 2, 'ffde88');
          rect(13, 16 + bob, 1, 1, 'd99c51');
        }
      } else if (variant === 'thief') {
        rect(3, 6 + bob, 15, 4, '302c3d');
        rect(4, 6 + bob, 12, 1, '59465d');
        if (row !== 1) {
          rect(side ? 15 : 6, 8 + bob, 2, 1, 'b5dacb');
          if (!side) rect(12, 8 + bob, 2, 1, 'b5dacb');
        }
      } else if (variant === 'courier' && row !== 0) {
        plate(side ? 2 : 6, 13 + bob, side ? 4 : 9, 7, '985c3e');
        rect(side ? 3 : 7, 14 + bob, side ? 2 : 7, 2, 'd0985e');
        rect(side ? 6 : 11, 13 + bob, 1, 6, 'f2cd85');
      } else if (variant === 'scout') {
        rect(side ? 6 : 15, 13 + bob, 4, 3, ink);
        rect(side ? 7 : 16, 13 + bob, 2, 2, '69b6b7');
        rect(side ? 8 : 17, 13 + bob, 1, 1, 'd5f6db');
      }
    }
  }
  await sheet.save(name);
}
