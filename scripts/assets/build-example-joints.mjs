import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('joints');
const room = image(root, 320, 192);
room.rect(0, 0, 320, 192, '172731');
room.rect(13, 15, 294, 162, '426171');
room.rect(15, 17, 290, 158, '213641');
for (let y = 25; y < 174; y += 8) for (let x = 23; x < 299; x += 8) room.point(x, y, '385462');
room.rect(42, 37, 236, 3, '617a86');
room.rect(42, 40, 236, 1, '344952');
room.rect(154, 41, 12, 11, '566f79');
for (let x = 63; x < 272; x += 16) room.rect(x, 153, 8, 1, '3e5868');
await room.save('room');
for (const [name, size, dark, light] of [['anchor', 22, '397d91', 'b2e6e3'], ['load', 26, 'a7633e', 'f9c680']]) {
  const part = image(root, size, size);
  part.rect(1, 2, size - 2, size - 3, '17242e');
  part.rect(2, 2, size - 4, size - 5, dark);
  part.rect(3, 3, size - 6, 2, light);
  for (let x = 5; x < size - 3; x += size - 11) part.rect(x, size - 7, 2, 2, light);
  part.rect(size / 2 - 3, size / 2 - 3, 6, 6, light);
  part.rect(size / 2 - 1, size / 2 - 1, 2, 2, '203b48');
  await part.save(name);
}
