#!/usr/bin/env node
// Art for the example site's "씬 전환과 로딩" example: four places in one village, all 320 × 192 shown at 2×, seen
// from the same slightly raised side view. Each keeps a standing spot at the bottom middle, near (160, 176), where the
// example's robot stands (its feet at world (320, 352)).
// yard.png the yard by day and garden.png the garden at night are drawn here; cave.png (a crystal cave) and
// rooftop.png (rooftops at sunset) are placeholders. robot.png is the walker from site-walker.mjs.
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('scene-transition');
const yard = image(root, 320, 192);
yard.rect(0, 0, 320, 192, '80bac9');
yard.rect(0, 115, 320, 77, '589c90');
yard.rect(0, 135, 320, 57, '47877b');
yard.rect(115, 151, 205, 12, '85b3a2');
yard.rect(64, 75, 96, 80, 'e2c49c');
yard.rect(58, 74, 108, 9, '825b63');
yard.rect(101, 109, 20, 46, '526f7b');
yard.rect(77, 98, 14, 19, '7599a4');
yard.rect(130, 98, 14, 19, '7599a4');
for (const x of [21, 196, 274]) {
  yard.rect(x + 13, 110, 4, 38, '725b59');
  for (let y = 77; y < 128; y++) {
    const span = Math.round(20 * Math.sin((y - 77) * Math.PI / 51));
    yard.rect(x + 15 - span, y, span * 2, 1, y < 102 ? '6ba887' : '568f81');
  }
}
await yard.save('yard');

const garden = image(root, 320, 192);
garden.rect(0, 0, 320, 192, '313657');
const stars = random(440);
for (let i = 0; i < 140; i++) garden.point(Math.floor(stars() * 320), Math.floor(stars() * 113), '8a8aa7');
garden.rect(0, 137, 320, 55, '4d5265');
garden.rect(0, 154, 320, 38, '3b565a');
garden.rect(106, 126, 106, 29, '655579');
garden.rect(116, 98, 86, 55, '756082');
garden.rect(126, 81, 66, 17, 'a389a5');
garden.rect(136, 71, 46, 10, 'b99cb2');
garden.rect(148, 50, 14, 21, 'a4a6bf');
garden.rect(150, 49, 10, 4, 'fde6a4');
garden.rect(151, 107, 16, 48, 'f7cb86');
for (const x of [63, 243]) {
  garden.rect(x, 107, 4, 51, '677886');
  garden.rect(x - 3, 103, 10, 9, 'edc979');
  garden.rect(x - 5, 102, 14, 2, '9ea2b3');
}
await garden.save('garden');

await drawWalker(root, 'robot');

// Placeholder art: replaced by the drawn cave and rooftops (docs/planning/codex-art/19-scene-transition.md).
await placeholder(root, 'cave', {width: 320, height: 192, shape: 'fill', color: '1a1a2a', paint(cave) {
  cave.polygon([[0, 0], [320, 0], [320, 40], [260, 60], [200, 30], [120, 56], [60, 34], [0, 50]], '0e0e18');
  cave.rect(0, 150, 320, 42, '2a2638');
  for (const [x, y, h] of [[40, 150, 30], [64, 150, 18], [250, 150, 34], [272, 150, 20], [140, 46, 16], [210, 40, 22]]) {
    cave.polygon([[x - 6, y], [x, y - h], [x + 6, y]], '7ad8e8'); cave.polygon([[x - 2, y], [x, y - h + 6], [x + 2, y]], 'd8f8ff');
  }
  cave.ellipse(160, 170, 40, 6, '2a5a7a'); cave.rect(140, 174, 40, 6, '3a3448');
}});
await placeholder(root, 'rooftop', {width: 320, height: 192, shape: 'fill', color: 'e08a5a', paint(rooftop) {
  for (let y = 0; y < 110; y++) rooftop.rect(0, y, 320, 1, [Math.round(120 + y), Math.round(80 + y * .6), Math.round(130 - y * .3), 255]);
  rooftop.ellipse(250, 104, 16, 16, 'ffd08a');
  rooftop.rect(0, 108, 320, 14, '3a5a8a');
  for (const [x, w, top, color] of [[0, 120, 128, '8a3a3a'], [100, 140, 140, '7a4a3a'], [220, 100, 124, '6a3a4a']]) {
    rooftop.polygon([[x, 192], [x, top + 12], [x + w / 2, top], [x + w, top + 12], [x + w, 192]], color);
  }
  rooftop.rect(60, 104, 12, 26, '5a4a44'); rooftop.rect(260, 100, 10, 26, '5a4a44');
  rooftop.rect(130, 172, 60, 8, '9a6a4a');
}});
