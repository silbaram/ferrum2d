import {writeFile} from 'node:fs/promises';
import {exampleFolder, image} from './site-art-kit.mjs';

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
  {color: [.90, .79, .48, 1], boxes: [[6, 14, 0, 12, .5, 6], [11, 14, 0, 3, .5, 12]]},
];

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

const primitives = trolleyParts.map(({boxes}, material) => {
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
  materials: trolleyParts.map(({color}) => ({pbrMetallicRoughness: {baseColorFactor: color, metallicFactor: 0, roughnessFactor: 1}})),
  buffers: [{byteLength: offset}], bufferViews, accessors,
};
const jsonText = Buffer.from(JSON.stringify(gltf));
const json = Buffer.alloc(Math.ceil(jsonText.length / 4) * 4, 0x20);
jsonText.copy(json);
const header = Buffer.alloc(20), binaryHeader = Buffer.alloc(8);
[0x46546c67, 2, 28 + json.length + offset, json.length, 0x4e4f534a].forEach((value, index) => header.writeUInt32LE(value, index * 4));
binaryHeader.writeUInt32LE(offset, 0);
binaryHeader.writeUInt32LE(0x004e4942, 4);
await writeFile(root + 'cart.glb', Buffer.concat([header, json, binaryHeader, ...chunks]));

const cargo = image(root, 24, 24);
cargo.rect(1, 5, 22, 18, '392b29');
cargo.rect(3, 3, 18, 5, 'f9d197');
cargo.rect(3, 7, 18, 14, 'ce7e42');
cargo.rect(5, 9, 14, 10, 'ad5935');
cargo.rect(5, 13, 14, 1, '814426');
for (const x of [5, 17]) {
  cargo.rect(x, 4, 3, 17, 'edaa62');
  cargo.point(x + 1, 19, 'fff4c9');
}
cargo.rect(10, 11, 5, 5, 'f7d8a5');
cargo.rect(11, 12, 3, 1, '734934');
await cargo.save('cargo');
