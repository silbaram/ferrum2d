import {exampleFolder, image, random} from './site-art-kit.mjs';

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
