#!/usr/bin/env node
// Art for the example site's "관절" example: a machine workshop seen from the side. World 640 × 384, every picture
// shown at 2×. workshop.png 320 × 192 background: the top 8 texels are a beam, the bottom 16 a workbench floor and the
// outer 8 on each side pegboard walls; the example cuts those bands out as the boundary bodies.
// anchor.png 16 × 16 bolt plate (pivot at the center). weight.png 20 × 20, hook (10, 2). plank.png 64 × 8 seesaw.
// gear-big.png 32 × 32 (12 teeth) and gear-small.png 20 × 20 (8 teeth), centered. pulley.png 24 × 24 wheel.
// rail.png 24 × 96 elevator rail, cab.png 32 × 16 elevator cab. chain.png 4 × 8 one link, repeated along ropes;
// spring.png 8 × 32 coil, stretched along springs. sign.png 32 × 20 hanging sign, hooks (4, 0) and (28, 0).
import {rm} from 'node:fs/promises';
import {exampleFolder} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('joints');
for (const old of ['load', 'room']) await rm(`${root}${old}.png`, {force: true});

// Placeholder art: replaced by the drawn workshop (docs/planning/codex-art/05-joints.md).
await placeholder(root, 'workshop', {width: 320, height: 192, color: '3c3430', shape: 'fill', paint(room) {
  room.rect(0, 0, 320, 8, '5a4838'); room.rect(0, 176, 320, 16, '6a5440');
  room.rect(0, 0, 8, 192, '4a4038'); room.rect(312, 0, 8, 192, '4a4038');
}});
await placeholder(root, 'anchor', {width: 16, height: 16, color: '7a8088', anchor: [8, 8]});
await placeholder(root, 'weight', {width: 20, height: 20, color: '505860', shape: 'disc', anchor: [10, 2]});
await placeholder(root, 'plank', {width: 64, height: 8, color: 'a07848'});
await placeholder(root, 'gear-big', {width: 32, height: 32, color: 'c8a050', shape: 'disc', anchor: [16, 16], paint(gear) {
  gear.rect(15, 2, 2, 28, '8a6a30'); gear.rect(2, 15, 28, 2, '8a6a30');
}});
await placeholder(root, 'gear-small', {width: 20, height: 20, color: 'd8b060', shape: 'disc', anchor: [10, 10], paint(gear) {
  gear.rect(9, 1, 2, 18, '8a6a30');
}});
await placeholder(root, 'pulley', {width: 24, height: 24, color: '808890', shape: 'disc', anchor: [12, 12], paint(wheel) {
  wheel.rect(11, 2, 2, 20, '50585e');
}});
await placeholder(root, 'rail', {width: 24, height: 96, color: '606870'});
await placeholder(root, 'cab', {width: 32, height: 16, color: '4a7a9a'});
await placeholder(root, 'chain', {width: 4, height: 8, color: 'a0a8b0'});
await placeholder(root, 'spring', {width: 8, height: 32, color: '8a9098', paint(coil) {
  for (let y = 1; y < 32; y += 4) coil.rect(0, y, 8, 2, 'd0d8e0');
}});
await placeholder(root, 'sign', {width: 32, height: 20, color: 'a06838', anchor: [4, 0], paint(sign) {
  sign.point(28, 0, 'ffffff');
}});
