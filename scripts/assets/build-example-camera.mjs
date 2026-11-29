#!/usr/bin/env node
// Art for the example site's "카메라" example. Nothing new is drawn: the robot sheet is the Engine Playground
// robot (build-engine-playground.mjs) and tiles.png is the tile map example's tileset
// (build-example-tilemap.mjs, run that first), both copied as is.
import {copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {exampleFolder} from './site-art-kit.mjs';

const root = await exampleFolder('camera');
await copyFile(fileURLToPath(new URL('../../examples/starter-runtime/public/playground/robot.png', import.meta.url)), root + 'robot.png');
await copyFile(fileURLToPath(new URL('../../examples/site/public/examples/tilemap/tiles.png', import.meta.url)), root + 'tiles.png');
console.log('Camera example art: the playground robot and the tile map tileset.');
