#!/usr/bin/env node
// Plays Lantern Keep's built dist from the title to the ending (Chromium, or PLAYTEST_BROWSER=firefox|webkit): talk to the keeper, pull the lever,
// take the three shards across the three rooms, get hit by a wisp, save, open the save, refuse a damaged save,
// light the beacon, then lose every heart in a new game and open the save from the game-over panel.
// Screenshots go to the folder given as the first argument (default: tests/playtest/out). Run after `npm run build`.
import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { chromium, firefox, webkit } from "playwright-core";

const dist = resolve(new URL("../../dist/", import.meta.url).pathname);
const out = resolve(process.argv[2] ?? new URL("out/", import.meta.url).pathname);
await mkdir(out, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".wav": "audio/wav", ".wasm": "application/wasm" };
const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, "http://x").pathname);
  const file = join(dist, path.endsWith("/") ? `${path}index.html` : path);
  if (!file.startsWith(dist)) { response.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    response.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const url = `http://127.0.0.1:${server.address().port}/?playtest`;

const engines = { chromium, firefox, webkit }, engineName = process.env.PLAYTEST_BROWSER ?? "chromium";
if (!Object.hasOwn(engines, engineName)) throw new Error(`PLAYTEST_BROWSER must be chromium, firefox or webkit, not ${engineName}`);
const browser = await engines[engineName].launch();
const steps = [];
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 680 } });
  page.on("pageerror", error => errors.push(String(error)));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto(url);
  const state = () => page.evaluate(() => window.lanternKeep?.state());
  const waitFor = async (label, check, timeout = 20000, interval = 100) => {
    const start = Date.now();
    for (;;) {
      const value = await state().catch(() => undefined);
      if (value && check(value)) return value;
      if (Date.now() - start > timeout) throw new Error(`${label}: timed out at ${JSON.stringify(value)}`);
      await page.waitForTimeout(interval);
    }
  };
  const shot = (name) => page.screenshot({ path: join(out, `${name}.png`) });
  const record = (label, value) => { steps.push({ label, ...value }); console.log(label, JSON.stringify(value)); };
  /** Holds keys until the hero reaches the target on that axis (the walk speed depends on the frame rate). */
  const walk = async (axis, target, timeout = 12000) => {
    const now = await state();
    const key = axis === "x" ? (target > now.x ? "KeyD" : "KeyA") : (target > now.y ? "KeyS" : "KeyW");
    const forward = target > now[axis];
    await page.keyboard.down(key);
    try {
      await waitFor(`walk ${axis} to ${target}`, s => forward ? s[axis] >= target : s[axis] <= target, timeout, 15);
    } finally { await page.keyboard.up(key); }
    await page.waitForTimeout(80);
    return state();
  };
  const press = async (key) => { await page.keyboard.press(key); await page.waitForTimeout(120); };
  /** Holds a key until the hero is in another room. */
  const leave = async (key, room) => {
    await page.keyboard.down(key);
    try { return await waitFor(`enter ${room}`, s => s.room === room); } finally { await page.keyboard.up(key); }
  };
  /** Waits until the wisp is far from the hero along x, then walks across its lane without being touched. */
  const cross = async (wisp, axis, target) => {
    const before = await waitFor(`${wisp} far away`, s => s.wisps?.[wisp] && Math.abs(s.wisps[wisp].x - s.x) >= 170, 15000);
    const after = await walk(axis, target);
    if (after.hearts !== before.hearts) throw new Error(`${wisp} touched the hero while crossing its lane.`);
    return after;
  };

  // A software GPU sometimes loses the WebGL context while shaders compile; the game offers a reload.
  await page.waitForSelector(".panel button[data-action=new], .panel button[data-action=retry]");
  if (await page.$(".panel button[data-action=retry]")) {
    record("startup retry", { reason: await page.textContent(".panel p") });
    errors.length = 0;
    await page.click(".panel button[data-action=retry]");
  }
  await page.waitForSelector(".panel button[data-action=new]");
  await shot("01-title");
  await page.click(".panel button[data-action=new]");
  record("start", await waitFor("play", s => s.mode === "play"));
  await shot("02-gatehouse");

  await walk("y", 150);
  await walk("x", 130);
  await press("KeyE");
  record("talk", await waitFor("dialogue", s => s.mode === "talk"));
  await page.waitForSelector(".dialogue button");
  await shot("03-keeper");
  await press("Digit1"); // "조각은 어디에 있나요?"
  await press("Digit2"); // "고마워요."
  await page.click(".dialogue button");
  record("talked", await waitFor("back to play", s => s.mode === "play"));

  await walk("x", 515);
  await walk("y", 120);
  await press("KeyE");
  record("lever", await waitFor("gate open", s => s.gateOpen));
  await shot("04-lever");
  await walk("x", 560);
  await walk("y", 330);
  record("shard", await waitFor("first shard", s => s.shards === 1));
  await walk("y", 192);
  await page.keyboard.down("KeyD");
  try { record("hall", await waitFor("hall", s => s.room === "hall")); } finally { await page.keyboard.up("KeyD"); }
  await page.waitForTimeout(300);
  await shot("05-hall");

  // Stand in the north wisp's lane until it touches the hero.
  await walk("x", 260); // the beacon stands at x 308..332 on this row
  await walk("y", 112);
  record("hurt", await waitFor("hit by a wisp", s => s.hearts === 2, 15000));
  await shot("06-hurt");

  await press("Escape");
  await page.waitForSelector(".panel button[data-action=save]");
  await page.click(".panel button[data-action=save]");
  await page.waitForSelector(".panel button[data-action=load]:not(:disabled)");
  const saved = await state();
  record("saved", saved);
  await page.click(".panel button[data-action=resume]");
  await walk("x", 220);
  await press("Escape");
  await page.click(".panel button[data-action=load]");
  const loaded = await waitFor("loaded", s => s.mode === "play");
  record("loaded", loaded);
  if (loaded.room !== saved.room || loaded.shards !== saved.shards || Math.abs(loaded.x - saved.x) > 1) throw new Error("The save did not restore the same place.");
  await shot("07-loaded");

  // A damaged save is refused and the game goes on.
  await page.evaluate(() => {
    window.goodSave = localStorage.getItem("lantern-keep.save");
    const bytes = Uint8Array.from(atob(localStorage.getItem("lantern-keep.save")), c => c.charCodeAt(0));
    bytes[bytes.length - 1] ^= 0xff;
    let text = ""; for (const byte of bytes) text += String.fromCharCode(byte);
    localStorage.setItem("lantern-keep.save", btoa(text));
  });
  await press("Escape");
  await page.click(".panel button[data-action=load]");
  await page.waitForFunction(() => document.querySelector(".toast")?.textContent?.includes("손상"), undefined, { timeout: 20000 });
  record("damaged", { toast: await page.textContent(".toast") });
  await shot("08-damaged");
  await page.evaluate(() => localStorage.setItem("lantern-keep.save", window.goodSave));
  await page.click(".panel button[data-action=resume]");
  await waitFor("resume", s => s.mode === "play");

  // Hall shard: below the south wisp's lane, under a pillar, so the hero comes down beside the pillar.
  await walk("y", 236);
  await walk("x", 590);
  await cross("wisp-south", "y", 336);
  await walk("x", 560);
  record("hall shard", await waitFor("second shard", s => s.shards === 2));
  await walk("x", 590);
  await cross("wisp-south", "y", 236);
  await walk("y", 152); // between the lanes: the north wisp reaches down to y 135
  await walk("x", 320);
  await waitFor("wisp-north far away", s => Math.abs(s.wisps["wisp-north"].x - s.x) >= 170, 15000);
  record("vault", await leave("KeyW", "vault"));
  await page.waitForTimeout(300);
  await shot("09-vault");

  // Vault: the wisp wakes when its shard is taken and follows the hero to the door.
  await walk("x", 464);
  await walk("y", 112);
  await walk("x", 320);
  record("vault shard", await waitFor("third shard", s => s.shards === 3));
  await walk("x", 464);
  await walk("y", 320);
  await walk("x", 320);
  const back = await leave("KeyS", "hall");
  record("back in the hall", back);
  if (back.hearts !== 2) throw new Error("The vault wisp caught the hero.");

  await page.waitForTimeout(300);
  await walk("x", 272); // beside the beacon, so the flame stays in view
  await cross("wisp-north", "y", 176);
  await press("KeyE");
  record("won", await waitFor("beacon lit", s => s.mode === "won" && s.lit));
  await page.waitForTimeout(500);
  await shot("10-lit");
  await page.waitForSelector(".panel button[data-action=new]");
  await shot("11-won");

  // A new game ends when the hearts run out; the game-over panel opens the last save.
  await page.click(".panel button[data-action=new]");
  record("new game", await waitFor("new game", s => s.mode === "play" && s.room === "gatehouse" && s.hearts === 3 && !s.gateOpen));
  await walk("x", 515);
  await walk("y", 120);
  await press("KeyE");
  await waitFor("gate open again", s => s.gateOpen);
  await walk("y", 192);
  await leave("KeyD", "hall");
  for (let hit = 0; hit < 3; hit++) {
    const now = await state();
    if (now.mode === "over") break;
    await walk("x", 260);
    await walk("y", 112).catch(() => undefined); // the hit sends the hero back mid-walk
    await waitFor("hit", s => s.hearts < now.hearts || s.mode === "over", 15000);
    await page.waitForTimeout(1600); // invulnerable for 1.5 s after a hit
  }
  record("game over", await waitFor("game over", s => s.mode === "over"));
  await shot("12-over");
  await page.click(".panel button[data-action=load]");
  const restored = await waitFor("load from game over", s => s.mode === "play");
  record("loaded after game over", restored);
  if (restored.room !== saved.room || restored.hearts !== saved.hearts) throw new Error("The game-over panel did not open the save.");

  await page.setViewportSize({ width: 560, height: 420 });
  await page.waitForTimeout(300);
  await shot("13-narrow");
  if (errors.length) throw new Error(`Page errors:\n${errors.join("\n")}`);
  console.log(JSON.stringify({ format: "lantern-keep.playtest", ok: true, browser: `${engineName} ${browser.version()}`, steps: steps.length, screenshots: out }));
} catch (error) {
  console.error(error);
  if (errors.length) console.error(errors.join("\n"));
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
