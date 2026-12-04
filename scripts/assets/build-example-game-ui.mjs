import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('game-ui');
const room = image(root, 320, 192);
room.rect(0, 0, 320, 192, '222d43');
for (let y = 20; y < 190; y += 8) for (let x = 12; x < 310; x += 8) room.point(x, y, '35465e');
room.rect(14, 66, 132, 1, '576980');
room.rect(174, 66, 132, 1, '576980');
room.rect(159, 65, 2, 117, '35465e');
await room.save('room');

const panel = image(root, 24, 24);
panel.rect(0, 0, 24, 24, '303d50');
panel.rect(1, 1, 22, 22, 'b77f5d');
panel.rect(2, 2, 20, 20, 'e4b081');
panel.rect(4, 4, 16, 16, '456579');
// Little enamel corner stones stretch on the left panel and keep their shape on the right.
for (const [x, dx] of [[0, 1], [23, -1]]) for (const [y, dy] of [[0, 1], [23, -1]]) {
  panel.point(x + dx, y + dy, '6c8d8b');
  panel.point(x + 2 * dx, y + dy, 'b9e4cb');
  panel.point(x + dx, y + 2 * dy, '78b6af');
  panel.point(x + 2 * dx, y + 2 * dy, '427b86');
  panel.point(x + 3 * dx, y + 3 * dy, 'f1c38e');
}
await panel.save('panel');
