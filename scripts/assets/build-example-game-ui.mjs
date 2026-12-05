#!/usr/bin/env node
// Art for the example site's "게임 UI" example: a fantasy RPG UI kit over a dim tavern. World 640 × 384, every
// picture shown at 2×, so one texel of a 9-slice border is 2 world units (borderScale 2).
// tavern.png 320 × 192: the background, a dim tavern (fireplace, tables, barrels), low in contrast and saturation.
// frames.png three 24 × 24 cells (72 × 24): 9-slice window frames, 8-texel borders on all sides; 0 wood, 1 stone,
// 2 parchment. The 8 × 8 corners carry the ornament; the 8 × 8 middle is an even fill that stretches well.
// buttons.png three 32 × 16 cells (96 × 16): a 9-slice button, 4-texel borders; 0 normal, 1 hover (lighter),
// 2 pressed (darker, face 1 px lower).
// slots.png two 20 × 20 cells (40 × 20): a bag slot; 0 empty, 1 selected (gold rim).
// icons.png nine 16 × 16 cells (144 × 16): 0 sword, 1 shield, 2 red potion, 3 blue potion, 4 key, 5 gold coins,
// 6 scroll, 7 gem, 8 "use" (an open hand), which sits on the button.
// bars.png 64 × 24, three 64 × 8 rows: 0 the bar's frame (9-slice, 4-texel left and right borders, 2-texel top and
// bottom), 1 the red health fill, 2 the blue mana fill. The fills are stretched sideways.
import {rm} from 'node:fs/promises';
import {exampleFolder} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('game-ui');
for (const old of ['panel.png', 'room.png']) await rm(`${root}${old}`, {force: true});

// Placeholder art: replaced by the drawn UI kit (docs/planning/codex-art/18-game-ui.md).
await placeholder(root, 'tavern', {width: 320, height: 192, shape: 'fill', color: '2a2420', paint(tavern) {
  tavern.rect(0, 120, 320, 72, '3a3028');
  tavern.rect(20, 50, 70, 70, '4a4038'); tavern.rect(34, 76, 42, 44, '1a1410'); tavern.ellipse(55, 108, 12, 8, 'a05a2a');
  for (const x of [130, 220]) { tavern.rect(x, 130, 60, 8, '5a4030'); tavern.rect(x + 6, 138, 4, 20, '4a3428'); tavern.rect(x + 50, 138, 4, 20, '4a3428'); }
  for (const x of [270, 292]) tavern.ellipse(x, 110, 10, 14, '5a4434');
}});
await placeholder(root, 'frames', {width: 24, height: 24, columns: 3, shape: 'fill', color: ['6a4a30', '6a6e74', 'd8c8a0'], paint(frames) {
  for (const [cell, rim, face] of [[0, '3a2818', '8a6440'], [1, '3a3e44', '8a8e94'], [2, '8a7a50', 'e8dcb8']]) {
    const x = cell * 24;
    frames.rect(x, 0, 24, 24, rim); frames.rect(x + 2, 2, 20, 20, face); frames.rect(x + 8, 8, 8, 8, face);
    frames.rect(x + 6, 6, 12, 12, rim); frames.rect(x + 8, 8, 8, 8, cell === 2 ? 'f0e8cc' : '2a2420');
    for (const [cx, cy] of [[3, 3], [20, 3], [3, 20], [20, 20]]) frames.rect(x + cx - 1, cy - 1, 2, 2, 'e8c060');
  }
}});
await placeholder(root, 'buttons', {width: 32, height: 16, columns: 3, shape: 'fill', color: ['5a6a3a', '7a8a4a', '3a4a28'], paint(buttons) {
  for (const [cell, rim, face, drop] of [[0, '2a3418', '6a7a44', 0], [1, '2a3418', '8a9a5a', 0], [2, '1a2410', '4a5a30', 1]]) {
    const x = cell * 32;
    buttons.rect(x, 0, 32, 16, rim); buttons.rect(x + 2, 2 + drop, 28, 11, face); buttons.rect(x + 2, 2 + drop, 28, 1, 'c8d8a0');
  }
}});
await placeholder(root, 'slots', {width: 20, height: 20, columns: 2, shape: 'fill', color: ['2a2a30', '2a2a30'], paint(slots) {
  slots.rect(0, 0, 20, 1, '5a5a66'); slots.rect(0, 19, 20, 1, '5a5a66'); slots.rect(0, 0, 1, 20, '5a5a66'); slots.rect(19, 0, 1, 20, '5a5a66');
  for (const [x, y, w, h] of [[20, 0, 20, 2], [20, 18, 20, 2], [20, 0, 2, 20], [38, 0, 2, 20]]) slots.rect(x, y, w, h, 'f0c040');
}});
await placeholder(root, 'icons', {width: 16, height: 16, columns: 9, shape: 'disc',
  color: ['c0c8d0', '8a6a40', 'd04040', '4060d0', 'd0b040', 'e8c040', 'e0d0a0', '40c0a0', 'f0d0b0']});
await placeholder(root, 'bars', {width: 64, height: 8, rows: 3, shape: 'fill', color: ['3a3028', 'c03a3a', '3a5ac8'], paint(bars) {
  bars.rect(0, 0, 64, 8, '1a1410'); bars.rect(2, 2, 60, 4, '0a0806'); bars.rect(0, 0, 4, 8, 'b08a4a'); bars.rect(60, 0, 4, 8, 'b08a4a');
  bars.rect(0, 9, 64, 2, 'e06060'); bars.rect(0, 17, 64, 2, '6a8ae8');
}});
