import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {exampleFolder, image, random} from './site-art-kit.mjs';

// Original, deterministic art for the example site's "스프라이트 애니메이션" example: a village square drawn at
// 320 × 192 and placed at 2× in the 640 × 384 world.
//
// square.png: sky, hills, the windmill tower, the lantern string, the house, and the cobbled square.
// Each animated thing is a strip of frames, left to right:
//   blades.png   8 × 64 × 64   the windmill's sails, a quarter turn in eight steps
//   lantern.png  8 × 24 × 28   a paper lantern swinging from -22° to 22° about its hook
//   cat.png      8 × 24 × 20   a cat on the window sill: open eyes, a blink, then a tail flick
//   kid.png      8 × 16 × 24   a walk cycle facing right; frames 2 and 6 (from 0) put a foot down
//   chest.png    6 × 24 × 20   a chest opening, ending in a sparkle
// scene.json is written here too, because the animation frames follow the art's sizes.
const root = await exampleFolder('animation');
const source = new URL('../../examples/site/src/examples/animation/', import.meta.url);
const next = random(518);
const FRAMES = 8;
const rgb = hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t)).concat(255);

// --- Square ------------------------------------------------------------------------------------------------------
const LANTERN_HOOKS = [122, 152, 182];
const STRING = {from: [92, 22], to: [212, 22], sag: 10};
const stringY = x => {
  const t = (x - STRING.from[0]) / (STRING.to[0] - STRING.from[0]);
  return Math.round(STRING.from[1] + STRING.sag * 4 * t * (1 - t));
};
{
  const square = image(root, 320, 192);
  for (let y = 0; y < 140; y++) square.rect(0, y, 320, 1, mix('6fb6e0', 'd4edf3', y / 139));
  // Clouds far away.
  for (const [cx, cy, w] of [[150, 30, 34], [270, 46, 26], [20, 18, 22]]) {
    square.ellipse(cx, cy, w / 2, 4, 'f4fbfd'); square.ellipse(cx - w / 4, cy - 3, w / 4, 4, 'f4fbfd'); square.rect(cx - w / 2, cy + 2, w, 2, 'dcecf2');
  }
  // Two rows of hills.
  for (let x = 0; x < 320; x++) {
    const far = Math.round(104 + 7 * Math.sin(x / 23) + 4 * Math.sin(x / 9 + 1));
    square.rect(x, far, 1, 140 - far, '9cc98a');
    const near = Math.round(118 + 6 * Math.sin(x / 31 + 2) + 3 * Math.sin(x / 13));
    square.rect(x, near, 1, 140 - near, '79b064');
  }
  for (let i = 0; i < 60; i++) square.point(Math.floor(next() * 320), 112 + Math.floor(next() * 26), next() < 0.5 ? '6aa258' : '8cbf78');
  // Windmill tower: a tapered stone tower with a roof cap; the sails turn in front of the cap.
  square.polygon([[38, 142], [44, 66], [68, 66], [74, 142]], 'e9dcc0');
  square.polygon([[62, 66], [68, 66], [74, 142], [66, 142]], 'cdbf9f');
  for (let y = 74; y < 140; y += 9) square.rect(41 + Math.floor((140 - y) / 14), y, 30 - Math.floor((140 - y) / 7), 1, 'd4c6a6');
  square.rect(51, 120, 10, 22, '7a5234'); square.rect(51, 120, 10, 1, '5e3e27'); square.rect(55, 121, 1, 21, '5e3e27');
  square.rect(53, 90, 6, 7, '3d5566'); square.rect(53, 90, 6, 1, 'cdbf9f');
  square.polygon([[40, 68], [56, 50], [72, 68]], 'b0563c'); square.polygon([[56, 50], [72, 68], [64, 68]], '8c412d');
  // Lantern string between two poles.
  for (const [x] of [STRING.from, STRING.to]) { square.rect(x - 1, 18, 3, 124, '8a6240'); square.rect(x + 1, 18, 1, 124, '6b4a2e'); square.rect(x - 2, 17, 5, 2, '6b4a2e'); }
  for (let x = STRING.from[0]; x <= STRING.to[0]; x++) square.point(x, stringY(x), '4a3a2c');
  // The house: wall, roof, door, and the window whose sill the cat sits on.
  square.polygon([[220, 96], [263, 70], [306, 96]], 'c0563f'); square.polygon([[263, 70], [306, 96], [298, 96]], '9b4231');
  for (let y = 78; y < 96; y += 4) for (let x = 222; x < 306; x += 6) if (y > 70 + Math.abs(x - 263) * 26 / 43) square.rect(x, y, 4, 1, 'a94a36');
  square.rect(226, 96, 76, 46, 'f0d9b0'); square.rect(296, 96, 6, 46, 'd8bf92'); square.rect(226, 96, 76, 2, 'b88f64');
  square.rect(280, 76, 8, 14, '8c7a6a'); square.rect(279, 74, 10, 3, '6f6055');
  square.rect(262, 118, 14, 24, '7a5234'); square.rect(262, 118, 14, 1, '5e3e27'); square.rect(268, 119, 1, 23, '5e3e27'); square.point(273, 130, 'f2c94c');
  square.rect(234, 108, 18, 16, '6f8fa3'); square.rect(234, 108, 18, 16, '3d5566'); square.rect(235, 109, 16, 14, '8fb8cc');
  square.rect(242, 109, 1, 14, '3d5566'); square.rect(235, 115, 16, 1, '3d5566'); square.rect(236, 110, 3, 2, 'd6ecf3');
  square.rect(232, 124, 22, 3, 'b88f64'); square.rect(232, 127, 22, 1, '8a6a48');
  // A fence on the right.
  for (let x = 284; x < 320; x += 5) { square.rect(x, 128, 2, 14, 'a8825a'); }
  square.rect(284, 131, 36, 2, 'a8825a');
  // Cobbled square.
  square.rect(0, 140, 320, 52, 'c9b79a');
  square.rect(0, 138, 320, 3, '7fae5a'); for (let x = 0; x < 320; x += 3) square.point(x, 141, '6a9a4a');
  for (let y = 144, row = 0; y < 192; y += 6, row++) {
    square.rect(0, y + 5, 320, 1, 'b09d7f');
    for (let x = (row % 2) * 5 - 5; x < 320; x += 10 + Math.floor(next() * 3)) {
      square.rect(x, y, 1, 5, 'b09d7f');
      square.rect(x + 1, y, 6, 1, 'd8c8ac');
    }
  }
  for (let i = 0; i < 120; i++) square.point(Math.floor(next() * 320), 142 + Math.floor(next() * 50), next() < 0.5 ? 'bba98b' : 'd3c3a6');
  await square.save('square');
}

// --- Frames drawn by rotating an upright template about a pivot --------------------------------------------------
function rotated(art, frame, width, height, template, pivot, degrees) {
  const angle = degrees * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const dx = x + 0.5 - pivot[0], dy = y + 0.5 - pivot[1];
    const sx = Math.floor(pivot[0] + dx * cos + dy * sin), sy = Math.floor(pivot[1] - dx * sin + dy * cos);
    const color = template.get(`${sx},${sy}`);
    if (color) art.point(frame * width + x, y, color);
  }
}
const template = () => {
  const cells = new Map();
  return {
    get: key => cells.get(key),
    rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) cells.set(`${i},${j}`, c); },
  };
};

// --- Windmill sails ----------------------------------------------------------------------------------------------
{
  const SIZE = 64, art = image(root, SIZE * FRAMES, SIZE), sail = template();
  // One arm pointing up from the hub at (32, 32): a spar with a latticed sail on its right.
  sail.rect(31, 3, 2, 27, '6b4a2e');
  sail.rect(33, 5, 8, 22, 'f4ecd8'); sail.rect(39, 5, 2, 22, 'd9ccb0');
  for (let y = 8; y < 27; y += 4) sail.rect(33, y, 8, 1, 'b8a886');
  sail.rect(36, 5, 1, 22, 'b8a886');
  for (let frame = 0; frame < FRAMES; frame++) {
    for (let arm = 0; arm < 4; arm++) rotated(art, frame, SIZE, SIZE, sail, [32, 32], arm * 90 + frame * 90 / FRAMES);
    art.ellipse(frame * SIZE + 32, 32, 3, 3, '4a3524'); art.point(frame * SIZE + 31, 31, '7a5a3e');
  }
  await art.save('blades');
}

// --- Lantern -----------------------------------------------------------------------------------------------------
const LANTERN_ANGLES = Array.from({length: FRAMES}, (_, i) => -22 + 44 * i / (FRAMES - 1));
{
  const W = 24, H = 28, art = image(root, W * FRAMES, H), lamp = template();
  // Drawn upright with its hook at (12, 0), then turned about the hook for each frame.
  lamp.rect(12, 0, 1, 8, '4a3a2c');
  lamp.rect(9, 8, 7, 2, '5a3a22');
  lamp.rect(8, 10, 9, 10, 'd9473a'); lamp.rect(7, 12, 11, 6, 'd9473a');
  lamp.rect(10, 12, 5, 6, 'ffcf6b'); lamp.rect(11, 13, 3, 4, 'fff1b9');
  for (const y of [11, 14, 17]) lamp.rect(8, y, 9, 1, 'a8322a');
  lamp.rect(8, 10, 1, 10, 'f07a5a');
  lamp.rect(9, 20, 7, 2, '5a3a22');
  lamp.rect(12, 22, 1, 4, 'f2c94c'); lamp.rect(11, 25, 3, 2, 'f2c94c');
  LANTERN_ANGLES.forEach((angle, frame) => rotated(art, frame, W, H, lamp, [12.5, 0.5], angle));
  await art.save('lantern');
}

// --- Cat on the sill: eyes and tail per frame ----------------------------------------------------------------------
{
  const W = 24, H = 20, art = image(root, W * FRAMES, H);
  const C = {fur: 'e8963f', stripe: 'c06d25', belly: 'f7d9b0', dark: '5a3a22', eye: '3f7a2e', pupil: '1c2a16', nose: 'e07a8a'};
  const eyes = ['open', 'half', 'closed', 'half', 'open', 'open', 'open', 'open'];
  // Tail tip offsets from its root at the cat's right hip, frame by frame.
  const tails = [[[0, 0], [2, -1], [4, -2], [5, -4]], [[0, 0], [2, -1], [4, -2], [5, -4]], [[0, 0], [2, -1], [4, -2], [5, -4]], [[0, 0], [2, -1], [4, -2], [5, -4]],
    [[0, 0], [2, -2], [3, -5], [3, -8]], [[0, 0], [2, -1], [4, -3], [5, -6]], [[0, 0], [2, 0], [4, 0], [6, -1]], [[0, 0], [2, -1], [4, -3], [5, -6]]];
  for (let f = 0; f < FRAMES; f++) {
    const o = f * W, p = (x, y, c) => art.point(o + x, y, c), r = (x, y, w, h, c) => art.rect(o + x, y, w, h, c);
    // Tail first, behind the body.
    for (const [dx, dy] of tails[f]) r(16 + dx, 14 + dy, 2, 2, C.fur);
    const [tx, ty] = tails[f].at(-1); p(17 + tx, 14 + ty, C.stripe);
    // Body and head.
    art.ellipse(o + 11, 15, 6, 5, C.fur);
    r(8, 14, 6, 6, C.belly);
    r(5, 18, 4, 2, C.fur); r(13, 18, 4, 2, C.fur); p(6, 19, C.stripe); p(15, 19, C.stripe);
    art.ellipse(o + 11, 7, 6, 5, C.fur);
    for (const [x, y] of [[5, 2], [6, 1], [6, 2], [7, 3]]) p(x, y, C.fur);
    for (const [x, y] of [[17, 2], [16, 1], [16, 2], [15, 3]]) p(x, y, C.fur);
    p(6, 2, C.nose); p(16, 2, C.nose);
    for (const x of [9, 11, 13]) p(x, 3, C.stripe);
    r(4, 12, 1, 3, C.stripe); r(18, 12, 1, 3, C.stripe);
    // Eyes.
    for (const x of [8, 13]) {
      if (eyes[f] === 'open') { r(x, 6, 2, 2, C.eye); p(x + 1, 6, C.pupil); p(x + 1, 7, C.pupil); }
      else if (eyes[f] === 'half') { r(x, 7, 2, 1, C.eye); r(x, 6, 2, 1, C.stripe); }
      else r(x, 7, 2, 1, C.dark);
    }
    p(11, 9, C.nose); p(10, 10, C.dark); p(12, 10, C.dark);
  }
  await art.save('cat');
}
/** How long each cat frame stays, in milliseconds: a long stare, a quick blink, a slower tail flick. */
const CAT_DURATIONS = [1600, 70, 90, 70, 260, 180, 260, 180];

// --- Kid walking right ---------------------------------------------------------------------------------------------
{
  const W = 16, H = 24, art = image(root, W * FRAMES, H);
  const C = {hair: '5a3a22', skin: 'f2c7a0', shirt: '3d7cc9', shirtDark: '2f62a3', pants: '3b4a6b', pantsDark: '2b364f', shoe: '2a2a2a'};
  const limb = (o, x, y, angle, length, color, foot) => {
    const dx = Math.sin(angle), dy = Math.cos(angle);
    for (let i = 0; i <= length; i++) { art.point(o + Math.round(x + dx * i), Math.round(y + dy * i), color); art.point(o + Math.round(x + dx * i) + 1, Math.round(y + dy * i), color); }
    if (foot) art.rect(o + Math.round(x + dx * length), Math.round(y + dy * length), 3, 1, foot);
  };
  for (let f = 0; f < FRAMES; f++) {
    const o = f * W, phase = f / FRAMES * Math.PI * 2, swing = 0.55 * Math.sin(phase);
    // Frames 0 and 4 pass the legs under the body, a pixel higher; frames 2 and 6 put a foot down.
    const bob = f % 4 === 0 ? -1 : 0;
    limb(o, 6, 15 + bob, -swing, 7 - bob, C.pantsDark, C.shoe);
    limb(o, 9, 8 + bob, swing * 0.8, 5, C.shirtDark);
    art.rect(o + 5, 8 + bob, 6, 8, C.shirt); art.rect(o + 5, 14 + bob, 6, 2, C.pants);
    limb(o, 6, 15 + bob, swing, 7 - bob, C.pants, C.shoe);
    art.ellipse(o + 8, 4 + bob, 3, 3, C.skin);
    art.rect(o + 5, 1 + bob, 6, 2, C.hair); art.rect(o + 5, 3 + bob, 2, 2, C.hair);
    art.point(o + 10, 4 + bob, C.shoe);
    limb(o, 7, 8 + bob, -swing * 0.8, 5, C.skin);
  }
  await art.save('kid');
}

// --- Chest ---------------------------------------------------------------------------------------------------------
const CHEST_FRAMES = 6;
{
  const W = 24, H = 20, art = image(root, W * CHEST_FRAMES, H);
  const C = {wood: '8a5a34', woodDark: '6b4426', band: 'd4a03c', bandDark: 'a87a24', inside: '2b1d14', gold: 'f2c94c', shine: 'fff4c8'};
  for (let f = 0; f < CHEST_FRAMES; f++) {
    const o = f * W, r = (x, y, w, h, c) => art.rect(o + x, y, w, h, c);
    // Body.
    r(2, 10, 20, 10, C.wood); r(2, 18, 20, 2, C.woodDark); r(2, 10, 2, 10, C.band); r(20, 10, 2, 10, C.band); r(10, 11, 4, 4, C.band); r(11, 12, 2, 2, C.bandDark);
    // Lid: its front face shortens as it opens; the inside shows, then gold.
    const lid = [6, 4, 2, 0, 0, 0][f], open = [0, 2, 4, 6, 6, 6][f];
    if (open) { r(3, 10 - open, 18, open, C.inside); if (f >= 3) { r(5, 8, 14, 2, C.gold); r(7, 7, 4, 1, C.gold); r(13, 7, 3, 1, C.gold); } }
    if (lid) { r(2, 10 - open - lid, 20, lid, C.wood); r(2, 10 - open - lid, 20, 1, C.woodDark); r(2, 10 - open - lid, 2, lid, C.band); r(20, 10 - open - lid, 2, lid, C.band); }
    if (f >= 3) { r(2, 0, 20, 2, C.woodDark); r(2, 2, 20, 2, C.wood); }
    if (f >= 4) { art.point(o + 8, 5, C.shine); art.point(o + 15, 4, C.shine); }
    if (f === 5) { for (const [x, y] of [[8, 3], [7, 5], [9, 5], [15, 2], [14, 4], [16, 4], [12, 1]]) art.point(o + x, y, C.shine); }
  }
  await art.save('chest');
}

// --- scene.json ----------------------------------------------------------------------------------------------------
const strip = count => Array.from({length: count}, (_, i) => ({u0: i / count, v0: 0, u1: (i + 1) / count, v1: 1}));
/** Clip ids 0, 1, 2 play the same frames forward, reversed, and back and forth. */
const directions = (timing, extra = {}) => ['forward', 'reverse', 'pingpong'].map((direction, id) => ({id, frames: strip(FRAMES), ...timing, direction, ...extra}));
const sprite = (texture, width, height, layer, animationSet, extra = {}) =>
  ({props: {components: {visual: {kind: 'sprite', texture, width, height, layer, animationSet}, collider: 'none', layer: 'wall', ...extra}}});
const scene = {
  format: 'ferrum2d.consumer.scene-authoring', version: 1,
  display: {fit: {width: 640, height: 384}},
  behaviorRecipes: {entities: {}},
  physics: {space: 'planar-xy', gravity: [0, 0, 0], lengthUnit: 32},
  sceneComposition: {initialFragment: 'main', prefabs: {
    square: {props: {components: {visual: {kind: 'sprite', texture: 'square', width: 640, height: 384, layer: 0}, collider: 'none', layer: 'wall'}}},
    blades: sprite('blades', 128, 128, 1, {initialClip: 0, clips: directions({fps: 12})}),
    lantern: sprite('lantern', 48, 56, 2, {initialClip: 2, clips: directions({fps: 8})}),
    cat: sprite('cat', 48, 40, 2, {initialClip: 0, clips: directions({frameDurationsMs: CAT_DURATIONS})}),
    chest: sprite('chest', 48, 40, 2, {initialClip: 0, clips: [
      {id: 0, frames: strip(CHEST_FRAMES), fps: 10, loop: false, emitEvents: true},
      {id: 1, frames: strip(CHEST_FRAMES), fps: 12, loop: false, direction: 'reverse', emitEvents: true},
    ]}),
    kid: sprite('kid', 32, 48, 3, {initialClip: 0, clips: directions({fps: 10}, {emitEvents: true})},
      {body: {kind: 'kinematic-position', collider: {shape: {type: 'sphere', radius: 4}, sensor: true, mask: 0}}}),
  }, fragments: {main: {instances: [
    {id: 'square', prefab: 'square', x: 320, y: 192},
    {id: 'blades', prefab: 'blades', x: 112, y: 128},
    ...LANTERN_HOOKS.map((x, i) => ({id: `lantern-${'abc'[i]}`, prefab: 'lantern', x: x * 2, y: (stringY(x) + 14) * 2})),
    {id: 'cat', prefab: 'cat', x: 486, y: 228},
    {id: 'chest', prefab: 'chest', x: 584, y: 330},
    {id: 'kid', prefab: 'kid', x: 260, y: 296},
  ]}}},
};
const text = JSON.stringify(scene, null, 2).replace(/\[\n\s*(-?[\d.]+(?:,\n\s*-?[\d.]+)*)\n\s*\]/g, (_, list) => `[${list.split(/,\n\s*/).join(', ')}]`);
await writeFile(fileURLToPath(new URL('scene.json', source)), text + '\n');
