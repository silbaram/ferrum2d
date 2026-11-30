import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('behavior-fsm');
const floor = image(root, 320, 192);
floor.rect(0, 0, 320, 192, '182a38');
floor.rect(15, 15, 290, 162, '2d4754');
floor.rect(18, 18, 284, 156, '203746');
for (let y = 21; y < 174; y += 12) for (let x = 21; x < 299; x += 12) floor.point(x, y, '48616b');
floor.rect(56, 124, 207, 17, '35515e');
for (let x = 63; x < 260; x += 14) floor.rect(x, 132, 7, 1, '6e8e91');
floor.rect(219, 49, 58, 38, '37596a');
floor.rect(222, 52, 52, 32, '294655');
await floor.save('hall');
const marker = image(root, 20, 20);
marker.rect(1, 1, 18, 18, '7799a5');
marker.rect(3, 3, 14, 14, '244557');
marker.rect(8, 8, 4, 4, '8cbec3');
await marker.save('marker');
for (const [name, shell, glow] of [['guard', '966642', 'ffe4a0'], ['visitor', '689387', 'bcebd1']]) {
  const sprite = image(root, 24, 24);
  sprite.rect(3, 5, 18, 17, '172732');
  sprite.rect(5, 4, 14, 15, shell);
  sprite.rect(7, 7, 10, 6, glow);
  sprite.rect(9, 8, 2, 3, '37525b');
  sprite.rect(14, 8, 2, 3, '37525b');
  sprite.rect(7, 20, 3, 2, shell);
  sprite.rect(14, 20, 3, 2, shell);
  await sprite.save(name);
}
