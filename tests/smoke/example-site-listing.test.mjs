import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

// Logic half of smoke:example-site: list groups and counts, search in both languages and the
// catalog data the frame shows. Layout, fonts, focus, dragging and WebGL release stay in the browser.
const ts = createRequire(new URL("../../examples/site/package.json", import.meta.url))("typescript");
async function siteModule(path, imports = []) {
  let code = ts.transpileModule(await readFile(new URL(`../../examples/site/src/${path}`, import.meta.url), "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  for (const [name, url] of imports) code = code.replaceAll(JSON.stringify(name), JSON.stringify(url));
  return "data:text/javascript;base64," + Buffer.from(code).toString("base64");
}
const copy = name => siteModule(`examples/${name}/messages.ts`);
const { examples, groups, tools } = await import(await siteModule("catalog.ts", [
  ["./examples/breakout/messages", await copy("breakout")],
  ["./examples/collision/messages", await copy("collision")],
  ["./examples/input/messages", await copy("input")],
  ["./examples/camera/messages", await copy("camera")],
  ["./examples/movement/messages", await copy("movement")],
  ["./examples/platformer/messages", await copy("platformer")],
  ["./examples/sprite/messages", await copy("sprite")],
  ["./examples/tilemap/messages", await copy("tilemap")],
  ["./examples/animation/messages", await copy("animation")],
  ["./examples/layers/messages", await copy("layers")],
  ["./examples/text/messages", await copy("text")],
  ["./examples/mass-draw/messages", await copy("mass-draw")],
  ["./examples/pixel-perfect/messages", await copy("pixel-perfect")],
  ["./examples/rigid-bodies/messages", await copy("rigid-bodies")],
  ["./examples/physics-queries/messages", await copy("physics-queries")],
  ["./examples/particles/messages", await copy("particles")],
  ["./examples/lighting/messages", await copy("lighting")],
  ["./examples/postprocess/messages", await copy("postprocess")],
  ["./examples/audio/messages", await copy("audio")],
  ["./examples/game-ui/messages", await copy("game-ui")],
  ["./examples/interaction/messages", await copy("interaction")],
  ["./examples/navigation/messages", await copy("navigation")],
  ["./examples/dialogue/messages", await copy("dialogue")],
  ["./examples/cutscene/messages", await copy("cutscene")],
  ["./examples/projectiles/messages", await copy("projectiles")],
  ["./examples/behavior-fsm/messages", await copy("behavior-fsm")],
  ["./examples/topdown-shooter/messages", await copy("topdown-shooter")],
  ["./examples/joints/messages", await copy("joints")],
  ["./examples/fast-collisions/messages", await copy("fast-collisions")],
  ["./examples/destructible-terrain/messages", await copy("destructible-terrain")],
  ["./examples/sprite-materials/messages", await copy("sprite-materials")],
  ["./examples/pixel-postprocess/messages", await copy("pixel-postprocess")],
  ["./examples/asset-loading/messages", await copy("asset-loading")],
  ["./examples/level-streaming/messages", await copy("level-streaming")],
  ["./examples/hd2d-movement/messages", await copy("hd2d-movement")],
  ["./examples/attachments/messages", await copy("attachments")],
  ["./examples/hd2d-shadows/messages", await copy("hd2d-shadows")],
  ["./examples/hd2d-effects/messages", await copy("hd2d-effects")],
  ["./examples/hud/messages", await copy("hud")],
  ["./examples/save-load/messages", await copy("save-load")],
  ["./examples/scene-transition/messages", await copy("scene-transition")],
  ["./examples/stacking/messages", await copy("stacking")],
  ["./examples/collision-filters/messages", await copy("collision-filters")],
  ["./examples/physics-ticks/messages", await copy("physics-ticks")],
  ["./examples/rewind/messages", await copy("rewind")],
  ["./examples/impacts/messages", await copy("impacts")],
  ["./examples/rope-bridge/messages", await copy("rope-bridge")],
  ["./examples/vehicle/messages", await copy("vehicle")],
  ["./examples/buoyancy/messages", await copy("buoyancy")],
  ["./examples/center-of-mass/messages", await copy("center-of-mass")],
  ["./examples/pinball/messages", await copy("pinball")],
  ["./examples/catapult/messages", await copy("catapult")],
]));
const { siteEntries, treeGroups, homeGroups, searchQuery } = await import(await siteModule("listing.ts"));
const { siteText } = await import(await siteModule("messages.ts"));
const entries = siteEntries(examples, tools);
const titles = (rows, locale = "ko") => rows.map(entry => entry.item.title[locale]);
const treeTitles = query => treeGroups(groups, entries, searchQuery(query)).flatMap(row => titles(row.shown));
const homeTitles = (query, locale) => homeGroups(groups, entries, searchQuery(query)).flatMap(row => titles(row.items, locale));

test("the list keeps every group in order with its full count, and the home shows only filled groups", () => {
  const tree = treeGroups(groups, entries, "");
  assert.deepEqual(tree.map(row => row.group.title.ko), ["그리기", "움직임과 화면", "충돌과 물리", "물리 장치", "효과와 소리", "게임플레이", "게임 구성", "HD-2D", "게임 데모", "도구"]);
  assert.deepEqual(tree.map(row => row.items.length), [8, 3, 9, 7, 4, 6, 6, 4, 5, 2]);
  assert.equal(tree.filter(row => !row.items.length).length, 0, "empty groups stay listed as coming soon");
  assert.deepEqual(homeGroups(groups, entries, "").map(row => row.group.title.ko), ["그리기", "움직임과 화면", "충돌과 물리", "물리 장치", "효과와 소리", "게임플레이", "게임 구성", "HD-2D", "게임 데모", "도구"]);
  assert.deepEqual(groups.map(group => group.title.en), ["Rendering", "Movement & View", "Collision & Physics", "Physics Machines", "Effects & Audio", "Gameplay", "Game Systems", "HD-2D", "Game Demos", "Tools"]);
  assert.equal(siteText.exampleCount(examples.length).ko, "예제 52");
  assert.equal(siteText.groupCount(groups.length - 1, tools.length).en, "Categories 9 · Tools 2");
});

test("search matches titles and summaries in either language and hides groups without a match", () => {
  assert.equal(searchQuery("  StUdIo "), "studio");
  assert.deepEqual(treeTitles("studio"), ["Ferrum2D Studio"]);
  assert.deepEqual(homeTitles("studio"), ["Ferrum2D Studio"]);
  assert.deepEqual(treeTitles("없는 예제 이름"), []);
  assert.deepEqual(homeTitles("없는 예제 이름"), []);
  assert.deepEqual(treeTitles("스프라이트"), ["스프라이트 그리기", "스프라이트 애니메이션", "스프라이트 재질"]);
  assert.deepEqual(homeTitles("tile map"), ["타일맵"], "the English title finds the tile map example");
  assert.deepEqual(homeTitles("drawing a sprite"), ["스프라이트 그리기"], "an English query finds the Korean page entry");
  assert.deepEqual(homeTitles("스프라이트", "en"), ["Drawing a Sprite", "Sprite Animation", "Sprite Materials"], "a Korean query finds the English page entry");
  assert.equal(treeGroups(groups, entries, searchQuery("")).length, 10, "clearing the search restores every group");
});

test("catalog entries carry the data the frame and list need", () => {
  assert.deepEqual(examples.find(example => example.id === "hd2d-movement").viewport, {width: 16, height: 9});
  assert.deepEqual(examples.filter(example => example.gameSpec).map(example => example.id), ["topdown-shooter"]);
  const ids = new Set();
  for (const example of examples) {
    assert.match(example.id, /^[a-z][a-z0-9-]*$/);
    assert(!ids.has(example.id), `duplicate example ${example.id}`); ids.add(example.id);
    assert(groups.some(group => group.id === example.group) && example.group !== "tools", `${example.id} group`);
    for (const locale of ["ko", "en"]) {
      assert(example.title[locale]?.trim() && example.summary[locale]?.trim(), `${example.id} ${locale} copy`);
      assert(example.observe.every(text => text[locale]?.trim()), `${example.id} ${locale} observe`);
    }
    assert(example.observe.length >= 2 && example.observe.length <= 3, `${example.id} observe count`);
    const size = example.world ?? example.viewport;
    assert(!example.world !== !example.viewport, `${example.id} has either a world or a viewport`);
    assert(size.width > 0 && size.height > 0, `${example.id} size`);
    assert(example.api.length > 0 && example.about.steps.length > 0, `${example.id} tabs`);
    for (const path of example.sources) assert(existsSync(new URL(`../../${path}`, import.meta.url)), `${example.id} source ${path}`);
    if (example.thumbnail) assert(existsSync(new URL(`../../examples/site/public/${example.thumbnail}`, import.meta.url)), `${example.id} thumbnail`);
  }
  assert.deepEqual(examples.find(example => example.id === "sprite").world, { width: 640, height: 384 });
  assert.equal(examples.find(example => example.id === "sprite").observe.length, 3);
  for (const tool of tools) {
    assert(tool.title.ko && tool.title.en && tool.summary.ko && tool.summary.en, `${tool.id} copy`);
    if (tool.thumbnail) assert(existsSync(new URL(`../../examples/site/public/${tool.thumbnail}`, import.meta.url)), `${tool.id} thumbnail`);
  }
});

test("example scenes pin the content of their spatial models", async () => {
  for (const example of examples.filter(item => item.viewport)) {
    const scene = JSON.parse(await readFile(new URL(`../../examples/site/src/examples/${example.id}/scene.json`, import.meta.url)));
    for (const model of Object.values(scene.spatial?.models ?? {})) {
      const glb = await readFile(new URL(`../../examples/site/public/examples/${example.id}/${model.asset}.glb`, import.meta.url));
      assert.equal(createHash("sha256").update(glb).digest("hex"), model.contentId, `${example.id}/${model.asset}`);
    }
  }
});
