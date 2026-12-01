import {writeFile} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {shadowComparisonModel} from './shadow-comparison-models.mjs';

const root = await exampleFolder('hd2d-shadows');
// The solid shadow caster uses the lab's original lantern silhouette.
await writeFile(root + 'lantern.glb', shadowComparisonModel('lantern'));
// Drawn at the billboard's 24 x 54 size so the pixels are not stretched.
const lamp = image(root, 24, 54);
lamp.rect(8, 50, 8, 4, '243747');
lamp.rect(10, 12, 4, 39, '365460');
lamp.rect(11, 14, 1, 36, '81a49e');
lamp.rect(3, 3, 18, 3, '284151');
lamp.rect(5, 6, 14, 9, 'bc7948');
lamp.rect(6, 7, 12, 7, 'ffce76');
lamp.rect(8, 8, 8, 4, 'fff2bd');
lamp.rect(11, 6, 2, 9, '624f42');
lamp.rect(4, 15, 16, 2, '314957');
await lamp.save('lamp');
