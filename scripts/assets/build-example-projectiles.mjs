import {exampleFolder, image} from './site-art-kit.mjs';

const root = await exampleFolder('projectiles');
const floor = image(root, 32, 32);
floor.rect(0, 0, 32, 32, '192533');
floor.rect(0, 31, 32, 1, '263849');
floor.rect(31, 0, 1, 32, '263849');
floor.point(4, 4, '435765');
await floor.save('floor');

const lane = image(root, 32, 32);
lane.rect(0, 0, 32, 32, '263749');
lane.rect(0, 0, 32, 2, '578499');
lane.rect(0, 30, 32, 2, '578499');
lane.rect(4, 15, 14, 2, '405e70');
await lane.save('lane');

const wall = image(root, 32, 32);
wall.rect(0, 0, 32, 32, '5c383a');
wall.rect(0, 0, 32, 3, 'da9370');
wall.rect(1, 4, 5, 26, 'b9765c');
wall.rect(28, 4, 3, 26, '915759');
for (let i = 8; i < 28; i += 6) wall.rect(i, 10 + (i % 4), 4, 12, 'efa857');
await wall.save('wall');

const launcher = image(root, 32, 28);
launcher.rect(2, 3, 23, 22, '121b29');
launcher.rect(4, 4, 18, 18, '398991');
launcher.rect(5, 7, 10, 12, '8cd9cf');
launcher.rect(17, 10, 15, 8, '8daabd');
launcher.rect(26, 10, 5, 8, 'f7d389');
launcher.rect(5, 2, 13, 3, 'd2dfc6');
await launcher.save('launcher');

const pulse = image(root, 12, 8);
pulse.rect(0, 3, 11, 2, '65b8d6');
pulse.rect(3, 2, 8, 4, 'ffe199');
pulse.rect(7, 3, 4, 2, 'fff2d3');
await pulse.save('pulse');
