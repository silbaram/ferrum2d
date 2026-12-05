#!/usr/bin/env node
// Art for the example site's "상호작용과 트리거" example: inside a farm barn seen from above. World 640 × 384, every
// picture shown at 2×. barn.png 320 × 192 (texture px): wooden floor, 8 px walls on all four sides, a dividing wall at
// x 200–208 from y 8 to 184 with an opening at y 72–120 (the gate stands there). Left room: hay at x 12–68, y 12–44 and
// stalls along the bottom at x 12–100, y 160–184. Right room: a workbench along the top at x 216–300, y 10–34, sacks
// at x 284–312, y 150–184 and a round rug centered at (264, 96).
// lever.png two 16 × 16 cells (0 down, 1 up). gate.png two 8 × 48 cells (0 shut, 1 swung open, thin).
// chest.png two 16 × 16 cells (0 shut, 1 open with a glow inside). sign.png 16 × 16 blank board.
// plate.png two 24 × 24 cells (0 raised, 1 pressed). key.png 8 × 8. lamp.png two 8 × 8 cells (0 red, 1 green).
// worker.png: the shared four-direction walker (courier).
import {rm} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('interaction');
for (const old of ['door', 'floor', 'operator', 'switch', 'zone']) await rm(`${root}${old}.png`, {force: true});

// Placeholder art: replaced by the drawn barn (docs/planning/codex-art/12-interaction.md).
await placeholder(root, 'barn', {width: 320, height: 192, color: '8a6a44', shape: 'fill', paint(barn) {
  barn.rect(0, 0, 320, 8, '4a3a2a'); barn.rect(0, 184, 320, 8, '4a3a2a');
  barn.rect(0, 0, 8, 192, '4a3a2a'); barn.rect(312, 0, 8, 192, '4a3a2a');
  barn.rect(200, 8, 8, 64, '4a3a2a'); barn.rect(200, 120, 8, 64, '4a3a2a');
  barn.rect(12, 12, 56, 32, 'd8b850'); barn.rect(12, 160, 88, 24, '6a5030');
  for (let x = 12; x <= 100; x += 22) barn.rect(x, 160, 2, 24, '3a2a1a');
  barn.rect(216, 10, 84, 24, '5a4028'); barn.rect(284, 150, 28, 34, 'c8b080');
  barn.ellipse(264, 96, 26, 22, 'a04838'); barn.ellipse(264, 96, 20, 16, 'b85848');
}});
await placeholder(root, 'lever', {width: 16, height: 16, columns: 2, color: '7a7a84', paint(lever) {
  lever.rect(7, 8, 2, 7, '3a3a40'); lever.rect(6, 12, 4, 3, 'c03030');
  lever.rect(23, 1, 2, 7, '3a3a40'); lever.rect(22, 1, 4, 3, '30c040');
}});
const gate = image(root, 16, 48);
gate.rect(0, 0, 8, 48, '4a3018'); gate.rect(1, 1, 6, 46, '7a5030');
for (let y = 4; y < 48; y += 8) gate.rect(1, y, 6, 1, '4a3018');
gate.rect(8, 0, 2, 12, '4a3018'); gate.rect(14, 0, 2, 12, '4a3018');
await gate.save('gate');
await placeholder(root, 'chest', {width: 16, height: 16, columns: 2, color: 'a0702a', paint(chest) {
  chest.rect(2, 7, 12, 1, '3a2410'); chest.rect(7, 8, 2, 3, 'e0c040');
  chest.rect(18, 2, 12, 5, '3a2410'); chest.rect(20, 7, 8, 5, 'ffe890');
}});
await placeholder(root, 'sign', {width: 16, height: 16, color: 'c09a60', anchor: [8, 15]});
await placeholder(root, 'plate', {width: 24, height: 24, columns: 2, color: ['8a8a90', '5a5a60']});
await placeholder(root, 'key', {width: 8, height: 8, color: 'f0c840', shape: 'disc'});
await placeholder(root, 'lamp', {width: 8, height: 8, columns: 2, color: ['e04040', '40e060'], shape: 'disc'});
await drawWalker(root, 'worker', 'courier');
