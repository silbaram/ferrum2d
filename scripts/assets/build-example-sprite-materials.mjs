import {exampleFolder, image} from './site-art-kit.mjs';

// A robot arena for the "Sprite Materials" example. The world is 640 × 384 and every texture is drawn at 2×.
//
// bot.png: a hovering scout robot, two 32 × 32 frames (the thruster flame flickers). Its colors are the palette
// the example swaps per team, so keep them exact:
//   shell 46768b / 6a9da9 (light) / 345a6b (dark), trim b6c3bd / 8e9c97 (dark), visor 1f394c, eyes c0f7e9,
//   bulb efbb77, outline 142938, flame fff3c4 / ffd27a / ff9a4a.
// props.png: a crate, a barrel, a robot's ground shadow and a cone, four 32 × 32 cells.
// arena.png: the 320 × 192 floor markings with a team pad at the middle of each side.
const root = await exampleFolder('sprite-materials');
const C = {
  outline: '142938', shell: '46768b', shellLight: '6a9da9', shellDark: '345a6b', trim: 'b6c3bd', trimDark: '8e9c97',
  visor: '1f394c', eyes: 'c0f7e9', bulb: 'efbb77', flameCore: 'fff3c4', flame: 'ffd27a', flameEdge: 'ff9a4a',
};
const boxed = (img, x, y, w, h, fill) => { img.rect(x - 1, y - 1, w + 2, h + 2, C.outline); img.rect(x, y, w, h, fill); };

{
  const bot = image(root, 64, 32);
  for (const frame of [0, 1]) {
    const x0 = frame * 32;
    const at = (x, y, w, h, c) => bot.rect(x0 + x, y, w, h, c);
    const box = (x, y, w, h, c) => boxed({rect: (a, b, cw, ch, cc) => bot.rect(x0 + a, b, cw, ch, cc)}, x, y, w, h, c);
    // Flame under the nozzle: long in frame 0, short in frame 1.
    if (frame === 0) {
      bot.polygon([[x0 + 13, 25], [x0 + 19, 25], [x0 + 16, 31]], C.flameEdge);
      bot.polygon([[x0 + 14, 25], [x0 + 18, 25], [x0 + 16, 30]], C.flame);
      at(15, 25, 2, 2, C.flameCore);
    } else {
      bot.polygon([[x0 + 13, 25], [x0 + 19, 25], [x0 + 16, 29]], C.flameEdge);
      bot.polygon([[x0 + 14, 25], [x0 + 18, 25], [x0 + 16, 28]], C.flame);
      at(15, 25, 2, 1, C.flameCore);
    }
    box(13, 22, 6, 2, C.trimDark);
    // Antenna.
    box(15, 4, 2, 3, C.shellLight);
    box(14, 1, 4, 2, C.bulb);
    // Arms.
    box(3, 12, 4, 8, C.trim); at(3, 18, 4, 2, C.trimDark);
    box(25, 12, 4, 8, C.trim); at(25, 18, 4, 2, C.trimDark);
    // Body with rounded corners.
    bot.rect(x0 + 7, 7, 18, 15, C.outline); bot.rect(x0 + 8, 6, 16, 17, C.outline);
    at(8, 8, 16, 13, C.shell); at(9, 7, 14, 15, C.shell);
    at(9, 7, 14, 2, C.shellLight); at(8, 9, 1, 3, C.shellLight);
    at(9, 20, 14, 2, C.shellDark); at(23, 12, 1, 8, C.shellDark);
    // Visor and eyes.
    box(10, 10, 12, 6, C.visor);
    at(12, 12, 3, 2, C.eyes); at(17, 12, 3, 2, C.eyes);
    // Trim band.
    at(8, 18, 16, 2, C.trim); at(8, 19, 16, 1, C.trimDark);
  }
  await bot.save('bot');
}

{
  const props = image(root, 128, 32);
  // Crate.
  boxed(props, 5, 6, 22, 22, 'c58a52');
  for (const y of [11, 17, 23]) props.rect(5, y, 22, 1, 'a56f3e');
  props.rect(5, 6, 22, 2, '8a5a30'); props.rect(5, 26, 22, 2, '8a5a30'); props.rect(5, 6, 2, 22, '8a5a30'); props.rect(25, 6, 2, 22, '8a5a30');
  for (let i = 0; i < 2; i++) props.line(7 + i, 25, 24, 8 + i, '8a5a30');
  // Barrel.
  boxed(props, 38, 5, 20, 24, '4f7d5a');
  props.rect(38, 5, 20, 3, '6a9c72'); props.rect(38, 26, 20, 3, '3a5e43');
  for (const y of [10, 21]) props.rect(37, y, 22, 2, '2a3a30');
  props.rect(41, 8, 3, 18, '6a9c72');
  props.ellipse(48, 15, 4, 3, 'e0b23a'); props.rect(47, 13, 2, 4, '22282c');
  // Shadow.
  props.ellipse(80, 16, 11, 4, [8, 14, 18, 70]); props.ellipse(80, 16, 8, 3, [8, 14, 18, 60]);
  // Cone.
  props.rect(102, 25, 20, 4, C.outline); props.rect(103, 26, 18, 2, 'c4651f');
  props.polygon([[108, 26], [116, 26], [113, 5], [111, 5]], C.outline);
  props.polygon([[109, 26], [115, 26], [112.5, 7], [111.5, 7]], 'f29a3a');
  props.rect(110, 13, 4, 3, 'f3ead6'); props.rect(109, 20, 6, 3, 'f3ead6');
  await props.save('props');
}

{
  // The floor color itself is the renderer's clear color (2c3a44): the outline pass draws every sprite's outline
  // before any sprite, so an opaque floor sprite would hide the outlines. arena.png holds only the markings.
  const a = image(root, 320, 192);
  // The markings are sprites too, so with the outline on they get one: keep them few. A dashed lane marks the
  // ground under the robots' path (the example's ORBIT, at half scale).
  const lane = {x: 160, y: 112, rx: 95, ry: 52.5};
  for (let i = 0; i < 72; i += 2) {
    const at = t => [Math.round(lane.x + Math.cos(t) * lane.rx), Math.round(lane.y + Math.sin(t) * lane.ry)];
    const [x0, y0] = at(i / 72 * Math.PI * 2), [x1, y1] = at((i + 1) / 72 * Math.PI * 2);
    a.line(x0, y0, x1, y1, '4a5c68');
  }
  // Hazard stripes around the edge.
  for (let y = 0; y < 192; y++) {
    for (let x = 0; x < 320; x++) {
      if (x >= 6 && x < 314 && y >= 6 && y < 186) continue;
      a.point(x, y, (x + y) % 12 < 6 ? 'e0b23a' : '22282c');
    }
  }
  a.rect(6, 6, 308, 1, '11181d'); a.rect(6, 185, 308, 1, '11181d'); a.rect(6, 6, 1, 180, '11181d'); a.rect(313, 6, 1, 180, '11181d');
  // Center ring.
  const ring = (cx, cy, radius, width, ink) => {
    for (let y = -radius - width; y <= radius + width; y++) {
      for (let x = -radius - width; x <= radius + width; x++) {
        const d = Math.hypot(x, y);
        if (d >= radius && d < radius + width) a.point(cx + x, cy + y, ink);
      }
    }
  };
  ring(160, 112, 26, 2, '3e8a9e'); ring(160, 112, 13, 1, '35707f');
  // Team pads on the lane where each robot starts: blue right, red bottom, green left, gold top.
  for (const [cx, cy, ink] of [[255, 112, '5b9fd6'], [160, 164, 'd65b5b'], [65, 112, '5bc27a'], [160, 60, 'e0b23a']]) {
    ring(cx, cy, 13, 2, ink); ring(cx, cy, 7, 1, ink);
    a.rect(cx - 1, cy - 1, 3, 3, ink);
  }
  await a.save('arena');
}
