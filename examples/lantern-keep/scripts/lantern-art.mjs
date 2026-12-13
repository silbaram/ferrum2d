#!/usr/bin/env node
// Draws Lantern Keep's pixel art and sound effects into public/assets. Everything is generated here, so the
// game ships no third-party art. Run: node scripts/lantern-art.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { COLUMNS, ROOMS, ROWS, TILE } from "./lantern-layouts.mjs";

const OUT = new URL("../public/assets/", import.meta.url);
mkdirSync(new URL("sfx/", OUT), { recursive: true });

// ---------------------------------------------------------------- PNG
const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes) {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
function png(image) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(image.width, 0);
  header.writeUInt32BE(image.height, 4);
  header[8] = 8; header[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc((image.width * 4 + 1) * image.height);
  for (let y = 0; y < image.height; y++) {
    raw[y * (image.width * 4 + 1)] = 0;
    Buffer.from(image.pixels.buffer, y * image.width * 4, image.width * 4).copy(raw, y * (image.width * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- drawing
const hex = (value) => {
  const n = parseInt(value.slice(1), 16);
  return value.length === 9 ? [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255] : [n >> 16, (n >> 8) & 255, n & 255, 255];
};
function image(width, height) {
  const pixels = new Uint8Array(width * height * 4);
  const set = (x, y, color) => {
    if (!color || x < 0 || y < 0 || x >= width || y >= height) return;
    const [r, g, b, a] = hex(color);
    pixels.set([r, g, b, a], (y * width + x) * 4);
  };
  const rect = (x, y, w, h, color) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, color); };
  /** Draws rows of characters with a palette; spaces stay transparent. */
  const sprite = (x, y, rows, palette) => rows.forEach((row, j) => [...row].forEach((ch, i) => set(x + i, y + j, palette[ch])));
  return { width, height, pixels, set, rect, sprite };
}
const save = (name, picture) => writeFileSync(new URL(name, OUT), png(picture));

// A small deterministic noise so stone tiles vary without randomness between runs.
const noise = (x, y, seed = 0) => {
  let n = (x * 374761393 + y * 668265263 + seed * 2147483647) >>> 0;
  n = (n ^ (n >>> 13)) * 1274126177 >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};

const STONE = { base: "#2b3048", alt: "#30365199", mortar: "#1d2133", worn: "#3a4060" };
const WALL = { top: "#59628a", face: "#3b4263", dark: "#191c2b", light: "#59628a", brick: "#323856", cap: "#22263a" };
const CARPET = { body: "#6e2738", edge: "#c9a24a", shade: "#561d2b" };
const AMBER = "#ffcf5a";

function floorTile(picture, x0, y0, cell, column, row) {
  picture.rect(x0, y0, TILE, TILE, STONE.base);
  // Four flagstones per tile with mortar lines and a speckle.
  for (let i = 0; i < TILE; i++) { picture.set(x0 + i, y0 + 7, STONE.mortar); picture.set(x0 + ((row % 2) ? 3 : 11), y0 + i, STONE.mortar); }
  for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) {
    const n = noise(column * TILE + i, row * TILE + j, 1);
    if (n > 0.93) picture.set(x0 + i, y0 + j, STONE.worn);
    else if (n < 0.05) picture.set(x0 + i, y0 + j, STONE.mortar);
  }
  if (cell === ",") for (let j = 2; j < TILE - 2; j += 3) for (let i = 1; i < TILE - 1; i += 2) if (noise(i + column * 7, j + row * 5, 4) > 0.5) picture.set(x0 + i, y0 + j, "#454c72");
  if (cell === "c") {
    picture.rect(x0, y0, TILE, TILE, CARPET.body);
    for (let j = 0; j < TILE; j += 4) for (let i = (j / 4) % 2 * 2; i < TILE; i += 4) picture.set(x0 + i, y0 + j, CARPET.shade);
  }
}
function wallTile(picture, x0, y0, layout, column, row, cell) {
  const below = layout[row + 1]?.[column];
  const open = below !== undefined && below !== "#" && below !== "p";
  if (cell === "p") {
    // A pillar: a round stone column with a lit side.
    picture.rect(x0, y0, TILE, TILE, STONE.base);
    picture.rect(x0 + 3, y0 + 1, 10, 14, WALL.face);
    picture.rect(x0 + 3, y0 + 1, 10, 3, WALL.top);
    picture.rect(x0 + 3, y0 + 1, 2, 14, WALL.light);
    picture.rect(x0 + 11, y0 + 4, 2, 11, WALL.dark);
    picture.rect(x0 + 2, y0 + 14, 12, 2, WALL.dark);
    return;
  }
  if (open) {
    // The wall face seen from the room: bricks with a dark foot.
    picture.rect(x0, y0, TILE, TILE, WALL.face);
    for (let j = 0; j < TILE; j += 4) {
      for (let i = 0; i < TILE; i++) picture.set(x0 + i, y0 + j, WALL.brick);
      for (let i = (j / 4) % 2 ? 2 : 6; i < TILE; i += 8) for (let k = 0; k < 4; k++) picture.set(x0 + i, y0 + j + k, WALL.brick);
    }
    picture.rect(x0, y0 + TILE - 2, TILE, 2, WALL.dark);
    return;
  }
  // The wall's top seen from above: a dark cap with a lit rim where it meets the room.
  picture.rect(x0, y0, TILE, TILE, WALL.cap);
  for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) if (noise(column * TILE + i, row * TILE + j, 9) > 0.96) picture.set(x0 + i, y0 + j, WALL.brick);
  const floor = (c, r) => { const cell = layout[r]?.[c]; return cell !== undefined && cell !== "#" && cell !== "p"; };
  if (floor(column - 1, row)) picture.rect(x0, y0, 2, TILE, WALL.light);
  if (floor(column + 1, row)) picture.rect(x0 + TILE - 2, y0, 2, TILE, WALL.light);
  if (floor(column, row - 1)) picture.rect(x0, y0, TILE, 2, WALL.light);
}
function exitArrow(picture, x0, y0, side) {
  const arrow = {
    E: ["  #  ", "   # ", "#####", "   # ", "  #  "],
    W: ["  #  ", " #   ", "#####", " #   ", "  #  "],
    N: ["  #  ", " ### ", "# # #", "  #  ", "  #  "],
    S: ["  #  ", "  #  ", "# # #", " ### ", "  #  "],
  }[side];
  picture.sprite(x0 + 5, y0 + 5, arrow, { "#": "#ffcf5a88" });
}

function room(name) {
  const layout = ROOMS[name];
  const picture = image(COLUMNS * TILE, ROWS * TILE);
  layout.forEach((line, row) => [...line].forEach((cell, column) => {
    const x0 = column * TILE, y0 = row * TILE;
    if (cell === "#" || cell === "p") wallTile(picture, x0, y0, layout, column, row, cell);
    else floorTile(picture, x0, y0, "ENWS".includes(cell) ? "." : cell, column, row);
    if ("ENWS".includes(cell)) exitArrow(picture, x0, y0, cell);
  }));
  // Wall torches with a warm pool of light on the floor below them.
  const torches = { gatehouse: [[5, 0], [14, 0]], hall: [[3, 0], [16, 0]], vault: [[4, 0], [15, 0], [9, 7]] }[name];
  for (const [column, row] of torches) {
    const x0 = column * TILE, y0 = row * TILE;
    picture.sprite(x0 + 6, y0 + 4, [" yy ", "yooy", " oo ", " bb ", " bb "], { y: "#fff3c4", o: AMBER, b: "#6b4a2a" });
    // A warm pool of light in three bands below the torch.
    for (let j = 0; j < 44; j++) for (let i = -30; i <= 30; i++) {
      const x = x0 + 8 + i, y = y0 + TILE + j;
      if (x < 0 || x >= picture.width || y >= picture.height) continue;
      const d = Math.hypot(i, j * 1.25), band = d < 12 ? 3 : d < 22 ? 2 : d < 32 ? 1 : 0;
      if (!band) continue;
      const offset = (y * picture.width + x) * 4;
      const [r, g, b] = picture.pixels.subarray(offset, offset + 3);
      if (r + g + b > 450) continue;
      picture.pixels.set([Math.min(255, r + 9 * band), Math.min(255, g + 6 * band), Math.max(0, b - 2 * band)], offset);
    }
  }
  save(`room-${name}.png`, picture);
}

// ---------------------------------------------------------------- characters and objects
const HERO = { k: "#141622", c: "#2f8f8a", d: "#1f6662", s: "#f2c79b", h: "#5a3a22", e: "#141622", l: AMBER, w: "#fff3c4", b: "#3b2a1e" };
// Three rows (facing down, up, right) of four frames: stand, step, stand, other step.
function hero() {
  const picture = image(64, 48);
  const down = (step) => [
    "     kkkkk      ",
    "    khhhhhk     ",
    "    khshshk     ",
    "    kssssk      ".padEnd(16),
    "   kcccccck     ",
    "  kccsccsccwk   ",
    "  kdcccccckwlk  ",
    "   kcccccck lk  ",
    "   kdccccdk     ",
    step === 1 ? "   kbk  kk      " : step === 3 ? "   kk  kbk      " : "   kbk  kbk     ",
    step === 1 ? "   kk           " : step === 3 ? "        kk      " : "   kk   kk      ",
  ];
  const up = (step) => [
    "     kkkkk      ",
    "    khhhhhk     ",
    "    khhhhhk     ",
    "    khhhhk      ",
    "   kcccccck     ",
    "  kwccccccck    ",
    "  klkdccccdk    ",
    "  kl kcccck     ",
    "     kddddk     ",
    step === 1 ? "     kbk kk     " : step === 3 ? "     kk kbk     " : "     kbk kbk    ",
    step === 1 ? "     kk         " : step === 3 ? "         kk     " : "     kk  kk     ",
  ];
  const right = (step) => [
    "     kkkkk      ",
    "    khhhhhk     ",
    "    khhhsek     ",
    "     kssssk     ",
    "    kccccck     ",
    "    kcccccswk   ",
    "    kdccccklk   ",
    "    kcccck lk   ",
    "    kdcccdk     ",
    step === 1 ? "    kbk  kbk    " : step === 3 ? "     kbkbk      " : "     kbkbk      ",
    step === 1 ? "    kk    kk    " : step === 3 ? "     kk kk      " : "     kk kk      ",
  ];
  [down, up, right].forEach((pose, row) => [0, 1, 2, 3].forEach(frame => picture.sprite(frame * 16, row * 16 + 3, pose(frame), HERO)));
  save("hero.png", picture);
}
function wisp() {
  const picture = image(64, 16);
  const W = { o: "#3a7fb5", m: "#9fe8ff", c: "#e9fbff", w: "#ffffff", e: "#1b3557" };
  const frames = [
    ["      oo      ", "    ommmmo    ", "   omcccmmo   ", "  omccwwccmo  ", "  omcewweco   ", "  omccwwccmo  ", "   omcccmmo   ", "    ommmmo    ", "     o  o     ", "    o    o    "],
    ["      oo      ", "    ommmmo    ", "   ommcccmo   ", "  omccwwccmo  ", "   ocewwecmo  ", "  omccwwccmo  ", "   ommcccmo   ", "    ommmmo    ", "    o  o      ", "   o    o     "],
  ];
  [0, 1, 0, 1].forEach((f, i) => picture.sprite(i * 16 + 1, 3 + (i % 2), frames[f], W));
  save("wisp.png", picture);
}
function keeper() {
  const picture = image(32, 16);
  const K = { k: "#141622", r: "#7a5aa8", d: "#5b4282", s: "#f2c79b", b: "#e8e2d0", t: "#8a6a3a", l: AMBER };
  const pose = (blink) => [
    "     kkkkk      ",
    "    krrrrrk     ",
    blink ? "    kskskk      " : "    ksekesk     ".replace(/e/g, "k"),
    "    kbbbbbk     ",
    "   krbbbbbrk  t ",
    "  krrrbbbrrrk t ",
    "  kdrrrrrrrdk t ",
    "   krrrrrrrk  t ",
    "   kdrrrrrdk  t ",
    "   kddddddk   t ",
    "    kk   kk     ",
  ];
  picture.sprite(0, 4, pose(false), K);
  picture.sprite(16, 4, pose(true), K);
  save("keeper.png", picture);
}
function shard() {
  const picture = image(64, 16);
  const S = { e: "#b86a1e", o: "#ff9f3a", y: AMBER, w: "#fff3c4" };
  const frames = [
    ["   e   ", "  eye  ", " eyywe ", "eoyywye", " eoyye ", "  eoe  ", "   e   "],
    ["   e   ", "  eye  ", " eywye ", "eoyyyye", " eoyye ", "  eoe  ", "   e   "],
    ["   e   ", "  ewe  ", " eyyye ", "eoyyyye", " eoyye ", "  eoe  ", "   e   "],
    ["   e   ", "  eye  ", " eyyye ", "eoyyyye", " eoywe ", "  eoe  ", "   e   "],
  ];
  frames.forEach((rows, i) => picture.sprite(i * 16 + 4, 4, rows, S));
  save("shard.png", picture);
}
function lever() {
  const picture = image(32, 16);
  const L = { k: "#141622", b: "#59628a", d: "#3b4263", h: "#c9a24a", r: "#b8383f" };
  const base = ["  kkkkkkkkk  ", "  kbbbbbbbk  ", "  kdddddddk  "];
  picture.sprite(1, 4, ["   rr       ", "   rk       ", "    k       ", "     k      ", "      k     "], L);
  picture.sprite(1, 9, base, L);
  picture.sprite(17, 4, ["        rr  ", "        kr  ", "        k   ", "       k    ", "      k     "], L);
  picture.sprite(17, 9, base, L);
  save("lever.png", picture);
}
function gate() {
  const picture = image(32, 32);
  const G = { k: "#141622", i: "#6b739a", d: "#3b4263", h: "#c9a24a" };
  for (let x = 2; x < 14; x += 3) for (let y = 1; y < 31; y++) picture.set(x, y, y % 8 === 0 ? G.h : G.i);
  picture.rect(1, 1, 14, 2, G.d); picture.rect(1, 15, 14, 2, G.d); picture.rect(1, 29, 14, 2, G.d);
  // Open: the bars are raised into the wall, only their tips show.
  for (let x = 18; x < 30; x += 3) for (let y = 1; y < 6; y++) picture.set(x, y, G.i);
  picture.rect(17, 1, 14, 2, G.d);
  save("gate.png", picture);
}
function beacon() {
  const picture = image(32, 32);
  const B = { k: "#141622", s: "#59628a", d: "#3b4263", l: "#7a84b0", y: AMBER, o: "#ff9f3a", w: "#fff3c4", g: "#4a3a2a" };
  const stand = [
    "   kkkkkkkkk   ",
    "  kslllllllsk  ",
    "  kdddddddddk  ",
    "   kdsssssdk   ",
    "    kdsssdk    ",
    "    kdsssdk    ",
    "    kdsssdk    ",
    "    kdsssdk    ",
    "   kdssssssdk  ",
    "  kkkkkkkkkkkk ",
  ];
  picture.sprite(0, 20, stand, B);
  picture.sprite(16, 20, stand, B);
  const bowl = [" kkkkkkkkk ", " kgggggggk ", "  kgkkkgk  ", "   kkkkk   "];
  picture.sprite(2, 16, bowl, B);
  picture.sprite(18, 16, bowl, B);
  picture.sprite(19, 7, ["    w    ", "   wyw   ", "   yoy w ", "  yoooy y", " yooooyo ", " yoooooy ", "  yoooy  ", "   yyy   ", "  y   y  ", " o     o "], B);
  save("beacon.png", picture);
}
function heart() {
  const picture = image(32, 16);
  const H = { k: "#141622", r: "#e0484f", w: "#ffb3b6", d: "#3b2733" };
  const full = [" kk kk ", "krwkrrk", "krrrrrk", " krrrk ", "  krk  ", "   k   "];
  picture.sprite(4, 5, full, H);
  picture.sprite(20, 5, full.map(row => row.replace(/[rw]/g, "d")), H);
  save("heart.png", picture);
}

// ---------------------------------------------------------------- sound
function wav(name, seconds, sample) {
  const rate = 22050, count = Math.floor(rate * seconds);
  const data = Buffer.alloc(count * 2);
  for (let i = 0; i < count; i++) {
    const t = i / rate, fade = Math.min(1, (count - i) / (rate * 0.03), i / (rate * 0.005));
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample(t, t / seconds))) * fade * 0.6 * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0); header.writeUInt32LE(36 + data.length, 4); header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
  header.write("data", 36); header.writeUInt32LE(data.length, 40);
  writeFileSync(new URL(`sfx/${name}.wav`, OUT), Buffer.concat([header, data]));
}
const square = (f, t) => (Math.sin(2 * Math.PI * f * t) >= 0 ? 1 : -1);
const tone = (f, t) => Math.sin(2 * Math.PI * f * t);

for (const name of Object.keys(ROOMS)) room(name);
hero(); wisp(); keeper(); shard(); lever(); gate(); beacon(); heart();
wav("pickup", 0.28, (t, p) => 0.5 * square(p < 0.4 ? 880 : 1320, t) * (1 - p));
wav("hurt", 0.32, (t, p) => 0.6 * square(220 - 140 * p, t) * (1 - p) + 0.2 * (noise(Math.floor(t * 8000), 0, 2) - 0.5));
wav("lever", 0.22, (t, p) => 0.5 * square(140 + 60 * p, t) * (1 - p));
wav("door", 0.4, (t, p) => 0.5 * tone(330 + 220 * p, t) * (1 - p));
wav("talk", 0.12, (t, p) => 0.35 * square(600, t) * (1 - p));
wav("light", 1.1, (t, p) => 0.4 * (tone(523, t) + tone(659, t) * (p > 0.2) + tone(784, t) * (p > 0.4)) / 2 * (1 - p * 0.6));
wav("save", 0.25, (t, p) => 0.4 * tone(p < 0.5 ? 660 : 990, t));
console.log("Lantern Keep art and sounds written to public/assets.");
