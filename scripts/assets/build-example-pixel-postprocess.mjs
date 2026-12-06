import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {exampleFolder, image, random} from './site-art-kit.mjs';

// Original, deterministic art for the example site's "도트 후처리" example: a lighthouse coast drawn at 320 × 192,
// the example's pixel-perfect resolution, and placed at 2× in the 640 × 384 world.
//
// Every texture the example recolors keeps to a fixed palette, and palette.json lists each color with its sunset
// and night replacement; the example passes them to the sprite material's paletteSwap to change the time of day.
// The sea's wave crests use four colors that the example rotates (palette cycling), and the stars are drawn one step
// off their sky band so they only show once night maps them to white.
// scene.json is written here too, because the animation frames follow the art's sizes.
const root = await exampleFolder('pixel-postprocess');
const source = new URL('../../examples/site/src/examples/pixel-postprocess/', import.meta.url);
const next = random(1207);

const rgb = hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
const hex = values => values.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const ramp = (stops, t) => {
  for (let i = 1; i < stops.length; i++) {
    const [t0, a] = stops[i - 1], [t1, b] = stops[i];
    if (t <= t1) { const k = (t - t0) / (t1 - t0); return hex(rgb(a).map((v, j) => v + (rgb(b)[j] - v) * k)); }
  }
  return stops.at(-1)[1];
};
// The default replacements: warmer and a little darker at sunset, dark blue at night.
const warm = color => { const [r, g, b] = rgb(color); return hex([r * 0.92 + 22, g * 0.7 + 12, b * 0.56 + 14]); };
const cool = color => { const [r, g, b] = rgb(color); return hex([r * 0.2 + 10, g * 0.27 + 14, b * 0.42 + 32]); };

/** One texture's palette: each day color with its sunset and night replacement. */
function palette() {
  const roles = new Map();
  return {
    roles,
    add(day, sunset = warm(day), night = cool(day)) {
      const known = roles.get(day);
      if (known && (known.sunset !== sunset || known.night !== night)) throw new Error(`#${day} has two replacements`);
      roles.set(day, {sunset, night});
      return day;
    },
  };
}
/** Every pixel must be a palette color, and paletteSwap takes at most 32 colors a texture. */
function check(name, art, pal) {
  const seen = new Set();
  for (let i = 0; i < art.pixels.length; i += 4) {
    if (!art.pixels[i + 3]) continue;
    const color = hex([...art.pixels.subarray(i, i + 3)]);
    if (!pal.roles.has(color)) throw new Error(`${name}: #${color} is not in its palette`);
    seen.add(color);
  }
  if (pal.roles.size > 32) throw new Error(`${name}: ${pal.roles.size} colors, paletteSwap takes 32`);
  if (seen.size !== pal.roles.size) throw new Error(`${name}: ${pal.roles.size - seen.size} palette colors unused`);
}
const textures = {};
const keep = (name, pal) => {
  const colors = [...pal.roles.keys()];
  textures[name] = {colors: colors.map(c => `#${c}`), sunset: colors.map(c => `#${pal.roles.get(c).sunset}`),
    night: colors.map(c => `#${pal.roles.get(c).night}`)};
};

// --- Sky: 16 bands, and stars one step off their band ------------------------------------------------------------
const SKY = {
  day: [[0, '2a62a8'], [0.6, '6fa8d8'], [1, 'c4e6ef']],
  sunset: [[0, '2b1f55'], [0.45, '8a3f78'], [0.75, 'e0705e'], [1, 'ffc070']],
  night: [[0, '04060f'], [0.7, '101a38'], [1, '1e3056']],
};
const skyPal = palette(), sky = image(root, 320, 120);
const BANDS = 16, bandOf = y => Math.floor(y * BANDS / 120);
const bands = Array.from({length: BANDS}, (_, b) => {
  const t = b / (BANDS - 1);
  return skyPal.add(ramp(SKY.day, t), ramp(SKY.sunset, t), ramp(SKY.night, t));
});
for (let y = 0; y < 120; y++) sky.rect(0, y, 320, 1, bands[bandOf(y)]);
const STAR_BANDS = 10;
const stars = bands.slice(0, STAR_BANDS).map((color, b) => {
  const [r, g, bl] = rgb(color);
  return skyPal.add(hex([r, g, bl < 255 ? bl + 1 : bl - 1]), skyPal.roles.get(color).sunset, b % 2 ? 'b8ccff' : 'ffffff');
});
for (let i = 0; i < 52; i++) {
  const x = Math.floor(next() * 320), y = Math.floor(next() * (STAR_BANDS * 120 / BANDS - 1));
  const star = stars[bandOf(y)];
  sky.point(x, y, star);
  // A few bigger stars, as a plus inside one band.
  if (i % 9 === 0 && bandOf(y - 1) === bandOf(y + 1)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) sky.point(x + dx, y + dy, star);
}
check('sky', sky, skyPal);
keep('sky', skyPal);
await sky.save('sky');

// --- Sea: six bands, a horizon line, and wave crests in four cycling colors --------------------------------------
const SEA = {
  day: [[0, '5ba7c6'], [1, '1c4f7a']], sunset: [[0, 'd9826e'], [1, '3b2c52']], night: [[0, '18304f'], [1, '060c1c']],
};
// What the four crest colors show at each time; the example rotates them each step.
const WAVES = {
  day: ['#d8f1f7', '#8cc9de', '#4f97bb', '#3f86ae'],
  sunset: ['#ffd7a0', '#e6967a', '#9b5470', '#7d4466'],
  night: ['#7f9cc4', '#3a5a85', '#1a3050', '#132642'],
};
const seaPal = palette(), sea = image(root, 320, 72);
const horizon = seaPal.add('9fd3e2', 'ffc98a', '2c4a70');
const seaBands = Array.from({length: 6}, (_, b) => {
  const t = b / 5;
  return seaPal.add(ramp(SEA.day, t), ramp(SEA.sunset, t), ramp(SEA.night, t));
});
const crests = ['8ccadf', '6fb4d0', '4f98bb', '3a82aa'].map((c, i) => seaPal.add(c, WAVES.sunset[i].slice(1), WAVES.night[i].slice(1)));
sea.rect(0, 0, 320, 1, horizon);
for (let y = 1; y < 72; y++) sea.rect(0, y, 320, 1, seaBands[Math.min(5, Math.floor((y - 1) * 6 / 71))]);
for (let y = 3; y < 72; y += 2 + Math.floor(next() * 3)) {
  const count = 3 + Math.floor(y / 5);
  for (let i = 0; i < count; i++) {
    const x0 = Math.floor(next() * 320), length = 3 + Math.floor(next() * (3 + y / 7));
    for (let x = x0; x < x0 + length; x++) sea.point(x % 320, y, crests[(Math.floor(x / 2) + y) % 4]);
  }
}
check('sea', sea, seaPal);
keep('sea', seaPal);
await sea.save('sea');

// --- Coast: cliff, grass, lighthouse, and a keeper's house. Drawn in screen coordinates, offset into the image. ---
const LAND = {x: 160, y: 46, width: 160, height: 146};
const landPal = palette(), landArt = image(root, LAND.width, LAND.height);
const land = {
  rect: (x, y, w, h, c) => landArt.rect(x - LAND.x, y - LAND.y, w, h, c),
  point: (x, y, c) => landArt.point(x - LAND.x, y - LAND.y, c),
  polygon: (points, c) => landArt.polygon(points.map(([x, y]) => [x - LAND.x, y - LAND.y]), c),
};
const C = {
  rockLight: landPal.add('a08c74'), rock: landPal.add('7d6b58'), rockDark: landPal.add('5a4b3f'), rockDeep: landPal.add('3f342d'),
  grassLight: landPal.add('8fc25a'), grass: landPal.add('5f9a3e'), grassDark: landPal.add('3f6e2f'),
  foam: landPal.add('e8f6f8', 'ffe2c4', '7d93b5'), foamShade: landPal.add('b8dbe6', 'e8a98e', '3f5a82'),
  white: landPal.add('f2f0e8'), whiteShade: landPal.add('cfd0cc'), red: landPal.add('d2453a'), redShade: landPal.add('a3322b'),
  metal: landPal.add('2f3a40'), lamp: landPal.add('b9e4ec', 'ffe08a', 'fff3c4'),
  wall: landPal.add('e8d9b8'), wallShade: landPal.add('c9b893'), roof: landPal.add('5d7d96'), roofShade: landPal.add('45627a'),
  window: landPal.add('3a5a6e', 'ffb36b', 'ffd27a'), door: landPal.add('6a4428'), path: landPal.add('c9b48a'),
};
const CLIFF = [[176, 192], [182, 170], [190, 156], [200, 146], [212, 138], [320, 136], [320, 192]];
land.polygon(CLIFF, C.rock);
// Light on the sea-facing slope, darker strata and cracks inside.
for (let y = 138; y < 192; y++) {
  let left = 320;
  for (let x = 170; x < 320; x++) if (landArt.pixels[((y - LAND.y) * LAND.width + x - LAND.x) * 4 + 3]) { left = x; break; }
  land.rect(left, y, 3, 1, C.rockLight);
  if (y % 7 === 3) land.rect(left + 4 + Math.floor(next() * 12), y, 6 + Math.floor(next() * 20), 1, C.rockDark);
}
for (let i = 0; i < 26; i++) {
  const x = 214 + Math.floor(next() * 100), y = 146 + Math.floor(next() * 40), h = 3 + Math.floor(next() * 6);
  land.rect(x, y, 1, h, C.rockDeep); land.rect(x + 1, y, 1, h, C.rockDark);
}
for (let i = 0; i < 40; i++) land.point(200 + Math.floor(next() * 118), 142 + Math.floor(next() * 48), next() < 0.5 ? C.rockLight : C.rockDark);
// Grass cap and hanging tufts.
land.rect(206, 134, 114, 2, C.grassLight); land.rect(204, 136, 116, 3, C.grass);
for (let x = 204; x < 320; x += 3) land.rect(x, 139, 1, 1 + Math.floor(next() * 3), C.grassDark);
land.polygon([[200, 146], [206, 136], [212, 138], [204, 146]], C.grass);
// Foam where the waves meet the rock.
for (let x = 168; x < 204; x++) {
  const top = 188 + Math.floor(next() * 2) + Math.max(0, Math.floor((x - 192) / 4));
  if (top < 192) land.rect(x, top, 1, 192 - top, (x + top) % 3 ? C.foam : C.foamShade);
}
// Lighthouse: tower with red bands, gallery, lamp room, roof.
const TOWER = 262;
for (let y = 76; y < 136; y++) {
  const half = 5 + Math.floor((y - 76) * 2 / 60), banded = [86, 106, 126].some(top => y >= top && y < top + 8);
  land.rect(TOWER - half, y, 2 * half, 1, banded ? C.red : C.white);
  land.rect(TOWER + half - 3, y, 3, 1, banded ? C.redShade : C.whiteShade);
}
land.rect(TOWER - 1, 98, 2, 4, C.window);
land.rect(TOWER - 2, 128, 4, 8, C.door);
land.rect(TOWER - 10, 72, 20, 4, C.metal);
for (let x = TOWER - 10; x < TOWER + 10; x += 2) land.rect(x, 69, 1, 3, C.metal);
land.rect(TOWER - 10, 69, 20, 1, C.metal);
land.rect(TOWER - 6, 60, 12, 9, C.lamp);
for (const x of [TOWER - 6, TOWER - 2, TOWER + 2, TOWER + 5]) land.rect(x, 60, 1, 9, C.metal);
for (let y = 52; y < 60; y++) {
  const half = 1 + Math.floor((y - 52) * 7 / 8);
  land.rect(TOWER - half, y, 2 * half, 1, C.red);
  land.rect(TOWER + Math.max(0, half - 2), y, Math.min(2, half), 1, C.redShade);
}
land.rect(TOWER - 1, 48, 2, 4, C.metal);
// The keeper's house.
land.rect(232, 104, 4, 8, C.rockDark);
land.polygon([[211, 120], [218, 110], [234, 110], [241, 120]], C.roof);
land.rect(211, 119, 30, 1, C.roofShade); land.polygon([[234, 110], [241, 120], [237, 120], [231, 110]], C.roofShade);
land.rect(214, 120, 24, 16, C.wall); land.rect(235, 120, 3, 16, C.wallShade);
land.rect(217, 124, 5, 5, C.window); land.rect(229, 124, 5, 5, C.window);
land.rect(224, 128, 4, 8, C.door);
land.rect(228, 135, 30, 1, C.path); land.rect(226, 136, 4, 1, C.path);
for (let x = 290; x < 320; x += 6) land.rect(x, 130, 1, 6, C.door);
land.rect(290, 132, 30, 1, C.door);
check('land', landArt, landPal);
keep('land', landPal);
await landArt.save('land');

// --- Sun (the moon at night: its craters only show then) ---------------------------------------------------------
const sunPal = palette(), sun = image(root, 28, 28);
const SUN = {core: sunPal.add('fff2b3', 'ffb36b', 'e9eef7'), rim: sunPal.add('ffd25e', 'ff7a45', 'c3cde0'), crater: sunPal.add('fff2b4', 'ffb36b', '9aa6bd')};
sun.ellipse(14, 14, 13, 13, SUN.rim);
sun.ellipse(14, 14, 11, 11, SUN.core);
for (const [x, y, r] of [[10, 10, 2], [18, 16, 3], [11, 19, 1]]) sun.ellipse(x, y, r, r, SUN.crater);
check('sun', sun, sunPal);
keep('sun', sunPal);
await sun.save('sun');

// --- Cloud -------------------------------------------------------------------------------------------------------
const cloudPal = palette(), cloud = image(root, 48, 18);
const CLOUD = {
  light: cloudPal.add('ffffff', 'ffd0b0', '3a4766'), mid: cloudPal.add('e3eef5', 'f29a8e', '2a3552'), shade: cloudPal.add('b9cbd8', 'a0587a', '1c2440'),
};
const puff = new Set();
for (const [cx, cy, rx, ry] of [[12, 11, 9, 6], [24, 8, 11, 7], [36, 11, 9, 6], [24, 13, 18, 4]]) {
  for (let y = -ry; y <= ry; y++) {
    const span = Math.floor(rx * Math.sqrt(1 - (y / ry) ** 2));
    for (let x = cx - span; x <= cx + span; x++) if (cy + y >= 0 && cy + y < 18) puff.add(`${x},${cy + y}`);
  }
}
for (let x = 0; x < 48; x++) {
  const rows = [...puff].map(key => key.split(',').map(Number)).filter(([px]) => px === x).map(([, y]) => y);
  if (!rows.length) continue;
  const top = Math.min(...rows);
  for (const y of rows) cloud.point(x, y, y <= top + 1 ? CLOUD.light : y >= 14 ? CLOUD.shade : CLOUD.mid);
}
check('cloud', cloud, cloudPal);
keep('cloud', cloudPal);
await cloud.save('cloud');

// --- Gull: two wing frames ---------------------------------------------------------------------------------------
const gullPal = palette(), gull = image(root, 22, 6);
const GULL = {b: gullPal.add('f4f6f6'), w: gullPal.add('9aa6ad'), t: gullPal.add('3b4448')};
const GULL_FRAMES = [
  ['t.........t', 'ww.......ww', '..ww...ww..', '....bbb....', '.....b.....', '...........'],
  ['...........', '...........', '....bbb....', '..wwwbwww..', '.w.......w.', 't.........t'],
];
GULL_FRAMES.forEach((rows, f) => rows.forEach((row, y) => [...row].forEach((ch, x) => { if (GULL[ch]) gull.point(f * 11 + x, y, GULL[ch]); })));
check('gull', gull, gullPal);
keep('gull', gullPal);
await gull.save('gull');

// --- Fishing boat: two bob frames, a lit cabin at night ----------------------------------------------------------
const boatPal = palette(), boat = image(root, 60, 18);
const B = {
  hull: boatPal.add('c7432f'), hullDark: boatPal.add('8d2a22'), deck: boatPal.add('8a5a34'), cabin: boatPal.add('eef1ee'),
  cabinShade: boatPal.add('c5cdca'), window: boatPal.add('3a5a6e', 'ffb36b', 'ffd27a'), mast: boatPal.add('5a3a22'), flag: boatPal.add('f2c94c'),
};
for (const [f, dy] of [[0, 0], [1, 1]]) {
  const ox = f * 30;
  boat.polygon([[ox + 1, 10 + dy], [ox + 29, 10 + dy], [ox + 26, 16 + dy], [ox + 4, 16 + dy]], B.hull);
  boat.rect(ox + 4, 15 + dy, 22, 1, B.hullDark);
  boat.rect(ox + 1, 10 + dy, 28, 1, B.deck);
  boat.rect(ox + 14, 4 + dy, 9, 6, B.cabin); boat.rect(ox + 22, 4 + dy, 1, 6, B.cabinShade); boat.rect(ox + 13, 3 + dy, 11, 1, B.hullDark);
  boat.rect(ox + 16, 6 + dy, 2, 2, B.window); boat.rect(ox + 19, 6 + dy, 2, 2, B.window);
  boat.rect(ox + 8, dy, 1, 10, B.mast); boat.rect(ox + 9, 1 + dy, 4, 3, B.flag);
}
check('boat', boat, boatPal);
keep('boat', boatPal);
await boat.save('boat');

// --- Lighthouse beam: six frames of a turning light (not recolored) ----------------------------------------------
const BEAM = {width: 200, height: 28, frames: 6};
const beam = image(root, BEAM.width * BEAM.frames, BEAM.height);
// Light fades with distance from the lamp: a bright core inside a softer edge.
const core = fade => [255, 244, 190, Math.round(30 + 130 * fade)], edge = fade => [255, 214, 120, Math.round(10 + 70 * fade)];
const cone = (frame, dir, length, spread) => {
  const cx = frame * BEAM.width + BEAM.width / 2, cy = BEAM.height / 2;
  for (let d = 1; d <= length; d++) {
    const half = Math.round(1 + spread * d / length), fade = 1 - d / (length + 1);
    for (let dy = -half; dy <= half; dy++) beam.point(cx + dir * d - (dir < 0 ? 1 : 0), cy + dy, Math.abs(dy) < half * 0.45 ? core(fade) : edge(fade));
  }
};
const glow = (frame, rx, ry) => {
  const cx = frame * BEAM.width + BEAM.width / 2, cy = BEAM.height / 2;
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const r = Math.hypot(x / rx, y / ry);
    if (r <= 1) beam.point(cx + x, cy + y, r < 0.45 ? core(1 - r) : edge(1 - r));
  }
};
cone(0, -1, 98, 11); cone(1, -1, 58, 8); glow(2, 12, 9); cone(3, 1, 58, 8); cone(4, 1, 98, 11); glow(5, 3, 3);
await beam.save('beam');


// --- palette.json ------------------------------------------------------------------------------------------------
const paletteJson = {
  textures,
  waves: {texture: 'sea', colors: crests.map(c => `#${c}`), ...WAVES},
  stars: {texture: 'sky', colors: stars.map(c => `#${c}`), dim: '#5a6a8c'},
};
const compact = value => JSON.stringify(value, null, 2).replace(/\[\n\s*("[^"\n]*"(?:,\n\s*"[^"\n]*")*)\n\s*\]/g, (_, body) => `[${body.split(/,\n\s*/).join(', ')}]`);
await writeFile(fileURLToPath(new URL('palette.json', source)), compact(paletteJson) + '\n');

// --- scene.json --------------------------------------------------------------------------------------------------
const frames = (count, fps) => ({initialClip: 0, clips: [{id: 0, fps, frames: Array.from({length: count}, (_, i) => ({u0: i / count, v0: 0, u1: (i + 1) / count, v1: 1}))}]});
const body = {kind: 'kinematic-position', collider: {shape: {type: 'sphere', radius: 4}, sensor: true, mask: 0}};
const sprite = (texture, width, height, layer, extra = {}, visual = {}) =>
  ({props: {components: {visual: {kind: 'sprite', texture, width, height, layer, ...visual}, collider: 'none', layer: 'wall', ...extra}}});
const scene = {
  format: 'ferrum2d.consumer.scene-authoring', version: 1,
  // Drawn at 320 × 192 and shown at a whole-number scale; the post-processing pass works on those pixels.
  display: {fit: false, pixelPerfect: {width: 320, height: 192, snap: true, background: [0.02, 0.03, 0.06]}},
  behaviorRecipes: {entities: {}},
  physics: {space: 'planar-xy', gravity: [0, 0, 0], lengthUnit: 32},
  sceneComposition: {initialFragment: 'main', prefabs: {
    sky: sprite('sky', 640, 240, 0),
    sun: sprite('sun', 56, 56, 1, {body}),
    cloud: sprite('cloud', 96, 36, 2, {body}),
    sea: sprite('sea', 640, 144, 3),
    boat: sprite('boat', 60, 36, 4, {body}, {animationSet: frames(2, 2)}),
    land: sprite('land', LAND.width * 2, LAND.height * 2, 5),
    beam: sprite('beam', BEAM.width * 2, BEAM.height * 2, 6, {body}, {animationSet: frames(BEAM.frames, 5)}),
    gull: sprite('gull', 22, 12, 7, {body}, {animationSet: frames(2, 6)}),
  }, fragments: {main: {instances: [
    {id: 'sky', prefab: 'sky', x: 320, y: 120},
    {id: 'sun', prefab: 'sun', x: 150, y: 66},
    {id: 'cloud-a', prefab: 'cloud', x: 120, y: 90},
    {id: 'cloud-b', prefab: 'cloud', x: 330, y: 50},
    {id: 'cloud-c', prefab: 'cloud', x: 540, y: 104},
    {id: 'sea', prefab: 'sea', x: 320, y: 312},
    {id: 'boat', prefab: 'boat', x: 300, y: 300},
    {id: 'land', prefab: 'land', x: (LAND.x + LAND.width / 2) * 2, y: (LAND.y + LAND.height / 2) * 2},
    {id: 'beam', prefab: 'beam', x: TOWER * 2, y: 130},
    {id: 'gull-a', prefab: 'gull', x: 80, y: 150},
    {id: 'gull-b', prefab: 'gull', x: 260, y: 178},
  ]}}},
};
const sceneText = JSON.stringify(scene, null, 2).replace(/\[\n\s*(-?[\d.]+(?:,\n\s*-?[\d.]+)*)\n\s*\]/g, (_, list) => `[${list.split(/,\n\s*/).join(', ')}]`);
await writeFile(fileURLToPath(new URL('scene.json', source)), sceneText + '\n');
