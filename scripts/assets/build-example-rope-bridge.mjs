#!/usr/bin/env node
// Art for the example site's "흔들다리와 사슬" example: a mountain gorge at dusk seen from the side. World 640 × 384,
// every picture shown at 2×. gorge.png 320 × 192 background: the cliff tops are at y 84 (world 168), the left cliff
// ends at x 50 and the right one starts at x 270 (world 100 and 540), and a river runs along the bottom from y 176.
// Bridge posts stand at x 48–51 and 268–271; a timber crane on the right cliff reaches out to x 214, with the chain's
// bracket at (220, 23) (world (440, 46)). The example cuts the cliffs and the riverbed out of it as fixed bodies.
// plank.png 14 × 4 deck plank. link.png two 4 × 8 cells (a ring seen face on, then edge on), alternated along the
// chain. ball.png 12 × 12 iron ball with its eye at the top. crate.png and iron.png 12 × 12 crates.
// head.png 6 × 6, torso.png 6 × 11, arm.png 3 × 8 and leg.png 3 × 9: the wooden puppet, each centered on its body.
// The example draws the ropes, handrails, and joint-load marks over the picture itself.
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('rope-bridge');
const next = random(7210), ink = '2a2730';
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const hex = c => [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];

const gorge = image(root, 320, 192);
// Dusk sky: deep blue at the top, warm near the far ridges, with a low sun behind the left peaks.
for (let y = 0; y < 192; y++) {
  const t = Math.min(1, y / 110);
  const c = t < 0.55 ? mix(hex('34405e'), hex('7d6a7c'), t / 0.55) : mix(hex('7d6a7c'), hex('e0a074'), (t - 0.55) / 0.45);
  gorge.rect(0, y, 320, 1, [...c, 255]);
}
for (let y = 60; y < 112; y++) for (let x = 40; x < 150; x++) {
  const glow = Math.max(0, 1 - Math.hypot((x - 92) / 60, (y - 98) / 30));
  if (glow > 0) gorge.point(x, y, [255, 214, 150, Math.round(70 * glow)]);
}
gorge.ellipse(92, 70, 6, 6, 'f6d79a');
gorge.ellipse(92, 70, 4, 4, 'fde8b8');
// Thin clouds catch the light.
for (const [x, y, w] of [[18, 22, 34], [150, 14, 46], [236, 30, 30], [120, 44, 24]]) {
  gorge.rect(x, y, w, 1, [232, 182, 160, 150]);
  gorge.rect(x + 4, y + 1, w - 10, 1, [196, 150, 150, 120]);
}
// Two ranges of far peaks, the nearer one darker.
const ridge = (base, rough, seed, color, top) => {
  const r = random(seed);
  let h = base;
  for (let x = 0; x < 320; x++) {
    h += (r() - 0.5) * rough;
    h = Math.max(top, Math.min(base + 14, h));
    const peak = base - 18 * Math.max(0, Math.sin(x / 23 + seed)) - 10 * Math.max(0, Math.sin(x / 9 + seed * 2));
    const y = Math.round(Math.min(h, peak));
    gorge.rect(x, y, 1, 192 - y, color);
  }
};
ridge(92, 3, 3, '6a6178', 60);
// Snow caps on the far range.
for (let x = 0; x < 320; x++) for (let y = 55; y < 92; y++) {
  const [r, g, b, a] = [...gorge.pixels.slice((y * 320 + x) * 4, (y * 320 + x) * 4 + 4)];
  if (r === 0x6a && g === 0x61 && b === 0x78 && a === 255) { if (y < 74) gorge.point(x, y, 'c9bcc8'); break; }
}
ridge(110, 4, 11, '4d4860', 82);
// The canyon's far walls between the cliffs, fading into shadow toward the river.
for (let y = 96; y < 192; y++) {
  const t = (y - 96) / 96;
  for (let x = 40; x < 280; x++) {
    const edge = 96 + 8 * Math.sin(x / 13) + 5 * Math.sin(x / 5.3);
    if (y < edge) continue;
    const c = mix(hex('4a4152'), hex('231f2b'), t);
    gorge.point(x, y, [...c, 255]);
  }
}
// Rock columns and ledges on the far walls, lit from the left, and mist rising off the river.
for (let x = 56; x < 266; x += 15 + (x * 13) % 9) {
  const top = 104 + Math.round(6 * Math.sin(x / 11)), w = 3 + (x % 3);
  for (let y = top; y < 176; y++) {
    gorge.point(x, y, [120, 104, 120, Math.round(26 * (1 - (y - top) / 80))]);
    gorge.point(x + w, y, [18, 14, 24, 40]);
  }
}
for (let i = 0; i < 26; i++) {
  const x = 54 + Math.floor(next() * 206), y = 110 + Math.floor(next() * 56), w = 6 + Math.floor(next() * 14);
  gorge.rect(x, y, w, 1, [140, 118, 126, 70]);
  gorge.rect(x + 1, y + 1, w - 2, 1, [16, 12, 20, 80]);
  if (i % 4 === 0) { gorge.rect(x + 2, y - 1, 2, 1, '4f6a38'); gorge.point(x + 3, y - 2, '6c8a45'); }
}
for (let i = 0; i < 260; i++) {
  const x = 50 + Math.floor(next() * 220), y = 104 + Math.floor(next() * 74);
  gorge.rect(x, y, 2 + Math.floor(next() * 6), 1, [26, 22, 32, 70]);
}
for (let y = 150; y < 178; y++) gorge.rect(50, y, 220, 1, [150, 170, 186, Math.round(40 * (y - 150) / 28)]);
// The river: dark water with drifting highlights and foam along the rocks.
gorge.rect(0, 176, 320, 16, '2c4c5a');
gorge.rect(0, 176, 320, 2, '3f6c78');
for (let i = 0; i < 70; i++) {
  const x = Math.floor(next() * 320), y = 179 + Math.floor(next() * 12);
  gorge.rect(x, y, 3 + Math.floor(next() * 7), 1, y < 184 ? '78a8ad' : '4d7c86');
}
for (const [x, w] of [[62, 5], [104, 3], [156, 6], [205, 4], [250, 5]]) {
  gorge.rect(x - w - 2, 180, 2 * w + 5, 1, 'a9cbc8');
  gorge.polygon([[x - w, 181], [x - w + 1, 177], [x - 1, 175], [x + w - 1, 176], [x + w, 181]], ink);
  gorge.polygon([[x - w + 1, 180], [x - w + 2, 177], [x - 1, 176], [x + w - 2, 177], [x + w - 1, 180]], '554c5a');
  gorge.rect(x - w + 2, 177, w, 1, '7c7180');
  gorge.rect(x + w, 181, 4, 1, 'd4e6e1');
}
// Cliffs: layered rock with a grassy rim. The face keeps to the cut lines at x 50 and 270.
function cliff(x0, x1, faceAt, dir) {
  for (let y = 84; y < 192; y++) for (let x = x0; x < x1; x++) {
    const depth = dir > 0 ? faceAt - x : x - faceAt;
    const jag = y < 88 ? 0 : Math.round(1 + Math.sin(y / 5 + dir) + Math.sin(y / 2.3) * 0.6);
    if (depth < jag) continue;
    const band = Math.floor((y + Math.sin(x / 7) * 2) / 6) % 3;
    let c = band === 0 ? '7a6553' : band === 1 ? '6d5a4b' : '634f43';
    if (depth < jag + 3) c = depth < jag + 1 ? '4a3c35' : '8c7560';
    if ((x * 7 + y * 3) % 23 === 0) c = '554539';
    gorge.point(x, y, c);
  }
  for (let y = 90; y < 192; y += 11) gorge.rect(x0, y, x1 - x0, 1, [40, 32, 30, 90]);
  for (let x = x0; x < x1; x++) {
    const tuft = (x * 5) % 7 === 0 ? 2 : (x * 3) % 5 === 0 ? 1 : 0;
    gorge.rect(x, 84 - tuft, 1, tuft, '7e9a4e');
    gorge.rect(x, 84, 1, 2, '6c8a45');
    gorge.rect(x, 86, 1, 1, '4f6a38');
  }
}
cliff(0, 50, 50, 1);
cliff(270, 320, 270, -1);
// Stones and a lone shrub on each rim.
for (const [x, y] of [[14, 81], [33, 82], [290, 81], [306, 82]]) {
  gorge.ellipse(x, y, 3, 2, '857565');
  gorge.rect(x - 2, y - 2, 3, 1, 'a89480');
}
for (const x of [24, 312]) {
  gorge.ellipse(x, 79, 4, 4, '4f6a38');
  gorge.ellipse(x - 1, 78, 2, 2, '7e9a4e');
}
// Bridge posts with rope wraps.
for (const x of [48, 268]) {
  gorge.rect(x - 1, 69, 6, 17, ink);
  gorge.rect(x, 70, 4, 16, '8b6544');
  gorge.rect(x, 70, 1, 16, 'b58a5c');
  gorge.rect(x - 1, 68, 6, 2, '5d4331');
  for (const y of [73, 81]) {
    gorge.rect(x - 1, y, 6, 2, 'cdb07a');
    gorge.rect(x - 1, y + 1, 6, 1, '9b7d55');
  }
}
// The timber crane on the right cliff: a mast, an arm out over the gorge and a brace, with a counterweight.
gorge.rect(295, 16, 6, 69, ink);
gorge.rect(296, 17, 4, 68, '7b5a3e');
gorge.rect(296, 17, 1, 68, 'a57b52');
gorge.rect(212, 16, 98, 6, ink);
gorge.rect(213, 17, 96, 4, '7b5a3e');
gorge.rect(213, 17, 96, 1, 'a57b52');
for (let i = 0; i < 26; i++) {
  const x = 296 - i, y = 44 - i;
  gorge.rect(x - 1, y, 3, 2, ink);
  gorge.point(x, y, '8f6947');
}
for (let x = 222; x < 296; x += 9) gorge.point(x, 19, '4b3a2e');
gorge.rect(302, 22, 7, 9, ink);
gorge.rect(303, 23, 5, 7, '646b70');
gorge.rect(303, 23, 5, 1, '9aa1a3');
gorge.rect(305, 21, 1, 2, '3b3d42');
// The chain's iron bracket under the arm's tip.
gorge.rect(216, 21, 9, 3, ink);
gorge.rect(217, 21, 7, 2, '7d8688');
gorge.rect(219, 23, 3, 2, ink);
gorge.point(220, 23, '9fa7a6');
await gorge.save('gorge');

const plank = image(root, 14, 4);
plank.rect(0, 0, 14, 4, ink);
plank.rect(1, 1, 12, 2, 'b98656');
plank.rect(1, 1, 12, 1, 'd9a96e');
plank.rect(4, 2, 4, 1, '9c6d47');
for (const x of [1, 12]) plank.point(x, 2, '6f675e');
await plank.save('plank');

const link = image(root, 8, 8);
for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
  const edge = (x === 0 || x === 3) && y > 0 && y < 7, cap = (y === 0 || y === 7) && x > 0 && x < 3;
  if (edge || cap) link.point(x, y, x === 0 || y === 0 ? 'b9c2c0' : '64727a');
}
link.rect(5, 0, 2, 8, '4c5960');
link.rect(5, 0, 1, 8, 'a7b2b1');
await link.save('link');

const ball = image(root, 12, 12);
for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
  const dx = x + 0.5 - 6, dy = y + 0.5 - 6.5, r = Math.hypot(dx, dy);
  if (r > 5.5) continue;
  ball.point(x, y, r > 4.7 ? ink : dx + dy < -3 ? '8b979b' : dx + dy > 3 ? '3f4b52' : '5c6970');
}
ball.rect(5, 0, 2, 2, ink);
ball.point(5, 0, '9aa5a6');
ball.point(3, 4, 'c2cbc8');
await ball.save('ball');

const crate = image(root, 12, 12);
crate.rect(0, 0, 12, 12, ink);
crate.rect(1, 1, 10, 10, 'b1804f');
for (const y of [1, 4, 7]) crate.rect(1, y, 10, 1, 'c99a62');
crate.rect(1, 10, 10, 1, '8a603d');
crate.line(2, 9, 9, 2, '7a5235');
crate.line(2, 10, 10, 2, '8a603d');
for (const [x, y] of [[1, 1], [10, 1], [1, 10], [10, 10]]) crate.point(x, y, '6a5a4c');
await crate.save('crate');

const iron = image(root, 12, 12);
iron.rect(0, 0, 12, 12, ink);
iron.rect(1, 1, 10, 10, '58646c');
iron.rect(1, 1, 10, 1, '8d9a9e');
iron.rect(1, 10, 10, 1, '3e484f');
iron.rect(3, 3, 6, 6, '4b565e');
iron.rect(4, 4, 4, 4, '69767c');
for (const [x, y] of [[2, 2], [9, 2], [2, 9], [9, 9]]) iron.point(x, y, 'c0c6be');
iron.rect(5, 5, 2, 2, 'd1a24a');
await iron.save('iron');

const wood = {o: ink, w: 'c89a64', l: 'e2b981', d: '9b6f47', r: 'b65a4a', s: 'd77a62', b: '5b6d86', k: '4b3a2e', y: 'f0d39a', n: '5f4637'};
async function pixels(name, rows) {
  const art = image(root, rows[0].length, rows.length);
  rows.forEach((row, y) => [...row].forEach((key, x) => { if (wood[key]) art.point(x, y, wood[key]); }));
  await art.save(name);
}
await pixels('head', ['.oooo.', 'ollllo', 'owwwwo', 'ownwno', 'odwwdo', '.oooo.']);
await pixels('torso', ['oooooo', 'osssso', 'orrrro', 'oryrro', 'orrrro', 'oryrro', 'onnnno', 'obbbbo', 'obbbbo', 'obbbbo', 'oooooo']);
await pixels('arm', ['ooo', 'olo', 'owo', 'owo', 'owo', 'odo', 'olo', 'ooo']);
await pixels('leg', ['ooo', 'olo', 'owo', 'owo', 'owo', 'odo', 'oko', 'okk', 'ooo']);
