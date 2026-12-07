// The barn (320×192, centred), key (8×8, centred) and gate (two 8×48 cells,
// centred) reuse the original art from build-example-interaction.mjs.
import {copyFile} from 'node:fs/promises';
import {exampleFolder} from './site-art-kit.mjs';
const root = await exampleFolder('save-load');
for (const name of ['barn', 'key', 'gate'])
  await copyFile(new URL(`../../examples/site/public/examples/interaction/${name}.png`, import.meta.url), root + name + '.png');
