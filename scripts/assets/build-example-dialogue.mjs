import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('dialogue');
const room = image(root, 320, 192);
room.rect(0, 0, 320, 192, '3c3545');
room.rect(0, 72, 320, 120, '586352');
room.rect(0, 113, 320, 39, 'a28868');
for (let i = 0; i < 320; i += 16) {
  room.rect(i, 76 + (i % 48) / 4, 6, 2, '798271');
  room.rect(i + 4, 122 + (i % 48) / 2, 8, 1, 'c4a982');
}
for (const x of [32, 244]) {
  room.rect(x, 30, 44, 60, '272e3c');
  room.rect(x + 4, 34, 36, 26, 'a97458');
  room.rect(x + 9, 38, 26, 18, 'e6bf82');
  room.rect(x + 20, 38, 4, 18, '724e49');
  room.rect(x + 18, 69, 12, 21, '67505a');
}
await room.save('room');
for (const [id, coat, cap] of [['keeper', 'aad2a1', '527758'], ['neighbor', 'f1b689', '9c586c']]) {
  const figure = image(root, 24, 36);
  figure.rect(4, 29, 16, 5, '45424a');
  figure.rect(6, 17, 12, 12, coat);
  figure.rect(7, 10, 10, 9, 'f8d6b1');
  figure.rect(4, 6, 16, 5, cap);
  figure.rect(9, 13, 2, 2, '51434d');
  figure.rect(14, 13, 2, 2, '51434d');
  await figure.save(id);
}
