#!/usr/bin/env node
// Art for the example site's "캐릭터 이동" example: a construction site at dusk, seen from the side. World 800 × 480.
// robot.png is the Engine Playground robot, copied as is. Every other picture is shown at 2×:
// site.png 400 × 240 background. block.png 48 × 48 nine-slice (top 8, sides and bottom 4) for ground, steps, ramps.
// beam.png 48 × 8 moving platform; hook.png 16 × 32, hook tip (8, 31). conveyor.png four 48 × 8 cells, belt moving right.
// spring.png two 16 × 16 cells (0 resting, 1 released), base on row 15. fan.png four 24 × 16 cells. wind.png 8 × 8
// particle. cone.png 8 × 12. crate.png 14 × 14, the two crates riding the conveyor.
import {copyFile, rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {exampleFolder} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('movement');
await copyFile(fileURLToPath(new URL('../../examples/starter-runtime/public/playground/robot.png', import.meta.url)), root + 'robot.png');
for (const old of ['sky', 'ground', 'platform']) await rm(`${root}${old}.png`, {force: true});

// Placeholder art: replaced by the drawn construction site (docs/planning/codex-art/02-movement.md).
await placeholder(root, 'site', {width: 400, height: 240, color: '6c86a6', shape: 'fill'});
await placeholder(root, 'block', {width: 48, height: 48, color: '7d6650', paint(block) { block.rect(0, 0, 48, 8, '9a9a8a'); }});
await placeholder(root, 'beam', {width: 48, height: 8, color: 'b0643a'});
await placeholder(root, 'hook', {width: 16, height: 32, color: '4a5560', anchor: [8, 31]});
await placeholder(root, 'conveyor', {width: 48, height: 8, columns: 4, color: '505a64'});
await placeholder(root, 'spring', {width: 16, height: 16, columns: 2, color: 'c8a040', anchor: [8, 15]});
await placeholder(root, 'fan', {width: 24, height: 16, columns: 4, color: '607080'});
await placeholder(root, 'wind', {width: 8, height: 8, color: 'd8e8f0'});
await placeholder(root, 'cone', {width: 8, height: 12, color: 'e07030'});
await placeholder(root, 'crate', {width: 14, height: 14, color: 'a07040'});
