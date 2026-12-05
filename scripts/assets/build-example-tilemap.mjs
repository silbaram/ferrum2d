#!/usr/bin/env node
// Original, deterministic art for the example site's "타일맵" example. No downloaded assets.
//
// tiles.png is one tileset of 32 × 32 tiles. Each tile sits in a 34 × 34 cell whose 1px border repeats the tile's
// own edge pixels, so a scaled cell samples its own pixels at the boundary instead of the neighboring tile. The
// scene's frames select the inner 32 × 32.
//
// Tile numbers (the example's tile rules output them; keep these in step with examples/site/src/examples/tilemap):
//   1 grass, 5 flowers                       the brushes' own tiles
//   2 path, 3 water, 4 wall                  the brushes' tiles with Auto Tiles off (same pictures as 35, 55, 10)
//   10 wall face, 11 wall top                a wall with another wall below it shows its top
//   20 + m  path, 40 + m / 60 + m / 80 + m  water frames 0 / 1 / 2
//     m is a 4-bit mask of the sides that continue: north 1, east 2, south 4, west 8. A side that does not
//     continue gets an edge: grass along a path, a sandy bank along water.
//
// objects.png holds the sprites drawn over the map: a tree, a lamp post and a bench.
// The script also writes the example's scene.json: the starting map in brush numbers, the tile definitions and
// the sprites.
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('tilemap');
const SIZE = 32, CELL = SIZE + 2, COLUMNS = 10;
const N = 1, E = 2, S = 4, W = 8;

/** A blank 32 × 32 tile. Pixels outside it are dropped; `wrap` draws across the edges onto the other side. */
const tile = () => {
  const img = image(root, SIZE, SIZE);
  const wrap = v => ((v % SIZE) + SIZE) % SIZE;
  return {...img, wrapped: (x, y, c) => img.point(wrap(x), wrap(y), c)};
};

// --- Grass and flowers -------------------------------------------------------------------------------------------
const GRASS = '688765';
const grass = (t, seed = 7) => {
  t.rect(0, 0, SIZE, SIZE, GRASS);
  for (const [x, y] of [[3, 6], [22, 14], [10, 25], [31, 30], [17, 3]]) {
    t.rect(x, y, 4, 1, '53765d'); t.rect(x, y - 1, 2, 1, '87a073'); t.point(x + 2, y - 2, '91a77a');
  }
  const next = random(seed);
  for (let i = 0; i < 14; i++) t.point(Math.floor(next() * SIZE), Math.floor(next() * SIZE), next() < 0.5 ? '5f7f5f' : '72906b');
};
const flowers = t => {
  grass(t, 11);
  for (const [x, y, petal] of [[6, 7, 'e8a0b4'], [19, 5, 'f0d26a'], [26, 15, 'f3efe0'], [10, 19, 'f0d26a'], [22, 25, 'e8a0b4'], [4, 28, 'f3efe0'], [15, 12, 'e8a0b4']]) {
    t.point(x, y + 2, '4b6d48'); t.point(x, y + 3, '4b6d48');
    t.point(x - 1, y, petal); t.point(x + 1, y, petal); t.point(x, y - 1, petal); t.point(x, y + 1, petal);
    t.point(x, y, 'fff1a8');
  }
};

// --- Edges shared by paths and water -----------------------------------------------------------------------------
/** Calls `draw(x, y, depth)` for every pixel within `depth` of a side that does not continue; rounds the outer
 * corner where two such sides meet. depth is the distance from the tile edge, 0 at the edge. */
const edges = (mask, reach, draw) => {
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const distances = [];
      if (!(mask & N)) distances.push(y);
      if (!(mask & S)) distances.push(SIZE - 1 - y);
      if (!(mask & W)) distances.push(x);
      if (!(mask & E)) distances.push(SIZE - 1 - x);
      // Round the outer corners: inside a corner square, measure from the corner's circle instead.
      for (const [bitX, bitY, cx, cy] of [[W, N, 0, 0], [E, N, SIZE - 1, 0], [W, S, 0, SIZE - 1], [E, S, SIZE - 1, SIZE - 1]]) {
        if (mask & bitX || mask & bitY) continue;
        const r = reach + 5, ox = cx === 0 ? r : SIZE - 1 - r, oy = cy === 0 ? r : SIZE - 1 - r;
        const inCorner = (cx === 0 ? x < ox : x > ox) && (cy === 0 ? y < oy : y > oy);
        if (inCorner) distances.push(r - Math.hypot(x - ox, y - oy));
      }
      if (!distances.length) continue;
      const depth = Math.min(...distances);
      if (depth < reach) draw(x, y, depth);
    }
  }
};

// --- Path --------------------------------------------------------------------------------------------------------
const path = mask => {
  const t = tile();
  t.rect(0, 0, SIZE, SIZE, 'bd9a72');
  for (const [x, y, w] of [[1, 4, 8], [18, 11, 6], [10, 22, 10], [27, 29, 4], [3, 15, 5]]) {
    t.rect(x + 1, y, w, 1, 'cfae81'); t.rect(x, y + 1, w + 2, 1, 'c6a57e'); t.rect(x + 2, y + 2, w - 2, 1, 'ac8a69');
  }
  // Grass grows over the sides that do not continue, with a ragged inner edge and a worn rim.
  const ragged = (x, y) => ((x * 7 + y * 13) % 5 === 0 ? 1 : 0) + ((x * 3 + y * 5) % 7 === 0 ? 1 : 0);
  edges(mask, 7, (x, y, depth) => {
    const reach = 4 + ragged(x, y);
    if (depth < reach) t.point(x, y, depth < reach - 1 ? GRASS : '5f7f5f');
    else if (depth < reach + 1.5) t.point(x, y, 'a3835f');
  });
  edges(mask, 3, (x, y, depth) => { if ((x * 5 + y * 3) % 9 === 0 && depth < 2) t.point(x, y, '87a073'); });
  return t;
};

// --- Water -------------------------------------------------------------------------------------------------------
const water = (mask, frame) => {
  const t = tile();
  t.rect(0, 0, SIZE, SIZE, '427e87');
  // Ripples wrap at the tile edges so neighboring water tiles join; each frame shifts them along.
  for (const [start, y, w] of [[-4, 5, 14], [14, 15, 11], [4, 25, 7], [22, 28, 8]]) {
    for (let i = 0; i < w; i++) {
      const x = start + i + frame * 3;
      const row = y + Math.round(1.4 * Math.sin((i / w + frame / 3) * Math.PI * 1.5));
      t.wrapped(x, row + 1, '4f8e93');
      t.wrapped(x, row, i > 1 && i < w - 2 ? '87b7ac' : '65a2a0');
    }
  }
  // A sandy bank on the sides that do not continue, with wet sand and foam that flickers with the frame.
  edges(mask, 7, (x, y, depth) => {
    if (depth < 3.5) t.point(x, y, (x * 3 + y * 7) % 11 === 0 ? 'b5a07a' : 'c9b48a');
    else if (depth < 5) t.point(x, y, 'a8987a');
    else if (depth < 6.2 && ((x + y + frame * 2) % 6) < 3) t.point(x, y, 'cfe6dc');
  });
  return t;
};

// --- Walls -------------------------------------------------------------------------------------------------------
const wallFace = () => {
  const t = tile(), next = random(34);
  t.rect(0, 0, SIZE, SIZE, '4a4f5a');
  for (let row = 0; row < 3; row++) {
    const y = 4 + row * 8, offset = row % 2 ? 8 : 0;
    for (let column = -1; column < 2; column++) {
      const x = offset + column * 16, tone = next();
      t.rect(x + 1, y + 1, 15, 7, tone < 0.5 ? '7c8492' : '737a87');
      t.rect(x + 1, y + 1, 15, 1, '9ba3b0');
      t.rect(x + 1, y + 7, 15, 1, '5c626e');
    }
  }
  // The cap's lip at the top and the wall's shadow on the ground at the bottom.
  t.rect(0, 0, SIZE, 4, 'a7aeb7'); t.rect(0, 4, SIZE, 1, '5d636d');
  t.rect(0, 29, SIZE, 3, '3a3f48');
  return t;
};
const wallTop = () => {
  const t = tile();
  t.rect(0, 0, SIZE, SIZE, '5d636d');
  t.rect(2, 0, 28, SIZE, 'a7aeb7');
  t.rect(3, 0, 1, SIZE, 'bcc3cb'); t.rect(28, 0, 1, SIZE, '8d949e');
  for (const [x, y, w] of [[8, 9, 6], [17, 21, 7], [6, 27, 4]]) t.rect(x, y, w, 1, '949ba5');
  t.rect(2, 15, 28, 1, '8d949e');
  return t;
};

// --- Atlas -------------------------------------------------------------------------------------------------------
const pictures = [
  [1, () => { const t = tile(); grass(t); return t; }],
  [5, () => { const t = tile(); flowers(t); return t; }],
  [10, wallFace], [11, wallTop],
  ...Array.from({length: 16}, (_, m) => [20 + m, () => path(m)]),
  ...[0, 1, 2].flatMap(frame => Array.from({length: 16}, (_, m) => [40 + frame * 20 + m, () => water(m, frame)])),
];
const rows = Math.ceil(pictures.length / COLUMNS);
const atlas = image(root, COLUMNS * CELL, rows * CELL);
const frames = new Map();
for (const [index, [id, draw]] of pictures.entries()) {
  const t = draw(), cx = (index % COLUMNS) * CELL, cy = Math.floor(index / COLUMNS) * CELL;
  // Copy the tile with a 1px border that repeats its own edge pixels.
  for (let y = -1; y <= SIZE; y++) {
    for (let x = -1; x <= SIZE; x++) {
      const sx = Math.min(SIZE - 1, Math.max(0, x)), sy = Math.min(SIZE - 1, Math.max(0, y)), i = (sy * SIZE + sx) * 4;
      atlas.point(cx + 1 + x, cy + 1 + y, [...t.pixels.slice(i, i + 4)]);
    }
  }
  const round = v => Math.round(v * 1e5) / 1e5;
  frames.set(id, {u0: round((cx + 1) / atlas.width), v0: round((cy + 1) / atlas.height), u1: round((cx + 1 + SIZE) / atlas.width), v1: round((cy + 1 + SIZE) / atlas.height)});
}
await atlas.save('tiles');

// --- Sprites over the map ----------------------------------------------------------------------------------------
{
  const o = image(root, 96, 64);
  // Tree, 48 × 64: a shadow, a trunk and a layered crown.
  o.ellipse(24, 58, 16, 4, [20, 40, 24, 90]);
  o.rect(21, 40, 6, 19, '5a3d26'); o.rect(21, 40, 2, 19, '6e4b2f');
  for (const [cx, cy, r, c] of [[24, 26, 19, '2f5a35'], [16, 30, 12, '3a6b3f'], [31, 29, 12, '3a6b3f'], [24, 20, 14, '467a48'], [19, 16, 8, '5b9158'], [29, 22, 7, '5b9158'], [21, 12, 4, '76ab6c']]) {
    o.ellipse(cx, cy, r, Math.round(r * 0.85), c);
  }
  // Lamp post, 16 × 64 starting at x 48: a glowing head on a dark pole.
  o.ellipse(56, 61, 6, 2, [20, 40, 24, 90]);
  o.rect(55, 14, 3, 47, '2a2f36'); o.rect(55, 14, 1, 47, '4a525c');
  o.rect(52, 58, 9, 3, '2a2f36');
  o.rect(51, 6, 11, 9, '2a2f36'); o.rect(52, 7, 9, 7, 'ffe08a'); o.rect(53, 8, 4, 3, 'fff4c8');
  o.rect(50, 4, 13, 2, '2a2f36');
  // Bench, 32 × 24 starting at x 64, y 40.
  o.ellipse(80, 62, 14, 2, [20, 40, 24, 80]);
  o.rect(66, 44, 28, 4, '8a5a34'); o.rect(66, 44, 28, 1, 'a8744a');
  o.rect(66, 50, 28, 4, '9a673e'); o.rect(66, 50, 28, 1, 'b9844f');
  o.rect(68, 54, 3, 8, '3a3330'); o.rect(89, 54, 3, 8, '3a3330'); o.rect(68, 48, 3, 2, '3a3330'); o.rect(89, 48, 3, 2, '3a3330');
  await o.save('objects');
}

// --- Scene ------------------------------------------------------------------------------------------------------
// The starting map in brush numbers: the example applies its tile rules to these before the engine sees them.
const MAP = [
  'GGGGGGGGGGGGGGGGGGGG',
  'GG~~~GGFFGGG######GG',
  'G~~~~~GFFGGG#FFFF#GG',
  'G~~~~~~GGGGG#FGGF#GG',
  'GG~~~~~GGGGG#GGGF#GG',
  'GGG~~~GGGGGG##PP##GG',
  'PPPPPPPPPPPPPPPPPPPP',
  'GGGGGGGPGGGGGGGGGGGG',
  'GFFGGGGPGGGGGGG~~GGG',
  'GFFGGGGPPPPPGG~~~~GG',
  'GGGGGGGGGGGPGG~~~~~G',
  'GGGGGGGGGGGPGGG~~~GG',
];
const BRUSH = {G: 1, P: 2, '~': 3, '#': 4, F: 5, '.': 0};
const tiles = MAP.flatMap(row => [...row].map(cell => BRUSH[cell]));
const BLOCKING = id => id === 3 || id === 4 || id === 10 || id === 11 || id >= 40;
const definitions = [1, 2, 3, 4, 5, ...[...frames.keys()].filter(id => id >= 10)].map(id => ({
  id,
  blocksMovement: BLOCKING(id),
  // Without the rules, a brush draws its tile that continues on every side (or the wall's face).
  visual: {texture: 'tiles', frame: frames.get({2: 35, 3: 55, 4: 10}[id] ?? id)},
}));
const sprite = (frame, width, height) => ({props: {components: {
  visual: {kind: 'sprite', texture: 'objects', width, height, frame, layer: 1}, collider: 'none', layer: 'wall',
}}});
const scene = {
  format: 'ferrum2d.consumer.scene-authoring',
  version: 1,
  display: {fit: {width: 640, height: 384}},
  behaviorRecipes: {entities: {}},
  sceneComposition: {
    initialFragment: 'main',
    prefabs: {
      tree: sprite({u0: 0, v0: 0, u1: 0.5, v1: 1}, 48, 64),
      lamp: sprite({u0: 0.5, v0: 0, u1: 2 / 3, v1: 1}, 16, 64),
      bench: sprite({u0: 2 / 3, v0: 0.625, u1: 1, v1: 1}, 32, 24),
    },
    fragments: {main: {instances: [
      {id: 'tree-pond', prefab: 'tree', x: 336, y: 96},
      {id: 'tree-garden', prefab: 'tree', x: 600, y: 120},
      {id: 'tree-field', prefab: 'tree', x: 416, y: 280},
      {id: 'tree-meadow', prefab: 'tree', x: 176, y: 312},
      {id: 'lamp-road', prefab: 'lamp', x: 232, y: 152},
      {id: 'lamp-field', prefab: 'lamp', x: 488, y: 236},
      {id: 'bench', prefab: 'bench', x: 96, y: 236},
    ]}},
  },
  physics: {
    space: 'planar-xy', gravity: [0, 0, 0], lengthUnit: 32,
    collisionTilemap: {columns: 20, rows: 12, tileWidth: 32, tileHeight: 32, originX: 0, originY: 0, tiles, definitions},
  },
};
// The layout of the site's scene tab (examples/site/src/sceneText.ts): number arrays on one line, and the tiles
// one map row per line.
const rowsText = MAP.map((_, row) => '        ' + tiles.slice(row * 20, row * 20 + 20).join(', ')).join(',\n');
const text = JSON.stringify(scene, null, 2)
  .replace(/\[\n\s*(-?[\d.]+(?:,\n\s*-?[\d.]+)*)\n\s*\]/g, (_, body) => `[${body.split(/,\n\s*/).join(', ')}]`)
  .replace(/"tiles": \[[^\]]*\]/, `"tiles": [\n${rowsText}\n      ]`);
const scenePath = fileURLToPath(new URL('../../examples/site/src/examples/tilemap/scene.json', import.meta.url));
await writeFile(scenePath, text + '\n');
