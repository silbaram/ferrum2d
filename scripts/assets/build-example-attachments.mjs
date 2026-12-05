#!/usr/bin/env node
// Art for the example site's "부모·자식 연결" example: a dock trolley carrying a crate, in an HD-2D spatial scene.
// cart.glb and crate.glb are box models written here (their bytes set the scene's contentId), and blank.png is the
// invisible sprite the model instances use. Two billboards ride along, shown at 1×: flag.png 16 × 24, a small flag on
// a pole whose foot (1, 23) is the anchor, and lantern.png 10 × 16, a hanging lantern whose hook (5, 0) is the anchor.
import {writeFile} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('attachments');

// A trolley built from boxes. Its long handle makes the direction of rotation visible.
const faces = [
  [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]],
  [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]],
  [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]],
];
const trolleyParts = [
  {color: [.08, .15, .19, 1], boxes: [[-20, 0, -15, 10, 9, 5], [-20, 0, 15, 10, 9, 5],
    [20, 0, -15, 10, 9, 5], [20, 0, 15, 10, 9, 5]]},
  {color: [.13, .50, .46, 1], boxes: [[-2, 7, 0, 62, 7, 30]]},
  {color: [.30, .76, .66, 1], boxes: [[0, 14, -14, 64, 3, 3], [0, 14, 14, 64, 3, 3],
    [28, 14, -10, 4, 18, 4], [28, 14, 10, 4, 18, 4], [28, 30, 0, 5, 4, 28]]},
  {color: [.90, .79, .48, 1], boxes: [[6, 14, 0, 12, .5, 6], [11, 14, 0, 3, .5, 12], [28, 32, 0, 5.5, 2.5, 12]]},
];

/** Writes a GLB made of colored boxes: [x, bottom y, z, width, height, depth] per box, one material per part. */
async function writeBoxModel(file, parts) {
  const chunks = [], bufferViews = [], accessors = [];
  let offset = 0;
  function attribute(values, type, size, limits = {}) {
    const bytes = Buffer.alloc(values.length * 4);
    values.forEach((value, index) => bytes.writeFloatLE(value, index * 4));
    chunks.push(bytes);
    bufferViews.push({buffer: 0, byteOffset: offset, byteLength: bytes.length});
    offset += bytes.length;
    accessors.push({bufferView: bufferViews.length - 1, componentType: 5126, count: values.length / size, type, ...limits});
    return accessors.length - 1;
  }

  const primitives = parts.map(({boxes}, material) => {
    const positions = [], normals = [];
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const [x, y, z, width, height, depth] of boxes) {
      for (const [normal, corners] of faces) {
        for (const index of [0, 1, 2, 0, 2, 3]) {
          const [u, v, w] = corners[index];
          const point = [x + (u - .5) * width, y + v * height, z + (w - .5) * depth];
          for (let axis = 0; axis < 3; axis++) {
            min[axis] = Math.min(min[axis], point[axis]);
            max[axis] = Math.max(max[axis], point[axis]);
          }
          positions.push(...point);
          normals.push(...normal);
        }
      }
    }
    return {attributes: {POSITION: attribute(positions, 'VEC3', 3, {min, max}), NORMAL: attribute(normals, 'VEC3', 3)}, material};
  });
  const gltf = {
    asset: {version: '2.0', generator: 'Ferrum2D attachments example'},
    scene: 0, scenes: [{nodes: [0]}], nodes: [{mesh: 0}], meshes: [{primitives}],
    materials: parts.map(({color}) => ({pbrMetallicRoughness: {baseColorFactor: color, metallicFactor: 0, roughnessFactor: 1}})),
    buffers: [{byteLength: offset}], bufferViews, accessors,
  };
  const jsonText = Buffer.from(JSON.stringify(gltf));
  const json = Buffer.alloc(Math.ceil(jsonText.length / 4) * 4, 0x20);
  jsonText.copy(json);
  const header = Buffer.alloc(20), binaryHeader = Buffer.alloc(8);
  [0x46546c67, 2, 28 + json.length + offset, json.length, 0x4e4f534a].forEach((value, index) => header.writeUInt32LE(value, index * 4));
  binaryHeader.writeUInt32LE(offset, 0);
  binaryHeader.writeUInt32LE(0x004e4942, 4);
  await writeFile(root + file, Buffer.concat([header, json, binaryHeader, ...chunks]));
}

await writeBoxModel('cart.glb', trolleyParts);
// A crate small enough to sit between the cart's rails at any turn. Its bottom is the model origin.
await writeBoxModel('crate.glb', [
  {color: [.71, .43, .2, 1], boxes: [[0, 0, 0, 16, 14, 16]]},
  {color: [.4, .22, .12, 1], boxes: [[0, 2, 0, 16.6, 2, 16.6], [0, 10, 0, 16.6, 2, 16.6]]},
  // The off-center waybill makes the orientation of a square load visible during a turn.
  {color: [.93, .74, .47, 1], boxes: [[0, 14, 0, 14, .5, 14], [3, 1, -8, 3, 12, 1]]},
  {color: [.36, .26, .24, 1], boxes: [[-3, 14.5, 0, 2, .4, 14]]},
  {color: [.97, .91, .73, 1], boxes: [[3, 14.5, -2, 5, .4, 6]]},
  {color: [.69, .36, .24, 1], boxes: [[3, 14.9, -3, 3, .3, 1], [2.5, 14.9, -1, 2, .3, 1]]},
]);

// Spatial models still need a sprite component; this transparent pixel fills it.
await image(root, 1, 1).save('blank');

// Placeholder art: replaced by the drawn billboards (docs/planning/codex-art/24-attachments.md).
await placeholder(root, 'flag', {width: 16, height: 24, shape: 'fill', color: '00000000', anchor: [1, 23], paint(flag) {
  flag.rect(0, 0, 2, 24, 'd8dce0'); flag.polygon([[2, 1], [15, 5], [2, 10]], 'e0503a');
}});
await placeholder(root, 'lantern', {width: 10, height: 16, shape: 'fill', color: '00000000', anchor: [5, 0], paint(lantern) {
  lantern.rect(4, 0, 2, 4, '3a3028'); lantern.rect(1, 4, 8, 2, '3a3028'); lantern.rect(2, 6, 6, 8, 'ffd870');
  lantern.rect(1, 14, 8, 2, '3a3028');
}});
