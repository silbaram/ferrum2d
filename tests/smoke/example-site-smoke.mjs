import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir, mkdtemp, readFile, writeFile} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {chromium} from 'playwright-core';
import {decodePng} from '../../scripts/tools/pack-textures.mjs';
import {installSpatialGpuTarget} from './spatial-webgpu-capture.mjs';
import {checkSaveLoad} from './example-site-save-load.mjs';
import {checkInputFocus} from './example-site-input-focus.mjs';
import {checkMovementJumpWithLimitChange, checkPlatformerJumpWhileSteering} from './example-site-character-jump.mjs';

// The example site on the built Pages artifact, served under a nested path like GitHub Pages
// (examples/site/README.md): the shell, then each example's screen, controls and lifecycle.
// Run `pnpm build:pages` first; `pnpm smoke:example-site` does.
const root = resolve('dist-pages'), prefix = '/ferrum2d/';
const spriteTexture = prefix + 'examples/sprite/sheet.png';
let heldAssetPath;
const formerRoutes = ['starter-runtime', 'physics-sandbox', 'breakout', 'platformer', 'topdown-shooter', 'pixel-art'];
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wav': 'audio/wav', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.wasm': 'application/wasm'};
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (!url.pathname.startsWith(prefix)) { res.writeHead(404).end(); return; }
  // Leave the request pending so the smoke can leave during runtime asset loading.
  if (url.pathname === heldAssetPath) return;
  let file = resolve(root, decodeURIComponent(url.pathname.slice(prefix.length)));
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  if (url.pathname.endsWith('/')) file = resolve(file, 'index.html');
  try { const body = await readFile(file); res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'}).end(body); }
  catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}${prefix}`;
const parent = resolve('artifacts/example-site');
await mkdir(parent, {recursive: true});
const run = await mkdtemp(resolve(parent, 'run-'));
const browser = await chromium.launch();
// Every WebGL2 context a page creates and every draw it issues, so a test can see that leaving an example
// released its context and stopped its frame loop.
const trackContexts = () => {
  const contexts = window.__webgl2Contexts = [];
  window.__draws = 0;
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const context = getContext.call(this, type, ...rest);
    if (type === 'webgl2' && context && !contexts.includes(context)) contexts.push(context);
    return context;
  };
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const draw = WebGL2RenderingContext.prototype[name];
    WebGL2RenderingContext.prototype[name] = function (...args) { window.__draws++; return draw.apply(this, args); };
  }
};
const liveContexts = page => page.evaluate(() => window.__webgl2Contexts.filter(context => !context.isContextLost()).length);
/** Leaving released the WebGL2 context and no frame draws afterwards. */
async function released(page, label) {
  assert.equal(await liveContexts(page), 0, `${label}: the WebGL2 context is released`);
  const draws = await page.evaluate(() => window.__draws);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.__draws), draws, `${label}: the frame loop stopped`);
}
const errors = [];
const missingCargoUrl = base + "examples/asset-loading/missing-cargo.png";
const assetExampleMissing = response => response.url() === missingCargoUrl;
const watch = page => {
  page.on('pageerror', error => errors.push(`${page.url()}: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error' && message.location().url !== missingCargoUrl) errors.push(`${page.url()}: ${message.text()}`); });
  page.on('response', response => { if (response.status() >= 400 && !(response.status() === 404 && assetExampleMissing(response))) errors.push(`${response.status()} ${response.url()}`); });
};
const assertSceneFit = json => assert.deepEqual(JSON.parse(json).display.fit, {width: 640, height: 384});
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
const status = async url => (await fetch(url)).status;
let activePage;
try {
  const page = await browser.newPage({locale: 'ko-KR', viewport: {width: 1440, height: 900}}); activePage = page; watch(page);
  await page.addInitScript(trackContexts);
  await page.goto(base); await page.waitForSelector('.home');
  await page.evaluate(() => document.fonts.ready);
  assert(await page.evaluate(() => document.fonts.check('13px "Ferrum Example UI"')), 'the bundled Korean font must load');
  assert.equal(await page.title(), 'Ferrum2D 예제');
  assert.equal(await page.locator('html').getAttribute('lang'), 'ko');
  const language = page.locator('.tb-language');
  assert.equal(await language.inputValue(), 'ko');
  assert.deepEqual(await language.locator('option').allTextContents(), ['한국어', 'English']);

  // Top bar: brand to the entry, the place, docs and source.
  assert.equal(await page.locator('.brand').getAttribute('href'), './');
  assert.equal(await page.locator('.crumbs .crumb').count(), 0, 'the brand names the first screen');
  const docs = await page.locator('.tb-link', {hasText: '문서'}).evaluate(a => a.href);
  assert.equal(docs, base + 'docs/'); assert.equal(await status(docs), 200);
  assert.equal(await page.locator('.tb-link', {hasText: 'GitHub'}).getAttribute('target'), '_blank');

  // Wide screens fit the window: the page itself does not scroll.
  assert.equal(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight), true, 'the shell fits the window');
  assert.equal(await overflow(page), false);

  // List: the essential-feature groups, then games and tools. Examples arrive one at a time.
  const groups = page.locator('.group-row');
  assert.deepEqual(await groups.locator('.t').allTextContents(), ['그리기', '움직임과 화면', '충돌과 물리', '물리 장치', '효과와 소리', '게임플레이', '게임 구성', 'HD-2D', '게임 데모', '도구']);
  assert.deepEqual(await groups.locator('.n').allTextContents(), ['8', '3', '9', '7', '4', '6', '6', '4', '5', '2']);
  assert.equal(await page.locator('.empty-row').count(), 0);
  // Tools are their own apps: they open in a new window and say so.
  const studioRow = page.getByRole('link', {name: 'Ferrum2D Studio (새 창)', exact: true});
  const studio = await studioRow.evaluate(a => a.href);
  assert.equal(studio, base + 'studio/'); assert.equal(await status(studio), 200);
  for (const row of [studioRow, page.getByRole('link', {name: '코드 레시피 · Data Scene (새 창)', exact: true})]) {
    assert.equal(await row.getAttribute('target'), '_blank');
    assert.equal(await row.locator('svg.ext').count(), 1);
  }
  await groups.first().click();
  assert.equal(await groups.first().getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('#group-drawing').isHidden(), true);
  await groups.first().click();

  // First screen: cards per group, and one quiet line while examples arrive.
  assert.equal(await page.locator('.empty').count(), 0);
  assert.deepEqual(await page.locator('.home-group h2').allTextContents(), ['그리기', '움직임과 화면', '충돌과 물리', '물리 장치', '효과와 소리', '게임플레이', '게임 구성', 'HD-2D', '게임 데모', '도구']);
  const spriteCard = page.locator('.card', {hasText: '스프라이트 그리기'});
  assert.equal(await spriteCard.getAttribute('href'), '?example=sprite');
  assert.equal(await spriteCard.getAttribute('target'), null);
  assert.equal(await spriteCard.locator('img').evaluate(img => img.complete && img.naturalWidth > 0), true, 'the example thumbnail loads');
  assert.equal(await page.locator('.card', {hasText: 'Ferrum2D Studio'}).getAttribute('target'), '_blank');
  assert.match(await page.locator('.home-note a').getAttribute('href'), /^https:\/\/github\.com\/silbaram\/ferrum2d\/tree\/[0-9a-f]{40}\/examples$/);
  assert.match(await page.locator('.sb').textContent(), /예제 52/);
  await page.screenshot({path: resolve(run, 'home-1440.png')});

  // Search filters the list and the first screen; "/" focuses it.
  await page.locator('.home h1').click();
  await page.keyboard.press('/');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), '예제 검색');
  await page.keyboard.type('studio');
  assert.deepEqual(await page.locator('.item-row .t').allTextContents(), ['Ferrum2D Studio']);
  assert.deepEqual(await page.locator('.card b').allTextContents(), ['Ferrum2D Studio']);
  await page.locator('.search input').fill('없는 예제 이름');
  assert.equal(await page.locator('.tree-empty').textContent(), '찾는 예제가 없습니다.');
  assert.equal(await page.locator('.home-none').textContent(), '찾는 예제가 없습니다.');
  await page.locator('.search input').fill('스프라이트');
  assert.deepEqual(await page.locator('.item-row .t').allTextContents(), ['스프라이트 그리기', '스프라이트 애니메이션', '스프라이트 재질']);
  await page.locator('.search input').fill('drawing a sprite');
  assert.deepEqual(await page.locator('.card b').allTextContents(), ['스프라이트 그리기']);
  await page.locator('.search input').fill('');
  assert.equal(await page.locator('.group-row').count(), 10);

  // A fresh English browser opens the English home. A manual choice beats the browser on reload.
  const english = await browser.newPage({locale: 'en-US'}); activePage = english; watch(english);
  await english.goto(base); await english.waitForSelector('.home');
  assert.equal(await english.locator('html').getAttribute('lang'), 'en');
  assert.equal(await english.title(), 'Ferrum2D Examples');
  assert.equal(await english.locator('.home h1').textContent(), 'Ferrum2D Examples');
  const englishDocs = await english.getByRole('link', {name: 'Docs', exact: true}).evaluate(a => a.href);
  assert.equal(englishDocs, base + 'docs/en/'); assert.equal(await status(englishDocs), 200);
  await english.getByRole('searchbox', {name: 'Search Examples'}).fill('스프라이트');
  assert.deepEqual(await english.locator('.card b').allTextContents(), ['Drawing a Sprite', 'Sprite Animation', 'Sprite Materials']);
  await english.getByRole('combobox', {name: 'Language'}).selectOption('ko');
  assert.deepEqual(await english.locator('.card b').allTextContents(), ['스프라이트 그리기', '스프라이트 애니메이션', '스프라이트 재질']);
  await english.reload(); await english.waitForSelector('.home');
  assert.equal(await english.locator('html').getAttribute('lang'), 'ko');
  assert.equal(await english.getByRole('combobox', {name: '언어'}).inputValue(), 'ko');
  await english.close(); activePage = page;

  // An example that is not here yet.
  await page.goto(base + '?example=no-such-example'); await page.waitForSelector('.missing');
  assert.equal(await page.locator('.missing h1').textContent(), '예제를 찾을 수 없습니다.');
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', 'no-such-example']);
  await page.locator('.missing .btn').click(); await page.waitForSelector('.home');
  assert.equal(page.url(), base);

  // Sprite drawing: opened from its card inside the site, without reloading the page.
  await page.evaluate(() => { window.__sameDocument = true; });
  await page.locator('.card', {hasText: '스프라이트 그리기'}).click();
  await page.waitForURL(base + '?example=sprite');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.equal(await page.evaluate(() => window.__sameDocument), true, 'moving to an example keeps the page');
  assert.equal(await page.title(), '스프라이트 그리기 · Ferrum2D 예제');
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', '그리기', '스프라이트 그리기']);
  assert.equal(await page.locator('.item-row[aria-current=page] .t').textContent(), '스프라이트 그리기');
  assert.equal(await page.locator('.insp-name').textContent(), '스프라이트 그리기');
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['시트 칸', '회전', '크기', '기준점', '색', '불투명도', '돌리기', '메모 너비', '메모 높이', '나인슬라이스']);
  assert.equal(await page.locator('.observe li').count(), 3);
  assert.equal(await page.getByRole('button', {name: '이전 예제 없음'}).isDisabled(), true);
  // The canvas keeps the world's 5:3 ratio and the status bar shows engine numbers. Nine stickers, the sheet, two
  // 9-slice tapes (nine commands each) and the faded start copy use the sheet texture; the 9-slice memo, its
  // rectangle shadow, and the circle and point pins each change the texture, so the scene takes eight draw calls.
  const stage = await page.locator('.stage').boundingBox();
  assert(Math.abs(stage.width / stage.height - 640 / 384) < 0.02, `canvas ratio ${stage.width}x${stage.height}`);
  await page.waitForFunction(() => /오브젝트 20/.test(document.querySelector('.sb').textContent));
  assert.match(await page.locator('.sb').textContent(), /WebGL2.*FPS.*오브젝트 20.*그리기 명령 44.*드로우 콜 8(?!\d).*텍스처 \d+.*고른 스티커 로봇.*시트 칸 1 \/ 8/);
  assert.equal(await page.locator('.sheet-caption').textContent(), '시트 칸 1 · u 0–0.25 · v 0–0.5');
  assert.equal(await page.locator('.dock-panel').isHidden(), true, 'the dock starts closed');
  assert.equal(await overflow(page), false);
  await page.screenshot({path: resolve(run, 'sprite-1440.png')});

  // The canvas drags the selected robot by a drawn pixel; settings change its picture and its scene instance.
  const picture = () => page.locator('.stage').screenshot();
  const before = await picture();
  const setNumber = async (label, value) => { const field = page.getByLabel(`${label} 값`); await field.fill(String(value)); await field.press('Enter'); };
  // A world point on the canvas, read at tap time because the dock changes the canvas size.
  const tapDesk = async (x, y) => {
    const box = await page.locator('.ex-canvas').boundingBox();
    await page.mouse.click(box.x + x / 640 * box.width, box.y + y / 384 * box.height);
  };
  const sticker = id => page.evaluate(id => JSON.parse(document.querySelector('.dock-scene pre').textContent)
    .sceneComposition.fragments.main.instances.find(instance => instance.id === id), id);
  const stickerShows = (id, check) => page.waitForFunction(([id, check]) => {
    const instance = JSON.parse(document.querySelector('.dock-scene pre')?.textContent ?? 'null')?.sceneComposition.fragments.main.instances.find(item => item.id === id);
    return instance && Object.entries(check).every(([key, value]) => JSON.stringify(key === 'frame' || key === 'tint' ? instance.props.components.visual[key] : instance[key]) === JSON.stringify(value));
  }, [id, check]);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const pivot = await page.locator('.pivot').boundingBox();
  await page.mouse.move(pivot.x, pivot.y - 16); await page.mouse.down();
  await page.mouse.move(pivot.x - 120, pivot.y - 46, {steps: 6}); await page.mouse.up();
  await page.waitForFunction(() => JSON.parse(document.querySelector('.dock-scene pre').textContent)
    .sceneComposition.fragments.main.instances.find(instance => instance.id === 'robot').x < 330, undefined, {timeout: 5000})
    .catch(async () => assert.fail(`dragging moves the robot (x ${(await sticker('robot')).x})`));
  await setNumber('회전', 30);
  await page.getByRole('button', {name: '아래', exact: true}).click();
  await page.getByRole('button', {name: '빨강'}).click();
  await setNumber('불투명도', 60);
  await page.waitForFunction(() => /"rotationRadians": 0\.5236[\s\S]*"tint": "#ff8a8099"/.test(document.querySelector('.dock-panel').textContent));
  const marked = await page.locator('.dock-panel .ln.hl').allTextContents();
  assert(marked.some(line => line.includes('"id": "robot"')) && marked.some(line => line.includes('"tint": "#ff8a8099"')) && marked.some(line => line.includes('"originY": 1')), 'the scene tab marks the edited robot');
  // A tap on a sheet cell gives the selected sticker that cell: its frame is the cell in 0–1 fractions.
  await tapDesk(40 + 64 + 32, 228 + 64 + 32);
  await stickerShows('robot', {frame: {u0: 0.25, v0: 0.5, u1: 0.5, v1: 1}});
  await page.waitForFunction(() => /고른 스티커 별.*시트 칸 6 \/ 8/.test(document.querySelector('.sb').textContent));
  assert.equal(await page.locator('.sheet-caption').textContent(), '시트 칸 6 · u 0.25–0.5 · v 0.5–1');
  assert.equal(await page.getByLabel('시트 칸 값').inputValue(), '6');
  assert.notDeepEqual(await picture(), before, 'the settings change the picture');

  // Translate the active example without replacing the live canvas or touching edited scene data.
  const canvas = await page.locator('.ex-canvas').elementHandle();
  const sceneJson = await page.locator('.dock-scene pre').textContent();
  assertSceneFit(sceneJson);
  const draws = await page.evaluate(() => window.__draws);
  await language.selectOption('en');
  assert.equal(page.url(), base + '?example=sprite');
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  assert.equal(await page.title(), 'Drawing a Sprite · Ferrum2D Examples');
  assert.equal(await canvas.evaluate(node => node === document.querySelector('.ex-canvas')), true);
  assert.equal(await liveContexts(page), 1);
  await page.waitForFunction(previous => window.__draws > previous, draws);
  assert.equal(await page.getByRole('combobox', {name: 'Renderer'}).inputValue(), 'webgl2');
  assert.equal(await page.getByLabel('Sheet Cell Value').inputValue(), '6');
  assert.equal(await page.getByLabel('Rotation Value').inputValue(), '30');
  assert.equal(await page.getByRole('button', {name: 'Red'}).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByRole('tab', {name: 'Scene File'}).getAttribute('aria-selected'), 'true');
  assert.equal(await page.locator('.dock-scene pre').textContent(), sceneJson);
  assert.equal(await page.getByRole('button', {name: 'Copy', exact: true}).isVisible(), true);
  assert.match(await page.locator('.sb').textContent(), /WebGL2.*Entities 20.*Draw Commands 44.*Draw Calls 8(?!\d).*Selected Star.*Sheet Cell 6 \/ 8/);
  assert.equal(await page.locator('.sheet-caption').textContent(), 'Sheet cell 6 · u 0.25–0.5 · v 0.5–1');
  await page.getByRole('tab', {name: 'About', exact: true}).click();
  assert.match(await page.locator('.dock-text').textContent(), /When to Use It.*drag it to move it/);
  await page.screenshot({path: resolve(run, 'sprite-en-1440.png')});
  await page.getByRole('tab', {name: 'API', exact: true}).click();
  assert.match(await page.locator('.dock-api').textContent(), /components\.visual\.framePicks the cell of the sheet/);
  await page.getByRole('tab', {name: 'Source', exact: true}).click();
  await page.waitForFunction(() => document.querySelector('.dock-source pre')?.textContent.includes('export default async function start'));
  assert.equal(await page.getByRole('link', {name: /scene\.json \(opens in a new window\)/}).count(), 1);
  await page.getByRole('tab', {name: 'Engine', exact: true}).click();
  assert.match(await page.locator('.dock-engine').textContent(), /StatusRunning.*RendererWebGL2.*World640 × 384/);
  await language.selectOption('ko');
  assert.equal(await page.getByRole('tab', {name: '엔진'}).getAttribute('aria-selected'), 'true');
  assert.match(await page.locator('.dock-engine').textContent(), /상태실행 중.*렌더러WebGL2.*월드640 × 384/);
  await page.screenshot({path: resolve(run, 'sprite-changed-1440.png')});

  // A tap on another sticker selects it and shows its values; in the focused view Enter selects the next one
  // and the arrow keys move it. Spin turns it, and the "표시" menu drops the faded start copy.
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await tapDesk(396, 262);
  await page.waitForFunction(() => /고른 스티커 상자.*시트 칸 3 \/ 8/.test(document.querySelector('.sb').textContent));
  assert.equal(await page.getByRole('button', {name: '빨강'}).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByLabel('회전 값').inputValue(), '0');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => /고른 스티커 유리병/.test(document.querySelector('.sb').textContent));
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowUp');
  await stickerShows('jar', {x: 496, y: 304});
  await page.locator('.field', {hasText: '돌리기'}).getByRole('switch').click();
  await page.waitForFunction(() => Number(document.querySelector('input[aria-label="회전 값"]')?.value) > 20);
  await page.locator('.field', {hasText: '돌리기'}).getByRole('switch').click();
  // The memo stretches as a 9-slice in nine commands; without its 9-slice the picture stretches whole in one.
  const memoVisual = () => page.evaluate(() => JSON.parse(document.querySelector('.dock-scene pre').textContent)
    .sceneComposition.fragments.main.instances.find(instance => instance.id === 'memo').props.components.visual);
  await setNumber('메모 너비', 240); await setNumber('메모 높이', 112);
  await page.waitForFunction(() => {
    const memo = JSON.parse(document.querySelector('.dock-scene pre').textContent).sceneComposition.fragments.main.instances.find(instance => instance.id === 'memo');
    return memo.props.components.visual.width === 240 && memo.props.components.visual.height === 112;
  });
  const nineSlice = page.locator('.field', {hasText: '나인슬라이스'}).getByRole('switch');
  await nineSlice.click();
  await page.waitForFunction(() => /그리기 명령 36(?!\d)/.test(document.querySelector('.sb').textContent));
  assert.equal((await memoVisual()).nineSlice, undefined);
  await nineSlice.click();
  await page.waitForFunction(() => /그리기 명령 44(?!\d)/.test(document.querySelector('.sb').textContent));
  assert.equal((await memoVisual()).nineSlice.left, 4);
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['처음 자리:true', '선택 표시:true']);
  await page.getByRole('menuitemcheckbox', {name: '처음 자리'}).click();
  await page.waitForFunction(() => /오브젝트 19(?!\d).*그리기 명령 43(?!\d)/.test(document.querySelector('.sb').textContent));
  await page.getByRole('menuitemcheckbox', {name: '선택 표시'}).click();
  await page.locator('.sprite-marks[hidden]').waitFor({state: 'attached'});
  await page.keyboard.press('Escape');
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await stickerShows('robot', {x: 412, frame: {u0: 0, v0: 0, u1: 0.25, v1: 0.5}, tint: '#ffffffff'});
  await stickerShows('jar', {x: 488, y: 312});
  assert.deepEqual(await Promise.all(['시트 칸', '회전', '불투명도'].map(label => page.getByLabel(`${label} 값`).inputValue())), ['1', '0', '100']);
  assert.equal(await page.getByRole('button', {name: '가운데'}).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.sprite-marks').isVisible(), true);
  await page.waitForFunction(() => /오브젝트 20.*고른 스티커 로봇/.test(document.querySelector('.sb').textContent));
  assert.deepEqual(await Promise.all(['메모 너비', '메모 높이'].map(label => page.getByLabel(`${label} 값`).inputValue())), ['176', '72']);
  assert.equal(await nineSlice.getAttribute('aria-checked'), 'true');
  assert.deepEqual(await memoVisual().then(visual => [visual.width, visual.height, visual.nineSlice.borderScale]), [176, 72, 2]);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  assert.equal(await page.locator('.dock-panel').isHidden(), true, 'the chosen tab closes the dock again');

  // Panels: each splitter resizes in 8px steps (drag, arrow keys, double-click for the starting size), the list
  // and the inspector fold to icon rails, and both stay that way after a reload.
  const widthOf = async selector => (await page.locator(selector).boundingBox()).width;
  const dragBy = async (splitter, dx, dy) => {
    const line = await splitter.boundingBox();
    const x = line.x + line.width / 2, y = line.y + line.height / 2;
    await page.mouse.move(x, y); await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, {steps: 5}); await page.mouse.up();
  };
  await page.getByRole('tab', {name: '설명'}).click();
  const dockSplitter = page.getByRole('separator', {name: '아래 패널 높이'});
  await dragBy(dockSplitter, 0, -101);
  assert.equal((await page.locator('.dock-panel').boundingBox()).height, 344, 'dragging the dock line up grows the dock in 8px steps');
  await dockSplitter.press('ArrowUp');
  assert.equal(await dockSplitter.getAttribute('aria-valuenow'), '352');
  await dockSplitter.dblclick();
  assert.equal((await page.locator('.dock-panel').boundingBox()).height, 240);
  await page.getByRole('tab', {name: '설명'}).click();
  const roomy = await widthOf('.stage');
  const inspectorSplitter = page.getByRole('separator', {name: '인스펙터 너비'});
  await dragBy(inspectorSplitter, -61, 0);
  assert.equal(await widthOf('.inspector'), 376, 'dragging the inspector line left widens it');
  assert(await widthOf('.stage') < roomy, 'a wider inspector leaves the canvas less room');
  await page.getByRole('button', {name: '인스펙터 접기'}).click();
  assert.equal(await widthOf('.inspector'), 36);
  assert.equal(await page.locator('.insp-body').isHidden(), true);
  assert(await widthOf('.stage') > roomy, 'a folded inspector gives the canvas its room');
  await dragBy(page.getByRole('separator', {name: '예제 목록 너비'}), 40, 0);
  assert.equal(await widthOf('.browser'), 304);
  await page.getByRole('button', {name: '예제 목록 접기'}).click();
  assert.equal(await widthOf('.browser'), 36);
  assert.equal(await page.locator('#site-tree').isHidden(), true);
  await page.screenshot({path: resolve(run, 'sprite-folded-1440.png')});
  await page.reload(); await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual([await widthOf('.browser'), await widthOf('.inspector')], [36, 36], 'folded panels stay folded after a reload');
  // A rail icon opens its panel at that part.
  await page.getByRole('button', {name: '볼 것'}).click();
  assert.equal(await widthOf('.inspector'), 376, 'the inspector opens at its kept width');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-controls')), 'sec-observe');
  await page.getByRole('button', {name: '그리기', exact: true}).click();
  assert.equal(await widthOf('.browser'), 304);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-controls')), 'group-drawing');
  await inspectorSplitter.focus(); await page.keyboard.press('ArrowLeft');
  assert.equal(await widthOf('.inspector'), 384, 'the arrow key away from the inspector widens it');
  await inspectorSplitter.dblclick(); await page.getByRole('separator', {name: '예제 목록 너비'}).dblclick();
  assert.deepEqual([await widthOf('.browser'), await widthOf('.inspector')], [264, 312], 'double-click returns to the starting widths');

  // Another renderer restarts the example on a new canvas.
  const webgpu = page.locator('.pb-select option[value=webgpu]');
  let rendererSwitch = 'unavailable';
  if (!await webgpu.isDisabled()) {
    const first = await page.locator('.ex-canvas').elementHandle();
    await page.locator('.pb-select').selectOption('webgpu');
    await page.waitForURL(base + '?example=sprite&renderer=webgpu');
    await page.waitForSelector('.dot[data-state=running], .dot[data-state=error]', {timeout: 30000});
    assert.equal(await page.locator('.dot').getAttribute('data-state'), 'running');
    assert.equal(await first.evaluate(canvas => canvas.isConnected), false, 'a renderer switch uses a new canvas');
    await page.waitForFunction(canvas => window.__webgl2Contexts.some(context => context.canvas === canvas && context.isContextLost()), first);
    await page.waitForFunction(() => /FPS/.test(document.querySelector('.sb').textContent));
    rendererSwitch = (await page.locator('.sb').textContent()).match(/WebGPU|WebGL2/)[0];
    await page.locator('.pb-select').selectOption('webgl2');
    await page.waitForURL(base + '?example=sprite');
    await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
    assert.equal(await liveContexts(page), 1, 'only the current WebGL2 context survives switching back');
  }

  // Leaving releases the renderer; so does leaving while the example is still starting.
  await page.goBack(); await page.waitForSelector('.home');
  assert.equal(page.url(), base);
  await released(page, 'leaving an example');
  assert.match(await page.locator('.sb').textContent(), /예제 52/);
  await page.goForward(); await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  for (const wait of [0, 50, 250]) {
    await page.locator('.brand').click(); await page.waitForSelector('.home');
    await page.locator('.item-row', {hasText: '스프라이트 그리기'}).click();
    await page.waitForTimeout(wait);
    await page.locator('.brand').click(); await page.waitForSelector('.home');
    await page.waitForTimeout(1500);
    await released(page, `leaving ${wait}ms into startup`);
  }

  // Disable the browser cache and leave while a named texture fetch is still pending.
  const textureUrl = new URL(spriteTexture, base).href;
  await page.route(textureUrl, route => route.continue());
  heldAssetPath = spriteTexture;
  try {
    await Promise.all([
      page.waitForRequest(textureUrl),
      page.locator('.item-row', {hasText: '스프라이트 그리기'}).click(),
    ]);
    assert.equal(await page.locator('.dot').getAttribute('data-state'), 'loading');
    assert.equal(await liveContexts(page), 1, 'the runtime created a context before reading the texture');
    const [failure] = await Promise.all([
      page.waitForEvent('requestfailed', request => request.url() === textureUrl),
      page.locator('.brand').click(),
    ]);
    assert.equal(failure.failure()?.errorText, 'net::ERR_ABORTED');
    await page.waitForSelector('.home');
    await page.waitForFunction(() => window.__webgl2Contexts.every(context => context.isContextLost()));
    await released(page, 'leaving during runtime asset loading');
  } finally {
    heldAssetPath = undefined;
    await page.unroute(textureUrl);
  }

  // The status bar refreshes a few times a second, so wait for it.
  const statusShows = pattern => page.waitForFunction(source => new RegExp(source).test(document.querySelector('.sb').textContent), pattern.source);

  // Tile map: opened with the sprite example's "next" button. Painting edits the scene's tiles; the picture and
  // the status numbers follow. The cells are not entities, and an erased cell is no longer drawn.
  await page.locator('.item-row', {hasText: '스프라이트 그리기'}).click();
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  await page.getByRole('button', {name: '다음 예제: 레이어와 그리기 순서'}).click();
  await page.waitForURL(base + '?example=layers');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['캐릭터 레이어', '발 위치 정렬', '산책', '그리기 재생']);
  await statusShows(/오브젝트 13.*그리기 명령 13.*맨 위 엽서 주황 엽서.*캐릭터 순서 \d+ \/ 13/);
  // The walker strolls by itself; with the stroll off it stays where a tap sends it, so the order is fixed.
  const layerSwitch = name => page.locator('.field', {hasText: name}).getByRole('switch');
  await layerSwitch('산책').click();
  const park = await page.locator('.ex-canvas').boundingBox();
  const tapPark = (x, y) => page.mouse.click(park.x + x * park.width / 640, park.y + y * park.height / 384);
  // One tag per drawn sprite: the engine's draw order (from its render commands) and its name; the postcards add
  // their layer and sort order and the walker its feet. The postcard drawn last is marked as the one on top.
  const layerTags = expected => page.waitForFunction(rows => JSON.stringify([...document.querySelectorAll('.layer-tag')]
    .filter(tag => !tag.hidden).map(tag => `${tag.dataset.sprite}:${tag.querySelector('.layer-tag-order').textContent}${tag.hasAttribute('data-top') ? ' ^' : ''}`)) === JSON.stringify(rows), expected);
  // Draw orders by sprite, in the tags' order; the walker stands behind the oak unless a row says otherwise.
  const parkOrder = changes => Object.entries({ground: 1, teal: 4, amber: '5 ^', flowersA: 2, flowersB: 3, oak: 8, pine: 6, birch: 10, lamp: 11, bench: 9, walker: 7, leaves: 12, grass: 13, ...changes})
    .filter(([, order]) => order !== undefined).map(([sprite, order]) => `${sprite}:${order}`);
  const walkerAt = y => page.waitForFunction(feet => {
    const match = /(\d+)$/.exec(document.querySelector('.layer-tag[data-sprite=walker] .layer-tag-values')?.textContent ?? '');
    return match && Math.abs(Number(match[1]) - feet) <= 1;
  }, y);
  // In front of the oak: its feet (y 270) are below the oak's (y 236), so it is drawn after the oak.
  await tapPark(380, 270);
  await walkerAt(270);
  await layerTags(parkOrder({oak: 7, walker: 8}));
  await statusShows(/캐릭터 순서 8 \/ 13/);
  assert.match(await page.locator('.layer-tag[data-sprite=teal]').textContent(), /^4청록레이어 1 · 순서 2$/);
  const frontOfOak = await page.locator('.stage').screenshot();
  // Behind the oak: its feet are now above the oak's, so the oak is drawn after it and covers it.
  await tapPark(380, 200);
  await walkerAt(200);
  await layerTags(parkOrder({}));
  await statusShows(/캐릭터 순서 7 \/ 13/);
  const behindOak = await page.locator('.stage').screenshot();
  assert.notDeepEqual(behindOak, frontOfOak, 'the walker moved behind the oak');
  // Replay builds the frame up again one draw command at a time, in the engine's order, then switches off.
  await layerSwitch('그리기 재생').click();
  // Hidden sprites keep their entities, so the object count stays at 13.
  await statusShows(/오브젝트 13(?!\d).*그리기 명령 4(?!\d)/);
  await layerTags(['ground:1', 'teal:4', 'flowersA:2', 'flowersB:3']);
  await page.waitForFunction(() => [...document.querySelectorAll('.field')].find(field => field.textContent.includes('그리기 재생'))
    ?.querySelector('[role=switch]')?.getAttribute('aria-checked') === 'false' && /그리기 명령 13(?!\d)/.test(document.querySelector('.sb').textContent),
  undefined, {timeout: 20000});
  await layerTags(parkOrder({}));
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const layerScene = page.locator('.dock-scene pre');
  const sceneVisual = (id, expected) => page.waitForFunction(([target, want]) => {
    const source = document.querySelector('.dock-scene pre')?.textContent;
    const visual = source && JSON.parse(source).sceneComposition.fragments.main.instances.find(item => item.id === target)?.props.components.visual;
    return visual && Object.entries(want).every(([key, value]) => (visual[key] ?? null) === value);
  }, [id, expected]);
  // Without sorting by feet the standing things keep their scene order, so the walker is drawn over the oak
  // although it stands behind it.
  await layerSwitch('발 위치 정렬').click();
  await layerTags(parkOrder({oak: 6, pine: 7, birch: 8, lamp: 9, bench: 10, walker: 11}));
  await statusShows(/캐릭터 순서 11 \/ 13/);
  await sceneVisual('walker', {layer: 2, depthSort: null});
  await sceneVisual('oak', {depthSort: null});
  assert.notDeepEqual(await page.locator('.stage').screenshot(), behindOak, 'the walker is drawn over the oak');
  assert.equal(await page.locator('.layer-tags[data-feet-off]').count(), 1);
  await layerSwitch('발 위치 정렬').click();
  await sceneVisual('walker', {layer: 2, depthSort: 'hd2d'});
  await layerTags(parkOrder({}));
  assertSceneFit(await layerScene.textContent());
  // The layer comes before the feet. Within a layer, sprites not sorted by feet count as feet 0, so the walker
  // comes after that layer's postcards, flowers or grass.
  const walkerLayer = page.locator('.field', {hasText: '캐릭터 레이어'}).locator('input[type=number]');
  await walkerLayer.fill('3'); await walkerLayer.press('Enter');
  await layerTags(parkOrder({oak: 7, bench: 8, birch: 9, lamp: 10, leaves: 11, grass: 12, walker: 13}));
  await statusShows(/캐릭터 순서 13 \/ 13/);
  await walkerLayer.fill('1'); await walkerLayer.press('Enter');
  await layerTags(parkOrder({walker: 6, pine: 7}));
  await walkerLayer.fill('0'); await walkerLayer.press('Enter');
  await sceneVisual('walker', {layer: 0, depthSort: 'hd2d'});
  await layerTags(parkOrder({walker: 2, flowersA: 3, flowersB: 4, teal: 5, amber: '6 ^', pine: 7}));
  await statusShows(/캐릭터 순서 2 \/ 13/);
  await walkerLayer.fill('2'); await walkerLayer.press('Enter');
  // Both postcards are on layer 1, so the sort order decides: teal has 2, and a tap on the board switches amber
  // between 3 and 1 instead of walking.
  await tapPark(150, 80);
  await statusShows(/맨 위 엽서 청록 엽서/);
  await sceneVisual('amber', {layer: 1, sortOrder: 1});
  await layerTags(parkOrder({teal: '5 ^', amber: 4}));
  await page.getByRole('tab', {name: '엔진'}).click();
  const pin = page.getByRole('button', {name: '현재 수치 고정해 비교'});
  await pin.click();
  await tapPark(150, 80);
  await page.waitForFunction(() => [...document.querySelectorAll('.reading-comparison tbody tr')]
    .some(row => row.textContent === '맨 위 엽서청록 엽서주황 엽서'));
  await walkerAt(200);
  await language.selectOption('en');
  await layerTags(parkOrder({}));
  assert.match(await page.locator('.layer-tag[data-sprite=amber]').textContent(), /^5Amberlayer 1 · order 3$/);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['Walker Layer', 'Sort by Feet', 'Stroll', 'Replay Draws']);
  const pinnedFront = page.getByRole('row', {name: 'Top Postcard Teal Postcard Amber Postcard'});
  assert.equal(await pinnedFront.getAttribute('data-changed'), 'true');
  const compareSize = page.viewportSize();
  await page.setViewportSize({width: 320, height: 844});
  assert(await pinnedFront.isVisible());
  assert.equal(await overflow(page), false);
  // A narrow view keeps every tag whole inside the picture: numbers only, with names for the postcards and the walker.
  await page.waitForFunction(() => {
    const canvas = document.querySelector('.ex-canvas').getBoundingClientRect();
    const shown = [...document.querySelectorAll('.layer-tag')].filter(tag => tag.checkVisibility());
    const named = shown.filter(tag => tag.querySelector('.layer-tag-name').checkVisibility()).map(tag => tag.dataset.sprite).join();
    return shown.length === 13 && named === 'teal,amber,walker' && !document.querySelector('.layer-legend').checkVisibility() && shown.every(tag => {
      const box = tag.getBoundingClientRect();
      return box.left >= canvas.left && box.top >= canvas.top && box.right <= canvas.right && box.bottom <= canvas.bottom;
    });
  });
  await page.setViewportSize(compareSize);
  await page.getByRole('button', {name: 'End comparison'}).click();
  await language.selectOption('ko');
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await sceneVisual('amber', {sortOrder: 3});
  await page.locator('.ex-canvas').press('Enter');
  await sceneVisual('amber', {sortOrder: 1});
  await statusShows(/맨 위 엽서 청록 엽서/);
  // The "표시" menu holds the tags and one switch per layer. A hidden layer hides its sprites and drops their draw commands.
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['그리기 순서:true', '레이어 0 바닥:true', '레이어 1 바닥 소품:true', '레이어 2 서 있는 것:true', '레이어 3 앞쪽:true']);
  await page.getByRole('menuitemcheckbox', {name: '레이어 2 서 있는 것'}).click();
  await statusShows(/오브젝트 13(?!\d).*그리기 명령 7(?!\d)/);
  assert.doesNotMatch(await page.locator('.sb').textContent(), /캐릭터 순서/);
  await layerTags(['ground:1', 'teal:5 ^', 'amber:4', 'flowersA:2', 'flowersB:3', 'leaves:6', 'grass:7']);
  await page.getByRole('menuitemcheckbox', {name: '레이어 2 서 있는 것'}).click();
  // The walker comes back where it stood.
  await statusShows(/오브젝트 13.*캐릭터 순서 7 \/ 13/);
  await walkerAt(200);
  await page.getByRole('menuitemcheckbox', {name: '그리기 순서'}).click();
  await page.locator('.layer-tags[hidden]').waitFor({state: 'attached'});
  await page.keyboard.press('Escape');
  await walkerLayer.fill('2.6'); await walkerLayer.press('Tab');
  await sceneVisual('walker', {layer: 3});
  assert.equal(await walkerLayer.inputValue(), '3');
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await sceneVisual('walker', {layer: 2, depthSort: 'hd2d'});
  await sceneVisual('amber', {sortOrder: 3});
  await statusShows(/오브젝트 13.*맨 위 엽서 주황 엽서/);
  assert.equal(await page.locator('.layer-tags').isVisible(), true);
  assert.equal(await walkerLayer.inputValue(), '2');
  for (const [name, on] of [['발 위치 정렬', 'true'], ['산책', 'true'], ['그리기 재생', 'false']]) assert.equal(await layerSwitch(name).getAttribute('aria-checked'), on);
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => item.getAttribute('aria-checked'))), ['true', 'true', 'true', 'true', 'true']);
  await page.keyboard.press('Escape');

  await page.getByRole('button', {name: '다음 예제: 타일맵'}).click();
  await page.waitForURL(base + '?example=tilemap');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', '그리기', '타일맵']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['붓', '자동 타일', '물결']);
  assert.equal(await page.getByRole('button', {name: '흙길', exact: true}).getAttribute('aria-pressed'), 'true');
  const desktopSize = page.viewportSize();
  for (const width of [320, 390]) {
    await page.setViewportSize({width, height: 844});
    await page.getByRole('button', {name: '표시', exact: true}).waitFor();
    await page.locator('.tb-language').selectOption('en');
    await page.getByRole('button', {name: 'Show', exact: true}).waitFor();
    await page.locator('.tb-language').selectOption('ko');
  }
  await page.setViewportSize(desktopSize);
  // 240 cells and 7 sprites (trees, lamps, bench) over them: the tileset and the sprite sheet, two draw calls.
  await statusShows(/오브젝트 7.*그리기 명령 247.*드로우 콜 2(?!\d).*칠한 칸 240 \/ 240.*막는 칸 52.*타일 종류 21.*물결 프레임 [1-3] \/ 3/);
  const map = await page.locator('.ex-canvas').boundingBox();
  const cell = (column, row) => ({x: map.x + (column + 0.5) * map.width / 20, y: map.y + (row + 0.5) * map.height / 12});
  const tileCaption = page.locator('.tile-caption');
  // The rules pick each cell's shape from its neighbors: the garden gate's path continues east and south, and a
  // wall with more wall below shows its top.
  await page.mouse.move(cell(14, 5).x, cell(14, 5).y);
  await page.waitForFunction(() => document.querySelector('.tile-caption')?.textContent === '열 15 · 행 6 · 흙길 2 → 타일 26 (이어짐 동·남)');
  await page.mouse.move(cell(12, 1).x, cell(12, 1).y);
  await page.waitForFunction(() => document.querySelector('.tile-caption')?.textContent === '열 13 · 행 2 · 돌벽 4 → 타일 11 (벽 윗면) · 막음');
  // The waves move on their own.
  const waveNow = () => page.locator('.sb').textContent().then(status => /물결 프레임 (\d)/.exec(status)[1]);
  const firstWave = await waveNow();
  await page.waitForFunction(first => /물결 프레임 (\d)/.exec(document.querySelector('.sb').textContent)[1] !== first, firstWave);
  const startingMap = await page.locator('.stage').screenshot();
  // Without the rules each brush draws its own tile: five kinds.
  const autoTiles = page.getByRole('switch', {name: '자동 타일'});
  await autoTiles.click();
  await statusShows(/타일 종류 5(?!\d)/);
  await page.mouse.move(cell(14, 5).x, cell(14, 5).y);
  await page.waitForFunction(() => document.querySelector('.tile-caption')?.textContent === '열 15 · 행 6 · 흙길 2 → 타일 2');
  await autoTiles.click();
  await statusShows(/타일 종류 21/);
  await page.getByRole('switch', {name: '물결'}).click();
  await statusShows(/물결 프레임 멈춤/);
  await page.getByRole('switch', {name: '물결'}).click();
  // One drag paints every cell it crosses: water over cells 2..9 of row 8, which then block movement.
  await page.getByRole('button', {name: '물', exact: true}).click();
  await page.mouse.move(cell(2, 8).x, cell(2, 8).y); await page.mouse.down();
  await page.mouse.move(cell(9, 8).x, cell(9, 8).y, {steps: 2}); await page.mouse.up();
  await statusShows(/칠한 칸 240 \/ 240.*막는 칸 60/);
  await page.getByRole('button', {name: '지우개', exact: true}).click();
  for (const column of [5, 6, 7]) await page.mouse.click(cell(column, 10).x, cell(column, 10).y);
  await statusShows(/오브젝트 7.*그리기 명령 244.*드로우 콜 2(?!\d).*칠한 칸 237 \/ 240.*막는 칸 60/);
  assert.notDeepEqual(await page.locator('.stage').screenshot(), startingMap, 'painting changes the picture');
  // Keys: arrows move the cell, Enter paints it.
  // With the pointer off the map, the arrows start from the top left cell.
  await page.getByRole('button', {name: '꽃', exact: true}).click();
  await page.mouse.move(0, 0);
  await page.locator('.ex-canvas').focus();
  for (const key of [...new Array(3).fill('ArrowRight'), ...new Array(9).fill('ArrowDown')]) await page.keyboard.press(key);
  await page.waitForFunction(() => document.querySelector('.tile-caption')?.textContent === '열 4 · 행 10 · 풀 1 → 타일 1');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.tile-caption')?.textContent === '열 4 · 행 10 · 꽃 5 → 타일 5');
  // The scene tab shows the tiles after the rules, the map one row per line.
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await page.waitForFunction(() => /^\s+(\d+, ){19}\d+,?$/m.test(document.querySelector('.dock-scene pre')?.textContent ?? ''));
  await page.waitForFunction(() => JSON.parse(document.querySelector('.dock-scene pre').textContent).physics.collisionTilemap.tiles[9 * 20 + 3] === 5);
  const tileScene = await page.locator('.dock-scene pre').textContent();
  assertSceneFit(tileScene);
  const tiles = JSON.parse(tileScene).physics.collisionTilemap.tiles;
  assert(tiles.slice(8 * 20 + 2, 8 * 20 + 10).every(tile => tile >= 40 && tile < 100), 'painted water becomes water tiles');
  assert.deepEqual(tiles.slice(10 * 20 + 5, 10 * 20 + 8), [0, 0, 0]);
  assert.equal(tiles[6 * 20 + 14], 20 + 1 + 2 + 8, 'below the gate the road joins north, east, and west');
  assert.equal(tileScene.split('\n').filter(line => /^\s+(\d+, ){19}\d+,?$/.test(line)).length, 12);
  // "표시": the grid lines go away and come back; the blocking cells and the caption have their own switches.
  await page.getByRole('button', {name: '표시'}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['격자:true', '막는 칸:false', '칸 정보:true']);
  await page.getByRole('menuitemcheckbox', {name: '격자'}).click();
  await page.getByRole('menuitemcheckbox', {name: '막는 칸'}).click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.tile-grid').isHidden(), true);
  assert.equal(await page.locator('.tile-blocked').isVisible(), true);
  await page.screenshot({path: resolve(run, 'tilemap-1440.png')});
  // Reset restores the starting map, brush, switches, and the display.
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/그리기 명령 247.*칠한 칸 240 \/ 240.*막는 칸 52.*타일 종류 21/);
  assert.equal(await page.getByRole('button', {name: '흙길', exact: true}).getAttribute('aria-pressed'), 'true');
  assert.equal(await autoTiles.getAttribute('aria-checked'), 'true');
  assert.equal(await page.locator('.tile-grid').isVisible(), true);
  assert.equal(await page.locator('.tile-blocked').isHidden(), true);
  assert.equal(await tileCaption.isHidden(), true);

  // Input: opened with the tile map's "next" button. Keys and the on-screen joystick feed the same actions and
  // axes; each press of Space leaves one mark; turning input off clears it while keys stay held.
  await page.getByRole('button', {name: '다음 예제: 스프라이트 애니메이션'}).click();
  await page.waitForURL(base + '?example=animation');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['고르기', '방향', '빠르기', '멈춤', '프레임']);
  await statusShows(/오브젝트 8.*고른 것 풍차.*방향 앞으로.*프레임 [1-8] \/ 8.*상태 재생 중.*발걸음 \d+/);
  assert.deepEqual(await page.locator('.anim-label').allTextContents(),
    ['풍차 · 앞으로 · 12fps', '등불 · 왕복 · 8fps · 시작 1·4·7', '고양이 · 앞으로 · 칸마다 시간', '아이 · 앞으로 · 10fps', '상자 · 한 번 · Enter']);
  assert.equal(await page.locator('.anim-label[data-selected=true]').textContent(), '풍차 · 앞으로 · 12fps');
  const animationCanvas = await page.locator('.ex-canvas').boundingBox();
  const animationWorld = (x, y) => ({x: animationCanvas.x + x * animationCanvas.width / 640, y: animationCanvas.y + y * animationCanvas.height / 384});
  // The lanterns share a clip but start three frames apart, so the first two never show the same frame.
  const lanternShot = x => { const at = animationWorld(x - 24, 70); return page.screenshot({clip: {x: at.x, y: at.y, width: 48 * animationCanvas.width / 640, height: 48 * animationCanvas.height / 384}}); };
  const [lanternA, lanternB] = await Promise.all([lanternShot(244), lanternShot(304)]);
  assert.notDeepEqual(lanternA, lanternB, 'the lanterns swing out of step');
  // Tapping the cat selects it; its strip shows how long each frame stays.
  const cat = animationWorld(486, 228);
  await page.mouse.click(cat.x, cat.y);
  await statusShows(/고른 것 고양이.*방향 앞으로/);
  assert.equal(await page.getByRole('button', {name: '고양이', exact: true}).getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await page.locator('.anim-cell b').allTextContents(), ['1600', '70', '90', '70', '260', '180', '260', '180']);
  // Space pauses, the arrows step one frame, and the Frame slider jumps to a frame.
  await page.keyboard.press(' ');
  await statusShows(/고른 것 고양이.*상태 멈춤/);
  const catFrame = Number((await page.locator('.sb').textContent()).match(/프레임 (\d) \/ 8/)[1]);
  await page.keyboard.press('ArrowRight');
  await statusShows(new RegExp(`프레임 ${catFrame % 8 + 1} / 8.*상태 멈춤`));
  const animationFrame = page.locator('.field', {hasText: '프레임'}).locator('input[type=number]');
  await animationFrame.fill('3'); await animationFrame.press('Enter');
  await statusShows(/프레임 3 \/ 8.*상태 멈춤/);
  assert.equal(await page.locator('.anim-cell[data-current=true]').count(), 1);
  assert.equal(await page.locator('.anim-cell').nth(2).getAttribute('data-current'), 'true');
  await page.waitForTimeout(400);
  await statusShows(/프레임 3 \/ 8.*상태 멈춤/);
  // Speed is the cat's playback rate: the strip shows halved frame times, the scene file keeps the clip as
  // authored, and the paused frame stays.
  const animationSpeed = page.locator('.field', {hasText: '빠르기'}).locator('input[type=number]');
  await animationSpeed.fill('2'); await animationSpeed.press('Enter');
  await page.waitForFunction(() => [...document.querySelectorAll('.anim-cell b')].map(b => b.textContent).join() === '800,35,45,35,130,90,130,90');
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const animationScene = await page.locator('.dock-scene pre').textContent();
  assert.deepEqual(JSON.parse(animationScene).sceneComposition.prefabs.cat.props.components.visual.animationSet.clips[0].frameDurationsMs, [1600, 70, 90, 70, 260, 180, 260, 180]);
  assertSceneFit(animationScene);
  await page.getByRole('tab', {name: '설명'}).click();
  await statusShows(/고른 것 고양이.*프레임 3 \/ 8.*상태 멈춤/);
  assert.equal(await page.locator('.anim-label[data-selected=true]').textContent(), '고양이 · 앞으로 · 칸마다 시간 ×2');
  // The kid in reverse keeps walking, and its footsteps keep counting.
  await page.getByRole('button', {name: '아이', exact: true}).click();
  await page.getByRole('button', {name: '거꾸로', exact: true}).click();
  await statusShows(/고른 것 아이.*방향 거꾸로.*상태 재생 중/);
  assert.equal(await page.locator('.anim-label[data-selected=true]').textContent(), '아이 · 거꾸로 · 10fps');
  const kidSteps = Number((await page.locator('.sb').textContent()).match(/발걸음 (\d+)/)[1]);
  await page.waitForFunction(steps => Number(document.querySelector('.sb').textContent.match(/발걸음 (\d+)/)[1]) > steps + 1, kidSteps);
  // Enter opens the chest with a one-shot clip and closes it with its reverse; each finish is logged.
  await page.locator('.ex-canvas').focus();
  await page.keyboard.press('Enter');
  await page.getByRole('tab', {name: /^이벤트/}).click();
  await page.waitForFunction(() => /재생 완료상자 열기/.test(document.querySelector('.event-log')?.textContent ?? ''));
  await page.locator('.ex-canvas').focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => /재생 완료상자 닫기/.test(document.querySelector('.event-log')?.textContent ?? ''));
  await page.getByRole('tab', {name: '설명'}).click();
  // "표시" hides the strip and the labels.
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)), ['필름띠:true', '이름표:true']);
  await page.getByRole('menuitemcheckbox', {name: '이름표'}).click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.anim-label:visible').count(), 0);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/고른 것 풍차.*방향 앞으로.*상태 재생 중/);
  assert.equal(await page.locator('.anim-label:visible').count(), 5);
  assert.equal(await page.getByRole('switch', {name: '멈춤'}).getAttribute('aria-checked'), 'false');
  assert.equal(Number(await animationSpeed.inputValue()), 1);
  await page.getByRole('button', {name: '고양이', exact: true}).click();
  assert.deepEqual(await page.locator('.anim-cell b').allTextContents(), ['1600', '70', '90', '70', '260', '180', '260', '180']);

  await page.getByRole('button', {name: '다음 예제: 글자'}).click();
  await page.waitForURL(base + '?example=text');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['안내문', '글자 크기', '글자 색', '정렬', '자간', '줄 간격', '줄 너비', '그림자', '흐르는 안내']);
  // The hall, the train, and two posts are the scene; the 30 texts (board cells, clock, scrolling line, notice,
  // train label) are world text in one font, so the whole board is a few draw calls.
  await statusShows(/오브젝트 4.*드로우 콜 [1-6](?!\d).*글 30.*글리프 \d+.*대체 글자 0.*안내판 4줄 × 5칸.*열차 (들어오는 중|타는 중)/);
  const textCanvas = await page.locator('.ex-canvas').boundingBox();
  const tickerBand = () => page.screenshot({clip: {x: textCanvas.x + textCanvas.width * 40 / 640, y: textCanvas.y + textCanvas.height * 170 / 384,
    width: textCanvas.width * 560 / 640, height: textCanvas.height * 24 / 384}});
  const movingTicker = await tickerBand();
  await page.waitForTimeout(300);
  assert.notDeepEqual(await tickerBand(), movingTicker, 'the line scrolls');
  // Characters the font lacks draw as the fallback box: 열, 차, 도, 착.
  const textNotice = page.getByLabel('안내문');
  assert.equal(await textNotice.inputValue(), '서울행 KTX 101 지연 5분');
  const noticeBefore = await page.locator('.stage').screenshot();
  await textNotice.fill('열차 도착 KTX');
  await statusShows(/대체 글자 4(?!\d)/);
  assert.notDeepEqual(await page.locator('.stage').screenshot(), noticeBefore);
  // Text size reaches every text: the board measures its cells again and keeps the rows that fit. Tracking is
  // in the font, so wider glyphs at 3× leave out the platform and train columns.
  const textSlider = async (label, value) => { const input = page.getByLabel(`${label} 값`); await input.fill(String(value)); await input.press('Enter'); };
  await textSlider('글자 크기', 3);
  await statusShows(/글 20.*안내판 2줄 × 5칸/);
  await textSlider('자간', 3);
  await statusShows(/글 14.*안내판 2줄 × 3칸/);
  await textSlider('자간', 0);
  await textSlider('글자 크기', 1);
  await statusShows(/글 40.*안내판 6줄 × 5칸/);
  await textSlider('글자 크기', 2);
  // Line height is in the font too; the board spaces its rows by it.
  await textSlider('줄 간격', 20);
  await statusShows(/글 25.*안내판 3줄 × 5칸/);
  // A tint recolors every text; the shadow draws each text again.
  const textBoard = () => page.screenshot({clip: {x: textCanvas.x + textCanvas.width * 30 / 640, y: textCanvas.y + textCanvas.height * 20 / 384,
    width: textCanvas.width * 580 / 640, height: textCanvas.height * 30 / 384}});
  const ownColors = await textBoard();
  await page.getByRole('button', {name: '초록', exact: true}).click();
  await page.waitForTimeout(200);
  assert.notDeepEqual(await textBoard(), ownColors, 'the tint reaches the board');
  await page.getByRole('switch', {name: '그림자'}).click();
  await statusShows(/글 50(?!\d)/);
  await page.getByRole('switch', {name: '그림자'}).click();
  await statusShows(/글 25(?!\d)/);
  // The guide follows the line width and the alignment.
  const textWidth = page.getByLabel('줄 너비 값');
  await textWidth.fill('60'); await textWidth.press('Enter');
  await page.getByRole('button', {name: '오른쪽', exact: true}).click();
  await page.waitForFunction(() => document.querySelector('.text-guide-caption')?.textContent === '오른쪽 정렬 · 줄 너비 60');
  assert.equal(await page.locator('.text-guide').getAttribute('data-alignment'), 'right');
  // With the scrolling line off it holds still.
  await page.getByRole('switch', {name: '흐르는 안내'}).click();
  await page.waitForTimeout(200);
  const heldTicker = await tickerBand();
  await page.waitForTimeout(300);
  assert.deepEqual(await tickerBand(), heldTicker, 'the line holds still');
  // Enter sends the train at the platform away once it has stopped.
  await statusShows(/열차 타는 중/);
  await page.locator('.ex-canvas').focus();
  await page.keyboard.press('Enter');
  await statusShows(/열차 출발/);
  await statusShows(/열차 들어오는 중/);
  // The scene holds only the sprites.
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const textScene = JSON.parse(await page.locator('.dock-scene pre').textContent());
  assertSceneFit(await page.locator('.dock-scene pre').textContent());
  assert.deepEqual(textScene.sceneComposition.fragments.main.instances.map(instance => instance.id), ['hall', 'train', 'post-left', 'post-right']);
  await page.getByRole('tab', {name: '설명'}).click();
  // "표시" hides the guide.
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)), ['정렬 기준:true']);
  await page.getByRole('menuitemcheckbox', {name: '정렬 기준'}).click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.text-guide').isHidden(), true);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/글 30.*대체 글자 0.*안내판 4줄 × 5칸/);
  assert.equal(await textNotice.inputValue(), '서울행 KTX 101 지연 5분');
  assert.equal(await textWidth.inputValue(), '200');
  for (const label of ['글자 크기', '자간', '줄 간격']) assert.equal(await page.getByLabel(`${label} 값`).inputValue(), {'글자 크기': '2', '자간': '0', '줄 간격': '13'}[label]);
  assert.equal(await page.getByRole('button', {name: '왼쪽', exact: true}).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByRole('button', {name: '원래', exact: true}).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByRole('switch', {name: '그림자'}).getAttribute('aria-checked'), 'false');
  assert.equal(await page.getByRole('switch', {name: '흐르는 안내'}).getAttribute('aria-checked'), 'true');
  assert.equal(await page.locator('.text-guide').isVisible(), true);
  await page.waitForFunction(() => document.querySelector('.text-guide-caption')?.textContent === '왼쪽 정렬 · 줄 너비 200');

  await page.getByRole('button', {name: '다음 예제: 많이 그리기'}).click();
  await page.waitForURL(base + '?example=mass-draw');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['물고기 수', '텍스처', '확대', '헤엄']);
  // 256 fish and the reef. The fish share one atlas, so the reef and the school take two draw calls; fish past
  // either end of the tank are off screen and not drawn.
  await statusShows(/오브젝트 257.*드로우 콜 2(?!\d).*텍스처 7.*보이는 스프라이트 \d+.*사용 텍스처 2/);
  const massNumber = async label => Number(new RegExp(`${label} (\\d+)`).exec(await page.locator('.sb').textContent())[1]);
  assert(await massNumber('보이는 스프라이트') < 257, 'fish off screen are not drawn');
  assert.match(await page.locator('.mass-strip-caption').textContent(), /^명령 \d+ · 드로우 콜 2$/);
  // The fish swim: the tank map changes; with Swim off it holds still, and a tap moves the view frame on it.
  const massMap = () => page.locator('.mass-map').evaluate(map => map.toDataURL());
  const swimming = await massMap();
  await page.waitForTimeout(400);
  assert.notEqual(await massMap(), swimming, 'the fish swim');
  const massSwim = page.locator('.field', {hasText: '헤엄'}).getByRole('switch');
  await massSwim.click();
  // The last physics steps land after the click, so wait for two samples in a row to match.
  let massStill = false;
  for (let tries = 0; tries < 12 && !massStill; tries++) {
    const before = await massMap();
    await page.waitForTimeout(250);
    massStill = before === await massMap();
  }
  assert(massStill, 'with Swim off the fish hold still');
  // Grouped: four textures, listed kind by kind, join into one call each. Mixed: the texture changes from fish to
  // fish, so nearly every drawn fish is its own call.
  await page.getByRole('button', {name: '모아서', exact: true}).click();
  await statusShows(/오브젝트 257.*드로우 콜 5(?!\d).*사용 텍스처 5/);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const massScene = page.locator('.dock-scene pre');
  const massInstances = () => massScene.textContent().then(text => JSON.parse(text).sceneComposition.fragments.main.instances);
  assertSceneFit(await massScene.textContent());
  assert.deepEqual((await massInstances()).slice(0, 3).map(instance => instance.prefab), ['reef', 'mint', 'mint']);
  assert.equal(JSON.parse(await massScene.textContent()).sceneComposition.prefabs.mint.props.components.visual.texture, 'mint');
  await page.getByRole('button', {name: '섞어서', exact: true}).click();
  await page.waitForFunction(() => JSON.parse(document.querySelector('.dock-scene pre').textContent).sceneComposition.fragments.main.instances[2].prefab === 'amber');
  assert.deepEqual((await massInstances()).slice(1, 5).map(instance => instance.prefab), ['mint', 'amber', 'violet', 'coral']);
  await statusShows(/드로우 콜 \d{3}.*사용 텍스처 5/);
  assert(await massNumber('드로우 콜') > await massNumber('보이는 스프라이트') * 0.8, 'mixed textures draw nearly every fish on its own');
  const massCount = page.locator('.field', {hasText: '물고기 수'}).locator('input[type=number]');
  await massCount.fill('100'); await massCount.press('Tab');
  await statusShows(/오브젝트 129(?!\d)/);
  assert.equal(await massCount.inputValue(), '128');
  await massCount.fill('512'); await massCount.press('Enter');
  await statusShows(/오브젝트 513(?!\d)/);
  assert.equal((await massInstances()).length, 513);
  assert(await massNumber('드로우 콜') > 300, 'more mixed fish, more draw calls');
  // Zooming in leaves most fish off screen: they stay entities but are not drawn.
  const massZoom = page.getByLabel('확대 값');
  await massZoom.fill('3'); await massZoom.press('Enter');
  await page.waitForFunction(() => {
    const status = document.querySelector('.sb').textContent;
    return Number(/보이는 스프라이트 (\d+)/.exec(status)?.[1]) < Number(/오브젝트 (\d+)/.exec(status)?.[1]) / 4;
  });
  const framed = await massMap();
  const massCanvas = await page.locator('.ex-canvas').boundingBox();
  await page.mouse.click(massCanvas.x + massCanvas.width * 0.15, massCanvas.y + massCanvas.height * 0.2);
  await page.waitForTimeout(300);
  assert.notEqual(await massMap(), framed, 'a tap moves the view');
  // The map takes taps and drags too: the view frame drawn on it moves to that point.
  const massMapBox = await page.locator('.mass-map').boundingBox();
  const onMassMap = (x, y) => [massMapBox.x + 1 + x * (massMapBox.width - 2) / 160, massMapBox.y + 1 + y * (massMapBox.height - 2) / 96];
  const massFrameAt = (x, y) => page.waitForFunction(([x, y]) => {
    const map = document.querySelector('.mass-map');
    const {data, width} = map.getContext('2d').getImageData(0, 0, map.width, map.height);
    let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] < 240 || data[i + 1] < 190 || data[i + 2] > 140) continue;
      const px = (i / 4) % width, py = Math.floor(i / 4 / width);
      minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py);
    }
    return Math.abs((minX + maxX + 1) / 2 - x) <= 2 && Math.abs((minY + maxY + 1) / 2 - y) <= 2;
  }, [x, y]);
  await page.mouse.click(...onMassMap(110, 50));
  await massFrameAt(110, 50);
  await page.mouse.move(...onMassMap(110, 50));
  await page.mouse.down();
  await page.mouse.move(...onMassMap(50, 40), {steps: 5});
  await page.mouse.up();
  await massFrameAt(50, 40);
  // The "표시" menu holds the strip and the map.
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['그리기 명령 순서:true', '전체 지도:true']);
  await page.getByRole('menuitemcheckbox', {name: '전체 지도'}).click();
  await page.locator('.mass-map[hidden]').waitFor({state: 'attached'});
  await page.keyboard.press('Escape');
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/오브젝트 257.*드로우 콜 2(?!\d).*사용 텍스처 2/);
  assert.equal(await massCount.inputValue(), '256');
  assert.equal(await page.getByRole('button', {name: '아틀라스', exact: true}).getAttribute('aria-pressed'), 'true');
  assert.equal(await massSwim.getAttribute('aria-checked'), 'true');
  assert.equal(await page.locator('.mass-map').isVisible(), true);
  assert.equal((await massInstances()).length, 257);

  // The inspector can resize the stage. Sample solid sprite regions in world coordinates.
  const stageColors = async points => {
    const png = (await page.locator('.stage').screenshot()).toString('base64');
    return page.evaluate(async ({png, points}) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + png;
      await image.decode();
      const sample = document.createElement('canvas');
      sample.width = image.width;
      sample.height = image.height;
      const ctx = sample.getContext('2d');
      ctx.drawImage(image, 0, 0);
      return points.map(([x, y]) => Array.from(ctx.getImageData(
        Math.floor(x * sample.width / 640), Math.floor(y * sample.height / 384), 1, 1,
      ).data));
    }, {png, points});
  };
  await page.getByRole('button', {name: '다음 예제: 스프라이트 재질'}).click();
  await page.waitForURL(base + '?example=sprite-materials');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving mass draw releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['팀 색', '블렌드', '외곽선', '외곽선 색', '두께', '색 섞기', '섞는 양', '맥박']);
  // Markings, props with the shadows, and four robot textures: six draw calls. Three robots take a team palette.
  await statusShows(/오브젝트 15.*그리기 명령 15.*드로우 콜 6(?!\d).*팔레트 텍스처 3.*피격 0/);
  const materialPanel = page.locator('.material-panel');
  const materialRows = () => materialPanel.locator('.material-row').evaluateAll(rows => rows.map(row => `${row.textContent}:${row.dataset.off}`));
  const materialDefaults = ['paletteSwap텍스처 3 · 색 18쌍:false', 'blendMode보통:true', 'outline끔:true', 'colorMix끔:true'];
  assert.deepEqual(await materialRows(), materialDefaults);
  const materialScene = page.locator('.dock-scene pre');
  await page.getByRole('tab', {name: '씬 파일'}).click();
  assertSceneFit(await materialScene.textContent());
  const materialDocument = JSON.parse(await materialScene.textContent());
  assert.equal(materialDocument.sceneComposition.fragments.main.instances.length, 15);
  assert.deepEqual(['blue', 'red', 'green', 'gold'].map(team => materialDocument.sceneComposition.prefabs[team].props.components.visual.texture), ['blue', 'red', 'green', 'gold']);
  await page.getByRole('tab', {name: '설명'}).click();
  // The floor is the clear color, so the tint leaves it; the barrel is a sprite and takes it.
  const materialPoints = [[600, 200], [596, 88]];
  const sourceColors = await stageColors(materialPoints);
  const teamColors = page.getByRole('switch', {name: '팀 색'});
  await teamColors.click();
  await statusShows(/드로우 콜 6(?!\d).*팔레트 텍스처 0/);
  assert.deepEqual(await materialRows(), ['paletteSwap끔:true', 'blendMode보통:true', 'outline끔:true', 'colorMix끔:true']);
  await teamColors.click();
  await statusShows(/팔레트 텍스처 3/);
  // Enter flashes the robots in turn; a tap on bare floor flashes nothing.
  await page.locator('.ex-canvas').focus();
  await page.keyboard.press('Enter');
  await statusShows(/피격 1(?!\d)/);
  await page.keyboard.press('Enter');
  await statusShows(/피격 2(?!\d)/);
  const materialCanvas = await page.locator('.ex-canvas').boundingBox();
  await page.mouse.click(materialCanvas.x + materialCanvas.width * 600 / 640, materialCanvas.y + materialCanvas.height * 200 / 384);
  await page.waitForTimeout(250);
  assert.match(await page.locator('.sb').textContent(), /피격 2(?!\d)/);
  // The outline draws every sprite batch again per direction: 4 ways and diagonal 5 times, 8 ways 9 times.
  const materialPanelShows = part => page.waitForFunction(part => document.querySelector('.material-panel').textContent.includes(part), part);
  await page.getByRole('button', {name: '4방향', exact: true}).click();
  await statusShows(/드로우 콜 30(?!\d)/);
  await page.getByRole('button', {name: '대각', exact: true}).click();
  await statusShows(/드로우 콜 30(?!\d)/);
  await materialPanelShows('대각 · 2px · 하늘색');
  await page.getByRole('button', {name: '8방향', exact: true}).click();
  await statusShows(/드로우 콜 54(?!\d)/);
  const outlineThickness = page.getByLabel('두께 값');
  await outlineThickness.fill('3'); await outlineThickness.press('Enter');
  await page.getByRole('button', {name: '금색', exact: true}).click();
  await materialPanelShows('8방향 · 3px · 금색');
  // The color mix reaches sprites only: the clear-color floor keeps its color, the barrel sprite takes the mix.
  await page.getByRole('button', {name: '경보', exact: true}).click();
  await materialPanelShows('경보 · 40%');
  await page.waitForTimeout(150);
  const alarmColors = await stageColors(materialPoints);
  assert.deepEqual(alarmColors[0], sourceColors[0], 'the clear-color floor takes no tint');
  assert.notDeepEqual(alarmColors[1], sourceColors[1], 'the barrel sprite takes the tint');
  const mixAmount = page.getByLabel('섞는 양 값');
  await mixAmount.fill('80'); await mixAmount.press('Enter');
  await materialPanelShows('경보 · 80%');
  await page.waitForTimeout(150);
  assert.notDeepEqual((await stageColors(materialPoints))[1], alarmColors[1], 'more of the mix darkens the barrel further');
  // The pulse sets the material every frame, so the barrel's color keeps changing.
  await page.getByRole('switch', {name: '맥박'}).click();
  await materialPanelShows('경보 · 80% · 맥박');
  const pulseColors = [];
  for (let i = 0; i < 6; i++) { pulseColors.push(JSON.stringify((await stageColors(materialPoints))[1])); await page.waitForTimeout(90); }
  assert(new Set(pulseColors).size > 1, 'the pulse moves the mix');
  await page.getByRole('switch', {name: '맥박'}).click();
  // Fade mixes alpha too; additive adds the sprites onto the floor.
  await page.getByRole('button', {name: '흐리게', exact: true}).click();
  await materialPanelShows('흐리게 · 80%');
  await page.waitForTimeout(150);
  const fadeColors = await stageColors(materialPoints);
  assert.deepEqual(fadeColors[0], sourceColors[0], 'the floor does not fade');
  assert.notDeepEqual(fadeColors[1], sourceColors[1], 'the barrel fades');
  await page.getByRole('button', {name: '없음', exact: true}).click();
  await page.getByRole('button', {name: '더하기', exact: true}).click();
  await materialPanelShows('blendMode더하기');
  await page.waitForTimeout(150);
  assert.notDeepEqual((await stageColors(materialPoints))[1], sourceColors[1], 'the barrel adds onto the floor');
  // The "표시" menu hides the panel.
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)), ['재질 값:true']);
  await page.getByRole('menuitemcheckbox', {name: '재질 값'}).click();
  assert.equal(await materialPanel.isHidden(), true);
  await page.keyboard.press('Escape');
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/드로우 콜 6(?!\d).*팔레트 텍스처 3.*피격 0/);
  assert.equal(await materialPanel.isVisible(), true);
  assert.deepEqual(await materialRows(), materialDefaults);
  for (const name of ['보통', '끔', '하늘색', '없음']) assert.equal(await page.getByRole('button', {name, exact: true}).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByRole('switch', {name: '맥박'}).getAttribute('aria-checked'), 'false');
  assert.equal(await outlineThickness.inputValue(), '2');
  assert.equal(await mixAmount.inputValue(), '40');
  await page.waitForTimeout(150);
  assert.deepEqual((await stageColors(materialPoints))[1], sourceColors[1], 'reset clears the tint');

  await page.getByRole('button', {name: '다음 예제: 도트 후처리'}).click();
  await page.waitForURL(base + '?example=pixel-postprocess');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving sprite materials releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['시간', '시간 흐름', '팔레트 순환', '도트 효과', '색 단계', '디더', '스캔라인']);
  // The coast is drawn at 320 × 192 and moves (clouds, gulls, boat, beam, waves), so colors are read at fixed points on
  // the tower and the house, which nothing crosses: [x, y] in the 320 × 192 pixels.
  const coastPoints = {wall: [216, 123], houseWindow: [219, 126], towerWindow: [261, 99], towerWhite: [259, 118], towerRed: [259, 110]};
  const coastColors = async () => {
    const png = (await page.locator('.ex-canvas').screenshot()).toString('base64');
    const colors = await page.evaluate(async ({png, points}) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + png;
      await image.decode();
      const sample = Object.assign(document.createElement('canvas'), {width: image.width, height: image.height});
      const ctx = sample.getContext('2d');
      ctx.drawImage(image, 0, 0);
      const scale = Math.max(1, Math.floor(Math.min(image.width / 320, image.height / 192)));
      const left = Math.floor((image.width - 320 * scale) / 2), top = Math.floor((image.height - 192 * scale) / 2);
      return points.map(([x, y]) => Array.from(ctx.getImageData(left + Math.floor((x + 0.5) * scale), top + Math.floor((y + 0.5) * scale), 1, 1).data).slice(0, 3));
    }, {png, points: Object.values(coastPoints)});
    return Object.fromEntries(Object.keys(coastPoints).map((key, i) => [key, colors[i]]));
  };
  const paletteRows = () => page.locator('.palette-row').allTextContents();
  // By day only the sea's four crest colors are swapped, and they keep rotating (palette cycling).
  await statusShows(/오브젝트 11.*시간 낮.*후처리 패스 1.*색 단계 6.*교체 색 4(?!\d)/);
  assert.deepEqual(await paletteRows(), ['하늘0/26', '바다4/11', '해안0/22', '해·달0/3', '구름0/3', '갈매기0/3', '배0/8']);
  const crestChip = page.locator('.palette-row').nth(1).locator('i').nth(7);
  const crestColor = () => crestChip.evaluate(chip => chip.style.getPropertyValue('--to'));
  const rolling = await crestColor();
  await page.waitForTimeout(300);
  assert.notEqual(await crestColor(), rolling, 'the crest colors rotate');
  await page.getByRole('switch', {name: '팔레트 순환'}).click();
  const held = await crestColor();
  await page.waitForTimeout(300);
  assert.equal(await crestColor(), held, 'cycling off holds the crest colors');
  const dayPixel = await coastColors();
  // With the pixel pass off, the original palette shows exactly.
  await page.getByRole('switch', {name: '도트 효과'}).click();
  await statusShows(/시간 낮.*후처리 패스 0.*색 단계 —.*교체 색 4(?!\d)/);
  const dayRaw = await coastColors();
  assert.deepEqual(dayRaw.wall, [0xe8, 0xd9, 0xb8]);
  assert.deepEqual(dayRaw.houseWindow, [0x3a, 0x5a, 0x6e]);
  assert.notDeepEqual(dayRaw, dayPixel, 'the pixel pass changes the colors');
  // Sunset swaps every color; Enter on the live view moves on to night, where the windows light up.
  await page.getByRole('button', {name: '노을', exact: true}).click();
  await statusShows(/시간 노을.*교체 색 76(?!\d)/);
  assert.deepEqual(await paletteRows(), ['하늘26/26', '바다11/11', '해안22/22', '해·달3/3', '구름3/3', '갈매기3/3', '배8/8']);
  const sunsetRaw = await coastColors();
  assert.notDeepEqual(sunsetRaw.wall, dayRaw.wall);
  await page.locator('.ex-canvas').focus();
  await page.keyboard.press('Enter');
  await statusShows(/시간 밤.*교체 색 76(?!\d)/);
  assert.equal(await page.getByRole('button', {name: '밤', exact: true}).getAttribute('aria-pressed'), 'true');
  const nightRaw = await coastColors();
  assert.deepEqual(nightRaw.houseWindow, [0xff, 0xd2, 0x7a], 'the house window is lit');
  assert.deepEqual(nightRaw.towerWindow, [0xff, 0xd2, 0x7a], 'the tower window is lit');
  // Levels, dither, and scanlines each change the pixels.
  const pixelPassValue = name => page.locator('.field', {hasText: name}).locator('input[type=number]');
  const setPixelPass = async (name, value) => { await pixelPassValue(name).fill(String(value)); await pixelPassValue(name).press('Enter'); };
  await page.getByRole('switch', {name: '도트 효과'}).click();
  await setPixelPass('디더', 0); await setPixelPass('스캔라인', 0);
  await statusShows(/시간 밤.*후처리 패스 1.*색 단계 6/);
  await page.waitForTimeout(100);
  const levelsSix = await coastColors();
  await setPixelPass('색 단계', 2);
  await statusShows(/색 단계 2(?!\d)/);
  await page.waitForTimeout(100);
  const levelsTwo = await coastColors();
  assert.notDeepEqual(levelsTwo, levelsSix, 'fewer levels change the colors');
  await setPixelPass('색 단계', 6); await setPixelPass('디더', 100);
  await page.waitForTimeout(150);
  const dithered = await coastColors();
  assert.notDeepEqual(dithered, levelsSix, 'dithering changes the colors');
  await setPixelPass('스캔라인', 100);
  await page.waitForTimeout(150);
  assert.notDeepEqual(await coastColors(), dithered, 'scanlines darken odd rows');
  // "시간 흐름" moves on by itself.
  await page.getByRole('switch', {name: '시간 흐름'}).click();
  await statusShows(/시간 낮/);
  await page.getByRole('switch', {name: '시간 흐름'}).click();
  // The scene: drawn at 320 × 192 instead of fitted, with the moving parts as instances.
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const coastScene = JSON.parse(await page.locator('.dock-scene pre').textContent());
  assert.deepEqual(coastScene.display, {fit: false, pixelPerfect: {width: 320, height: 192, snap: true, background: [0.02, 0.03, 0.06]}});
  assert.deepEqual(coastScene.sceneComposition.fragments.main.instances.map(instance => instance.id),
    ['sky', 'sun', 'cloud-a', 'cloud-b', 'cloud-c', 'sea', 'boat', 'land', 'beam', 'gull-a', 'gull-b']);
  await page.getByRole('tab', {name: '설명'}).click();
  // "표시" hides the palette table.
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)), ['팔레트 표:true']);
  await page.getByRole('menuitemcheckbox', {name: '팔레트 표'}).click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.palette-panel').isHidden(), true);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/시간 낮.*후처리 패스 1.*색 단계 6.*교체 색 4(?!\d)/);
  assert.equal(await page.locator('.palette-panel').isVisible(), true);
  assert.equal(await pixelPassValue('디더').inputValue(), '40');
  assert.equal(await pixelPassValue('스캔라인').inputValue(), '15');
  assert.equal(await page.getByRole('switch', {name: '팔레트 순환'}).getAttribute('aria-checked'), 'true');
  assert.deepEqual(await coastColors(), dayPixel, 'reset restores the day colors and the pass');

  await page.getByRole('button', {name: '다음 예제: 입력'}).click();
  await page.waitForURL(base + '?example=input');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.equal(await liveContexts(page), 1, 'leaving pixel post-processing releases its context');
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', '움직임과 화면', '입력']);
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(),
    ['입력 받기', '화면 조작', '속도', '이동 키', '대시 키', '게임패드 데드존', '조이스틱 데드존', '조이스틱 거리']);
  // The yard, 16 parked stamps, the parked flag and the robot.
  await statusShows(/오브젝트 19.*축 0, 0.*누른 액션 —.*도장 0.*대시 0.*신호 0/);
  const live = await page.locator('.ex-canvas').boundingBox();
  const heldChips = () => page.locator('.input-chip[data-held=true]').allTextContents();
  const inputEvents = () => page.locator('.event-log tbody tr').evaluateAll(rows => rows.map(row => row.textContent.replace(/^[\d.]+/, '')));
  // Pressing the live view takes the keyboard back from the inspector's controls. It is also a click, the
  // mouseLeft control, so it plants the flag there.
  const focusGame = () => page.mouse.click(live.x + live.width * 0.6, live.y + live.height * 0.85);
  await focusGame();
  await statusShows(/포인터 38\d, 3[23]\d/);
  await page.keyboard.down('ArrowRight'); await page.keyboard.down('KeyS');
  await statusShows(/축 1, 1.*누른 액션 moveDown, moveRight/);
  // Keys press controls; the panel lights the controls and shows the axes they make.
  assert.deepEqual(await heldChips(), ['s', 'd']);
  assert.equal(await page.locator('.input-flow-axes').textContent(), 'moveX 1 · moveY 1');
  await page.getByRole('switch', {name: '입력 받기'}).click();
  await statusShows(/축 0, 0.*누른 액션 —/);
  assert.deepEqual(await heldChips(), []);
  await page.keyboard.up('KeyS'); await page.keyboard.up('ArrowRight');
  await page.getByRole('switch', {name: '입력 받기'}).click();
  await focusGame();
  // Presses within one frame count once, so leave a few frames between them.
  for (let tap = 0; tap < 5; tap++) { await page.keyboard.press('Space'); await page.waitForTimeout(120); }
  await statusShows(/도장 5/);
  // Shift is a physical-key (code) binding: dash lights with no control under it.
  await page.keyboard.down('ShiftLeft');
  await page.waitForFunction(() => document.querySelector('.input-chip[data-held=true]')?.textContent === 'dash');
  assert.deepEqual(await heldChips(), ['dash']);
  await page.keyboard.up('ShiftLeft');
  await statusShows(/대시 1/);
  // Enter charges while held, with a gauge over the robot, and sends one ring on release.
  await page.keyboard.down('Enter');
  await page.locator('.input-gauge:not([hidden])').waitFor();
  assert.deepEqual(await heldChips(), ['enter', 'beacon']);
  await page.waitForTimeout(400);
  await page.keyboard.up('Enter');
  await statusShows(/신호 1/);
  assert.equal(await page.locator('.input-gauge').isHidden(), true);
  await page.getByRole('tab', {name: /^이벤트/}).click();
  await page.waitForFunction(() => [...document.querySelectorAll('.event-log tbody tr')].filter(row => row.textContent.replace(/^[\d.]+/, '') === '뗌stamp').length === 5);
  const events = await inputEvents();
  for (const line of ['입력 끔input', '눌림point', '눌림dash', '뗌dash', '눌림beacon', '뗌beacon']) assert(events.includes(line), `event ${line}`);
  // A click plants the flag and the robot walks there; a movement key on the way cancels the walk.
  await page.mouse.click(live.x + live.width * 0.8, live.y + live.height * 0.6);
  await page.waitForTimeout(150);
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => [...document.querySelectorAll('.event-log tbody tr')].some(row => row.textContent.replace(/^[\d.]+/, '') === '깃발 취소point'));
  await page.keyboard.up('ArrowUp');
  // The on-screen joystick drives the same axis as the keys; the panel moves up out of its way. B is a virtual
  // button bound straight to dash.
  await page.getByRole('switch', {name: '화면 조작'}).click();
  assert.equal(await page.locator('.input-flow').getAttribute('data-place'), 'top');
  const stick = await page.locator('[data-ferrum-virtual-joystick]').boundingBox();
  await page.mouse.move(stick.x + stick.width / 2, stick.y + stick.height / 2); await page.mouse.down();
  await page.mouse.move(stick.x + stick.width / 2, stick.y - 30, {steps: 3});
  await statusShows(/축 0, -1.*누른 액션 moveUp/);
  assert.deepEqual(await heldChips(), ['w']);
  await page.mouse.up();
  await statusShows(/축 0, 0/);
  await page.locator('.input-virtual').getByRole('button', {name: 'B', exact: true}).click();
  await statusShows(/대시 2/);
  // Keys rebind on the running input manager: dash moves from Shift to Q, and movement from WASD and the arrows
  // to IJKL. Each change is logged.
  await page.getByRole('group', {name: '대시 키'}).getByRole('button', {name: 'Q', exact: true}).click();
  await page.getByRole('group', {name: '이동 키'}).getByRole('button', {name: 'IJKL', exact: true}).click();
  await page.waitForFunction(() => {
    const lines = [...document.querySelectorAll('.event-log tbody tr')].map(row => row.textContent.replace(/^[\d.]+/, ''));
    return lines.includes('키 다시 지정actionProfile') && lines.includes('키 다시 지정keyBindings');
  });
  await focusGame();
  await page.keyboard.down('ShiftLeft'); await page.waitForTimeout(250); await page.keyboard.up('ShiftLeft');
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(250);
  assert.match(await page.locator('.sb').textContent(), /축 0, 0.*대시 2(?!\d)/, 'Shift and the arrows are unbound');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('KeyQ');
  await statusShows(/대시 3(?!\d)/);
  await page.keyboard.down('KeyL');
  await statusShows(/축 1, 0.*누른 액션 moveRight/);
  assert.deepEqual(await heldChips(), ['d']);
  await page.keyboard.up('KeyL');
  await statusShows(/축 0, 0/);
  await page.screenshot({path: resolve(run, 'input-1440.png')});
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/도장 0.*대시 0.*신호 0/);
  assert.equal(await page.getByRole('switch', {name: '화면 조작'}).getAttribute('aria-checked'), 'false');
  assert.equal(await page.locator('[data-ferrum-virtual-joystick]').isHidden(), true);
  assert.equal(await page.locator('.input-flow').getAttribute('data-place'), 'bottom');
  // Reset puts the first bindings back.
  assert.equal(await page.getByRole('group', {name: '이동 키'}).getByRole('button', {name: 'WASD·방향키', exact: true}).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByRole('group', {name: '대시 키'}).getByRole('button', {name: 'Shift', exact: true}).getAttribute('aria-pressed'), 'true');
  await focusGame();
  await page.keyboard.down('ArrowRight');
  await statusShows(/축 1, 0/);
  await page.keyboard.up('ArrowRight');
  await page.getByRole('tab', {name: '씬 파일'}).click();
  assertSceneFit(await page.locator('.dock-scene pre').textContent());

  // Camera: opened with the input example's "next" button. The harbour town is three screens wide; the camera
  // follows the robot with the engine's follow, waits inside a CameraRigController dead zone, tours landmarks
  // (also from the minimap), zooms by wheel and keeps that zoom across a resize, and shakes on Space.
  await page.getByRole('button', {name: '다음 예제: 카메라'}).click();
  await page.waitForURL(base + '?example=camera');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', '움직임과 화면', '카메라']);
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['카메라', '볼 곳', '따라가는 시간', '데드존 크기', '확대', '월드 경계']);
  await statusShows(/오브젝트 2.*카메라 9[5-7]\d, 7[01]\d.*보이는 범위 640 × 384.*로봇 960, 704.*보는 곳 추적.*흔들기 0/);
  const cameraAt = async () => (await page.locator('.sb').textContent()).match(/카메라 (-?\d+), (-?\d+)/).slice(1).map(Number);
  const robotAt = async () => (await page.locator('.sb').textContent()).match(/로봇 (-?\d+), (-?\d+)/).slice(1).map(Number);
  const cameraView = await page.locator('.ex-canvas').boundingBox();
  await page.mouse.click(cameraView.x + cameraView.width / 2, cameraView.y + cameraView.height / 2);
  // Walk north through the town gate: the bounded camera stops half a screen (192) below the map's top edge.
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => Number(document.querySelector('.sb').textContent.match(/로봇 \d+, (\d+)/)?.[1]) < 120, null, {timeout: 15000});
  await page.keyboard.up('ArrowUp');
  await statusShows(/카메라 9[5-7]\d, 192(?!\d)/);
  await page.getByRole('switch', {name: '월드 경계'}).click();
  await statusShows(/카메라 9[5-7]\d, (\d{2}|1[01]\d)(?!\d)/);
  assert.ok(await page.locator('.cam-mini-view').evaluate(range => parseFloat(range.style.top)) < 0, 'an unbounded camera looks past the map');
  await page.getByRole('switch', {name: '월드 경계'}).click();
  await statusShows(/카메라 9[5-7]\d, 192(?!\d)/);
  // The dead zone: the camera stands still while the robot walks inside the dashed box. The switch kept the focus, and
  // keys go to the robot only while the view has it, so the robot is first walked back out of the gate.
  await page.locator('.ex-canvas').focus();
  await page.keyboard.down('ArrowDown'); await page.waitForTimeout(1500); await page.keyboard.up('ArrowDown');
  await page.getByRole('button', {name: '데드존', exact: true}).click();
  await page.locator('.cam-dead:not([hidden])').waitFor();
  await page.waitForTimeout(400);
  const [deadX] = await cameraAt(), [robotX] = await robotAt();
  await page.mouse.click(cameraView.x + cameraView.width / 2, cameraView.y + cameraView.height / 2);
  await page.mouse.up();
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(350); await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(300);
  assert((await robotAt())[0] > robotX + 30, 'the robot walked right');
  assert(Math.abs((await cameraAt())[0] - deadX) <= 2, 'the camera waits while the robot is inside the dead zone');
  // Tour: a place button or a minimap tap glides the camera to a landmark, inside the bounds.
  await page.getByRole('button', {name: '항구', exact: true}).click();
  await statusShows(/카메라 1600, 9[56]\d.*보는 곳 항구/);
  assert.equal(await page.getByRole('button', {name: '둘러보기', exact: true}).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.cam-mini-pin[data-current=true]').getAttribute('data-place'), 'harbor');
  const mini = await page.locator('.cam-mini-map').boundingBox();
  await page.mouse.click(mini.x + mini.width / 2, mini.y + 3);
  await statusShows(/카메라 960, 192.*보는 곳 성문/);
  assert.equal(await page.getByRole('button', {name: '성문', exact: true}).getAttribute('aria-pressed'), 'true');
  // The wheel zooms in 10% steps; the runtime refits display.fit on resize and the example puts its zoom back on.
  await page.mouse.move(cameraView.x + cameraView.width / 2, cameraView.y + cameraView.height / 2);
  for (let notch = 0; notch < 6; notch++) { await page.mouse.wheel(0, 100); await page.waitForTimeout(50); }
  assert.equal(await page.locator('.field', {hasText: '확대'}).locator('input[type=number]').inputValue(), '50');
  await statusShows(/보이는 범위 12(79|80|81) × 76[789]/);
  await page.setViewportSize({width: 1200, height: 800});
  await statusShows(/보이는 범위 12(79|80|81) × 76[789]/);
  await page.setViewportSize({width: 1440, height: 900});
  // Space shakes the view; the engine has no scene camera shake, so the example adds an offset to a rig.
  await page.mouse.click(cameraView.x + cameraView.width / 2, cameraView.y + cameraView.height / 2);
  await page.keyboard.press('Space');
  await statusShows(/흔들기 1/);
  await page.getByRole('button', {name: '추적', exact: true}).click();
  await statusShows(/보는 곳 추적/);
  assert.equal(await page.locator('.cam-dead').isHidden(), true);
  // Holding down on the live view walks the robot toward that point.
  const [robotBefore] = await robotAt();
  await page.mouse.move(cameraView.x + 40, cameraView.y + cameraView.height / 2); await page.mouse.down();
  await page.waitForFunction(start => Number(document.querySelector('.sb').textContent.match(/로봇 (\d+),/)?.[1]) < start - 30, robotBefore);
  await page.mouse.up();
  await page.screenshot({path: resolve(run, 'camera-1440.png')});
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/카메라 9[5-7]\d, 7[01]\d.*보이는 범위 640 × 384.*로봇 960, 704.*보는 곳 추적.*흔들기 0/);
  assert.deepEqual(await Promise.all(['따라가는 시간', '데드존 크기', '확대'].map(label => page.getByLabel(`${label} 값`).inputValue())), ['0.25', '40', '100']);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const cameraDocument = JSON.parse(await page.locator('.dock-scene pre').textContent());
  assert.deepEqual(cameraDocument.display.fit, {x: 960, y: 704, width: 640, height: 384});
  const townTiles = cameraDocument.physics.collisionTilemap.tiles;
  assert.equal(townTiles.length, 60 * 36, 'the 60 × 36 town cells come from town-blocks.json');
  assert(townTiles.every((tile, index) => tile === 1 || (index >= 60 && index % 60 !== 0)), 'the top row and the left column are blocked');

  // Pixel-perfect rendering: opened with the camera example's "next" button. A mountain railway drawn at 1× moves at
  // fractional speeds on a virtual screen. Snapping rounds the train's screen x, the camera pans, 4:3 shows a
  // letterbox in the chosen background, the cursor reads virtual pixels, and only Fit applies the scene again.
  await page.getByRole('button', {name: '다음 예제: 픽셀 퍼펙트'}).click();
  await page.waitForURL(base + '?example=pixel-perfect');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['가상 해상도', '좌표 정렬', '기차 속도', '카메라 이동', '배경색']);
  await statusShows(/가상 해상도 320 × 192.*확대 배율 \d+×.*기차 화면 x [\d.]+ → \d+.*좌표 정렬 켜짐.*다시 적용 0/);
  const trainSpeed = page.locator('.field', {hasText: '기차 속도'}).locator('input[type=number]');
  await trainSpeed.fill('0'); await trainSpeed.press('Enter');
  const trainScreen = async () => (await page.locator('.sb').textContent()).match(/기차 화면 x (-?[\d.]+)(?: → (-?\d+))?/);
  const [, fractional, rounded] = await trainScreen();
  assert(Math.abs(Number(fractional) - Number(rounded)) <= 0.5, 'snapping rounds the train to the nearest virtual pixel');
  await page.getByRole('switch', {name: '좌표 정렬'}).click();
  await statusShows(/기차 화면 x [\d.]+\s*커서.*좌표 정렬 꺼짐/);
  const letterboxX = async () => Number((await page.locator('.sb').textContent()).match(/레터박스 (\d+),/)?.[1]);
  const wideLetterbox = await letterboxX();
  await page.getByRole('button', {name: '4:3 (256)', exact: true}).click();
  await statusShows(/가상 해상도 256 × 192.*다시 적용 0/);
  assert((await letterboxX()) > wideLetterbox + 40, 'the 4:3 screen leaves bars at the sides');
  const pixelCanvas = page.locator('.ex-canvas');
  const pixelBox = await pixelCanvas.boundingBox();
  await page.mouse.move(pixelBox.x + 4, pixelBox.y + pixelBox.height / 2);
  await statusShows(/커서 바깥/);
  await page.mouse.click(pixelBox.x + 4, pixelBox.y + pixelBox.height / 2);
  await page.mouse.click(pixelBox.x + pixelBox.width / 2, pixelBox.y + pixelBox.height * 0.6);
  await statusShows(/커서 \d+, \d+/);
  await page.getByRole('button', {name: '자두색', exact: true}).click();
  await statusShows(/다시 적용 0/);
  await page.waitForTimeout(200);
  const {width: boxWidth, height: boxHeight, pixels: boxPixels} = decodePng(await pixelCanvas.screenshot());
  const bar = 4 * (Math.round(boxHeight / 2) * boxWidth + 4);
  assert.deepEqual([...boxPixels.slice(bar, bar + 3)].map(c => Math.round(c / 8)), [41, 18, 43].map(c => Math.round(c / 8)), 'the letterbox takes the background color');
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const pixelScene = page.locator('.dock-scene pre');
  let pixelDocument = JSON.parse(await pixelScene.textContent());
  assert.deepEqual(pixelDocument.display, {fit: false, pixelPerfect: {width: 256, height: 192, snap: false, background: [0.16, 0.07, 0.17]}});
  const valleyPin = pixelDocument.sceneComposition.fragments.main.instances.find(instance => instance.id === 'pin');
  // One virtual pixel is two world units and the 4:3 view starts at x 304, y 0: the pin lands on a pixel's middle
  // (odd x) and its bottom edge (even y).
  assert(Number.isInteger(valleyPin.x) && Math.abs(valleyPin.x % 2) === 1 && Number.isInteger(valleyPin.y) && valleyPin.y % 2 === 0 && valleyPin.y > 0, `pin ${valleyPin.x}, ${valleyPin.y}`);
  // The train stands still, so only the panning camera moves its screen x.
  const stillX = (await trainScreen())[1];
  await page.getByRole('switch', {name: '카메라 이동'}).click();
  await page.waitForFunction(x => document.querySelector('.sb').textContent.match(/기차 화면 x (-?[\d.]+)/)?.[1] !== x, stillX);
  await page.getByRole('switch', {name: '카메라 이동'}).click();
  await page.getByRole('button', {name: '화면 맞춤', exact: true}).click();
  await statusShows(/가상 해상도 화면 맞춤.*커서 —.*다시 적용 1/);
  pixelDocument = JSON.parse(await pixelScene.textContent());
  assert.equal(pixelDocument.display.pixelPerfect, false);
  assert.deepEqual([pixelDocument.display.fit.y, pixelDocument.display.fit.width, pixelDocument.display.fit.height], [192, 640, 384]);
  assert.equal(pixelDocument.sceneComposition.fragments.main.instances.find(instance => instance.id === 'pin').x, valleyPin.x, 'the switch keeps the pin');
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/가상 해상도 320 × 192.*기차 화면 x [\d.]+ → \d+.*좌표 정렬 켜짐.*다시 적용 0/);
  pixelDocument = JSON.parse(await pixelScene.textContent());
  assert.deepEqual(pixelDocument.display, {fit: false, pixelPerfect: {width: 320, height: 192, snap: true, background: [0.025, 0.045, 0.071]}});
  assert.equal(pixelDocument.sceneComposition.fragments.main.instances.find(instance => instance.id === 'pin').x, -200);
  assert.equal(Number(await trainSpeed.inputValue()), 13);

  // Collisions and triggers: opened with the pixel-perfect example's "next" button. A courier robot in a parcel depot
  // moves by key; walls, shelves and the forklift block it, triggers report, the engine collects parcels, and the
  // scanner gate counts passes. The "표시" menu and "이벤트" tab come from this example.
  await page.getByRole('button', {name: '다음 예제: 충돌과 트리거'}).click();
  await page.waitForURL(base + '?example=collision');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', '충돌과 물리', '충돌과 트리거']);
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['속도', '로봇 모양', '칸막이', '지게차 움직임']);
  await page.waitForFunction(() => /접촉 0.*트리거 0.*택배 0 \/ 6.*검색대 통과 0/.test(document.querySelector('.sb').textContent));
  await page.getByRole('tab', {name: /^이벤트/}).click();
  const logged = text => page.waitForFunction(line => [...document.querySelectorAll('.event-log tbody tr')]
    .some(row => row.textContent.replace(/^[\d.]+/, '') === line), text, {timeout: 15000});
  /** Holds a movement key until the event log shows the line. */
  const walkUntil = async (key, line) => { await page.keyboard.down(key); try { await logged(line); } finally { await page.keyboard.up(key); } };
  await page.evaluate(() => document.activeElement?.blur());
  // Right from the loading door: a parcel on the way, then the vertical fence blocks.
  await walkUntil('ArrowRight', '택배 수집robot ← parcel_1');
  await statusShows(/택배 1 \/ 6/);
  await walkUntil('ArrowRight', '접촉 시작robot ↔ inner_b');
  await statusShows(/접촉 1/);
  // The same fence lets the robot through as a trigger, from the same place.
  await page.getByRole('button', {name: '트리거', exact: true}).click();
  await page.getByRole('tab', {name: '씬 파일'}).click();
  // Only the fences turn see-through, so this tint marks the new document.
  await page.waitForFunction(() => document.querySelector('.dock-panel')?.textContent.includes('"tint": "#ffffff59"'));
  assertSceneFit(await page.locator('.dock-scene pre').textContent());
  await page.getByRole('tab', {name: /^이벤트/}).click();
  await page.evaluate(() => document.activeElement?.blur());
  await walkUntil('ArrowRight', '트리거 나감robot ↔ inner_b');
  assert.match(await page.locator('.event-log').textContent(), /트리거 들어감robot ↔ inner_b/);
  await walkUntil('ArrowRight', '접촉 시작robot ↔ shelf_d');
  // Up to the north wall, then right through the scanner gate trigger to the east wall.
  await walkUntil('ArrowUp', '접촉 시작robot ↔ wall_north');
  await walkUntil('ArrowRight', '트리거 들어감robot ↔ gate');
  await statusShows(/검색대 통과 1/);
  await walkUntil('ArrowDown', '트리거 나감robot ↔ gate');
  assert(Number(await page.locator('.dock-count').textContent()) >= 10, 'the events tab counts the lines');
  // The forklift moves only while its toggle is on.
  const forkliftX = async () => Number((await page.locator('.sb').textContent()).match(/지게차 X (\d+)/)?.[1]);
  const movingFrom = await forkliftX();
  await page.waitForFunction(x => Number(document.querySelector('.sb').textContent.match(/지게차 X (\d+)/)?.[1]) !== x, movingFrom);
  await page.getByRole('switch', {name: '지게차 움직임'}).click();
  await page.waitForTimeout(300);
  const stoppedAt = await forkliftX();
  await page.waitForTimeout(600);
  assert.equal(await forkliftX(), stoppedAt, 'the forklift stands still when turned off');
  // "표시": the engine's collision lines go away and come back.
  const display = page.getByRole('button', {name: '표시'});
  await display.click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['충돌 모양:true', '접촉:false']);
  const lines = await page.locator('.stage').screenshot();
  await page.getByRole('menuitemcheckbox', {name: '충돌 모양'}).click();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('menu').isHidden(), true);
  assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('pb-menu-btn')), true, 'Escape returns to the menu button');
  await page.waitForTimeout(100);
  assert.notDeepEqual(await page.locator('.stage').screenshot(), lines, 'turning off collision shapes changes the picture');
  await page.screenshot({path: resolve(run, 'collision-1440.png')});
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await page.waitForFunction(() => /택배 0 \/ 6.*검색대 통과 0/.test(document.querySelector('.sb').textContent));
  assert.equal(await page.getByRole('button', {name: '단단함'}).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByRole('switch', {name: '지게차 움직임'}).getAttribute('aria-checked'), 'true');
  // Character movement: opened with the collision example's "next" button. A side-view capsule controller on a
  // construction site climbs only the steps within its step limit, stops at the 65° slope, rides the crane's beam,
  // jumps higher from a spring pad, rides a conveyor that also carries crates, and floats up a fan's wind.
  await page.getByRole('button', {name: '다음 예제: 캐릭터 이동'}).click();
  await page.waitForURL(base + '?example=movement');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', '충돌과 물리', '캐릭터 이동']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['계단 한도', '경사 한도', '점프 높이', '컨베이어 속도', '송풍기 세기']);
  await statusShows(/상태 땅.*위치 50, 424/);
  // The first physics tick grounds the robot. The dock renders its event count on the next frame; crates riding
  // off the belt add events after a second or two.
  await page.waitForFunction(() => Number(document.querySelector('.dock-count')?.textContent) >= 1);
  assert.deepEqual((await page.getByRole('tab').allTextContents()).map(tab => tab.replace(/\d+$/, '')), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  await page.getByRole('tab', {name: /^이벤트/}).click();
  assert.match(await page.locator('.event-log').textContent(), /착지robot/);
  await page.getByRole('tab', {name: /^이벤트/}).click();
  const moveView = await page.locator('.ex-canvas').boundingBox();
  const focusMove = () => page.mouse.click(moveView.x + 5, moveView.y + 5);
  const stepLimit = page.locator('.field', {hasText: '계단 한도'}).locator('input[type=number]');
  const moveUntil = async (key, pattern) => {
    await focusMove(); await page.keyboard.down(key); await statusShows(pattern); await page.keyboard.up(key);
  };
  const walkRightUntil = pattern => moveUntil('ArrowRight', pattern);
  // Limit 12 climbs the 8 step and stops at the 16 step (208 - radius 13); 18 stops at the 24 step.
  await walkRightUntil(/위치 195, 424/);
  await stepLimit.fill('18'); await stepLimit.press('Enter');
  await walkRightUntil(/위치 291, 424/);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await page.waitForFunction(() => /"stepHeight": 18/.test(document.querySelector('.dock-scene pre')?.textContent ?? ''));
  assert.deepEqual(JSON.parse(await page.locator('.dock-scene pre').textContent()).display.fit, {width: 800, height: 480});
  // Limit 26 climbs every step and the 30° slope, then stops at the 65° slope until the slope limit passes 65°.
  await stepLimit.fill('26'); await stepLimit.press('Enter');
  await walkRightUntil(/위치 66\d, 424/);
  const slopeLimit = page.locator('.field', {hasText: '경사 한도'}).locator('input[type=number]');
  await slopeLimit.fill('70'); await slopeLimit.press('Enter');
  // On the ledge the fan's housing stops the robot (736 - radius 13).
  await walkRightUntil(/위치 72\d, 372/);
  // Jumping over the fan enters its wind column: the force lifts the robot past the deck, and it lands there.
  await page.getByRole('tab', {name: /^이벤트/}).click();
  await focusMove(); await page.keyboard.down('ArrowRight'); await page.keyboard.press('Space');
  await statusShows(/바람/);
  await page.waitForFunction(() => Number(document.querySelector('.sb').textContent.match(/위치 \d+, (-?\d+)/)?.[1]) < 170);
  await page.keyboard.up('ArrowRight');
  await moveUntil('ArrowLeft', /상태 땅.*위치 \d+, 180/);
  assert.match(await page.locator('.event-log').textContent(), /바람 들어감robot ↔ fan/);
  assert.match(await page.locator('.event-log').textContent(), /바람 나감robot ↔ fan/);
  // With the fan off the robot cannot float; jumping over the fan lands on its housing instead.
  const fanStrength = page.locator('.field', {hasText: '송풍기 세기'}).locator('input[type=number]');
  await fanStrength.fill('0'); await fanStrength.press('Enter');
  await moveUntil('ArrowRight', /상태 공중/);
  await statusShows(/상태 땅.*위치 7\d\d, 3[34]\d/);
  await focusMove(); await page.keyboard.press('Space');
  await statusShows(/상태 공중/);
  await statusShows(/상태 땅.*위치 7\d\d, 3[34]\d/);
  assert.doesNotMatch(await page.locator('.sb').textContent(), /바람/);
  // Back on the plateau, jump until the robot lands on the moving platform, then ride it.
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/위치 50, 424/);
  assert.equal(await stepLimit.inputValue(), '12');
  assert.equal(await slopeLimit.inputValue(), '55');
  assert.equal(await fanStrength.inputValue(), '1900');
  await stepLimit.fill('26'); await stepLimit.press('Enter');
  await walkRightUntil(/위치 (49\d|5[0-4]\d), 378/);
  await focusMove();
  // The beam swings once every 6 s and a jump takes under a second, so a fixed pause would retry only a few beam
  // phases. Spreading the pauses over a second walks the jumps through the whole swing.
  for (let jump = 0; jump < 30 && !/발판/.test(await page.locator('.sb').textContent()); jump++) {
    await page.keyboard.press('Space');
    await page.waitForFunction(() => /발판|상태 땅/.test(document.querySelector('.sb').textContent), undefined, {timeout: 3000}).catch(() => {});
    await page.waitForTimeout(900 + jump * 370 % 1000);
  }
  await statusShows(/상태 땅 · 발판/);
  const carried = (await page.locator('.sb').textContent()).match(/위치 \d+/)[0];
  // The platform swings on a sine and slows at each end, so one fixed wait can land on the same rounded x.
  // Wait up to half a swing for the riding robot to move.
  await page.waitForFunction(x => {
    const status = document.querySelector('.sb').textContent;
    return /발판/.test(status) && status.match(/위치 \d+/)?.[0] !== x;
  }, carried, {timeout: 3000}).catch(() => assert.fail('the platform carries the robot'));
  assert.match(await page.locator('.event-log').textContent(), /점프robot/);
  assert.match(await page.locator('.event-log').textContent(), /발판에 탐robot ↔ platform/);
  await page.screenshot({path: resolve(run, 'movement-1440.png')});
  // The spring pad raises a jump by 140, enough to reach the conveyor. The belt's surface velocity carries the
  // crates off its end (each comes back to the start), and the example adds the belt speed to the robot's own.
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/상태 땅.*위치 50, 424/);
  await stepLimit.fill('26'); await stepLimit.press('Enter');
  await page.waitForFunction(() => /떨어진 상자 [1-9]/.test(document.querySelector('.sb').textContent));
  assert.match(await page.locator('.event-log').textContent(), /상자 떨어짐crate-[ab] ↓ belt/);
  // The pad spans 370..398 and counts a robot within 24 of its center; key-up latency adds a few units. Stepping
  // down from the last step leaves the ground for a frame, and a jump needs the ground, so let the robot settle.
  // The crane's beam swings over the pad and can stop the jump, so try again until the robot lands on the belt.
  let onBelt = false;
  for (let jump = 0; jump < 4 && !onBelt; jump++) {
    await focusMove(); await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => Number(document.querySelector('.sb').textContent.match(/위치 (\d+)/)?.[1]) >= 362);
    await page.keyboard.up('ArrowRight');
    await statusShows(/상태 땅.*위치 (3[6-9]\d|40[0-7]), 4[0-2]\d/);
    await page.waitForTimeout(300);
    await page.keyboard.down('ArrowLeft'); await page.keyboard.press('Space');
    onBelt = await page.waitForFunction(() => /상태 땅 · 컨베이어/.test(document.querySelector('.sb').textContent), undefined, {timeout: 2500})
      .then(() => true, () => false);
    await page.keyboard.up('ArrowLeft');
  }
  assert.ok(onBelt, 'the spring pad reaches the conveyor');
  assert.match(await page.locator('.event-log').textContent(), /점프대robot ↑ 252/);
  // Standing still, the belt carries the robot right and drops it off the end.
  await statusShows(/상태 공중.*위치 2[3-5]\d/);
  await statusShows(/상태 땅.*위치 2[3-5]\d, 40\d/);
  const beltSpeed = page.locator('.field', {hasText: '컨베이어 속도'}).locator('input[type=number]');
  await beltSpeed.fill('-80'); await beltSpeed.press('Enter');
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await page.waitForFunction(() => (document.querySelector('.dock-scene pre')?.textContent.match(/"surfaceVelocity": \[-80, 0, 0\]/g) ?? []).length === 2);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/상태 땅.*위치 50, 424.*떨어진 상자 0/);
  assert.equal(await beltSpeed.inputValue(), '80');

  // Rigid bodies in a test hall: each lane launches the object it picks with the same impulse, past an L-shaped
  // compound beam toward a wedge, and bodies at rest fall asleep under a mark.
  await page.getByRole('button', {name: '다음 예제: 강체 물리'}).click();
  await page.waitForURL(base + '?example=rigid-bodies');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual((await page.getByRole('tab').allTextContents()).map(tab => tab.replace(/\d+$/, '')), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['위 물체', '아래 물체', '충격량', '잠들기']);
  const rigidCanvas = page.locator('.ex-canvas');
  const pickObject = (lane, name) => page.locator('.field', {hasText: lane}).getByRole('button', {name, exact: true}).click();
  const waitDifference = (label, minimum) => page.waitForFunction(([name, difference]) => {
    const [first, second] = document.querySelector('.sb').textContent.match(new RegExp(name + ' (\\d+) / (\\d+)'))?.slice(1).map(Number) ?? [];
    return first - second >= difference && second > 0;
  }, [label, minimum]);
  // Paused until the first launch, so nothing has moved or slept yet.
  await statusShows(/시작 속도 0 \/ 0.*이동 거리 0 \/ 0.*잠든 물체 0 \/ 4/);
  await rigidCanvas.click();
  // The rubber ball (upper) and the wooden crate (lower) start at the same speed; the ball rebounds much faster.
  await statusShows(/시작 속도 163 \/ 160/);
  await waitDifference('되튄 속도', 50);
  const pathInLane = (pen, y) => pen.getContext('2d').getImageData(0, y, 640, 145).data.some((v, i) => i % 4 === 3 && v > 0);
  const track = page.locator('.rigid-body-traces');
  for (const top of [12, 174]) assert(await track.evaluate(pathInLane, top), 'each object leaves its own path');
  // The crate stops short of the beam and falls asleep; a mark appears over it and the event log records it.
  await page.getByRole('tab', {name: /^이벤트/}).click();
  await page.waitForFunction(() => /잠듦lower-object/.test(document.querySelector('.event-log')?.textContent ?? ''), undefined, {timeout: 10000});
  assert.match(await page.locator('.event-log').textContent(), /출발ball \/ crate · 2304/);
  await statusShows(/잠든 물체 [1-4] \/ 4/);
  assert(await page.locator('.rigid-body-marks').evaluate(pen => pen.getContext('2d').getImageData(0, 0, 640, 384).data.some((v, i) => i % 4 === 3 && v > 0)),
    'a sleeping body shows a mark');
  // Equal impulses give equal momentum: the steel drum (density 0.004) starts at 40, the paper box (0.0005) at 320.
  await pickObject('위 물체', '쇠 드럼통'); await pickObject('아래 물체', '종이 상자');
  await statusShows(/시작 속도 0 \/ 0.*잠든 물체 0 \/ 4/);
  await rigidCanvas.click();
  await statusShows(/시작 속도 40 \/ 320/);
  // With sleeping off, nothing sleeps however long it rests, and the scene file says so on every dynamic body.
  const sleeping = page.locator('.field', {hasText: '잠들기'}).getByRole('switch');
  await sleeping.click();
  await rigidCanvas.click();
  await statusShows(/시작 속도 40 \/ 320/);
  await page.waitForTimeout(4000);
  await statusShows(/잠든 물체 0 \/ 4/);
  const impulse = page.locator('.field', {hasText: '충격량'}).locator('input[type=number]');
  await impulse.fill('2688'); await impulse.press('Enter');
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const rigidScene = page.locator('.dock-scene pre');
  await page.waitForFunction(() => /"default": 2688/.test(document.querySelector('.dock-scene pre')?.textContent ?? ''));
  const rigidDocument = JSON.parse(await rigidScene.textContent());
  assertSceneFit(await rigidScene.textContent());
  const rigidItems = Object.fromEntries(rigidDocument.sceneComposition.fragments.main.instances.map(item => [item.id, item.props.components]));
  assert.deepEqual(['upper-object', 'lower-object', 'upper-beam', 'lower-beam'].map(id => rigidItems[id].body.canSleep), [false, false, false, false]);
  assert.deepEqual([rigidItems['upper-object'].body.collider.density, rigidItems['lower-object'].body.collider.density], [0.004, 0.0005]);
  assert.equal(rigidItems['upper-beam'].body.collider.shape.type, 'compound');
  assert.equal(rigidItems['upper-ramp'].body.collider.shape.type, 'convexHull');
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/시작 속도 0 \/ 0.*이동 거리 0 \/ 0/);
  assert.equal(await impulse.inputValue(), '2304');
  assert.equal(await page.locator('.field', {hasText: '위 물체'}).getByRole('button', {name: '고무공', exact: true}).getAttribute('aria-pressed'), 'true');
  assert.equal(await sleeping.getAttribute('aria-checked'), 'true');
  // Back to the ball: its collider is a sphere in the scene file.
  await page.waitForFunction(() => /"type": "sphere"/.test(document.querySelector('.dock-scene pre')?.textContent ?? ''));

  await page.getByRole('button', {name: '다음 예제: 쌓기와 접촉'}).click();
  await page.waitForURL(base + '?example=stacking');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving rigid bodies releases its context');
  // Stacking in a freight weighing room: five wooden crates (mass 5) stand on a platform scale. The dots come from the
  // contact patch query; the arrows and the scale come from the impulses the solver applied in the last tick.
  assert.deepEqual((await page.getByRole('tab').allTextContents()).map(tab => tab.replace(/\d+$/, '')), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['쌓는 모양', '떨어뜨릴 상자']);
  // Each crate face is solved at two points, so the bottom one carries half the column.
  await statusShows(/저울 25\.0.*가장 센 접점 12\.5.*접촉면 5(?!\d).*상자 5(?!\d)/);
  const stackingInk = () => page.locator('.contact-marks').evaluate(sheet => {
    const data = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data;
    let ink = 0;
    for (let index = 3; index < data.length; index += 4) if (data[index] > 0) ink++;
    return ink;
  });
  const stackingShape = name => page.locator('.field', {hasText: '쌓는 모양'}).getByRole('button', {name, exact: true});
  const stackingMaterial = name => page.locator('.field', {hasText: '떨어뜨릴 상자'}).getByRole('button', {name, exact: true});
  const stackingCanvas = page.locator('.ex-canvas');
  const stackingAt = async (x, y) => { const box = await stackingCanvas.boundingBox(); return [box.x + box.width * x / 640, box.y + box.height * y / 384]; };
  // The leaning stack stands, with most of its weight on the right edge of the bottom crate.
  await stackingShape('엇갈린 탑').click();
  await statusShows(/저울 25\.0.*가장 센 접점 (19|2[0-3])\.\d.*상자 5(?!\d)/);
  await page.waitForTimeout(3000);
  await statusShows(/저울 25\.0.*가장 센 접점 (19|2[0-3])\.\d.*상자 5(?!\d)/);
  await stackingShape('피라미드').click();
  await statusShows(/저울 30\.0.*접촉면 9(?!\d).*상자 6(?!\d)/);
  // Enter drops the chosen crate over the scale: a steel crate adds 15.
  await page.getByRole('tab', {name: /^이벤트/}).click();
  await stackingMaterial('쇠 (15)').click();
  await stackingCanvas.focus();
  await page.keyboard.press('Enter');
  await logged('상자 내려놓음steel-1 · 15');
  await statusShows(/저울 45\.0.*상자 7(?!\d)/);
  // Pressing the steel crate lifts it out again; pressing the floor drops one there, off the scale.
  await page.mouse.click(...await stackingAt(232, 208));
  await logged('상자 뺌steel-1 · 15');
  await statusShows(/저울 30\.0.*상자 6(?!\d)/);
  await page.mouse.click(...await stackingAt(500, 200));
  await logged('상자 내려놓음steel-1 · 15');
  await statusShows(/저울 30\.0.*접촉면 10(?!\d).*상자 7(?!\d)/);
  // "표시": without the dots and arrows only the dial's needle is drawn over the view.
  const stackingMarks = await stackingInk();
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['접촉점:true', '힘 화살표:true']);
  await page.getByRole('menuitemcheckbox', {name: '접촉점'}).click();
  await page.getByRole('menuitemcheckbox', {name: '힘 화살표'}).click();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  assert(await stackingInk() * 3 < stackingMarks, 'the needle alone is a small part of the marks');
  // The crates are categories 1 (wood) and 2 (steel) and never sleep, so every contact keeps its impulses.
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await page.waitForFunction(() => /scale-plate/.test(document.querySelector('.dock-scene pre')?.textContent ?? ''));
  const stackingScene = await page.locator('.dock-scene pre').textContent();
  assertSceneFit(stackingScene);
  const stackingItems = Object.fromEntries(JSON.parse(stackingScene).sceneComposition.fragments.main.instances.map(item => [item.id, item.props.components.body]));
  assert.deepEqual(['wood-1', 'steel-1', 'scale-plate', 'floor'].map(id => stackingItems[id].collider.category), [1, 2, 16, 8]);
  assert(Object.values(stackingItems).filter(body => body?.kind === 'dynamic').every(body => body.canSleep === false));
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/저울 25\.0.*접촉면 5(?!\d).*상자 5(?!\d)/);
  assert.equal(await stackingShape('곧은 탑').getAttribute('aria-pressed'), 'true');
  assert.equal(await stackingMaterial('나무 (5)').getAttribute('aria-pressed'), 'true');
  await page.waitForFunction(marks => {
    const sheet = document.querySelector('.contact-marks'), data = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data;
    let ink = 0;
    for (let index = 3; index < data.length; index += 4) if (data[index] > 0) ink++;
    return ink * 3 > marks;
  }, stackingMarks);

  await page.getByRole('button', {name: '다음 예제: 충돌 분류와 마스크'}).click();
  await page.waitForURL(base + '?example=collision-filters');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving stacking releases its context');
  // Collision categories in a marble sorter: red, blue, yellow and green marbles are categories 1, 2, 4 and 8, and each
  // gate's mask leaves out the color it lets through, so every marble drops into the jar of its color.
  assert.deepEqual((await page.getByRole('tab').allTextContents()).map(tab => tab.replace(/\d+$/, '')), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['떨어뜨릴 구슬', '자동 공급', '구슬끼리 부딪힘']);
  await statusShows(/빨강 통 [1-9].*파랑 통 [1-9].*노랑 통 [1-9].*초록 통 [1-9].*다른 통 0(?!\d).*빠져나간 유령 0(?!\d)/);
  const filtersField = name => page.locator('.field', {hasText: name});
  const filtersMarble = name => filtersField('떨어뜨릴 구슬').getByRole('button', {name, exact: true});
  const filtersCanvas = page.locator('.ex-canvas');
  const filtersAt = async (x, y) => { const box = await filtersCanvas.boundingBox(); return [box.x + box.width * x / 640, box.y + box.height * y / 384]; };
  const filtersInk = () => page.locator('.mask-marks').evaluate(sheet => {
    const data = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data;
    let ink = 0;
    for (let index = 3; index < data.length; index += 4) if (data[index] > 0) ink++;
    return ink;
  });
  const filtersLogged = pattern => page.waitForFunction(source => [...document.querySelectorAll('.event-log tbody tr')]
    .some(row => new RegExp(source).test(row.textContent.replace(/^[\d.]+/, ''))), pattern.source, {timeout: 15000});
  await page.getByRole('tab', {name: /^이벤트/}).click();
  await filtersLogged(/^통에 담김빨강 구슬 → 빨강 통$/);
  // With the feed off, pressing the red gate makes it let blue through: a blue marble from the funnel lands in the red jar.
  // Marbles still on the shelf meet the new gate too, so the wrong-jar count is at least one.
  await filtersField('자동 공급').getByRole('switch').click();
  await filtersMarble('파랑').click();
  await page.mouse.click(...await filtersAt(178, 116));
  await filtersLogged(/^문 색 바꿈gate-1 · 파랑$/);
  await filtersCanvas.focus();
  await page.keyboard.press('Enter');
  await filtersLogged(/^통에 담김파랑 구슬 → 빨강 통$/);
  await statusShows(/다음 구슬 파랑 구슬.*다른 통 [1-9]/);
  // A ghost has category 0 and mask 0: dropped over a jar, it falls through the jar and the floor and leaves the room.
  await filtersMarble('유령').click();
  await page.mouse.click(...await filtersAt(186, 160));
  await filtersLogged(/^유령 빠져나감marble-\d+$/);
  await statusShows(/빠져나간 유령 1(?!\d)/);
  // "표시": the gate masks are the only marks drawn over the view.
  assert(await filtersInk() > 0, 'the gate masks are drawn');
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['문 마스크:true']);
  await page.getByRole('menuitemcheckbox', {name: '문 마스크'}).click();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => {
    const sheet = document.querySelector('.mask-marks'), data = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data;
    for (let index = 3; index < data.length; index += 4) if (data[index] > 0) return false;
    return true;
  });
  // The scene file holds the starting bits; the gates' masks are 15 without their own color.
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await page.waitForFunction(() => /gate-3/.test(document.querySelector('.dock-scene pre')?.textContent ?? ''));
  const filtersScene = await page.locator('.dock-scene pre').textContent();
  assertSceneFit(filtersScene);
  const filtersItems = Object.fromEntries(JSON.parse(filtersScene).sceneComposition.fragments.main.instances.map(item => [item.id, item.props.components.body]));
  assert.deepEqual(['gate-1', 'gate-2', 'gate-3', 'marble-1', 'shelf-1'].map(id => [filtersItems[id].collider.category, filtersItems[id].collider.mask]),
    [[16, 14], [16, 13], [16, 11], [1, 63], [32, undefined]]);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/다음 구슬 빨강 구슬.*빨강 통 0.*다른 통 0(?!\d).*빠져나간 유령 0(?!\d)/);
  assert.equal(await filtersMarble('섞어서').getAttribute('aria-pressed'), 'true');
  assert.equal(await filtersField('자동 공급').getByRole('switch').getAttribute('aria-checked'), 'true');
  await page.waitForFunction(() => {
    const sheet = document.querySelector('.mask-marks'), data = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data;
    for (let index = 3; index < data.length; index += 4) if (data[index] > 0) return true;
    return false;
  });
  await statusShows(/빨강 통 [1-9]/);

  await page.getByRole('button', {name: '다음 예제: 충돌 충격과 효과'}).click();
  await page.waitForURL(base + '?example=impacts');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving collision filters releases its context');
  // Impact effects in a loading-dock storeroom: wood, steel and glass crates are collision categories 1, 2 and 4, each
  // with its own sound and debris. Only hits at or above the minimum impulse play, and a pair stays quiet for the cooldown.
  assert.deepEqual((await page.getByRole('tab').allTextContents()).map(tab => tab.replace(/\d+$/, '')), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['상자 재질', '문턱 충격량', '쿨다운', '소리']);
  await statusShows(/효과 재생 0(?!\d).*상자 4(?!\d)/);
  await page.getByRole('tab', {name: /^이벤트/}).click();
  const impactsCanvas = page.locator('.ex-canvas');
  const impactsBox = async () => {
    let box = await impactsCanvas.boundingBox();
    for (let tries = 0; tries < 20; tries++) {
      await page.waitForTimeout(100);
      const next = await impactsCanvas.boundingBox();
      if (next.width === box.width && next.height === box.height) return next;
      box = next;
    }
    return box;
  };
  const impactsAt = async (x, y) => { const box = await impactsBox(); return [box.x + box.width * x / 640, box.y + box.height * y / 384]; };
  const impactsCount = async label => Number((await page.locator('.sb').textContent()).match(new RegExp(label + ' (\\d+)'))[1]);
  const impactsLogged = pattern => page.waitForFunction(source => [...document.querySelectorAll('.event-log tbody tr')]
    .some(row => new RegExp(source).test(row.textContent.replace(/^[0-9.]+/, ''))), pattern.source, {timeout: 10000});
  const impactsRows = pattern => page.locator('.event-log tbody tr').evaluateAll((rows, source) => rows
    .filter(row => new RegExp(source).test(row.textContent.replace(/^[0-9.]+/, ''))).length, pattern.source);
  const impactsMarked = () => page.locator('.impact-marks').evaluate(sheet => sheet.getContext('2d')
    .getImageData(0, 0, sheet.width, sheet.height).data.some((value, index) => index % 4 === 3 && value > 0));
  const impactsField = label => page.locator('.field', {hasText: label}).locator('input[type=number]');
  const impactsMaterial = name => page.locator('.field', {hasText: '상자 재질'}).getByRole('button', {name, exact: true});
  // Enter drops a steel crate from under the hoist; the first press also unlocks the audio and loads the three sounds.
  const impactsSounds = Promise.all(['thud', 'clang', 'clink'].map(name => page.waitForRequest(base + 'examples/impacts/' + name + '.wav')));
  await impactsCanvas.focus();
  await page.keyboard.press('Enter');
  await impactsLogged(/^쇠 효과metal-2 ↔ floor · \d+$/);
  assert(await impactsMarked(), 'a hit draws a ring with its impulse');
  await impactsSounds;
  await statusShows(/효과 재생 [1-9].*상자 5(?!\d)/);
  // The crate bounces back onto the same floor within the 0.4 s cooldown, so that second hit plays nothing.
  await statusShows(/쿨다운에 건너뜀 [1-9]/);
  // A wooden crate is a third as heavy: from the same height it stays under a 600 threshold and plays nothing.
  const impactsThreshold = impactsField('문턱 충격량');
  await impactsThreshold.fill('600'); await impactsThreshold.press('Enter');
  await impactsMaterial('나무').click();
  await page.waitForTimeout(1500);
  const impactsPlayed = await impactsCount('효과 재생'), impactsSoft = await impactsCount('약해서 건너뜀');
  await page.mouse.click(...await impactsAt(300, 40));
  await statusShows(/최근 최대 충격량 [1-9]\d*.*상자 6(?!\d)/);
  await page.waitForTimeout(1500);
  assert.equal(await impactsCount('효과 재생'), impactsPlayed);
  assert(await impactsCount('약해서 건너뜀') > impactsSoft, 'a soft landing counts as skipped');
  assert(await impactsCount('최근 최대 충격량') < 600);
  assert.equal(await impactsRows(/wood-3/), 0);
  // Thrown hard at the right wall, the same wood clears the threshold.
  await page.mouse.move(...await impactsAt(120, 80));
  await page.mouse.down();
  await page.mouse.move(...await impactsAt(420, 80), {steps: 6});
  await page.mouse.up();
  await impactsLogged(/^나무 효과wood-4 ↔ right-wall · ([6-9]\d\d|\d{4,})$/);
  // With no cooldown every bounce of a steel crate plays again, and nothing is skipped for the cooldown.
  await impactsThreshold.fill('240'); await impactsThreshold.press('Enter');
  const impactsCooldown = impactsField('쿨다운');
  await impactsCooldown.fill('0'); await impactsCooldown.press('Enter');
  await impactsMaterial('쇠').click();
  await page.waitForTimeout(1500);
  const impactsCooling = await impactsCount('쿨다운에 건너뜀');
  await page.mouse.click(...await impactsAt(440, 40));
  await page.waitForFunction(() => [...document.querySelectorAll('.event-log tbody tr')].filter(row => /metal-3 ↔ floor/.test(row.textContent)).length >= 2,
    undefined, {timeout: 10000});
  assert.equal(await impactsCount('쿨다운에 건너뜀'), impactsCooling);
  // The settings are scene variables; the crates' categories are in the scene file.
  await page.locator('.field', {hasText: '소리'}).getByRole('switch').click();
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await page.waitForFunction(() => /"default": false/.test(document.querySelector('.dock-scene pre')?.textContent ?? ''));
  const impactsScene = await page.locator('.dock-scene pre').textContent();
  assertSceneFit(impactsScene);
  const impactsDocument = JSON.parse(impactsScene);
  assert.deepEqual(impactsDocument.variables.map(item => `${item.name}=${item.default}`), ['impact.minImpulse=240', 'impact.cooldownSeconds=0', 'impact.sound=false']);
  const impactsItems = Object.fromEntries(impactsDocument.sceneComposition.fragments.main.instances.map(item => [item.id, item.props.components.body]));
  assert.deepEqual(['wood-1', 'metal-1', 'glass-1', 'floor', 'shelf'].map(id => impactsItems[id].collider.category), [1, 2, 4, 8, 8]);
  assert.equal(impactsItems['metal-1'].ccd, true);
  // "표시": with the hit marks off, a new hit draws nothing over the view.
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['충격 표시:true']);
  await page.getByRole('menuitemcheckbox', {name: '충격 표시'}).click();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1500);
  await impactsCanvas.focus();
  await page.keyboard.press('Enter');
  await statusShows(/상자 9(?!\d)/);
  await page.waitForTimeout(600);
  assert.equal(await impactsMarked(), false);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/효과 재생 0\s*약해서 건너뜀 0\s*쿨다운에 건너뜀 0(?!\d).*상자 4(?!\d)/);
  assert.deepEqual([await impactsThreshold.inputValue(), await impactsCooldown.inputValue()], ['240', '0.40']);
  assert.equal(await impactsMaterial('쇠').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.field', {hasText: '소리'}).getByRole('switch').getAttribute('aria-checked'), 'true');

  // Physics queries in a museum vault: a drone follows the pointer and queries from there. Exhibits are category 2,
  // columns, crates and walls 1, and the alarm pad under the idol is a category 4 sensor.
  await page.getByRole('button', {name: '다음 예제: 광선과 영역 찾기'}).click();
  await page.waitForURL(base + '?example=physics-queries');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.equal(await liveContexts(page), 1, 'leaving impact effects releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['검색 모양', '검색 크기', '방향', '찾을 대상', '센서 포함', '첫 물체만']);
  const queryField = label => page.locator('.field', {hasText: label});
  const pickQuery = (label, name) => queryField(label).getByRole('button', {name, exact: true}).click();
  // The ray from (110, 192) passes both middle columns: 260 - 24 - 110 = 126 to the first.
  await statusShows(/찾은 물체 2.*첫 물체 기둥.*첫 거리 126\.0.*시작 위치 110, 192/);
  const firstOnly = queryField('첫 물체만').getByRole('switch');
  await firstOnly.click();
  await statusShows(/찾은 물체 1.*첫 거리 126\.0/);
  await firstOnly.click();
  await statusShows(/찾은 물체 2/);
  const queryCanvas = await page.locator('.ex-canvas').boundingBox();
  const pointAt = (x, y) => page.mouse.move(queryCanvas.x + queryCanvas.width * x / 640, queryCanvas.y + queryCanvas.height * y / 384);
  // A circle beside the idol finds the middle crate and the idol; the alarm pad only once sensors count.
  await pointAt(400, 290);
  await pickQuery('검색 모양', '원');
  await statusShows(/찾은 물체 2.*첫 거리 —.*시작 위치 400, 290/);
  await queryField('센서 포함').getByRole('switch').click();
  await statusShows(/찾은 물체 3.*첫 물체 경보 발판/);
  await pickQuery('찾을 대상', '전시품');
  await statusShows(/찾은 물체 1.*첫 물체 우상/);
  await pickQuery('찾을 대상', '장애물');
  await statusShows(/찾은 물체 1.*첫 물체 상자/);
  await pickQuery('찾을 대상', '전부');
  // Nearest returns the closest point on each collider in reach, closest first.
  await pickQuery('검색 모양', '가장 가까운 점');
  await pointAt(330, 200);
  await statusShows(/찾은 물체 2.*첫 물체 기둥.*첫 거리 46\.5/);
  // A sweeping circle of radius 24 first touches the column after about 260 - 24 - 24 - 110 = 102.
  await pickQuery('검색 모양', '이동 원');
  const querySize = queryField('검색 크기').locator('input[type=number]');
  await querySize.fill('24'); await querySize.press('Enter');
  await pointAt(110, 192);
  await statusShows(/찾은 물체 2.*첫 거리 102\.\d.*시작 위치 110, 192/);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const queryScene = page.locator('.dock-scene pre');
  assertSceneFit(await queryScene.textContent());
  assert.deepEqual(JSON.parse(await queryScene.textContent()).variables.map(variable => variable.default), [3, 24, 0]);
  // The dashed silhouette is centered at the first sweep distance, before the collider surface.
  const impactOutline = await page.locator('.ex-overlay canvas').evaluate(canvas => {
    const x = Math.round((110 + 102) * canvas.width / 640), y = Math.round((192 - 24) * canvas.height / 384);
    const rgba = canvas.getContext('2d').getImageData(x - 5, y - 3, 11, 7).data;
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i] > 230 && rgba[i + 1] > 180 && rgba[i + 2] < 190 && rgba[i + 3] > 80) return true;
    }
    return false;
  });
  assert(impactOutline, 'the first hit draws the moving circle at its contact pose');
  // The direction is a scene variable as well; pointing back right finds the column again.
  const queryAngle = queryField('방향').locator('input[type=number]');
  await queryAngle.fill('90'); await queryAngle.press('Enter');
  await page.waitForFunction(() => /"name": "query.angle",[^}]*"default": 90/.test(document.querySelector('.dock-scene pre')?.textContent ?? ''));
  await queryAngle.fill('0'); await queryAngle.press('Enter');
  await statusShows(/찾은 물체 2.*첫 거리 102\.\d/);
  const queryWithMarks = await page.locator('.stage').screenshot();
  await page.getByRole('button', {name: '표시'}).click();
  const queryOverlay = page.getByRole('menuitemcheckbox', {name: '검색 표시'});
  assert.equal(await queryOverlay.getAttribute('aria-checked'), 'true');
  await queryOverlay.click();
  // The overlay visibility is independent of the native query.
  await page.waitForFunction(() => {
    const canvas = document.querySelector('.ex-overlay canvas');
    return canvas && !canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some(value => value !== 0);
  });
  assert.notDeepEqual(await page.locator('.stage').screenshot(), queryWithMarks);
  await statusShows(/찾은 물체 2.*첫 거리 102\.\d/);
  await queryOverlay.click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/찾은 물체 2.*첫 거리 126\.0.*시작 위치 110, 192/);
  assert.equal(await querySize.inputValue(), '72');
  assert.equal(await queryField('센서 포함').getByRole('switch').getAttribute('aria-checked'), 'false');

  await page.getByRole('button', {name: '다음 예제: 고속 충돌'}).click();
  await page.waitForURL(base + '?example=fast-collisions');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving physics queries releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['연속 충돌', '발사 속도', '비교']);
  await statusShows(/비교 대기.*통과한 공 0.*막힌 공 0.*한 스텝 이동 40\.0/);
  // Panes 4, 16 and 40 thick. A launch puts the panes halfway between two step positions, so a ball skips its pane
  // exactly when one step is longer than the pane plus the ball's diameter (16, 28, 52). At 2400 a ball moves 40 per
  // step: it skips the panes 4 and 16 thick, and the 40 one catches the step before its center and pushes it back.
  const ccdLaunch = page.getByRole('button', {name: '발사', exact: true});
  await ccdLaunch.click();
  await statusShows(/비교 완료.*통과한 공 2.*막힌 공 1/);
  const ccdSpeed = page.locator('.field', {hasText: '발사 속도'}).locator('input[type=number]');
  // Faster shots skip thicker panes: at 1500 (25 per step) only the thin pane, at 3000 (50) still not the thickest.
  for (const [speed, passed] of [['1500', 1], ['3000', 2], ['3300', 3]]) {
    await ccdSpeed.fill(speed); await ccdSpeed.press('Enter');
    await statusShows(new RegExp(`비교 대기.*한 스텝 이동 ${(+speed / 60).toFixed(1).replace('.', '\\.')}`));
    await ccdLaunch.click();
    await statusShows(new RegExp(`비교 완료.*통과한 공 ${passed}.*막힌 공 ${3 - passed}`));
  }
  await ccdSpeed.fill('6000'); await ccdSpeed.press('Enter');
  await statusShows(/비교 대기.*한 스텝 이동 100\.0/);
  await ccdLaunch.click();
  await statusShows(/비교 완료.*통과한 공 3.*막힌 공 0/);
  const ccdToggle = page.getByRole('switch', {name: '연속 충돌'});
  await ccdToggle.click();
  await ccdLaunch.click();
  await statusShows(/비교 완료.*통과한 공 0.*막힌 공 3/);
  await page.getByRole('tab', {name: '이벤트'}).click();
  const ccdEvents = await page.locator('.event-log tbody tr').evaluateAll(rows => rows.map(row => row.textContent.replace(/^[\d.]+/, '')));
  assert.deepEqual(ccdEvents.slice(0, 4).sort(), ['막힘레인 1 · 4', '막힘레인 2 · 16', '막힘레인 3 · 40', '발사6000 · 연속 충돌 켬']);
  assert.ok(ccdEvents.includes('통과레인 1 · 4') && ccdEvents.includes('통과레인 2 · 16') && ccdEvents.includes('발사2400 · 연속 충돌 끔'), ccdEvents.join(' | '));
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const ccdScene = JSON.parse(await page.locator('.dock-scene pre').textContent());
  assert.deepEqual(ccdScene.display.fit, {width: 640, height: 384});
  assert.equal(ccdScene.variables[0].default, 6000);
  assert.equal(ccdScene.physics.continuous, true);
  assert.equal(ccdScene.sceneComposition.fragments.main.instances.find(item => item.id === 'ball-1').props.components.body.ccd, true);
  assert.deepEqual(ccdScene.sceneComposition.fragments.main.instances.filter(item => item.id.startsWith('pane-'))
    .map(item => item.props.components.body.collider.shape.halfExtents), [[2, 32, 40], [8, 32, 40], [20, 32, 40]]);
  // At 6000 a step is 100: the balls start 50 + 100k before the panes' x 336 (and a 0.25 nudge), at or behind the muzzle (84).
  assert.equal(ccdScene.sceneComposition.fragments.main.instances.find(item => item.id === 'ball-1').x, -13.75);
  // At 300 a step moves 5, so every pane catches the overlap before the ball's center reaches its own.
  await ccdToggle.click();
  await ccdSpeed.fill('300'); await ccdSpeed.press('Enter');
  await statusShows(/비교 대기.*통과한 공 0.*막힌 공 0.*한 스텝 이동 5\.0/);
  await ccdLaunch.click();
  await statusShows(/비교 완료.*통과한 공 0.*막힌 공 3/);
  assert.equal(JSON.parse(await page.locator('.dock-scene pre').textContent()).physics.continuous, false);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/비교 대기.*통과한 공 0.*막힌 공 0.*한 스텝 이동 40\.0/);
  assert.equal(await ccdSpeed.inputValue(), '2400');
  assert.equal(await ccdToggle.getAttribute('aria-checked'), 'false');

  await page.getByRole('button', {name: '다음 예제: 물리 틱과 보간'}).click();
  await page.waitForURL(base + '?example=physics-ticks');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving high-speed collision releases its context');
  // Physics ticks on an air hockey table: three pucks glide at 480 px/s while the physics runs at 10, 30 or 60 Hz. The
  // status bar reads where the frame's render commands drew the pucks: without interpolation a 10 Hz puck holds still
  // for several frames and then jumps one tick's distance; with it the puck moves every frame but is drawn behind.
  assert.deepEqual((await page.getByRole('tab').allTextContents()).map(tab => tab.replace(/\d+$/, '')), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['물리 틱', '표시 보간', '퍽 속도']);
  await statusShows(/물리 틱 60 Hz.*초당 틱 (5[5-9]|6[0-5])(?!\d).*그림 지연 0 px/);
  const ticksRate = name => page.locator('.field', {hasText: '물리 틱'}).getByRole('button', {name, exact: true});
  const ticksInterpolate = page.locator('.field', {hasText: '표시 보간'}).getByRole('switch');
  const ticksCanvas = page.locator('.ex-canvas');
  const ticksAt = async (x, y) => { const box = await ticksCanvas.boundingBox(); return [box.x + box.width * x / 640, box.y + box.height * y / 384]; };
  const ticksInk = () => page.locator('.tick-marks').evaluate(sheet => {
    const data = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data;
    let ink = 0;
    for (let index = 3; index < data.length; index += 4) if (data[index] > 0) ink++;
    return ink;
  });
  const ticksLogged = pattern => page.waitForFunction(source => [...document.querySelectorAll('.event-log tbody tr')]
    .some(row => new RegExp(source).test(row.textContent.replace(/^[\d.]+/, ''))), pattern.source, {timeout: 15000});
  await page.getByRole('tab', {name: /^이벤트/}).click();
  // 10 Hz without interpolation: most frames draw the same spot, and a jump is one tick (48 px) or more.
  await ticksRate('10 Hz').click();
  await ticksLogged(/^물리 틱 바꿈60 Hz → 10 Hz$/);
  await statusShows(/물리 틱 10 Hz.*초당 틱 (9|1[01])(?!\d).*멈춘 프레임 [6-9]\d%.*가장 큰 건너뜀 (4[4-9]|[5-9]\d) px.*그림 지연 0 px/);
  // With interpolation the pucks move in almost every frame, by far less than a tick, and are drawn behind the tick.
  await ticksInterpolate.click();
  await ticksLogged(/^표시 보간켬$/);
  await statusShows(/물리 틱 10 Hz.*멈춘 프레임 [0-9]%.*가장 큰 건너뜀 ([0-9]|[1-3]\d) px.*그림 지연 ([5-9]|[1-3]\d) px/);
  // The new rate is the scene's step; the pucks carried on from where they were.
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await page.waitForFunction(() => /puck-3/.test(document.querySelector('.dock-scene pre')?.textContent ?? ''));
  const ticksScene = await page.locator('.dock-scene pre').textContent();
  assertSceneFit(ticksScene);
  assert.equal(JSON.parse(ticksScene).physics.stepSeconds, 0.1);
  // Pressing the table sends the nearest puck toward the press.
  await page.getByRole('tab', {name: /^이벤트/}).click();
  await page.mouse.click(...await ticksAt(320, 192));
  await ticksLogged(/^퍽 침puck-[123]$/);
  // "표시": without the tick positions only the tick board's lamp is drawn over the view.
  const ticksMarks = await ticksInk();
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['틱 자리:true']);
  await page.getByRole('menuitemcheckbox', {name: '틱 자리'}).click();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  assert(await ticksInk() * 3 < ticksMarks, 'the lamp alone is a small part of the marks');
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/물리 틱 60 Hz.*초당 틱 (5[5-9]|6[0-5])(?!\d).*그림 지연 0 px/);
  assert.equal(await ticksRate('60 Hz').getAttribute('aria-pressed'), 'true');
  assert.equal(await ticksInterpolate.getAttribute('aria-checked'), 'false');
  await page.waitForFunction(marks => {
    const sheet = document.querySelector('.tick-marks'), data = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data;
    let ink = 0;
    for (let index = 3; index < data.length; index += 4) if (data[index] > 0) ink++;
    return ink * 3 > marks;
  }, ticksMarks);

  await page.getByRole('button', {name: '다음 예제: 관절'}).click();
  await page.waitForURL(base + '?example=joints');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving physics ticks releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['진자 관절', '모터 속도', '짐 무게', '줄 끊어짐']);
  // A workshop of nine joints: the motor turns the big gear and the gear joint turns the small one the other way,
  // 1.6 times as fast; the elevator hangs level with its counterweight over the pulley.
  await statusShows(/진자 관절 회전.*살아 있는 관절 9.*진자 거리 130\.0.*톱니 속도 1\.00 \/ -1\.60.*승강기 높이 -?[01](?!\d)/);
  const jointsCanvas = await page.locator('.ex-canvas').boundingBox();
  const jointsAt = (x, y) => [jointsCanvas.x + jointsCanvas.width * x / 640, jointsCanvas.y + jointsCanvas.height * y / 384];
  const dragJoint = async (from, to, pattern) => {
    await page.mouse.move(...jointsAt(...from));
    await page.mouse.down();
    try {
      await page.mouse.move(...jointsAt(...to), {steps: 6});
      await statusShows(pattern);
    } finally {
      await page.mouse.up();
    }
  };
  const pendulum = async name => {
    await page.locator('.field', {hasText: '진자 관절'}).getByRole('button', {name, exact: true}).click();
    await statusShows(new RegExp('진자 관절 ' + name + '.*살아 있는 관절 9'));
  };
  // Pulling the weight toward its bolt: a rope goes slack, a distance joint keeps its length, a spring stretches.
  await pendulum('로프');
  await dragJoint([88, 210], [88, 110], /진자 관절 로프.*진자 거리 (?:[4-9]\d|1[01]\d)\./);
  await pendulum('거리');
  await dragJoint([88, 210], [88, 110], /진자 관절 거리.*진자 거리 1(?:29\.[5-9]|30\.[0-4])/);
  await pendulum('스프링');
  await dragJoint([88, 215], [88, 330], /진자 관절 스프링.*진자 거리 (?:1[89]\d|2\d\d)\./);
  const setJointValue = async (label, value) => {
    const field = page.locator('.field', {hasText: label}).locator('input[type=number]');
    await field.fill(String(value));
    await field.press('Enter');
  };
  // The motor speed goes into the same joint, so the gears change speed without the scene being rebuilt.
  await setJointValue('모터 속도', -2);
  await statusShows(/진자 관절 스프링.*톱니 속도 -2\.00 \/ 3\.20/);
  // A heavier cab sinks to its rail's lower limit and a lighter one rises to the upper limit.
  await setJointValue('짐 무게', 2);
  await statusShows(/승강기 높이 -6[0-4](?!\d)/);
  await setJointValue('짐 무게', 0.5);
  await statusShows(/승강기 높이 (?:7[5-9]|80)(?!\d)/);
  // With snapping on, the sign hangs as before; a hard yank breaks both ropes and the Events tab records them.
  await page.locator('.field', {hasText: '줄 끊어짐'}).getByRole('switch').click();
  await page.waitForTimeout(500);
  await statusShows(/살아 있는 관절 9/);
  await dragJoint([212, 124], [212, 330], /살아 있는 관절 7/);
  await page.getByRole('tab', {name: '이벤트'}).click();
  const snapped = await page.locator('.event-log tbody tr').evaluateAll(rows => rows.map(row => row.textContent.replace(/^[\d.]+/, '')));
  assert.ok(snapped.some(row => /^줄 끊어짐sign-rope-left · \d+$/.test(row)) && snapped.some(row => /^줄 끊어짐sign-rope-right · \d+$/.test(row)), snapped.join(' | '));
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const jointsScene = JSON.parse(await page.locator('.dock-scene pre').textContent());
  assert.deepEqual(jointsScene.display.fit, {width: 640, height: 384});
  assert.equal(jointsScene.physics.joints.pendulum.kind.type, 'spring');
  assert.equal(jointsScene.physics.joints['sign-rope-left'].breakForce, 30000);
  assert.equal(jointsScene.physics.joints['gear-motor'].kind.motor.targetVelocity, -2);
  assert.deepEqual(Object.values(jointsScene.physics.joints).map(joint => joint.kind.type),
    ['spring', 'rope', 'rope', 'revolute', 'revolute', 'gear', 'revolute', 'prismatic', 'pulley']);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/진자 관절 회전.*살아 있는 관절 9.*진자 거리 130\.0.*톱니 속도 1\.00 \/ -1\.60.*승강기 높이 -?[01](?!\d)/);

  await page.getByRole('button', {name: '다음 예제: 흔들다리와 사슬'}).click();
  await page.waitForURL(base + '?example=rope-bridge');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving joints releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['떨어뜨릴 것', '끊어짐', '끊어지는 힘', '밧줄 여유']);
  // 17 deck joints, 9 chain joints and 5 puppet joints. At rest the deck's end joints or the chain's top joint carry the most.
  const bridgeRest = /끊어지는 힘 60000.*관절 31 \/ 31.*최대 하중 (?:[5-9]\d{3}|1[0-2]\d{3}) · (?:deck-0|deck-16|chain-0).*끊어진 관절 0.*다리 위 짐 0/;
  await statusShows(bridgeRest);
  const bridgeCanvas = await page.locator('.ex-canvas').boundingBox();
  const bridgeAt = (x, y) => [bridgeCanvas.x + bridgeCanvas.width * x / 640, bridgeCanvas.y + bridgeCanvas.height * y / 384];
  const bridgeField = async (label, value) => {
    const field = page.locator('.field', {hasText: label}).locator('input[type=number]');
    await field.fill(String(value)); await field.press('Enter');
  };
  const bridgeRows = () => page.locator('.event-log tbody tr').evaluateAll(rows => rows.map(row => row.textContent.replace(/^[\d.]+/, '')));
  // A crate set down in the middle stays on the deck, and the pull at the ends rises.
  await page.mouse.click(...bridgeAt(320, 200));
  await statusShows(/관절 31 \/ 31.*최대 하중 1\d{4} · deck-(?:0|16).*끊어진 관절 0.*다리 위 짐 1/);
  // The lowest limit goes into the same joints without a jolt; an iron crate dropped from high snaps the deck.
  await bridgeField('끊어지는 힘', 30000);
  await page.waitForTimeout(500);
  await statusShows(/끊어지는 힘 30000.*관절 31 \/ 31.*끊어진 관절 0.*다리 위 짐 1/);
  await page.locator('.field', {hasText: '떨어뜨릴 것'}).getByRole('button', {name: '쇠 상자', exact: true}).click();
  await page.mouse.click(...bridgeAt(320, 40));
  await statusShows(/끊어지는 힘 30000.*관절 (?:[12]\d|30) \/ 31.*끊어진 관절 [1-9]/);
  await page.getByRole('tab', {name: '이벤트'}).click();
  await page.waitForFunction(() => [...document.querySelectorAll('.event-log tbody tr')].some(row => /관절 끊어짐deck-/.test(row.textContent)));
  const bridgeEvents = await bridgeRows();
  assert.ok(bridgeEvents.some(row => /^떨어뜨림crate-1 · 320, (?:199|200|201)$/.test(row)), bridgeEvents.join(' | '));
  assert.ok(bridgeEvents.some(row => /^떨어뜨림iron-1 · 320, (?:39|40|41)$/.test(row)), bridgeEvents.join(' | '));
  const bridgeSnaps = bridgeEvents.map(row => /^관절 끊어짐(deck-\d+) · (\d+)$/.exec(row)).filter(Boolean);
  assert.ok(bridgeSnaps.length > 0 && bridgeSnaps.every(([, , force]) => Number(force) >= 30000), bridgeEvents.join(' | '));
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const bridgeScene = JSON.parse(await page.locator('.dock-scene pre').textContent());
  assertSceneFit(JSON.stringify(bridgeScene));
  const bridgeJoints = bridgeScene.physics.joints;
  assert.equal(Object.keys(bridgeJoints).length, 31);
  assert.equal(Object.keys(bridgeJoints).filter(name => name.startsWith('deck-')).length, 17);
  assert.deepEqual(bridgeJoints['deck-8'].linearSpring, {stiffness: 20000, damping: 300});
  assert.equal(bridgeJoints['deck-8'].breakForce, 30000);
  assert.equal(bridgeJoints['chain-0'].breakForce, 30000);
  assert.deepEqual(bridgeJoints.neck.kind, {type: 'revolute', limits: [-0.5, 0.5]});
  assert.equal(bridgeJoints.neck.breakForce, undefined);
  assert.equal(bridgeScene.sceneComposition.fragments.main.instances.filter(item => item.prefab === 'plank').length, 16);
  // Snapping off takes the limit out of the joints; the joints that already broke stay broken.
  const bridgeSnapping = page.locator('.field', {hasText: '끊어짐'}).getByRole('switch');
  await bridgeSnapping.click();
  await statusShows(/끊어지는 힘 끔.*끊어진 관절 [1-9]/);
  assert.equal(JSON.parse(await page.locator('.dock-scene pre').textContent()).physics.joints['deck-8'].breakForce, undefined);
  await bridgeSnapping.click();
  await statusShows(/끊어지는 힘 30000.*끊어진 관절 [1-9]/);
  // Tighter rope rebuilds the bridge whole and the same deck pulls harder on its ends. Settling after the apply
  // overshoots the resting force, yet stays under the lowest limit even on the tightest bridge.
  const bridgeBefore = await picture();
  await bridgeField('밧줄 여유', 2);
  await page.waitForTimeout(1500);
  await statusShows(/끊어지는 힘 30000.*관절 31 \/ 31.*최대 하중 (?:9\d{3}|1\d{4}) · deck-(?:0|16).*끊어진 관절 0/);
  assert.ok(!(await picture()).equals(bridgeBefore), 'a tighter rope changes the bridge');
  const bridgeTight = JSON.parse(await page.locator('.dock-scene pre').textContent()).physics.joints['deck-8'];
  assert.ok(Math.abs(bridgeTight.localFrameB.position[0] + 13.77) < 0.01 && bridgeTight.breakForce === 30000, JSON.stringify(bridgeTight));
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(bridgeRest);
  assert.equal(await page.locator('.field', {hasText: '끊어지는 힘'}).locator('input[type=number]').inputValue(), '60000');
  assert.equal(await page.locator('.field', {hasText: '밧줄 여유'}).locator('input[type=number]').inputValue(), '8');
  assert.equal(await page.getByRole('button', {name: '나무 상자', exact: true}).getAttribute('aria-pressed'), 'true');

  await page.getByRole('button', {name: '다음 예제: 차량'}).click();
  await page.waitForURL(base + '?example=vehicle');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving the rope bridge releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['모터 힘', '최고 속도(km/h)', '스프링 강도', '짐']);
  // At the start line both wheels touch the road, and the springs are squeezed by the body and the wooden crate.
  const vehicleRest = /속도 0 km\/h.*거리 0 m.*바퀴 접지 뒤 닿음 · 앞 닿음.*서스펜션 압축 뒤 \d+% · 앞 \d+%.*짐 실음/;
  await statusShows(vehicleRest);
  const vehicleSqueeze = async () => {
    const [, rear, front] = (await page.locator('.sb').textContent()).match(/서스펜션 압축 뒤 (\d+)% · 앞 (\d+)%/);
    return {rear: Number(rear), front: Number(front)};
  };
  const vehicleField = async (label, value) => {
    const field = page.locator('.field', {hasText: label}).locator('input[type=number]');
    await field.fill(String(value)); await field.press('Enter');
  };
  const vehicleSceneFile = async () => {
    await page.getByRole('tab', {name: '씬 파일'}).click();
    return JSON.parse(await page.locator('.dock-scene pre').textContent());
  };
  await page.waitForTimeout(800);
  const vehicleWood = await vehicleSqueeze();
  assert.ok(vehicleWood.rear >= 10 && vehicleWood.rear <= 45 && vehicleWood.front >= 10 && vehicleWood.front <= 45, JSON.stringify(vehicleWood));
  // The iron crate goes into the bed in place and the rear spring sinks further under it.
  await page.locator('.field', {hasText: '짐'}).getByRole('button', {name: '쇠 상자', exact: true}).click();
  await statusShows(/짐 실음/);
  await page.waitForTimeout(1000);
  const vehicleIron = await vehicleSqueeze();
  assert.ok(vehicleIron.rear >= vehicleWood.rear + 15, JSON.stringify({vehicleWood, vehicleIron}));
  // Softest springs bottom out on both axles; the stiffest hold the body up. Both change the live joints in place.
  await vehicleField('스프링 강도', 500);
  await statusShows(/거리 0 m.*서스펜션 압축 뒤 100% · 앞 100%/);
  const vehicleSoft = (await vehicleSceneFile()).physics.joints;
  assert.equal(vehicleSoft['spring-rear'].kind.type, 'prismatic');
  assert.deepEqual(vehicleSoft['spring-rear'].kind.limits, [-10, 6]);
  assert.deepEqual(vehicleSoft['spring-front'].kind.motor, {targetPosition: 0, targetVelocity: 0, stiffness: 500, damping: 49.5, maxForce: 100000});
  await vehicleField('스프링 강도', 4000);
  await page.waitForTimeout(1000);
  const vehicleStiff = await vehicleSqueeze();
  assert.ok(vehicleStiff.rear < vehicleIron.rear && vehicleStiff.rear < 50, JSON.stringify({vehicleIron, vehicleStiff}));
  // Holding → drives the wheel motors; the camera follows the truck down the road. R goes back to the start line.
  const vehicleStill = await picture();
  await page.locator('.ex-canvas').focus();
  await page.keyboard.down('ArrowRight');
  await statusShows(/속도 (?:[2-9]\d) km\/h.*거리 (?:[5-9]|[1-9]\d) m/);
  await page.keyboard.up('ArrowRight');
  assert.ok(!(await picture()).equals(vehicleStill), 'driving moves the view');
  await page.keyboard.press('KeyR');
  await statusShows(/속도 [0-3] km\/h.*거리 0 m.*짐 실음/);
  await page.getByRole('tab', {name: '이벤트'}).click();
  assert.ok((await page.locator('.event-log tbody tr').allTextContents()).some(row => row.endsWith('짐 실음crate-iron')));
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(vehicleRest);
  assert.equal(await page.locator('.field', {hasText: '모터 힘'}).locator('input[type=number]').inputValue(), '35000');
  assert.equal(await page.locator('.field', {hasText: '최고 속도'}).locator('input[type=number]').inputValue(), '40');
  assert.equal(await page.locator('.field', {hasText: '스프링 강도'}).locator('input[type=number]').inputValue(), '1500');
  assert.equal(await page.getByRole('button', {name: '나무 상자', exact: true}).getAttribute('aria-pressed'), 'true');
  // The wheels turn on revolute joints with speed motors that coast at a tenth of the power; the road is 160 convex
  // pieces in three fixed bodies, with a wall at each end.
  const vehicleScene = await vehicleSceneFile();
  assert.deepEqual(vehicleScene.physics.joints['drive-rear'].kind, {type: 'revolute', motor: {targetPosition: 0, targetVelocity: 0, stiffness: 0, damping: 200000, maxForce: 3500}});
  assert.equal(vehicleScene.physics.joints['spring-rear'].kind.motor.stiffness, 1500);
  const vehicleGround = vehicleScene.sceneComposition.fragments.main.instances.filter(item => item.id.startsWith('ground-'));
  assert.deepEqual(vehicleGround.map(item => item.props.components.body.collider.shape.parts.length), [61, 60, 41]);

  await page.getByRole('button', {name: '다음 예제: 바람과 부력'}).click();
  await page.waitForURL(base + '?example=buoyancy');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving the vehicle releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['물 밀도', '바람', '바람 세기', '고른 물체']);
  // The page adds buoyancy, drag and wind as forces every frame. In fresh water the barrel (0.3), crate (0.6), log
  // (0.8) and ice (0.92) float with their density's share under water; the stone ball (2.5) sinks. At rest the
  // buoyancy adds up to the four floaters' weights plus the water the stone pushes aside, 32896, give or take the
  // small bobbing that the frame-late forces leave.
  await statusShows(/뜬 것 4.*잠긴 것 1.*물 밖 0.*부력 합 3(?:2[4-9]|3[0-3])\d\d.*상자 잠김 60%.*바람 끔/);
  const buoyancySet = async (label, value) => {
    const field = page.locator('.field', {hasText: label}).locator('input[type=number]');
    await field.fill(String(value));
    await field.press('Enter');
  };
  // Water at 0.5 keeps only the barrel up; at 3 even the stone floats, and the crate shows 0.6 / 3 under water.
  await buoyancySet('물 밀도', 0.5);
  await statusShows(/뜬 것 1.*잠긴 것 4.*물 밖 0/);
  await buoyancySet('물 밀도', 3);
  await statusShows(/뜬 것 5.*잠긴 것 0.*물 밖 0.*상자 잠김 20%/);
  await page.getByRole('button', {name: '돌공', exact: true}).click();
  await statusShows(/돌공 잠김 8[2-4]%/);
  // The left fan blows across the basin: its blades turn, streaks show its zone, and the floaters drift right.
  const buoyancyCalm = await picture();
  await page.getByRole('button', {name: '왼쪽 →', exact: true}).click();
  await statusShows(/바람 → 160/);
  assert.notDeepEqual(await picture(), buoyancyCalm, 'the left fan changes the picture');
  await buoyancySet('바람 세기', 320);
  await statusShows(/바람 → 320/);
  // A tap drops the picked thing above that spot, and Space drops it in the middle; it floats again.
  await page.getByRole('tab', {name: '이벤트'}).click();
  const buoyancyCanvas = await page.locator('.ex-canvas').boundingBox();
  await page.mouse.click(buoyancyCanvas.x + buoyancyCanvas.width * 192 / 640, buoyancyCanvas.y + buoyancyCanvas.height * 60 / 384);
  await logged('떨어뜨림stone · x 192');
  await page.locator('.ex-canvas').focus();
  await page.keyboard.press(' ');
  await logged('떨어뜨림stone · x 320');
  await statusShows(/뜬 것 5.*돌공 잠김 8[2-4]%/);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const buoyancyScene = JSON.parse(await page.locator('.dock-scene pre').textContent());
  assertSceneFit(JSON.stringify(buoyancyScene));
  assert.deepEqual(Object.fromEntries(buoyancyScene.variables.map(item => [item.name, item.default])),
    {'water.density': 0.003, 'water.surface': 208, 'wind.fan': 1, 'wind.speed': 320});
  assert.deepEqual(buoyancyScene.sceneComposition.fragments.main.instances.filter(item => item.props.components.body?.kind === 'dynamic')
    .map(item => [item.id, item.props.components.body.collider.density]), [['barrel', 0.0003], ['crate', 0.0006], ['log', 0.0008], ['ice', 0.00092], ['stone', 0.0025]]);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/뜬 것 4.*잠긴 것 1.*물 밖 0.*상자 잠김 60%.*바람 끔/);
  assert.equal(await page.locator('.field', {hasText: '물 밀도'}).locator('input[type=number]').inputValue(), '1.0');
  assert.equal(await page.getByRole('button', {name: '상자', exact: true}).getAttribute('aria-pressed'), 'true');
  // Holding the crate down at the bottom puts it all under water; let go and it comes back up to 60%.
  await page.mouse.move(buoyancyCanvas.x + buoyancyCanvas.width * 232 / 640, buoyancyCanvas.y + buoyancyCanvas.height * 212 / 384);
  await page.mouse.down();
  try {
    await page.mouse.move(buoyancyCanvas.x + buoyancyCanvas.width * 232 / 640, buoyancyCanvas.y + buoyancyCanvas.height * 320 / 384, {steps: 6});
    await statusShows(/상자 잠김 100%/);
  } finally {
    await page.mouse.up();
  }
  await statusShows(/뜬 것 4.*잠긴 것 1.*상자 잠김 60%/);

  await page.getByRole('button', {name: '다음 예제: 무게중심'}).click();
  await page.waitForURL(base + '?example=center-of-mass');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving wind and buoyancy releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['고른 물체', '중심 높이', '중심 좌우', '질량', '동작']);
  // The toy's and the cart's colliders have density 0, so the mass, inertia and center that the page sets are the
  // whole mass. The toy's center starts 10 above its base: 16 below the belly's center, with +y down.
  await statusShows(/물체 오뚝이.*무게중심 \(0, 16\).*기울기 -?[0-2]°.*상태 서 있음.*질량 2\.0/);
  const centerOfMassSet = async (label, value) => {
    const field = page.locator('.field', {hasText: label}).locator('input[type=number]');
    await field.fill(String(value));
    await field.press('Enter');
  };
  const centerOfMassCount = (line, times) => page.waitForFunction(([text, count]) => [...document.querySelectorAll('.event-log tbody tr')]
    .filter(row => row.textContent.replace(/^[\d.]+/, '') === text).length === count, [line, times], {timeout: 15000});
  await page.getByRole('tab', {name: '이벤트'}).click();
  const centerOfMassCanvas = await page.locator('.ex-canvas').boundingBox();
  const centerOfMassAt = (x, y) => [centerOfMassCanvas.x + centerOfMassCanvas.width * x / 640, centerOfMassCanvas.y + centerOfMassCanvas.height * y / 384];
  // Dragging the toy's head down to the floor lays it over; let go and it stands back up.
  await page.mouse.move(...centerOfMassAt(104, 274));
  await page.mouse.down();
  try {
    await page.mouse.move(...centerOfMassAt(190, 330), {steps: 6});
    await statusShows(/상태 넘어짐/);
  } finally {
    await page.mouse.up();
  }
  await centerOfMassCount('넘어짐toy', 1);
  await centerOfMassCount('일어섬toy', 1);
  await page.waitForTimeout(2500);
  await statusShows(/기울기 -?[0-2]°.*상태 서 있음/);
  // Space pushes the settled toy's top: it rocks and settles without tipping.
  await page.locator('.ex-canvas').focus();
  await page.keyboard.press(' ');
  await centerOfMassCount('밀기toy', 1);
  await page.waitForTimeout(1500);
  await statusShows(/기울기 -?[0-4]°.*상태 서 있음/);
  await centerOfMassCount('넘어짐toy', 1);
  // Above the belly's center the toy cannot stand: the push lays it down, and lowering the center again stands it up.
  await centerOfMassSet('중심 높이', 40);
  await statusShows(/무게중심 \(0, -14\)/);
  await page.getByRole('button', {name: '밀기', exact: true}).click();
  await centerOfMassCount('넘어짐toy', 2);
  await statusShows(/상태 넘어짐/);
  await centerOfMassSet('중심 높이', 10);
  await centerOfMassCount('일어섬toy', 2);
  await statusShows(/무게중심 \(0, 16\).*상태 서 있음/);
  // The cart on the ramp stands with its center 14 downhill and tips at 18, where its plumb line leaves the low wheel.
  await page.getByRole('button', {name: '수레', exact: true}).click();
  await statusShows(/물체 수레.*무게중심 \(0, 8\).*기울기 -?[0-2]°.*상태 서 있음.*질량 2\.0/);
  assert.equal(await page.locator('.field', {hasText: '중심 높이'}).locator('input[type=number]').inputValue(), '26');
  await centerOfMassSet('중심 좌우', 14);
  await statusShows(/무게중심 \(14, 8\)/);
  await page.waitForTimeout(1500);
  await statusShows(/기울기 -?[0-2]°.*상태 서 있음/);
  await centerOfMassSet('중심 좌우', 18);
  await centerOfMassCount('넘어짐cart', 1);
  // Put Back stands it again with the center as it is now; a push rocks it at mass 2 and tips it at 0.5.
  await centerOfMassSet('중심 좌우', 0);
  await page.getByRole('button', {name: '제자리', exact: true}).click();
  await centerOfMassCount('제자리cart', 1);
  await statusShows(/무게중심 \(0, 8\).*기울기 -?[0-2]°.*상태 서 있음/);
  await page.getByRole('button', {name: '밀기', exact: true}).click();
  await centerOfMassCount('밀기cart', 1);
  await page.waitForTimeout(1500);
  await statusShows(/기울기 -?[0-4]°.*상태 서 있음/);
  await centerOfMassSet('질량', 0.5);
  await statusShows(/질량 0\.5/);
  await page.getByRole('button', {name: '밀기', exact: true}).click();
  await centerOfMassCount('넘어짐cart', 2);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const centerOfMassScene = JSON.parse(await page.locator('.dock-scene pre').textContent());
  assertSceneFit(JSON.stringify(centerOfMassScene));
  assert.deepEqual(Object.fromEntries(centerOfMassScene.variables.map(item => [item.name, item.default])),
    {'toy.mass': 2, 'toy.center.x': 0, 'toy.center.y': 16, 'cart.mass': 0.5, 'cart.center.x': 0, 'cart.center.y': 8});
  assert.deepEqual(centerOfMassScene.sceneComposition.fragments.main.instances.filter(item => item.props.components.body?.kind === 'dynamic')
    .map(item => [item.id, item.props.components.body.collider.density]), [['toy', 0], ['cart', 0]]);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/물체 오뚝이.*무게중심 \(0, 16\).*상태 서 있음.*질량 2\.0/);
  assert.equal(await page.getByRole('button', {name: '오뚝이', exact: true}).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.field', {hasText: '중심 높이'}).locator('input[type=number]').inputValue(), '10');

  await page.getByRole('button', {name: '다음 예제: 지형 파괴'}).click();
  await page.waitForURL(base + '?example=destructible-terrain');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving center of mass releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['도구', '깎기 반경']);
  await statusShows(/도구 삽.*깎인 셀 0.*갱신 청크 0.*광차 0 \/ 3/);
  // The scene file stays open from here, so the stage keeps one size for the picture comparison.
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const terrainCanvas = await page.locator('.ex-canvas').boundingBox();
  const terrainAt = (x, y) => [terrainCanvas.x + terrainCanvas.width * x / 640, terrainCanvas.y + terrainCanvas.height * y / 384];
  // A patch of cliff away from the rocks, to compare the hollow drawn over the picture.
  const carveSpot = {x: terrainAt(232, 0)[0], y: terrainAt(0, 236)[1], width: terrainCanvas.width * 48 / 640, height: terrainCanvas.height * 40 / 384};
  const spotBeforeCarving = await page.screenshot({clip: carveSpot});
  await page.mouse.click(...terrainAt(256, 256));
  await statusShows(/도구 삽.*깎인 셀 [1-9]\d{2,}.*갱신 청크 [1-4].*광차 0 \/ 3/);
  assert.notDeepEqual(await page.screenshot({clip: carveSpot}), spotBeforeCarving, 'the hollow shows where the cliff was dug');
  // A shaft under the ore, which rests in the dip at x 320, lets it drop into the cart.
  for (let y = 190; y <= 330; y += 20) await page.mouse.click(...terrainAt(320, y));
  await statusShows(/깎인 셀 [1-9]\d{3}.*광차 1 \/ 3/);
  // Dynamite goes off a second after it is lit and carves a larger circle.
  await page.locator('.field', {hasText: '도구'}).getByRole('button', {name: '다이너마이트', exact: true}).click();
  await statusShows(/도구 다이너마이트/);
  const dugBeforeBlast = Number((await page.locator('.sb').textContent()).match(/깎인 셀 (\d+)/)[1]);
  await page.mouse.click(...terrainAt(180, 200));
  await page.waitForFunction(before => Number(document.querySelector('.sb').textContent.match(/깎인 셀 (\d+)/)[1]) > before + 500, dugBeforeBlast);
  const terrainBrush = page.locator('.field', {hasText: '깎기 반경'}).locator('input[type=number]');
  await terrainBrush.fill('40'); await terrainBrush.press('Enter');
  await page.waitForFunction(() => /"default": 40/.test(document.querySelector('.dock-scene pre')?.textContent ?? ''));
  const terrainScene = await page.locator('.dock-scene pre').textContent();
  assertSceneFit(terrainScene);
  assert.equal(JSON.parse(terrainScene).variables[0].default, 40);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/도구 삽.*깎인 셀 0.*갱신 청크 0.*광차 0 \/ 3/);
  assert.equal(await terrainBrush.inputValue(), '24');
  await page.waitForTimeout(300);
  assert.deepEqual(await page.screenshot({clip: carveSpot}), spotBeforeCarving, 'reset restores the cliff picture');
  // The event log outlives the reset. (Its long list grows the dock, so it is opened after the picture check.)
  await page.getByRole('tab', {name: '이벤트'}).click();
  const terrainEvents = await page.locator('.event-log tbody tr').evaluateAll(rows => rows.map(row => row.textContent.replace(/^[\d.]+/, '')));
  assert.match(terrainEvents[0], /^발파180, 200 · \d{3,}$/);
  assert.equal(terrainEvents[1], '점화180, 200');
  assert.ok(terrainEvents.includes('광차에 실림광석'), terrainEvents.join(' | '));

  await page.getByRole('button', {name: '다음 예제: 되감기'}).click();
  await page.waitForURL(base + '?example=rewind');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving destructible terrain releases its context');
  // Rewind on a domino run: the first eight seconds are the record, with a runtime checkpoint every half second. After a
  // rewind every body's pose matches the record bit for bit, tick by tick, until a push the record does not have.
  assert.deepEqual((await page.getByRole('tab').allTextContents()).map(tab => tab.replace(/\d+$/, '')), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['되감을 시각']);
  await statusShows(/체크포인트 \d+.*기록과 비교 기록 중/);
  await statusShows(/기록 8\.00초.*기록과 비교 기록 끝.*종 \d\.\d\d초/);
  const rewindBell = (await page.locator('.sb').textContent()).match(/종 (\d\.\d\d)초/)[1];
  const rewindTo = page.locator('.field', {hasText: '되감을 시각'}).locator('input[type=number]');
  const rewindCanvas = page.locator('.ex-canvas');
  const rewindAt = async (x, y) => { const box = await rewindCanvas.boundingBox(); return [box.x + box.width * x / 640, box.y + box.height * y / 384]; };
  const rewindInk = () => page.locator('.rewind-marks').evaluate(sheet => {
    const data = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data;
    let ink = 0;
    for (let index = 3; index < data.length; index += 4) if (data[index] > 0) ink++;
    return ink;
  });
  const rewindLogged = pattern => page.waitForFunction(source => [...document.querySelectorAll('.event-log tbody tr')]
    .some(row => new RegExp(source).test(row.textContent.replace(/^[\d.]+/, ''))), pattern.source, {timeout: 20000});
  await page.getByRole('tab', {name: /^이벤트/}).click();
  // Back to 1.5 s: the run plays again exactly as recorded, and the bell rings at the same time.
  await rewindTo.fill('1.5'); await rewindTo.press('Enter');
  await rewindLogged(/^되감기\d+\.\d\d → 1\.\d\d초$/);
  await rewindLogged(/^기록과 일치1\.\d\d → 8\.00초 · \d+틱$/);
  await statusShows(new RegExp(`기록과 비교 일치 \\d+틱.*종 ${rewindBell}초`));
  // Paused, a rewind shows the checkpoint and holds it.
  await page.getByRole('button', {name: '일시정지'}).click();
  await rewindTo.fill('2'); await rewindTo.press('Enter');
  await statusShows(/시각 (1\.[5-9]\d|2\.00)초.*종 아직/);
  const rewindHeld = (await page.locator('.sb').textContent()).match(/시각 (\d\.\d\d)초/)[1];
  await page.waitForTimeout(500);
  assert.match(await page.locator('.sb').textContent(), new RegExp(`시각 ${rewindHeld}초`));
  // "표시": without the record's outlines only the timeline is drawn.
  const rewindMarks = await rewindInk();
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['기록 윤곽:true']);
  await page.getByRole('menuitemcheckbox', {name: '기록 윤곽'}).click();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  assert(await rewindInk() < rewindMarks, 'the outlines add to the marks');
  await page.getByRole('button', {name: '계속'}).click();
  // A push the record does not have: the run leaves the record, and the last row falls early.
  await page.mouse.click(...await rewindAt(548, 322));
  await rewindLogged(/^밀기domino-11 · \d\.\d\d초$/);
  await statusShows(/기록과 비교 기록 밖.*종 [1-4]\.\d\d초/);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await page.waitForFunction(() => /domino-12/.test(document.querySelector('.dock-scene pre')?.textContent ?? ''));
  const rewindScene = await page.locator('.dock-scene pre').textContent();
  assertSceneFit(rewindScene);
  const rewindItems = JSON.parse(rewindScene).sceneComposition.fragments.main.instances;
  assert.equal(rewindItems.filter(item => item.props.components.body?.kind === 'dynamic').length, 14);
  assert.equal(rewindItems.find(item => item.id === 'stand').props.components.body.collider.shape.parts.length, 6);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/시각 [0-3]\.\d\d초.*기록과 비교 기록 중.*종 아직/);
  assert.equal(await rewindTo.inputValue(), '0.0');

  await page.getByRole('button', {name: '다음 예제: 파티클'}).click();
  await page.waitForURL(base + '?example=particles');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.equal(await liveContexts(page), 1, 'leaving rewind releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['모닥불 세기', '바람', '날씨', '분수']);
  // The campfire, chimney and fountain loop from the start, under the engine's particle limit.
  await statusShows(/현재 입자 [1-9]\d+ \/ 512.*누적 방출 [1-9]\d+.*바람 20.*불꽃놀이 0/);
  const issuedParticles = async () => Number((await page.locator('.sb').textContent()).match(/누적 방출 (\d+)/)?.[1]);
  const particlesCanvas = await page.locator('.ex-canvas').boundingBox();
  // A press on the night sky sends up a rocket; its trail, 36 stars and a ring follow.
  const beforeFirework = await issuedParticles();
  await page.mouse.click(particlesCanvas.x + particlesCanvas.width * 200 / 640, particlesCanvas.y + particlesCanvas.height * 80 / 384);
  await statusShows(/불꽃놀이 1/);
  await page.waitForFunction(before => Number(document.querySelector('.sb').textContent.match(/누적 방출 (\d+)/)[1]) >= before + 38, beforeFirework);
  await page.locator('.ex-canvas').press('Enter');
  await statusShows(/불꽃놀이 2/);
  // With the campfire out, the fountain off and clear weather, only the chimney keeps smoking.
  const particleField = label => page.locator('.field', {hasText: label}).locator('input[type=number]');
  await particleField('모닥불 세기').fill('0'); await particleField('모닥불 세기').press('Enter');
  await page.getByRole('switch', {name: '분수'}).click();
  await statusShows(/현재 입자 (?:[1-9]|1\d) \/ 512/);
  // Snow falls from the top edge, and the wind leans every effect the same way.
  await page.locator('.field', {hasText: '날씨'}).getByRole('button', {name: '눈', exact: true}).click();
  await particleField('바람').fill('-100'); await particleField('바람').press('Enter');
  await statusShows(/현재 입자 (?:[3-9]\d|\d{3}) \/ 512.*바람 -100/);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const particleScene = page.locator('.dock-scene pre');
  assertSceneFit(await particleScene.textContent());
  assert.deepEqual(JSON.parse(await particleScene.textContent()).variables.map(variable => [variable.name, variable.default]),
    [['campfire', 0], ['wind', -100], ['weather', 1], ['fountain', 0]]);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/현재 입자 [1-9]\d* \/ 512.*바람 20.*불꽃놀이 0/);
  assert.equal(await particleField('모닥불 세기').inputValue(), '6');
  assert.equal(await page.getByRole('switch', {name: '분수'}).getAttribute('aria-checked'), 'true');

  await page.getByRole('button', {name: '다음 예제: 조명'}).click();
  await page.waitForURL(base + '?example=lighting');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['조명 적용', '광원 X', '광원 Y', '빛 색', '횃불', '그림자']);
  // The lantern and two torches light the normal-mapped wall, pillars and chest.
  await statusShows(/광원 X 320.*광원 Y 150.*빛 색 따뜻한 빛.*빛 3.*노멀 드로우 [1-9]/);
  const lamp = page.locator('.field', {hasText: '광원 X'}).locator('input[type=number]');
  const lampY = page.locator('.field', {hasText: '광원 Y'}).locator('input[type=number]');
  const lightToggle = page.getByRole('switch', {name: '조명 적용'});
  const lampCanvas = page.locator('.ex-canvas');
  const warmCenter = await lampCanvas.screenshot();
  await lamp.fill('410'); await lamp.press('Enter');
  await statusShows(/광원 X 410.*빛 색 따뜻한 빛/);
  const warmRight = await lampCanvas.screenshot();
  assert.notDeepEqual(warmRight, warmCenter);
  await page.getByRole('button', {name: '차가운 빛', exact: true}).click();
  await statusShows(/광원 X 410.*빛 색 차가운 빛.*빛 3/);
  await page.getByRole('switch', {name: '횃불'}).click();
  await statusShows(/빛 색 차가운 빛.*빛 1.*노멀 드로우 [1-9]/);
  // With the torches out nothing flickers, so the pillars' shadows are the only change.
  await page.waitForTimeout(200);
  const shadowed = await lampCanvas.screenshot({animations: 'disabled'});
  await page.getByRole('switch', {name: '그림자'}).click();
  await page.waitForTimeout(200);
  assert.notDeepEqual(await lampCanvas.screenshot({animations: 'disabled'}), shadowed, 'the pillars stop casting shadows');
  await lightToggle.click();
  await statusShows(/광원 X 410.*빛 색 원본.*빛 0.*노멀 드로우 0/);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const lightingScene = page.locator('.dock-scene pre');
  assertSceneFit(await lightingScene.textContent());
  const lightingDocument = JSON.parse(await lightingScene.textContent());
  assert.equal(lightingDocument.lighting.profile, 'lit');
  assert.equal(lightingDocument.lighting.enabled, false);
  assert.equal(lightingDocument.lighting.pointLights[0].x, 410);
  assert.deepEqual(lightingDocument.lighting.pointLights[0].color, [0.28, 0.72, 1]);
  assert.deepEqual(lightingDocument.lighting.pointLights.slice(1).map(light => light.intensity), [0, 0]);
  assert.equal(lightingDocument.lighting.shadows.enabled, false);
  assert.equal(lightingDocument.lighting.polygonOccluders.length, 2);
  await lightToggle.click();
  const lampBox = await lampCanvas.boundingBox();
  // The torches stay out, so only the lantern lights the carved panel at the middle (y 80–208).
  for (const y of [100, 190]) {
    await page.mouse.move(lampBox.x + lampBox.width / 2, lampBox.y + lampBox.height * y / 384);
    await page.waitForFunction(y => {
      const {x, y: actualY} = JSON.parse(document.querySelector('.dock-scene pre').textContent).lighting.pointLights[0];
      return Math.abs(x - 320) <= 2 && Math.abs(actualY - y) <= 2;
    }, y);
    const light = JSON.parse(await lightingScene.textContent()).lighting.pointLights[0];
    assert.equal(Number(await lamp.inputValue()), light.x);
    assert.equal(Number(await lampY.inputValue()), light.y);
    await statusShows(new RegExp(`광원 X ${light.x}.*광원 Y ${light.y}.*빛 1.*노멀 드로우 [1-9]`));
    // Compare the top and bottom of the panel with the lantern above and below its middle.
    const {width, height, pixels} = decodePng(await lampCanvas.screenshot());
    const brightness = fraction => {
      let total = 0;
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const i = 4 * ((Math.round(height * fraction) + dy) * width + Math.round(width / 2) + dx);
          total += pixels[i] + pixels[i + 1] + pixels[i + 2];
        }
      }
      return total;
    };
    assert(y < 144 ? brightness(96 / 384) > brightness(196 / 384) : brightness(196 / 384) > brightness(96 / 384),
      'the side nearest the pointer should be brighter');
  }
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/광원 X 320.*광원 Y 150.*빛 색 따뜻한 빛.*빛 3.*노멀 드로우 [1-9]/);
  assert.equal(await lightToggle.getAttribute('aria-checked'), 'true');
  assert.equal(await page.getByRole('switch', {name: '횃불'}).getAttribute('aria-checked'), 'true');
  assert.equal(await page.getByRole('switch', {name: '그림자'}).getAttribute('aria-checked'), 'true');
  assert.equal(await lamp.inputValue(), '320');
  assert.equal(await lampY.inputValue(), '150');

  await page.getByRole('button', {name: '다음 예제: 화면 후처리'}).click();
  await page.waitForURL(base + '?example=postprocess');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['화면 효과', '강도', '움직임']);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await statusShows(/화면 효과 원본.*강도 60%.*후처리 패스 0/);
  // Stopping the street holds the cars, the rain and the signs, so every effect is compared on the same picture.
  const streetMotion = page.getByRole('switch', {name: '움직임'});
  await streetMotion.click();
  await page.waitForTimeout(800);
  const street = page.locator('.ex-canvas');
  const originalStreet = await street.screenshot();
  await page.waitForTimeout(300);
  assert((await street.screenshot()).equals(originalStreet), 'the stopped street holds still');
  const postStrength = page.locator('.field', {hasText: '강도'}).locator('input[type=number]');
  const effectShots = {};
  for (const [name, passes] of [['Bloom', 1], ['CRT', 1], ['Vignette', 1], ['Glitch', 1], ['픽셀 아트', 1], ['겹치기', 3]]) {
    await page.getByRole('button', {name, exact: true}).click();
    await statusShows(new RegExp(`화면 효과 ${name}.*강도 60%.*후처리 패스 ${passes}`));
    await page.waitForTimeout(150);
    effectShots[name] = await street.screenshot();
    assert.notDeepEqual(effectShots[name], originalStreet, `${name} changes the picture`);
  }
  assert.notDeepEqual(effectShots['겹치기'], effectShots['CRT']);
  await page.getByRole('button', {name: 'Bloom', exact: true}).click();
  await postStrength.fill('85'); await postStrength.press('Enter');
  await statusShows(/화면 효과 Bloom.*강도 85%.*후처리 패스 1/);
  await page.waitForTimeout(150);
  assert.notDeepEqual(await street.screenshot(), effectShots.Bloom);
  const postScene = page.locator('.dock-scene pre');
  assertSceneFit(await postScene.textContent());
  assert.deepEqual(JSON.parse(await postScene.textContent()).variables.map(variable => variable.default), [1, 85, false]);
  await postStrength.fill('0'); await postStrength.press('Enter');
  await statusShows(/화면 효과 Bloom.*강도 0%.*후처리 패스 0/);
  await page.waitForTimeout(150);
  assert((await street.screenshot()).equals(originalStreet), 'zero strength restores the original image');
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/화면 효과 원본.*강도 60%.*후처리 패스 0/);
  assert.equal(await postStrength.inputValue(), '60');
  assert.equal(await streetMotion.getAttribute('aria-checked'), 'true');
  assert.deepEqual(JSON.parse(await postScene.textContent()).variables.map(variable => variable.default), [0, 60, true]);

  const soundDownloads = [];
  const watchSound = request => { if (/\/examples\/audio\/\w+\.wav$/.test(request.url())) soundDownloads.push(request.url().split('/').pop()); };
  page.on('request', watchSound);
  await page.getByRole('button', {name: '다음 예제: 소리'}).click();
  await page.waitForURL(base + '?example=audio');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['재생', '거리 감쇠', '기준 거리', '패닝']);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  // The scout robot listens from (320, 290); the campfire at (128, 256) is the nearest of the three sources.
  await statusShows(/재생 정지.*가까운 소리 모닥불.*거리 195.*활성 음성 0/);
  assert.equal(soundDownloads.length, 0, 'the sounds wait for a gesture');
  await page.evaluate(() => {
    window.examplePanners = [];
    const create = AudioContext.prototype.createPanner;
    AudioContext.prototype.createPanner = function () {
      const node = create.call(this);
      window.exampleAudioContext = this;
      window.examplePanners.push(node);
      return node;
    };
    window.restoreExamplePanner = () => {
      AudioContext.prototype.createPanner = create;
      delete window.examplePanners; delete window.exampleAudioContext;
    };
  });
  const audioToggle = page.getByRole('switch', {name: '재생'});
  await audioToggle.click();
  await statusShows(/재생 공간 재생.*가까운 소리 모닥불.*거리 195.*활성 음성 3/);
  assert.deepEqual(soundDownloads.sort(), ['bird.wav', 'fire.wav', 'stream.wav']);
  const readPanners = () => page.evaluate(() => window.examplePanners.map(node => ({
    x: node.positionX.value, z: node.positionZ.value, model: node.distanceModel, reference: node.refDistance, panning: node.panningModel,
  })));
  // Scene y maps to audio -z; the three sources stay where the scene puts them.
  assert.deepEqual(await readPanners(), [
    {x: 538, z: -140, model: 'inverse', reference: 48, panning: 'equalpower'},
    {x: 128, z: -256, model: 'inverse', reference: 48, panning: 'equalpower'},
    {x: 480, z: -92, model: 'inverse', reference: 48, panning: 'equalpower'},
  ]);
  const clearing = page.locator('.ex-canvas');
  const clearingBox = await clearing.boundingBox();
  await page.mouse.click(clearingBox.x + clearingBox.width * 500 / 640, clearingBox.y + clearingBox.height * 200 / 384);
  await statusShows(/재생 공간 재생.*가까운 소리 시냇물.*거리 7\d(?!\d).*활성 음성 3/);
  // The listener walked with the robot. The distance can read 7x a frame before the robot stops, so wait for it to arrive.
  await page.waitForFunction(() => {
    const {positionX, positionZ} = window.exampleAudioContext.listener;
    return Math.abs(positionX.value - 500) <= 4 && Math.abs(positionZ.value + 200) <= 4;
  }, undefined, {timeout: 5000}).catch(() => {});
  const listener = await page.evaluate(() => [window.exampleAudioContext.listener.positionX.value, window.exampleAudioContext.listener.positionZ.value]);
  assert(Math.abs(listener[0] - 500) <= 4 && Math.abs(listener[1] + 200) <= 4, `listener ${listener}`);
  const ranges = await clearing.screenshot();
  await page.getByRole('button', {name: '직선', exact: true}).click();
  const reference = page.locator('.field', {hasText: '기준 거리'}).locator('input[type=number]');
  await reference.fill('80'); await reference.press('Enter');
  await page.getByRole('button', {name: 'HRTF', exact: true}).click();
  await statusShows(/재생 공간 재생.*활성 음성 3/);
  // New settings start the voices again rather than adding more.
  assert.deepEqual((await readPanners()).slice(-3).map(({model, reference, panning}) => [model, reference, panning]),
    [['linear', 80, 'HRTF'], ['linear', 80, 'HRTF'], ['linear', 80, 'HRTF']]);
  await page.waitForTimeout(200);
  assert.notDeepEqual(await clearing.screenshot(), ranges, 'the rings follow the distance model and reference');
  await page.evaluate(() => { window.restoreExamplePanner(); delete window.restoreExamplePanner; });
  page.off('request', watchSound);
  const audioScene = page.locator('.dock-scene pre');
  assertSceneFit(await audioScene.textContent());
  const audioDocument = JSON.parse(await audioScene.textContent());
  assert.equal(audioDocument.gameplay.primaryActor, 'scout');
  assert.deepEqual(audioDocument.sceneComposition.fragments.main.instances.filter(item => item.id.startsWith('ring-')).map(item => [item.x, item.y]),
    [[538, 140], [128, 256], [480, 92]]);
  await audioToggle.click();
  await statusShows(/재생 정지.*활성 음성 0/);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/재생 정지.*가까운 소리 모닥불.*거리 195.*활성 음성 0/);
  assert.equal(await reference.inputValue(), '48');
  assert.equal(await audioToggle.getAttribute('aria-checked'), 'false');
  assert.equal(await page.getByRole('button', {name: '역수', exact: true}).getAttribute('aria-pressed'), 'true');

  await page.getByRole('button', {name: '다음 예제: 상호작용과 트리거'}).click();
  await page.waitForURL(base + '?example=interaction');
  await page.waitForSelector('.dot[data-state=running]');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['조작 거리']);
  // Open the docks first: they resize the view, which moves where a world point lands on screen.
  await page.getByRole('tab', {name: '씬 파일'}).click();
  // The worker starts at (208, 256) in the barn's left room; the sign at (264, 40) is the nearest target.
  await statusShows(/가까운 대상 팻말.*거리 223\.1.*문 닫힘.*열쇠 없음.*상자 잠김.*판 위 0/);
  const tapStage = async (x, y) => {
    const box = await page.locator('.ex-canvas').boundingBox();
    const scale = Math.min(box.width / 640, box.height / 384);
    await page.mouse.click(box.x + (box.width - 640 * scale) / 2 + x * scale, box.y + (box.height - 384 * scale) / 2 + y * scale);
  };
  // The shut gate blocks the way into the right room, so the worker does not leave.
  await tapStage(560, 200);
  await page.waitForTimeout(600);
  await statusShows(/가까운 대상 팻말.*거리 223\.1/);
  await tapStage(368, 112);
  await statusShows(/가까운 대상 레버.*거리 12\.0.*문 닫힘/);
  await page.getByText('다시 누르면 레버 당기기', {exact: true}).waitFor();
  await tapStage(380, 112);
  await statusShows(/가까운 대상 레버.*문 열림/);
  await page.getByText('레버를 당겼습니다 — 문이 열렸습니다', {exact: true}).waitFor();
  await tapStage(272, 80);
  await statusShows(/가까운 대상 팻말.*거리 40\.8/);
  await page.keyboard.down('Space');
  try { await page.getByText('팻말: 레버를 당기면 문이 열린다. 상자는 열쇠로 연다.', {exact: true}).waitFor(); } finally { await page.keyboard.up('Space'); }
  // Without the key the chest's guard refuses to open it.
  await tapStage(528, 304);
  await statusShows(/가까운 대상 상자.*거리 32\.0.*열쇠 없음.*상자 잠김/);
  await page.getByText('상자가 잠겨 있습니다 — 열쇠가 필요합니다', {exact: true}).waitFor();
  await tapStage(528, 336);
  await page.waitForTimeout(300);
  await statusShows(/열쇠 없음.*상자 잠김/);
  await tapStage(528, 192);
  await statusShows(/판 위 1/);
  await tapStage(96, 224);
  await statusShows(/열쇠 있음.*판 위 0/);
  await tapStage(528, 304);
  await statusShows(/가까운 대상 상자.*거리 32\.0.*열쇠 있음/);
  await tapStage(528, 336);
  await statusShows(/문 열림.*열쇠 있음.*상자 열림/);
  await page.getByText('상자를 열었습니다', {exact: true}).waitFor();
  const interactionScene = await page.locator('.dock-scene pre').textContent();
  assertSceneFit(interactionScene);
  const interactionDocument = JSON.parse(interactionScene);
  assert.equal(interactionDocument.gameplay.interactionInputActionId, 91);
  assert.deepEqual(interactionDocument.navigation.obstacles, [{instanceId: 'gate', cells: [{column: 12, row: 5}, {column: 12, row: 6}]}]);
  assert.deepEqual(interactionDocument.behaviorRecipes.entities.chest.recipes[0].guard, {variable: 'hasKey', op: '==', value: true});
  const barnRange = page.locator('.field', {hasText: '조작 거리'}).locator('input[type=number]');
  await barnRange.fill('88'); await barnRange.press('Enter');
  await statusShows(/가까운 대상 팻말.*거리 223\.1.*문 닫힘.*열쇠 없음.*상자 잠김/);
  assert.equal(JSON.parse(await page.locator('.dock-scene pre').textContent()).behaviorRecipes.entities.lever.recipes[0].radius, 88);
  await page.getByRole('tab', {name: '이벤트'}).click();
  const interactionEvents = await page.locator('.event-log tbody tr').evaluateAll(rows => rows.map(row => row.textContent.replace(/^[\d.]+/, '')));
  for (const expected of ['레버문 열림', '팻말1', '압력판올라섬', '압력판내려옴', '열쇠주움', '상자상자를 열었습니다']) {
    assert(interactionEvents.includes(expected), `${expected} in ${interactionEvents}`);
  }
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/가까운 대상 팻말.*거리 223\.1.*문 닫힘.*열쇠 없음.*상자 잠김.*판 위 0/);
  assert.equal(await barnRange.inputValue(), '56');

  await page.getByRole('button', {name: '다음 예제: 길 찾기'}).click();
  await page.waitForURL(base + '?example=navigation');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving interactions releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['조작', '진흙 비용']);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  // The scout stands on the garden's dirt path at cell (1, 6); cells are 32 × 32.
  await statusShows(/경로 점 0.*경로 길이 0\.0.*경로 비용 0.*다시 찾기 0.*이동 대기/);
  const tapCell = async (column, row) => {
    const box = await page.locator('.ex-canvas').boundingBox();
    const scale = Math.min(box.width / 640, box.height / 384);
    await page.mouse.click(box.x + (box.width - 640 * scale) / 2 + (column * 32 + 16) * scale, box.y + (box.height - 384 * scale) / 2 + (row * 32 + 16) * scale);
  };
  const gardenScene = async () => JSON.parse(await page.locator('.dock-scene pre').textContent());
  const routeNumbers = async () => {
    const [, points, length, cost] = (await page.locator('.sb').textContent()).match(/경로 점 (\d+)경로 길이 ([\d.]+)경로 비용 (\d+)/);
    return {points: Number(points), length: Number(length), cost: Number(cost)};
  };
  // The cheapest way to the bottom-right corner follows the dirt path along row 9.
  await tapCell(18, 10);
  await statusShows(/경로 점 21.*경로 길이 672\.0.*경로 비용 27.*다시 찾기 0.*이동 이동 중/);
  const flag = (await gardenScene()).sceneComposition.fragments.main.instances.find(item => item.id === 'flag');
  assert.deepEqual([flag.x, flag.y], [600, 326]);
  const openRoute = await routeNumbers();
  await page.getByRole('button', {name: '산울타리', exact: true}).click();
  await tapCell(6, 9);
  await statusShows(/다시 찾기 1.*이동 이동 중/);
  assert.notDeepEqual(await routeNumbers(), openRoute, 'the hedge on the route sends the scout another way');
  let garden = await gardenScene();
  assert.equal(garden.navigation.costs[9 * 20 + 6], 0);
  assert.deepEqual(['x', 'y'].map(axis => garden.sceneComposition.fragments.main.instances.find(item => item.id === 'hedge-1')[axis]), [208, 304]);
  const mudCost = page.locator('.field', {hasText: '진흙 비용'}).locator('input[type=number]');
  await mudCost.fill('1'); await mudCost.press('Enter');
  await statusShows(/다시 찾기 2/);
  assert.equal((await gardenScene()).navigation.costs[8 * 20 + 2], 1, 'mud cells take the new cost');
  await statusShows(/이동 도착/);
  await page.getByRole('button', {name: '진흙', exact: true}).click();
  await tapCell(3, 1);
  await statusShows(/다시 찾기 3/);
  garden = await gardenScene();
  assert.equal(garden.navigation.costs[1 * 20 + 3], 1, 'planted mud costs what mud costs');
  await tapCell(3, 1);
  await statusShows(/다시 찾기 4/);
  assert.equal((await gardenScene()).navigation.costs[1 * 20 + 3], 2, 'taking the mud away leaves grass again');
  // Water cannot be a destination.
  await page.getByRole('button', {name: '목적지', exact: true}).click();
  const gardenRoute = await routeNumbers();
  await tapCell(12, 2);
  await page.waitForTimeout(200);
  assert.deepEqual(await routeNumbers(), gardenRoute);
  assertSceneFit(await page.locator('.dock-scene pre').textContent());
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/경로 점 0.*경로 길이 0\.0.*경로 비용 0.*다시 찾기 0.*이동 대기/);
  garden = await gardenScene();
  assert.deepEqual([garden.navigation.costs[9 * 20 + 6], garden.navigation.costs[8 * 20 + 2]], [1, 6]);
  assert.equal(await mudCost.inputValue(), '6');

  await page.getByRole('button', {name: '다음 예제: 대화와 퀘스트'}).click();
  await page.waitForURL(base + '?example=dialogue');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving pathfinding releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await statusShows(/대화 hello.*퀘스트 시작 전.*목표 0 \/ 2.*소포 관리인 집 앞/);
  const lane = page.locator('.ex-canvas');
  const portrait = page.locator('.dialogue-portrait');
  const face = async () => [await portrait.getAttribute('data-speaker'), await portrait.evaluate(node => node.style.backgroundPosition)];
  assert.deepEqual(await face(), ['keeper', '0% 0%']);
  // The dialog sits low in the view, beside the portrait, so the lane above it stays visible.
  const [dialogBox, laneBox] = [await page.getByRole('dialog').boundingBox(), await lane.boundingBox()];
  assert(dialogBox.y > laneBox.y + laneBox.height / 2, 'the dialog sits in the lower half');
  await page.getByRole('button', {name: '거절', exact: true}).click();
  await statusShows(/대화 declined.*퀘스트 시작 전/);
  assert.deepEqual(await face(), ['keeper', '100% 0%']);
  await page.getByRole('button', {name: '다시 말 걸기', exact: true}).click();
  const agree = page.getByRole('button', {name: '수락', exact: true});
  await agree.focus();
  await page.waitForFunction(() => document.activeElement?.textContent === '수락');
  await page.keyboard.press('Enter');
  await statusShows(/대화 collect.*퀘스트 진행 중.*단계 소포 전달.*목표 0 \/ 2/);
  assert.deepEqual(await face(), ['keeper', '50% 0%']);
  assert.equal(await page.getByRole('button', {name: '소포 전달하기', exact: true}).count(), 0);
  const parcelWaiting = await lane.screenshot();
  await page.getByRole('button', {name: '소포 챙기기', exact: true}).click();
  await statusShows(/대화 handoff.*목표 1 \/ 2.*소포 들고 있음/);
  assert.deepEqual(await face(), ['neighbor', '0% 100%']);
  await page.waitForTimeout(150);
  assert.notDeepEqual(await lane.screenshot(), parcelWaiting, 'the parcel leaves the caretaker\'s door');
  await page.getByRole('button', {name: '소포 전달하기', exact: true}).click();
  await statusShows(/대화 done.*퀘스트 완료.*목표 2 \/ 2.*소포 이웃 집 앞/);
  assert.deepEqual(await face(), ['neighbor', '50% 100%']);
  assertSceneFit(await page.locator('.dock-scene pre').textContent());
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/대화 hello.*퀘스트 시작 전.*목표 0 \/ 2.*소포 관리인 집 앞/);
  await page.getByRole('button', {name: '수락', exact: true}).waitFor();
  assert.deepEqual(await face(), ['keeper', '0% 0%']);

  const cutsceneAudio = '**/examples/cutscene/*.wav';
  let cueRequests = 0;
  await page.route(cutsceneAudio, route => { cueRequests++; return route.continue(); });
  await page.getByRole('button', {name: '다음 예제: 컷신'}).click();
  await page.waitForURL(base + '?example=cutscene');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving dialogue releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['컷신 조작', '동작 감소']);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  assertSceneFit(await page.locator('.dock-scene pre').textContent());
  // The harbour is 1280 wide and the view 640: the tour starts on the lighthouse with the steamer far out at sea.
  await statusShows(/컷신 상태 대기.*진행 시간 0.00 s.*단계 1 \/ 9.*카메라 X 320(?!\d).*배 X 1160(?!\d).*효과음 0/);
  assert.equal(cueRequests, 0);
  const harbour = page.locator('.ex-canvas');
  const sky = async () => {
    const box = await harbour.boundingBox();
    return page.screenshot({clip: {x: box.x, y: box.y, width: box.width, height: box.height / 2}});
  };
  // The beam sweeps and the gulls circle on their own.
  const skyBefore = await sky();
  await page.waitForTimeout(300);
  assert.notDeepEqual(await sky(), skyBefore, 'the beam and the gulls move');
  const tour = page.getByRole('button', {name: '둘러보기', exact: true});
  await tour.click();
  await statusShows(/단계 2 \/ 9.*카메라 X (?:3[3-9]\d|[45]\d\d|6[0-3]\d)(?!\d)/);
  await statusShows(/효과음 1/);
  assert.equal(cueRequests, 2, 'both sounds load after the play gesture');
  await page.getByText('항구 종이 첫 배를 부릅니다.', {exact: true}).waitFor();
  await statusShows(/효과음 2/);
  await page.getByText('증기선이 뱃고동으로 답합니다.', {exact: true}).waitFor();
  // The last pan follows the steamer in: both are between the open sea and the berth.
  await statusShows(/단계 8 \/ 9.*카메라 X (?:7[3-9]\d|8\d\d|9[0-4]\d)(?!\d).*배 X (?:7[4-9]\d|[89]\d\d|10\d\d|11[0-4]\d)(?!\d)/);
  const reduceTour = page.getByRole('switch', {name: '동작 감소'});
  await reduceTour.click();
  await statusShows(/단계 [89] \/ 9.*카메라 X 720(?!\d).*배 X 720(?!\d)/);
  await statusShows(/컷신 상태 완료.*진행 시간 10.20 s.*단계 9 \/ 9/);
  await page.getByText('새벽 항구를 모두 둘러봤습니다.', {exact: true}).waitFor();
  // Reduced motion holds the sky still.
  const stillSky = await sky();
  await page.waitForTimeout(300);
  assert.deepEqual(await sky(), stillSky, 'reduced motion holds the gulls still');
  await tour.click();
  await statusShows(/진행 시간 (?:1\.[2-9]\d|2\.[0-5]\d) s.*단계 2 \/ 9.*카메라 X 640(?!\d).*배 X 1160(?!\d)/);
  await page.getByRole('button', {name: '건너뛰기', exact: true}).click();
  await statusShows(/컷신 상태 건너뜀.*진행 시간 10.20 s.*단계 9 \/ 9.*카메라 X 720(?!\d).*배 X 720(?!\d)/);
  await page.getByText('새벽 항구를 모두 둘러봤습니다.', {exact: true}).waitFor();
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/컷신 상태 대기.*진행 시간 0.00 s.*단계 1 \/ 9.*카메라 X 320(?!\d).*배 X 1160(?!\d).*효과음 0/);
  assert.equal(await reduceTour.getAttribute('aria-checked'), 'false');
  await page.unroute(cutsceneAudio);

  await page.getByRole('button', {name: '다음 예제: 사격과 발사체'}).click();
  await page.waitForURL(base + '?example=projectiles');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving cutscenes releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['벽 반응', '발사', '탄 속도']);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const rangeScene = async () => JSON.parse(await page.locator('.dock-scene pre').textContent());
  assertSceneFit(JSON.stringify(await rangeScene()));
  // The turret stands at (80, 192) and aims straight right; the armoured panel fills column 10 (x 320–352).
  const launchShot = page.getByRole('button', {name: '한 발 발사', exact: true});
  await statusShows(/벽 반응 일반.*탄 속도 220.*조준 각도 0°.*화면 내 탄 0.*벽 명중 0.*반사 수 0/);
  await launchShot.click();
  await statusShows(/화면 내 탄 1.*벽 명중 0/);
  await statusShows(/화면 내 탄 0.*벽 명중 1.*반사 수 0/);
  const aimInk = () => page.evaluate(() => {
    const marks = document.querySelector('.projectile-marks');
    const pixels = marks.getContext('2d').getImageData(0, 0, marks.width, marks.height).data;
    let inked = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) inked++;
    return inked;
  });
  assert(await aimInk() > 0, 'the aim line is drawn');
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['조준선:true', '명중 불꽃:true']);
  await page.getByRole('menuitemcheckbox', {name: '조준선'}).click();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => {
    const marks = document.querySelector('.projectile-marks');
    return !marks.getContext('2d').getImageData(0, 0, marks.width, marks.height).data.some((value, i) => i % 4 === 3 && value);
  });
  const tapRange = async (x, y) => {
    const box = await page.locator('.ex-canvas').boundingBox();
    const scale = Math.min(box.width / 640, box.height / 384);
    await page.mouse.click(box.x + (box.width - 640 * scale) / 2 + x * scale, box.y + (box.height - 384 * scale) / 2 + y * scale);
  };
  // A lance crosses the panel and the outer wall without a wall hit.
  await page.getByRole('button', {name: '관통', exact: true}).click();
  await statusShows(/벽 반응 관통.*탄 속도 220.*화면 내 탄 0/);
  await tapRange(600, 192);
  await statusShows(/화면 내 탄 1.*탄 X (?:3[4-9]\d|[4-6]\d\d).*벽 명중 0.*반사 수 0/);
  await statusShows(/화면 내 탄 0.*벽 명중 0.*반사 수 0/);
  // An orb fired up and to the right bounces from wall to wall: every hit is a bounce.
  await page.getByRole('button', {name: '반사', exact: true}).click();
  await statusShows(/벽 반응 반사.*탄 속도 220.*화면 내 탄 0/);
  await tapRange(400, 60);
  await statusShows(/조준 각도 22°.*화면 내 탄 1/);
  await statusShows(/벽 명중 3.*반사 수 3/);
  let turretRange = await rangeScene();
  assert.equal(turretRange.shot.tileImpact, 'bounce');
  assert.deepEqual(turretRange.aim, {x: 400, y: 60});
  const speedField = page.getByLabel('탄 속도 값');
  await speedField.fill('480'); await speedField.press('Enter');
  await statusShows(/탄 속도 480.*벽 명중 0.*반사 수 0/);
  assert.equal((await rangeScene()).shot.speed, 480);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/벽 반응 일반.*탄 속도 220.*조준 각도 0°.*화면 내 탄 0.*벽 명중 0.*반사 수 0/);
  turretRange = await rangeScene();
  assert.deepEqual([turretRange.shot.tileImpact, turretRange.shot.speed, turretRange.aim], ['despawn', 220, {x: 600, y: 192}]);
  await page.waitForFunction(() => {
    const marks = document.querySelector('.projectile-marks');
    return marks.getContext('2d').getImageData(0, 0, marks.width, marks.height).data.some((value, i) => i % 4 === 3 && value);
  });
  // A tap shorter than one frame still fires: the example catches the keydown itself.
  await page.locator('.ex-canvas').focus();
  await page.keyboard.press('Space');
  await statusShows(/화면 내 탄 1.*벽 명중 0/);
  await statusShows(/화면 내 탄 0.*벽 명중 1.*반사 수 0/);

  await page.evaluate(() => {
    document.querySelector('button[data-value=bounce]').click();
    document.querySelector('button[data-value=fire]').click();
  });
  await statusShows(/벽 반응 반사.*벽 명중 1.*반사 수 1/);

  await page.getByRole('button', {name: '다음 예제: 행동 레시피와 상태 머신'}).click();
  await page.waitForURL(base + '?example=behavior-fsm');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving projectiles releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['경보']);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const museumScene = async () => JSON.parse(await page.locator('.dock-scene pre').textContent());
  // The guard patrols the carpet (y 288) between markers at x 96 and 544; the thief waits at (560, 96).
  await statusShows(/경보 0.*경비 상태 왼쪽 순찰.*전환 수 0.*도둑 위치 560, 96/);
  const litState = () => page.locator('.fsm-chart li[data-active] b').textContent();
  assert.deepEqual(await page.locator('.fsm-chart li b').allTextContents(), ['왼쪽 순찰', '오른쪽 순찰', '수색', '추적']);
  assert.equal(await litState(), '왼쪽 순찰');
  await statusShows(/경보 0.*경비 상태 오른쪽 순찰.*전환 수 1.*경비 위치 \d+, 288/);
  assert.equal(await litState(), '오른쪽 순찰');
  const alarm = page.locator('.field', {hasText: '경보'}).locator('input[type=number]');
  // 25 sends the guard to search in front of the jewel case at (480, 248).
  await alarm.fill('30'); await alarm.press('Enter');
  await statusShows(/경보 30.*경비 상태 수색.*전환 수 2/);
  assert.equal(await litState(), '수색');
  await statusShows(/경비 상태 수색.*경비 위치 4[6-9]\d, 2[3-6]\d/);
  // 50 sends it after the thief.
  await alarm.fill('60'); await alarm.press('Enter');
  await statusShows(/경보 60.*경비 상태 추적.*전환 수 3/);
  await statusShows(/경비 상태 추적.*경비 위치 5[4-7]\d, (?:[89]\d|1[01]\d)(?!\d)/);
  const museum = await museumScene();
  assert.equal(museum.variables[0].default, 60);
  assert.deepEqual(Object.keys(museum.behaviorStateMachines.machines.guard.states), ['westbound', 'eastbound', 'search', 'chase']);
  assert.deepEqual(museum.behaviorStateMachines.machines.guard.states.westbound.transitions.map(rule => rule.to), ['chase', 'search', 'eastbound']);
  // Tapping the floor walks the thief there, and the chase follows.
  const box = await page.locator('.ex-canvas').boundingBox();
  const scale = Math.min(box.width / 640, box.height / 384);
  await page.mouse.click(box.x + (box.width - 640 * scale) / 2 + 160 * scale, box.y + (box.height - 384 * scale) / 2 + 320 * scale);
  await statusShows(/경비 상태 추적.*경비 위치 (?:1\d\d|20\d), (?:2[6-9]\d|3[0-4]\d).*도둑 위치 1[56]\d, 3[12]\d/);
  // Lowering the alarm goes back through search to patrol, one transition each.
  await alarm.fill('49'); await alarm.press('Enter');
  await statusShows(/경보 49.*경비 상태 수색.*전환 수 4/);
  await alarm.fill('0'); await alarm.press('Enter');
  await statusShows(/경보 0.*경비 상태 왼쪽 순찰.*전환 수 5/);
  await page.getByRole('button', {name: '표시', exact: true}).click();
  await page.getByRole('menuitemcheckbox', {name: '상태 표'}).click();
  await page.keyboard.press('Escape');
  await page.locator('.fsm-chart[hidden]').waitFor({state: 'attached'});
  await page.getByRole('button', {name: '처음 값으로'}).click();
  // Reset puts the guard back on its patrol line and reinstalls the machine, so the patrol timer turns it again.
  await statusShows(/경보 0.*경비 상태 왼쪽 순찰.*전환 수 0.*경비 위치 (?:1\d\d|2\d\d|3[0-2]\d), 288.*도둑 위치 560, 96/);
  await page.locator('.fsm-chart:not([hidden])').waitFor();
  await statusShows(/경보 0.*경비 상태 오른쪽 순찰.*전환 수 1/);
  assert.equal((await museumScene()).variables[0].default, 0);

  await page.getByRole('button', {name: '다음 예제: 게임 UI'}).click();
  await page.waitForURL(base + '?example=game-ui');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.equal(await liveContexts(page), 1, 'leaving the patrol scene releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['창 너비', '창 높이', '창틀', '그리기', '체력', '마나']);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const uiScene = async () => JSON.parse(await page.locator('.dock-scene pre').textContent());
  const uiPart = (document, id) => document.sceneComposition.fragments.main.instances.find(item => item.id === id);
  assertSceneFit(JSON.stringify(await uiScene()));
  const hudMeter = page.getByRole('progressbar', {name: '체력'});
  assert.equal(await hudMeter.getAttribute('aria-valuenow'), '75');
  assert.equal(await page.getByRole('progressbar', {name: '마나'}).getAttribute('aria-valuenow'), '40');
  // The window frame is one 24 × 24 picture with 8-texel borders shown at 2×: nine pieces, 16 × 16 corners.
  await statusShows(/체력 75%.*마나 40%.*고른 칸 빨간 물약 × 3.*마지막 사용 —.*창틀 조각 9(?!\d).*모서리 16 × 16/);
  const uiField = label => page.locator('.field', {hasText: label}).locator('input[type=number]');
  for (const [label, size] of [['창 너비', '400'], ['창 높이', '320']]) {
    await uiField(label).fill(size); await uiField(label).press('Enter');
  }
  await statusShows(/창틀 조각 9(?!\d).*모서리 16 × 16/);
  let ui = await uiScene();
  assert.deepEqual(['width', 'height'].map(key => uiPart(ui, 'window').props.components.visual[key]), [400, 320]);
  assert.equal(uiPart(ui, 'window').props.components.visual.nineSlice.borderScale, 2);
  assert.equal(uiPart(ui, 'hp-frame').props.components.visual.width, 352);
  await page.getByRole('button', {name: '늘이기', exact: true}).click();
  await statusShows(/창틀 조각 1(?!\d).*모서리 400 × 320/);
  assert.equal(uiPart(await uiScene(), 'window').props.components.visual.nineSlice, undefined);
  await page.getByRole('button', {name: '9-slice', exact: true}).click();
  await page.getByRole('button', {name: '돌', exact: true}).click();
  await statusShows(/창틀 조각 9(?!\d).*모서리 16 × 16/);
  assert.equal(uiPart(await uiScene(), 'window').props.components.visual.frame.u0, 1 / 3);
  await uiField('체력').fill('35'); await uiField('체력').press('Enter');
  await statusShows(/체력 35%/);
  assert.equal(await hudMeter.getAttribute('aria-valuenow'), '35');
  // At 400 × 320 the window's top-left is (184, 40): bag slots sit at x 228 + 48 × column, y 144 and 192;
  // the Use button at (504, 316).
  const uiPoint = async (x, y) => {
    const box = await page.locator('.ex-canvas').boundingBox();
    const scale = Math.min(box.width / 640, box.height / 384);
    return [box.x + (box.width - 640 * scale) / 2 + x * scale, box.y + (box.height - 384 * scale) / 2 + y * scale];
  };
  const pressUse = async () => {
    await page.mouse.move(...await uiPoint(504, 316));
    await page.mouse.down(); await page.mouse.up();
  };
  const restingButton = await page.locator('.ex-canvas').screenshot();
  await page.mouse.move(...await uiPoint(504, 316));
  await page.waitForTimeout(150);
  assert.notDeepEqual(await page.locator('.ex-canvas').screenshot(), restingButton, 'the Use button lights up under the pointer');
  await pressUse();
  await statusShows(/체력 60%.*고른 칸 빨간 물약 × 2.*마지막 사용 빨간 물약/);
  assert.equal(await hudMeter.getAttribute('aria-valuenow'), '60');
  await page.mouse.click(...await uiPoint(372, 144));
  await statusShows(/고른 칸 파란 물약 × 2.*마지막 사용 —/);
  await pressUse();
  await statusShows(/마나 65%.*고른 칸 파란 물약 × 1.*마지막 사용 파란 물약/);
  await page.mouse.click(...await uiPoint(228, 144));
  await pressUse();
  await statusShows(/고른 칸 검 × 1.*마지막 사용 쓸 수 없음/);
  ui = await uiScene();
  assert.deepEqual(ui.variables.map(entry => entry.default), [60, 65]);
  assert.equal(uiPart(ui, 'slot-0').props.components.visual.frame.u0, .5);
  await page.locator('.tb-language').selectOption('en');
  assert.equal(await page.getByRole('progressbar', {name: 'Health'}).getAttribute('aria-valuenow'), '60');
  assert.equal(await page.getByRole('progressbar', {name: 'Mana'}).getAttribute('aria-valuenow'), '65');
  await page.locator('.tb-language').selectOption('ko');
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/체력 75%.*마나 40%.*고른 칸 빨간 물약 × 3.*마지막 사용 —.*창틀 조각 9(?!\d).*모서리 16 × 16/);
  assert.equal(await hudMeter.getAttribute('aria-valuenow'), '75');
  assert.equal(await uiField('창 너비').inputValue(), '320');
  assert.equal(await uiField('창 높이').inputValue(), '272');
  assert.equal(uiPart(await uiScene(), 'window').props.components.visual.frame.u0, 0);

  const gardenTexture = base + 'examples/scene-transition/garden.png';
  let releaseGarden;
  let gardenRequests = 0;
  const countGardenRequest = request => { if (request.url() === gardenTexture) gardenRequests++; };
  page.on('request', countGardenRequest);
  const gardenGate = new Promise(resolve => { releaseGarden = resolve; });
  await page.route(gardenTexture, async route => {
    await gardenGate;
    await route.continue();
  });
  try {
    await page.getByRole('button', {name: '다음 예제: 씬 전환과 로딩'}).click();
    await page.waitForURL(base + '?example=scene-transition');
    await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
    assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
    assert.deepEqual(await page.locator('.field-k').allTextContents(), ['이동할 곳', '전환 방식', '전환 시간', '느린 연결']);
    await statusShows(/현재 씬 마당.*상태 준비됨.*페이드 패스 0.*불러온 장소 1 \/ 4/);
    assert.equal(gardenRequests, 0);
    const yardStage = await page.locator('.stage').screenshot();
    const gardenChoice = page.getByRole('button', {name: '정원', exact: true});
    const yardChoice = page.getByRole('button', {name: '마당', exact: true});
    const firstGardenRequest = page.waitForRequest(gardenTexture);
    await gardenChoice.click();
    await firstGardenRequest;
    await statusShows(/현재 씬 마당.*상태 불러오는 중.*페이드 패스 1.*파일 0 \/ 1/);
    assert.equal(gardenRequests, 1);
    const loadPanel = page.locator('[data-ferrum-ui-panel=scene-load]');
    assert.equal(await loadPanel.textContent(), '불러오는 중 · 정원');
    assert(!(await page.locator('.stage').screenshot()).equals(yardStage));
    releaseGarden();
    await statusShows(/현재 씬 정원.*상태 밝아지는 중.*페이드 패스 1/);
    await statusShows(/현재 씬 정원.*상태 준비됨.*페이드 패스 0.*파일 1 \/ 1.*불러온 장소 2 \/ 4/);
    assert.equal(await loadPanel.count(), 0);
    assert(!(await page.locator('.stage').screenshot()).equals(yardStage));
    await page.getByRole('tab', {name: '씬 파일'}).click();
    const transitionSource = page.locator('.dock-scene pre');
    assertSceneFit(await transitionSource.textContent());
    assert.equal(JSON.parse(await transitionSource.textContent()).sceneComposition.initialFragment, 'garden');
    await page.getByRole('tab', {name: /^이벤트/}).click();
    await logged('로딩 시작정원');
    await logged('로딩 완료정원');
    await logged('씬 바뀜정원');
    await yardChoice.click();
    await statusShows(/현재 씬 마당.*상태 준비됨.*페이드 패스 0/);
    await logged('씬 바뀜마당');
    await gardenChoice.click();
    await statusShows(/현재 씬 정원.*상태 준비됨.*페이드 패스 0/);
    assert.equal(gardenRequests, 1, 'returning to the garden reuses the loaded image');
    assert.equal(await page.locator('.event-log tbody tr').filter({hasText:'로딩 시작'}).count(), 1);
    // Posterizing adds a pixelArt pass in front of the fade while it runs.
    await page.getByRole('button', {name: '색 줄이기', exact: true}).click();
    await page.getByRole('button', {name: '수정 동굴', exact: true}).click();
    await statusShows(/상태 (?:어두워지는 중|불러오는 중).*페이드 패스 2/);
    await statusShows(/현재 씬 수정 동굴.*상태 준비됨.*페이드 패스 0.*불러온 장소 3 \/ 4/);
    await logged('로딩 완료수정 동굴');
    // A slow connection holds the first load, so the loading message stays up for a while.
    await page.getByRole('button', {name: '하얗게', exact: true}).click();
    await page.getByRole('switch', {name: '느린 연결'}).click();
    await page.getByRole('button', {name: '지붕 위', exact: true}).click();
    await statusShows(/현재 씬 수정 동굴.*상태 불러오는 중.*페이드 패스 1.*파일 0 \/ 1/);
    assert.equal(await loadPanel.textContent(), '불러오는 중 · 지붕 위');
    await statusShows(/현재 씬 지붕 위.*상태 준비됨.*페이드 패스 0.*파일 1 \/ 1.*불러온 장소 4 \/ 4/);
    await page.getByRole('tab', {name: '씬 파일'}).click();
    assert.equal(JSON.parse(await transitionSource.textContent()).sceneComposition.initialFragment, 'rooftop');
    await page.getByRole('button', {name: '처음 값으로'}).click();
    await statusShows(/현재 씬 마당.*상태 준비됨.*페이드 패스 0.*파일 —.*불러온 장소 1 \/ 4/);
    assert.equal(await yardChoice.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.getByRole('button', {name: '검게', exact: true}).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.getByRole('switch', {name: '느린 연결'}).getAttribute('aria-checked'), 'false');
    // Reset releases the garden image, so the next first visit loads it again.
    await gardenChoice.click();
    await statusShows(/현재 씬 정원.*상태 준비됨.*페이드 패스 0.*파일 1 \/ 1/);
    assert.equal(gardenRequests, 2, 'after reset the garden image is fetched again');
    await page.getByRole('button', {name: '처음 값으로'}).click();
    await statusShows(/현재 씬 마당.*상태 준비됨.*페이드 패스 0.*파일 —/);
  } finally {
    releaseGarden();
    await page.unroute(gardenTexture);
    page.off('request', countGardenRequest);
  }

  await page.getByRole('button', {name: '다음 예제: 저장과 불러오기'}).click();
  await page.waitForURL(base + '?example=save-load');
  await checkSaveLoad(page);

  await page.getByRole('button', {name: '다음 예제: HUD·다국어·접근성'}).click();
  await page.waitForURL(base + '?example=hud');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving the restored room releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['게임 언어', '글자 배율', '대비', '동작 감소', '풍속', '배터리']);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  assertSceneFit(await page.locator('.dock-scene pre').textContent());
  await statusShows(/게임 언어 한국어.*글자 배율 100%.*대비 기본.*동작 감소 꺼짐.*경고 0.*깜박이는 아이콘 0/);
  const hud = page.locator('[data-ferrum-ui-panel=station]');
  assert.equal(await hud.getAttribute('aria-label'), '관측소 상태');
  await hud.getByText('12 m/s', {exact: true}).waitFor();
  await hud.getByText('경고 없음', {exact: true}).waitFor();
  // Wind 32 brings a gale and frost (−9 °C); a battery of 10% is low and weakens the signal.
  const hudField = label => page.locator('.field', {hasText: label}).locator('input[type=number]');
  await hudField('풍속').fill('32'); await hudField('풍속').press('Enter');
  await hudField('배터리').fill('10'); await hudField('배터리').press('Enter');
  await statusShows(/경고 4.*깜박이는 아이콘 4/);
  await hud.getByText('신호 약함 · 배터리 부족 · 강풍 · 결빙 위험', {exact: true}).waitFor();
  await hud.getByText('-9 °C', {exact: true}).waitFor();
  const acknowledge = hud.getByRole('button', {name: '확인', exact: true});
  await acknowledge.focus();
  await page.keyboard.press('Enter');
  await statusShows(/경고 4.*깜박이는 아이콘 0/);
  assert.equal(await acknowledge.count(), 0, 'acknowledged warnings need no button');
  // A new warning brings the button back; easing the wind clears the gale and the frost.
  await hudField('풍속').fill('20'); await hudField('풍속').press('Enter');
  await statusShows(/경고 2.*깜박이는 아이콘 0/);
  await hudField('배터리').fill('20'); await hudField('배터리').press('Enter');
  await statusShows(/경고 1.*깜박이는 아이콘 0/);
  await hudField('풍속').fill('26'); await hudField('풍속').press('Enter');
  await statusShows(/경고 2.*깜박이는 아이콘 1/);
  await acknowledge.waitFor();
  await page.getByRole('button', {name: '영어', exact: true}).click();
  await hud.getByText('Low battery · Gale', {exact: true}).waitFor();
  assert.equal(await hud.getAttribute('aria-label'), 'Station Status');
  assert.equal(await page.locator('html').getAttribute('lang'), 'ko');
  assert.equal(await hud.evaluate(node => node.closest('[lang]').lang), 'en');
  const scaleControl = hudField('글자 배율');
  await scaleControl.fill('160'); await scaleControl.press('Enter');
  assert.equal(await hud.evaluate(node => getComputedStyle(node).fontSize), '20.8px');
  await page.getByRole('button', {name: '높은 대비', exact: true}).click();
  assert.equal(await hud.evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(0, 0, 0)');
  // Reduced motion holds every warning sign still.
  const hudMotion = page.getByRole('switch', {name: '동작 감소'});
  await hudMotion.click();
  await statusShows(/게임 언어 영어.*글자 배율 160%.*대비 높은 대비.*동작 감소 켜짐.*경고 2.*깜박이는 아이콘 0/);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/게임 언어 한국어.*글자 배율 100%.*대비 기본.*동작 감소 꺼짐.*경고 0.*깜박이는 아이콘 0/);
  await hud.getByText('관측소 상태', {exact: true}).waitFor();
  assert.deepEqual(await Promise.all(['풍속', '배터리'].map(label => hudField(label).inputValue())), ['12', '80']);

  // With the paddle left alone, the same fixed-step launch breaks the same brick and then misses.
  await page.getByRole('button', {name: '다음 예제: 에셋 로딩: 취소와 재시도'}).click();
  await page.waitForURL(base + '?example=asset-loading');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving the localized HUD releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['요청 조작', '요청 간격', '이어 받기']);
  await statusShows(/텍스처 3.*요청 상태 대기.*채운 칸 0 \/ 8.*실패 수 0.*다시 시도 수 0/);
  const cargoStage = page.locator('.stage');
  const emptyBays = await cargoStage.screenshot();
  const cargoButton = name => page.getByRole('button', {name, exact: true});
  const cargoSpacing = page.locator('.field', {hasText: '요청 간격'}).locator('input[type=number]');
  await cargoSpacing.fill('0.2'); await cargoSpacing.press('Enter');
  const cargoUrl = index => base + `examples/asset-loading/cargo-${index}.png`;
  let firstCargoRequests = 0;
  const countFirstCargo = request => { if (request.url() === cargoUrl(1)) firstCargoRequests++; };
  page.on('request', countFirstCargo);
  // Hold the third file, then cancel: the two crates that arrived are released with it.
  let heldCargo;
  await page.route(cargoUrl(3), route => { heldCargo = route; });
  try {
    const requested = page.waitForRequest(cargoUrl(3));
    await cargoButton('불러오기').click();
    await requested;
    await statusShows(/텍스처 5.*요청 상태 불러오는 중.*채운 칸 2 \/ 8/);
    const aborted = page.waitForEvent('requestfailed', req => req.url() === cargoUrl(3));
    await cargoButton('취소').click();
    assert.equal((await aborted).failure()?.errorText, 'net::ERR_ABORTED');
    await statusShows(/텍스처 3.*요청 상태 취소됨.*채운 칸 0 \/ 8.*실패 수 0/);
  } finally {
    await heldCargo?.abort().catch(() => {});
    await page.unroute(cargoUrl(3));
  }
  await page.getByRole('tab', {name: /^이벤트/}).click();
  await logged('취소공구함');
  await logged('해제화물 2개');
  // Missing File breaks the fifth file; without Resume the four crates before it are released.
  const cargoMissing = page.waitForResponse(assetExampleMissing);
  await cargoButton('실패 체험').click();
  assert.equal((await cargoMissing).status(), 404);
  await statusShows(/텍스처 3.*요청 상태 실패.*채운 칸 0 \/ 8.*실패 수 1/);
  await logged('실패생선 상자');
  await logged('해제화물 4개');
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const cargoScene = page.locator('.dock-scene pre');
  assertSceneFit(await cargoScene.textContent());
  const cargoBays = async () => JSON.parse(await cargoScene.textContent()).sceneComposition.fragments.main.instances
    .slice(1).map(instance => [instance.id, instance.props.components.visual.texture, instance.props.components.visual.animationSet?.initialClip]);
  assert.deepEqual(await cargoBays(), [['cargo-5', 'marks', 1]], 'the failed bay shows the red cross');
  await cargoButton('다시 시도').click();
  await statusShows(/텍스처 11.*요청 상태 완료.*채운 칸 8 \/ 8.*실패 수 1.*다시 시도 수 1/);
  assert.deepEqual((await cargoBays()).map(([, texture]) => texture), [1, 2, 3, 4, 5, 6, 7, 8].map(index => `cargo-${index}`));
  assert.notDeepEqual(await cargoStage.screenshot(), emptyBays, 'the loaded cargo is drawn in the bays');
  await cargoButton('처음 값으로').click();
  await statusShows(/텍스처 3.*요청 상태 대기.*채운 칸 0 \/ 8.*실패 수 0.*다시 시도 수 0/);
  assert.deepEqual(await cargoBays(), []);
  assert.equal(await cargoSpacing.inputValue(), '0.8');
  // With Resume on, the crates that arrived stay through the failure and the retry fetches only the rest.
  await page.getByRole('switch', {name: '이어 받기'}).click();
  await cargoSpacing.fill('0.2'); await cargoSpacing.press('Enter');
  await cargoButton('실패 체험').click();
  await statusShows(/텍스처 7.*요청 상태 실패.*채운 칸 4 \/ 8.*실패 수 1/);
  const firstCargoBefore = firstCargoRequests;
  await cargoButton('다시 시도').click();
  await statusShows(/텍스처 11.*요청 상태 완료.*채운 칸 8 \/ 8.*다시 시도 수 1/);
  assert.equal(firstCargoRequests, firstCargoBefore, 'resuming keeps the crates that arrived');
  page.off('request', countFirstCargo);
  await cargoButton('처음 값으로').click();
  await statusShows(/텍스처 3.*요청 상태 대기.*채운 칸 0 \/ 8/);
  assert.equal(await page.getByRole('switch', {name: '이어 받기'}).getAttribute('aria-checked'), 'false');
  // Close the dock again so the stage has its first size, wait for the redraw, then compare.
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await page.waitForFunction(() => document.querySelector('.dock').dataset.open === 'false');
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  assert.deepEqual(await cargoStage.screenshot(), emptyBays, 'reset draws the empty bays again');
  // Leave while a load runs: the next example starts clean.
  await cargoButton('불러오기').click();
  await statusShows(/텍스처 4.*요청 상태 불러오는 중.*채운 칸 1 \/ 8/);

  await page.getByRole('button', {name: '다음 예제: 레벨 스트리밍'}).click();
  await page.waitForURL(base + '?example=level-streaming');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving asset loading releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['불러오기 정책', '느린 연결']);
  await statusShows(/텍스처 3.*지역 마을.*불러온 조각 1 \/ 9.*받는 중 0.*늦게 보인 조각 0.*최근 해제 바이트 0/);
  const chunkCell = name => page.locator('.stream-map').getByRole('button', {name, exact: true});
  assert.equal(await chunkCell('마을').getAttribute('data-state'), 'loaded');
  assert.equal(await page.locator('.stream-map-cell[data-state=loaded]').count(), 1);
  const lateChunks = async () => Number((await page.locator('.sb').textContent()).match(/늦게 보인 조각\s*(\d+)/)[1]);
  const holdKey = async (key, until) => { await page.keyboard.down(key); try { await until(); } finally { await page.keyboard.up(key); } };
  await page.getByRole('tab', {name: /^이벤트/}).click();
  // Walking east brings the fields into view and, once the village has left it, releases the village's picture.
  await page.locator('.ex-canvas').focus();
  await holdKey('ArrowRight', () => logged('해제마을'));
  await logged('도착풍차 밭');
  await statusShows(/텍스처 3.*지역 풍차 밭.*불러온 조각 1 \/ 9.*최근 해제 바이트 245760/);
  assert.equal(await chunkCell('마을').getAttribute('data-state'), 'empty');
  // A slow connection holds each request: travelling to the beach shows it late.
  await page.getByRole('switch', {name: '느린 연결'}).click();
  const lateBefore = await lateChunks();
  await chunkCell('해변').click();
  await statusShows(/지역 해변.*받는 중 1/);
  assert.equal(await chunkCell('해변').getAttribute('data-state'), 'loading');
  await logged('늦게 보임해변');
  await statusShows(/지역 해변.*불러온 조각 1 \/ 9.*받는 중 0/);
  assert.equal(await lateChunks(), lateBefore + 1);
  // One chunk ahead loads around the view beforehand: from the village every chunk is in reach, so walking is never late.
  await page.getByRole('button', {name: '한 조각 미리', exact: true}).click();
  await chunkCell('마을').click();
  await statusShows(/지역 마을.*불러온 조각 9 \/ 9.*받는 중 0/);
  const lateAhead = await lateChunks();
  await page.locator('.ex-canvas').focus();
  await holdKey('ArrowLeft', () => statusShows(/지역 숲/));
  assert.equal(await lateChunks(), lateAhead, 'a preloaded chunk is never late');
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const worldScene = page.locator('.dock-scene pre');
  assertSceneFit(await worldScene.textContent());
  assert.equal(JSON.parse(await worldScene.textContent()).sceneComposition.fragments.world.instances.length, 10, 'nine chunks and the traveller');
  // The chunk map is a display option.
  await page.getByRole('button', {name: '표시', exact: true}).click();
  await page.getByRole('menuitemcheckbox', {name: '조각 지도'}).click();
  await page.keyboard.press('Escape');
  assert(await page.locator('.stream-map').isHidden());
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/텍스처 3.*지역 마을.*불러온 조각 1 \/ 9.*받는 중 0.*늦게 보인 조각 0.*최근 해제 바이트 0/);
  assert(await page.locator('.stream-map').isVisible());
  assert.equal(await page.getByRole('button', {name: '보이는 곳만', exact: true}).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByRole('switch', {name: '느린 연결'}).getAttribute('aria-checked'), 'false');
  assert.equal(JSON.parse(await worldScene.textContent()).sceneComposition.fragments.world.instances.map(instance => instance.id).join(), 'chunk-1-1,robot');

  await page.getByRole('button', {name: '다음 예제: 공간과 이동'}).click();
  await page.waitForURL(base + '?example=hd2d-movement');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.equal(await liveContexts(page), 1, 'leaving level streaming releases its context');
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', 'HD-2D', '공간과 이동']);
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['코스', '경사로 목표', '카메라 회전']);
  const spatialButton = name => page.getByRole('button', {name, exact: true});
  const spatialStage = page.locator('.stage');
  const spatialAspect = await spatialStage.boundingBox();
  assert(Math.abs(spatialAspect.width / spatialAspect.height - 16 / 9) < 0.02);
  const spatialStart = /층 0.*발 높이 0\.0.*발판 탑승 0.*위치 0\.0, -64\.0.*보이는 지형 3.*빌보드 10.*목표 —/;
  await statusShows(spatialStart);
  await page.getByRole('tab', {name: '엔진'}).click();
  const spatialEngine = await page.locator('.dock-engine').textContent();
  assert.match(spatialEngine, /화면 비율\s*16 : 9/);
  assert.doesNotMatch(spatialEngine, /월드\s*\d/, 'a spatial camera has no planar world size');
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const spatialSource = page.locator('.dock-scene pre');
  const readSpatial = async () => JSON.parse(await spatialSource.textContent());
  const rampDocument = await readSpatial();
  assert.equal(rampDocument.display?.fit, undefined);
  assert.equal(rampDocument.spatial.terrain.find(surface => surface.id === 'upper').floorId, 1);
  // Orbit while the actor climbs: the route goes on and still ends on the upper floor.
  await spatialButton('위층으로 이동').click();
  await statusShows(/층 0.*발 높이 [1-9]\d?\.\d.*발판 탑승 0/);
  const spatialAngle = page.locator('.field', {hasText: '카메라 회전'}).locator('input[type=number]');
  await spatialAngle.fill('-27'); await spatialAngle.press('Enter');
  const orbited = await readSpatial();
  assert.notDeepEqual(orbited.spatial.camera.position, rampDocument.spatial.camera.position);
  assert.deepEqual(orbited.spatial.camera.target, rampDocument.spatial.camera.target);
  const upperPose = /층 1.*발 높이 44\.0.*발판 탑승 0.*위치 0\.0, 68\.0/;
  await statusShows(upperPose);
  const orbitView = await spatialStage.screenshot();
  await spatialAngle.fill('0'); await spatialAngle.press('Enter');
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  assert(!(await spatialStage.screenshot()).equals(orbitView), 'orbit changes the native view');
  assert.deepEqual(await readSpatial(), rampDocument, 'orbit 0 shows the authored camera again');
  await spatialButton('아래층으로 이동').click();
  await statusShows(spatialStart);
  await spatialButton('승강 발판').click();
  await statusShows(/층 0.*발 높이 (?:2[0-9]|3[0-6])\.\d.*발판 탑승 1.*위치 0\.0, 0\.0/);
  assert.deepEqual((await readSpatial()).spatial.movingPlatforms, [{surfaceId: 'deck', durationSeconds: 2, offsetElevation: 36}]);
  // Holding right walks to the deck edge; once the lift reaches the top, the actor steps onto the east surface.
  await page.locator('.ex-canvas').focus();
  await page.keyboard.down('ArrowRight');
  try {
    await statusShows(/층 0.*발 높이 36\.0.*발판 탑승 0.*위치 (?:[3-8]\d)\.\d, 0\.0/);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await spatialButton('수평 발판').click();
  await statusShows(/층 0.*발 높이 0\.0.*발판 탑승 1.*위치 [2-7]\d\.\d, 0\.0/);
  assert.deepEqual((await readSpatial()).spatial.movingPlatforms, [{surfaceId: 'deck', durationSeconds: 2, offsetX: 76}]);
  await spatialButton('처음 값으로').click();
  await statusShows(spatialStart);
  assert.equal(await spatialAngle.inputValue(), '0');
  assert.deepEqual(await readSpatial(), rampDocument);
  // Up on screen walks toward the ramp (+y) for this camera.
  await page.locator('.ex-canvas').focus();
  await page.keyboard.down('ArrowUp');
  try {
    await statusShows(/층 0.*위치 0\.0, -(?:6[0-3]|[1-5]\d|\d)\.\d/);
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  // A tap on the upper yard picks that surface and walks there by the ramp; a tap off the terrain does nothing.
  await spatialButton('처음 값으로').click();
  await statusShows(spatialStart);
  const spatialCanvas = page.locator('.ex-canvas');
  const spatialBox = await spatialCanvas.boundingBox();
  await spatialCanvas.click({position: {x: spatialBox.width * 0.04, y: spatialBox.height * 0.9}});
  await statusShows(/목표 —/);
  assert(await page.locator('.walk-target').isHidden());
  await spatialCanvas.click({position: {x: spatialBox.width * 0.62, y: spatialBox.height * 0.22}});
  await statusShows(/목표 위 마당/);
  assert(await page.locator('.walk-target').isVisible());
  await statusShows(/층 1.*발 높이 44\.0.*목표 위 마당/);
  await page.locator('.walk-target').waitFor({state: 'hidden'});
  // The scenery billboards are a display option: hiding them leaves the actor and the two beacons.
  await page.getByRole('button', {name: '표시', exact: true}).click();
  await page.getByRole('menuitemcheckbox', {name: '꾸밈 빌보드'}).click();
  await page.keyboard.press('Escape');
  await statusShows(/빌보드 3/);
  assert.deepEqual((await readSpatial()).sceneComposition.fragments.main.instances.map(instance => instance.id), ['actor', 'low-beacon', 'high-beacon']);
  await spatialButton('처음 값으로').click();
  await statusShows(spatialStart);
  assert.deepEqual(await readSpatial(), rampDocument);

  await page.getByRole('button', {name: '다음 예제: 부모·자식 연결'}).click();
  await page.waitForURL(base + '?example=attachments');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.equal(await liveContexts(page), 1, 'leaving spatial movement releases its context');
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', 'HD-2D', '부모·자식 연결']);
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['수레 X', '수레 회전', '짐 연결', '깃발 부모', '카메라 회전']);
  const attachmentStart = /연결 수 3.*수레 자세 0\.0 \/ 0°.*짐 위치 -16\.0, 0\.0, 14\.0.*깃발 위치 -12\.0, 0\.0, 28\.0.*보이는 모델 2.*빌보드 2/;
  await statusShows(attachmentStart);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const attachmentSource = page.locator('.dock-scene pre');
  const readAttachments = async () => JSON.parse(await attachmentSource.textContent());
  const attachmentDocument = await readAttachments();
  assert.equal(attachmentDocument.display?.fit, undefined);
  assert.equal(attachmentDocument.spatial.models.cart.asset, 'cart');
  assert.deepEqual(attachmentDocument.spatial.attachments.cargo, {parent: 'cart', x: -16, elevation: 14});
  assert.equal(attachmentDocument.spatial.models.cargo.asset, 'crate');
  // The flag rides on the crate (cart → crate → flag) and the lantern hangs from the cart's handle.
  assert.deepEqual(attachmentDocument.spatial.attachments.flag, {parent: 'cargo', x: 4, elevation: 14});
  assert.equal(attachmentDocument.spatial.attachments.lantern.parent, 'cart');
  const cargoLink = page.getByRole('switch', {name: '짐 연결'});
  const attachmentNumber = name => page.locator('.field', {hasText: name}).locator('input[type=number]');
  const setAttachmentNumber = async (name, value) => {
    const control = attachmentNumber(name);
    await control.fill(String(value));
    await control.press('Enter');
  };
  await setAttachmentNumber('수레 X', 42);
  await statusShows(/연결 수 3.*수레 자세 42\.0 \/ 0°.*짐 위치 26\.0, 0\.0, 14\.0.*깃발 위치 30\.0, 0\.0, 28\.0/);
  const unturned = await page.locator('.stage').screenshot();
  await setAttachmentNumber('수레 회전', 90);
  await statusShows(/연결 수 3.*수레 자세 42\.0 \/ 90°.*짐 위치 42\.0, -16\.0, 14\.0.*깃발 위치 42\.0, -12\.0, 28\.0/);
  assert(!(await page.locator('.stage').screenshot()).equals(unturned), 'the spatial view changes as the cart turns');
  await setAttachmentNumber('카메라 회전', -20);
  const turned = await readAttachments();
  assert.equal(turned.sceneComposition.fragments.dock.instances[0].rotationRadians, undefined, 'the turn goes to the body, not the scene file');
  assert.notDeepEqual(turned.spatial.camera.position, attachmentDocument.spatial.camera.position);
  // Billboards draw their body's yaw as a turn on screen, so their links cancel the cart's 90° to stand upright.
  assert.deepEqual([turned.spatial.attachments.flag.yawDegrees, turned.spatial.attachments.lantern.yawDegrees], [-90, -90]);
  await cargoLink.click();
  await setAttachmentNumber('수레 X', -46);
  // Wait for the new cart position and the old cargo position in the same engine report.
  await statusShows(/연결 수 2.*수레 자세 -46\.0 \/ 90°.*짐 위치 42\.0, -16\.0, 14\.0.*깃발 위치 42\.0, -12\.0, 28\.0/);
  const detached = await readAttachments();
  assert.deepEqual(Object.keys(detached.spatial.attachments).sort(), ['flag', 'lantern'], 'the flag stays on the detached crate');
  assert.deepEqual(detached.spatial.camera, turned.spatial.camera);
  const detachedCargo = detached.sceneComposition.fragments.dock.instances.find(instance => instance.id === 'cargo');
  assert(Math.abs(detachedCargo.x - 42) < 1e-5);
  assert(Math.abs(detachedCargo.y + 16) < 1e-5);
  // Given to the cart, the flag moves to the deck's front corner, turned with the cart.
  await page.getByRole('button', {name: '수레', exact: true}).click();
  await statusShows(/연결 수 2.*수레 자세 -46\.0 \/ 90°.*짐 위치 42\.0, -16\.0, 14\.0.*깃발 위치 -36\.0, -26\.0, 14\.0/);
  assert.equal((await readAttachments()).spatial.attachments.flag.parent, 'cart');
  await page.getByRole('button', {name: '짐 상자', exact: true}).click();
  await cargoLink.click();
  await statusShows(/연결 수 3.*수레 자세 -46\.0 \/ 90°.*짐 위치 -46\.0, -16\.0, 14\.0.*깃발 위치 -46\.0, -12\.0, 28\.0/);
  const relinked = (await readAttachments()).spatial.attachments;
  assert.deepEqual(relinked.cargo, attachmentDocument.spatial.attachments.cargo);
  assert.equal(relinked.flag.parent, 'cargo');
  await page.getByRole('button', {name: '처음 값으로', exact: true}).click();
  await statusShows(attachmentStart);
  assert.equal(await cargoLink.getAttribute('aria-checked'), 'true');
  assert.equal(await page.getByRole('button', {name: '짐 상자', exact: true}).getAttribute('aria-pressed'), 'true');
  for (const name of ['수레 X', '수레 회전', '카메라 회전']) assert.equal(await attachmentNumber(name).inputValue(), '0');
  assert.deepEqual(await readAttachments(), attachmentDocument);
  // Reset and a camera orbit dispatched in one task, before the queued scene apply runs: the later action wins.
  const checkResetOrbitOrder = async (readScene, startCamera) => {
    const resetControl = await page.getByRole('button', {name: '처음 값으로', exact: true}).elementHandle();
    const orbitField = page.locator('.field', {hasText: '카메라 회전'});
    const orbitControl = await orbitField.locator('input[type=range]').elementHandle();
    for (const resetFirst of [true, false]) {
      await page.evaluate(([reset, slider, first]) => {
        if (first) reset.click();
        slider.value = '45';
        slider.dispatchEvent(new Event('input', {bubbles: true}));
        if (!first) reset.click();
        return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      }, [resetControl, orbitControl, resetFirst]);
      assert.equal(await orbitField.locator('input[type=number]').inputValue(), resetFirst ? '45' : '0');
      const camera = (await readScene()).spatial.camera;
      if (resetFirst) assert.notDeepEqual(camera, startCamera);
      else assert.deepEqual(camera, startCamera);
    }
  };
  await checkResetOrbitOrder(readAttachments, attachmentDocument.spatial.camera);
  assert.deepEqual(await readAttachments(), attachmentDocument);

  await page.getByRole('button', {name: '다음 예제: 조명과 그림자'}).click();
  await page.waitForURL(base + '?example=hd2d-shadows');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving attachments releases its context');
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['광원', '태양 방위', '태양 고도', '그림자 원본', '그림자 경계', '사물 그림자', '카메라 회전']);
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  // Shadow triangles: three terrain boxes (36) plus the lantern volume (48) or the lamp quad (2) per pass, and the
  // tree, fence, and villager quads (6) in the sun's pass and in the one point-light face that sees them.
  const sunOnly = /점광원 0태양 1최대 그림자 패스 1그림자 삼각형 90/;
  await statusShows(sunOnly);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const shadowScene = async () => JSON.parse(await page.locator('.dock-scene pre').textContent());
  const startShadowScene = await shadowScene();
  const lightOption = name => page.getByRole('button', {name, exact: true}).click();
  await lightOption('점광원');
  await statusShows(/점광원 1태양 0최대 그림자 패스 6그림자 삼각형 210/);
  await lightOption('혼합');
  const mixedVolume = /점광원 1태양 1최대 그림자 패스 7그림자 삼각형 300/;
  await statusShows(mixedVolume);
  const editShadow = async (name, value) => {
    const field = page.locator('.field', {hasText: name}).locator('input[type=number]');
    await field.fill(value); await field.press('Enter');
  };
  // The scene is static. Capture only the stage after each individual setting reaches the renderer.
  const renderedStage = async () => {
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    return picture();
  };
  const changeAndCompare = async (description, action) => {
    const before = await renderedStage();
    await action();
    assert(!(await renderedStage()).equals(before), description + ' must change the rendered scene');
  };
  // The sun also changes the shading, so compare only the pixels that shadows darken: the stage with and without shadows.
  const shadowImages = async () => {
    const lit = await renderedStage();
    await lightOption('끄기');
    await statusShows(/최대 그림자 패스 0그림자 삼각형 0/);
    const unlit = await renderedStage();
    await lightOption('부피');
    await statusShows(mixedVolume);
    return [lit, unlit];
  };
  const movedShadowPixels = (before, after) => page.evaluate(async images => {
    const decode = async base64 => {
      const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], {type: 'image/png'}));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height), context = canvas.getContext('2d');
      context.drawImage(bitmap, 0, 0);
      return context.getImageData(0, 0, bitmap.width, bitmap.height).data;
    };
    const [lit, unlit, nextLit, nextUnlit] = await Promise.all(images.map(decode));
    const shaded = (on, off, i) => on[i] + on[i + 1] + on[i + 2] + 24 < off[i] + off[i + 1] + off[i + 2];
    let moved = 0;
    for (let i = 0; i < lit.length; i += 4) moved += shaded(lit, unlit, i) !== shaded(nextLit, nextUnlit, i);
    return moved;
  }, [...before, ...after].map(image => image.toString('base64')));
  // About 9,000 to 14,000 pixels change at 832 x 469; the same settings change none.
  const southWest = await shadowImages();
  await editShadow('태양 방위', '45');
  const northEast = await shadowImages();
  assert(await movedShadowPixels(southWest, northEast) > 2000, 'sun azimuth must move the shadows');
  await editShadow('태양 고도', '20');
  assert(await movedShadowPixels(northEast, await shadowImages()) > 2000, 'sun elevation must change the shadows');
  await changeAndCompare('PCF shadow edge', () => lightOption('PCF'));
  await changeAndCompare('billboard caster', () => lightOption('표시 평면'));
  await statusShows(/최대 그림자 패스 7그림자 삼각형 116/);
  // The scenery's quads leave the map when it stops casting.
  await page.getByRole('switch', {name: '사물 그림자'}).click();
  await statusShows(/최대 그림자 패스 7그림자 삼각형 104/);
  assert.equal((await shadowScene()).spatial.billboards.tree.castShadow, false);
  await page.getByRole('switch', {name: '사물 그림자'}).click();
  await statusShows(/최대 그림자 패스 7그림자 삼각형 116/);
  await page.waitForFunction(() => {
    const s = JSON.parse(document.querySelector('.dock-scene pre').textContent).spatial;
    return s.billboards.lamp.castShadow && s.environment.lighting.shadowFilter === 'pcf3';
  });
  const configured = (await shadowScene()).spatial;
  assert.equal(configured.models.volume.castShadow, false);
  assert(Math.abs(configured.environment.lighting.directional.direction.elevation - Math.sin(20 * Math.PI / 180)) < 1e-6);
  assert(Math.abs(configured.environment.lighting.directional.direction.y - Math.SQRT1_2 * Math.cos(20 * Math.PI / 180)) < 1e-6);
  await changeAndCompare('disable shadows', () => lightOption('끄기'));
  await statusShows(/점광원 1태양 1최대 그림자 패스 0그림자 삼각형 0/);
  assert.equal((await shadowScene()).spatial.environment.lighting.directional.shadows, undefined);
  await editShadow('카메라 회전', '30');
  assert.notDeepEqual((await shadowScene()).spatial.camera, startShadowScene.spatial.camera);
  await lightOption('처음 값으로');
  await statusShows(sunOnly);
  assert.deepEqual(await shadowScene(), startShadowScene);
  for (const name of ['태양', '부피', '선명하게']) {
    assert.equal(await page.getByRole('button', {name, exact: true}).getAttribute('aria-pressed'), 'true');
  }
  for (const [name, value] of [['태양 방위', '-135'], ['태양 고도', '35'], ['카메라 회전', '0']]) {
    assert.equal(await page.locator('.field', {hasText: name}).locator('input[type=number]').inputValue(), value);
  }

  await page.getByRole('button', {name: '다음 예제: 화면 효과'}).click();
  await page.waitForURL(base + '?example=hd2d-effects');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving hd2d-shadows releases its context');
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['안개', 'Bloom', 'AO', 'DOF', 'ACES', '분위기', '카메라 회전']);
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'API', '소스', '엔진']);
  const cleanEffects = /켜진 효과 없음Bloom 샘플 예산 0AO 샘플 예산 0DOF 샘플 예산 0보이는 모델 1/;
  await statusShows(cleanEffects);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const effectSource = async () => JSON.parse(await page.locator('.dock-scene pre').textContent());
  const originalEffects = await effectSource();
  const switches = ['안개', 'Bloom', 'AO', 'DOF', 'ACES'];
  const environmentKeys = ['fog', 'bloom', 'ambientOcclusion', 'depthOfField', 'colorGrading'];
  const cleanImage = await renderedStage();
  const budgets = {안개: [0, 0, 0], Bloom: [32, 0, 0], AO: [0, 16, 0], DOF: [0, 0, 13], ACES: [0, 0, 0]};
  for (const name of switches) {
    const toggle = page.getByRole('switch', {name, exact: true});
    await toggle.click();
    const [bloom, occlusion, focus] = budgets[name];
    await statusShows(new RegExp(`켜진 효과 ${name}Bloom 샘플 예산 ${bloom}AO 샘플 예산 ${occlusion}DOF 샘플 예산 ${focus}보이는 모델 1`));
    assert(!(await renderedStage()).equals(cleanImage), name + ' alone must change the rendered scene');
    await toggle.click();
    await statusShows(cleanEffects);
    assert((await renderedStage()).equals(cleanImage), name + ' must restore the clean scene when disabled');
  }
  for (const [i, name] of switches.entries()) {
    await page.getByRole('switch', {name, exact: true}).click();
    await statusShows(new RegExp('켜진 효과 ' + switches.slice(0, i + 1).join(' \\+ ') + 'Bloom 샘플'));
    assert((await effectSource()).spatial.environment[environmentKeys[i]], name + ' is present in the applied scene');
  }
  await statusShows(/Bloom 샘플 예산 32AO 샘플 예산 16DOF 샘플 예산 13보이는 모델 1/);
  const effectAngle = page.locator('.field', {hasText: '카메라 회전'}).locator('input[type=number]');
  await effectAngle.fill('-25'); await effectAngle.press('Enter');
  await page.getByRole('switch', {name: 'DOF', exact: true}).click();
  await statusShows(/켜진 효과 안개 \+ Bloom \+ AO \+ ACES.*DOF 샘플 예산 0/);
  assert.notDeepEqual((await effectSource()).spatial.camera, originalEffects.spatial.camera);
  await page.getByRole('button', {name: '처음 값으로', exact: true}).click();
  await statusShows(cleanEffects);
  assert.deepEqual(await effectSource(), originalEffects);
  for (const name of switches) assert.equal(await page.getByRole('switch', {name, exact: true}).getAttribute('aria-checked'), 'false');
  assert.equal(await effectAngle.inputValue(), '0');
  // A mood turns on its set of effects and turns the rest off.
  const effectMood = name => page.getByRole('button', {name, exact: true}).click();
  const checkedEffects = async () => (await Promise.all(switches.map(async name =>
    await page.getByRole('switch', {name, exact: true}).getAttribute('aria-checked') === 'true' ? name : ''))).filter(Boolean);
  await effectMood('등불 밤');
  await statusShows(/켜진 효과 Bloom \+ AO \+ ACESBloom 샘플 예산 32AO 샘플 예산 16DOF 샘플 예산 0/);
  assert.deepEqual(await checkedEffects(), ['Bloom', 'AO', 'ACES']);
  await effectMood('안개 낀 새벽');
  await statusShows(/켜진 효과 안개 \+ ACESBloom 샘플 예산 0AO 샘플 예산 0/);
  assert.deepEqual(Object.keys((await effectSource()).spatial.environment).filter(key => environmentKeys.includes(key)).sort(), ['colorGrading', 'fog']);
  await effectMood('모두 끄기');
  await statusShows(cleanEffects);
  assert.deepEqual(await checkedEffects(), []);

  await checkResetOrbitOrder(effectSource, originalEffects.spatial.camera);

  await page.getByRole('button', {name: '다음 예제: 벽돌 깨기'}).click();
  await page.waitForURL(base + '?example=breakout');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.equal(await liveContexts(page), 1, 'leaving hd2d-effects releases its context');
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', '게임 데모', '벽돌 깨기']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['공 속도', '패들 너비', '벽돌 줄']);
  assert.equal(await page.locator('.game-banner').textContent(), '클릭하거나 Space를 눌러 발사');
  await statusShows(/점수 0.*목숨 3.*벽돌 48.*공 1.*효과 없음.*입자 0/);
  const pauseButton = page.getByRole('button', {name: '일시정지'});
  assert.equal(await pauseButton.isVisible(), true, 'a game shows pause in the play bar');
  await page.getByRole('button', {name: '표시'}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => item.getAttribute('aria-checked'))), ['false', 'false']);
  await page.keyboard.press('Escape');
  await page.getByRole('tab', {name: /^이벤트/}).click();
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('Space');
  await logged('발사ball · 18°');
  assert.equal(await page.locator('.game-banner').isHidden(), true);
  await page.waitForFunction(() => /벽돌 깨짐ball ↔ brick_4_5 · \+10/.test(document.querySelector('.event-log').textContent), null, {timeout: 15000});
  await statusShows(/점수 10.*벽돌 47.*입자 (1[0-2]|[1-9])(?!\d)/);
  // Pausing stops the ball; the picture holds still until it resumes.
  await pauseButton.click();
  const resumeButton = page.getByRole('button', {name: '계속'});
  assert.equal(await resumeButton.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.game-banner').textContent(), '일시정지');
  const still = await page.locator('.stage').screenshot();
  await page.waitForTimeout(400);
  assert.deepEqual(await page.locator('.stage').screenshot(), still, 'nothing moves while paused');
  await resumeButton.click();
  await page.waitForFunction(() => /놓침ball ↔ miss · 2\/3/.test(document.querySelector('.event-log').textContent), null, {timeout: 15000});
  await statusShows(/목숨 2.*입자 0/);
  assert.equal(await page.locator('.game-banner').textContent(), '클릭하거나 Space를 눌러 발사');
  // brick_4_5 dropped the wide-paddle capsule; it falls onto the paddle left in the middle after the miss.
  await logged('아이템넓은 패들');
  await statusShows(/공 1.*효과 넓은 패들 (10|9)초/);
  assert.match(await page.locator('.game-score').nth(1).textContent(), /^넓은 패들 (10|9)초$/);
  await page.screenshot({path: resolve(run, 'breakout-1440.png')});
  // A wider paddle starts a new game with every brick back.
  await page.getByRole('button', {name: '넓게'}).click();
  await page.getByRole('tab', {name: '씬 파일'}).click();
  await page.waitForFunction(() => /"width": 112/.test(document.querySelector('.dock-panel').textContent));
  const breakoutScene = await page.locator('.dock-scene pre').textContent();
  assertSceneFit(breakoutScene);
  // The steel bricks, and the wide paddle, extra balls and capsules that wait outside the field.
  const breakoutIds = JSON.parse(breakoutScene).sceneComposition.fragments.main.instances.map(instance => instance.id);
  for (const id of ['steel_2_2', 'steel_2_7', 'paddle_big', 'ball_2', 'ball_3', 'capsule_wide', 'capsule_multi', 'capsule_slow']) assert(breakoutIds.includes(id), id);
  await statusShows(/점수 0.*목숨 3.*벽돌 48.*공 1.*효과 없음.*입자 0/);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await page.waitForTimeout(100);
  assert.equal(await page.getByRole('button', {name: '보통'}).getAttribute('aria-pressed'), 'true');
  const breakoutCanvas = page.locator('.ex-canvas');
  const paddleLeft = async () => {
    const {width, height, pixels} = decodePng(await breakoutCanvas.screenshot());
    let left = width;
    for (let y = Math.floor(height * .6); y < height; y++) {
      for (let x = 0; x < left; x++) {
        const i = 4 * (y * width + x), r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
        if (r >= 210 && g >= 125 && g <= 235 && b <= 180 && r - g >= 23 && g - b >= 30) left = x;
      }
    }
    assert.ok(left < width, 'the orange paddle is visible');
    return left;
  };
  const initialPaddle = await paddleLeft();
  const board = await breakoutCanvas.boundingBox();
  await page.mouse.move(board.x + board.width * .28, board.y + board.height * .82);
  assert.ok(await paddleLeft() < initialPaddle, 'the pointer steered the paddle left');
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await page.getByRole('tab', {name: /^이벤트/}).click();
  assert.equal(await paddleLeft(), initialPaddle, 'reset releases the pointer target and centers the paddle');
  await page.getByRole('button', {name: '지우기', exact: true}).click();
  await breakoutCanvas.focus();
  await page.keyboard.press('Space');
  await logged('발사ball · 18°');
  await page.getByRole('button', {name: '다음 예제: 핀볼'}).click();
  await page.waitForURL(base + '?example=pinball');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving breakout releases its context');
  // Pinball on a night-harbor table: flippers on revolute joints swung by their motors, buoy bumpers and slingshots
  // that kick, lane sensors that light up, and three balls. A full one-second pull always launches the same way,
  // through lane 1 and into bumper 1.
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', '게임 데모', '핀볼']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['범퍼 튕김', '플리퍼 속도', '소리']);
  assert.equal(await page.locator('.game-banner').textContent(), 'Space를 누르고 있다가 떼면 공이 나갑니다');
  await statusShows(/점수 0(?!\d).*공 1 \/ 3.*플런저 0%.*왼쪽 플리퍼 -29°.*오른쪽 플리퍼 -29°.*범퍼 맞힘 0(?!\d).*공 속도 0(?!\d)/);
  await page.getByRole('tab', {name: /^이벤트/}).click();
  const pinballCanvas = page.locator('.ex-canvas');
  await pinballCanvas.focus();
  // Holding a flipper key turns its joint's motor until the angle limit stops it; letting go brings it back down.
  // The first key also unlocks the audio and loads the hit sounds.
  const pinballSounds = Promise.all(['bell', 'snap', 'flip', 'tick'].map(name => page.waitForRequest(base + 'examples/pinball/' + name + '.wav')));
  await page.keyboard.down('ArrowLeft');
  await statusShows(/왼쪽 플리퍼 26°.*오른쪽 플리퍼 -29°/);
  await page.keyboard.up('ArrowLeft');
  await statusShows(/왼쪽 플리퍼 -29°/);
  await pinballSounds;
  await page.keyboard.down('KeyD');
  await statusShows(/왼쪽 플리퍼 -29°.*오른쪽 플리퍼 26°/);
  await page.keyboard.up('KeyD');
  await statusShows(/오른쪽 플리퍼 -29°/);
  // Space pulls the plunger; a full pull fires the ball up the lane, through lane 1 and into bumper 1, which scores.
  await page.keyboard.down('Space');
  await statusShows(/플런저 100%/);
  await page.keyboard.up('Space');
  await logged('발사ball 1 · 100% · 1000');
  assert.equal(await page.locator('.game-banner').isHidden(), true);
  await logged('레인 불lane-1 · +50');
  await logged('범퍼bumper-1 · +100');
  await statusShows(/점수 1[5-9]0.*범퍼 맞힘 1(?!\d)/);
  // Pausing holds the ball and the flippers where they are.
  await page.getByRole('button', {name: '일시정지'}).click();
  assert.equal(await page.locator('.game-banner').textContent(), '일시정지');
  const pinballStill = await page.locator('.stage').screenshot();
  await page.waitForTimeout(400);
  assert.deepEqual(await page.locator('.stage').screenshot(), pinballStill, 'nothing moves while paused');
  await page.getByRole('button', {name: '계속'}).click();
  // The scene file: the flipper joints with their limits and motors, and the bodies' collision settings.
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const pinballScene = await page.locator('.dock-scene pre').textContent();
  assertSceneFit(pinballScene);
  const pinballDocument = JSON.parse(pinballScene);
  assert.deepEqual(['left-flipper', 'right-flipper'].map(id => pinballDocument.physics.joints[id].kind.limits), [[-0.45, 0.5], [-0.5, 0.45]]);
  assert.equal(pinballDocument.physics.joints['left-flipper'].kind.motor.maxForce, 1000000000);
  const pinballBodies = Object.fromEntries(pinballDocument.sceneComposition.fragments.main.instances
    .filter(item => item.props.components.body).map(item => [item.id, item.props.components.body]));
  assert.equal(pinballBodies.ball.ccd, true);
  assert.deepEqual(['left-flipper', 'right-flipper'].map(id => pinballBodies[id].collider.mask), [1, 1]);
  assert.deepEqual(['lane-1', 'lane-2', 'lane-3', 'drain'].map(id => pinballBodies[id].collider.sensor), [true, true, true, true]);
  assert.equal(pinballBodies['bumper-1'].collider.restitution, 0.9);
  // A new game: the score, the balls and the lamps start over with the ball back on the plunger.
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/점수 0(?!\d).*공 1 \/ 3.*범퍼 맞힘 0(?!\d)/);
  assert.equal(await page.locator('.game-banner').textContent(), 'Space를 누르고 있다가 떼면 공이 나갑니다');
  await page.waitForFunction(() => /공 속도 0(?!\d)/.test(document.querySelector('.sb').textContent));
  // "표시": the colliders' outlines over the table.
  const pinballPlain = await picture();
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['충돌체:false']);
  await page.getByRole('menuitemcheckbox', {name: '충돌체'}).click();
  await page.keyboard.press('Escape');
  let pinballOutlined = false;
  for (let tries = 0; tries < 20 && !pinballOutlined; tries++) {
    await page.waitForTimeout(100);
    pinballOutlined = !(await picture()).equals(pinballPlain);
  }
  assert(pinballOutlined, 'the collider outlines show over the table');

  await page.getByRole('button', {name: '다음 예제: 투석기와 탑'}).click();
  await page.waitForURL(base + '?example=catapult');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.equal(await liveContexts(page), 1, 'leaving pinball releases its context');
  // Catapult and tower: a timber tower asleep until something hits it, clay pots that break on a hard hit, a tip or a
  // fall, and lanterns on joints that snap past their break force. One tick per frame, and the tower lies still until
  // the stone arrives, so every throw plays out the same.
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', '게임 데모', '투석기와 탑']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['당기는 힘', '돌 무게']);
  assert.equal(await page.locator('.game-banner').textContent(), '투석기에서 뒤로 끌었다 놓으세요');
  // The tower starts asleep and stays so through the contacts the first tick finds, so nothing has hit anything yet.
  await statusShows(/점수 0(?!\d).*투석기 장전됨.*남은 돌 4 \/ 4.*깨진 항아리 0 \/ 3.*끊어진 줄 0 \/ 2.*잠든 몸체 14.*가장 센 충격 0(?!\d)/);
  const catapultCanvas = page.locator('.ex-canvas');
  const catapultAt = async (x, y) => { const box = await catapultCanvas.boundingBox(); return [box.x + box.width * x / 640, box.y + box.height * y / 384]; };
  const catapultLogged = pattern => page.waitForFunction(source => [...document.querySelectorAll('.event-log tbody tr')]
    .some(row => new RegExp(source).test(row.textContent.replace(/^[\d.]+/, ''))), pattern.source, {timeout: 20000});
  await page.getByRole('tab', {name: /^이벤트/}).click();
  // From the keyboard: the aim starts as a 45° throw at two thirds of the pull; ← seven times pulls it all the way.
  await catapultCanvas.focus();
  for (let step = 0; step < 7; step++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Space');
  await catapultLogged(/^발사stone-1 · 45° · 792$/);
  assert.equal(await page.locator('.game-banner').isHidden(), true);
  // Paused in flight, the stone hangs where it is.
  await page.getByRole('button', {name: '일시정지'}).click();
  assert.equal(await page.locator('.game-banner').textContent(), '일시정지');
  const catapultStill = await page.locator('.stage').screenshot();
  await page.waitForTimeout(400);
  assert.deepEqual(await page.locator('.stage').screenshot(), catapultStill, 'nothing moves while paused');
  await page.getByRole('button', {name: '계속'}).click();
  // The full pull clears the top floor: the top pot breaks on the hit and both lantern cords snap.
  await catapultLogged(/^항아리 깨짐pot-3 · \d+ · \+100$/);
  await catapultLogged(/^줄 끊어짐lantern-1 · \d+ · \+50$/);
  await catapultLogged(/^줄 끊어짐lantern-2 · \d+ · \+50$/);
  // Once the stone comes to rest the next one loads. A flatter throw into the middle floor brings the rest down.
  await statusShows(/점수 200.*투석기 장전됨.*남은 돌 3 \/ 4.*깨진 항아리 1 \/ 3.*끊어진 줄 2 \/ 2/);
  // The stone loads while the tower is still settling, so a throw right away hits a pile that differs with the
  // smoke's timing; it sometimes left the tower standing. Once all 13 remaining tower bodies sleep again, the pile is
  // the same every run and so is the throw. Settling counts ticks (one a frame), about 12 s at 60 FPS, so a slow
  // machine gets more time.
  await page.waitForFunction(() => /잠든 몸체 13(?!\d)/.test(document.querySelector('.sb').textContent), undefined, {timeout: 60000});
  await catapultCanvas.focus();
  for (let step = 0; step < 4; step++) await page.keyboard.press('ArrowLeft');
  for (let step = 0; step < 6; step++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await catapultLogged(/^발사stone-2 · 33° · 684$/);
  await catapultLogged(/^탑 함락800 · \+400$/);
  await statusShows(/점수 800.*투석기 함락.*남은 돌 2 \/ 4.*깨진 항아리 3 \/ 3/);
  assert.equal(await page.locator('.game-banner').textContent(), '탑 함락! 누르면 새 판');
  // The scene file: the lantern cords' break force above the first tick's reaction, and stones heavier than timber.
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const catapultScene = await page.locator('.dock-scene pre').textContent();
  assertSceneFit(catapultScene);
  const catapultDocument = JSON.parse(catapultScene);
  assert.deepEqual(['lantern-1-cord', 'lantern-2-cord'].map(id => catapultDocument.physics.joints[id].breakForce), [30000, 30000]);
  const catapultBodies = Object.fromEntries(catapultDocument.sceneComposition.fragments.main.instances
    .filter(item => item.props.components.body).map(item => [item.id, item.props.components.body]));
  assert.equal(Object.values(catapultBodies).filter(body => body.kind === 'dynamic').length, 18);
  assert.deepEqual([catapultBodies['stone-1'].collider.density, catapultBodies['plank-1'].collider.density], [0.008, 0.003]);
  assert.equal(catapultBodies.yard.collider.shape.parts.length, 2);
  // Space after the round starts a new one: the tower rebuilt and asleep, four stones.
  await page.getByRole('tab', {name: /^이벤트/}).click();
  await catapultCanvas.focus();
  await page.keyboard.press('Space');
  await statusShows(/점수 0(?!\d).*투석기 장전됨.*남은 돌 4 \/ 4.*깨진 항아리 0 \/ 3.*잠든 몸체 14/);
  assert.equal(await page.locator('.game-banner').textContent(), '투석기에서 뒤로 끌었다 놓으세요');
  // Dragged the wrong way, every stone flies off to the left; after the fourth the round ends.
  for (let stone = 1; stone <= 4; stone++) {
    await statusShows(new RegExp(`투석기 장전됨.*남은 돌 ${5 - stone} \\/ 4`));
    const [fromX, fromY] = await catapultAt(100, 248), [toX, toY] = await catapultAt(190, 248);
    await page.mouse.move(fromX, fromY);
    await page.mouse.down();
    await page.mouse.move(toX, toY, {steps: 6});
    await page.mouse.up();
    await catapultLogged(new RegExp(`^발사stone-${stone} · 180° · 810$`));
  }
  await catapultLogged(/^돌 다 씀0$/);
  assert.equal(await page.locator('.game-banner').textContent(), '돌을 다 썼습니다. 누르면 새 판');
  await statusShows(/투석기 돌 없음.*남은 돌 0 \/ 4/);
  // The heavy stone and a reset: the choice goes back to normal and the round starts over.
  await page.getByRole('button', {name: '무거움', exact: true}).click();
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/점수 0(?!\d).*투석기 장전됨.*남은 돌 4 \/ 4.*잠든 몸체 14/);
  assert.equal(await page.getByRole('button', {name: '보통', exact: true}).getAttribute('aria-pressed'), 'true');
  // "표시": the sleep marks and the throw path drawn over the yard, and the colliders.
  const catapultInk = () => page.locator('.catapult-marks').evaluate(sheet => {
    const data = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data;
    let ink = 0;
    for (let index = 3; index < data.length; index += 4) if (data[index] > 0) ink++;
    return ink;
  });
  const catapultMarks = await catapultInk();
  assert(catapultMarks > 0, 'the sleeping tower shows its marks');
  await page.getByRole('button', {name: '표시', exact: true}).click();
  assert.deepEqual(await page.getByRole('menuitemcheckbox').evaluateAll(items => items.map(item => `${item.textContent}:${item.getAttribute('aria-checked')}`)),
    ['날아갈 길:true', '잠든 몸체:true', '충돌체:false']);
  await page.getByRole('menuitemcheckbox', {name: '잠든 몸체'}).click();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  assert(await catapultInk() < catapultMarks, 'turning the sleep marks off clears them');

  await page.getByRole('button', {name: '다음 예제: 플랫포머'}).click();
  await page.waitForURL(base + '?example=platformer');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.equal(await liveContexts(page), 1, 'leaving the catapult releases its context');
  assert.deepEqual(await page.locator('.crumbs .crumb').allTextContents(), ['예제', '게임 데모', '플랫포머']);
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '이벤트', '씬 파일', 'API', '소스', '엔진']);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['중력']);
  await statusShows(/상태 땅.*위치 80, 296.*카메라 X 320.*진행 6%.*낙하 0.*별 조각 0 \/ 8.*체크포인트 아직/);
  const platformerCanvas = page.locator('.ex-canvas');
  const platformerX = (low, high) => page.waitForFunction(([min, max]) => {
    const x = Number(document.querySelector('.sb').textContent.match(/위치 (-?\d+),/)?.[1]);
    return x >= min && x <= max;
  }, [low, high]);
  const resetPlatformer = () => page.getByRole('button', {name: '처음 값으로'}).click();
  const gravity = page.locator('.field', {hasText: '중력'}).locator('input[type=number]');
  await gravity.fill('1400'); await gravity.press('Enter');
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const platformerScene = page.locator('.dock-scene pre');
  const sceneGravity = value => page.waitForFunction(expected => {
    const source = document.querySelector('.dock-scene pre')?.textContent;
    return source && JSON.parse(source).physics.gravity[1] === expected;
  }, value);
  await sceneGravity(1400);
  assertSceneFit(await platformerScene.textContent());
  await resetPlatformer();
  await sceneGravity(1600);
  assert.equal(await gravity.inputValue(), '1600');
  await page.getByRole('tab', {name: /^이벤트/}).click();

  // Stepping off the edge without jumping returns to the start.
  await platformerCanvas.click();
  await page.keyboard.down('ArrowRight');
  await logged('출발점으로 복귀robot');
  await page.keyboard.up('ArrowRight');
  await statusShows(/낙하 1/);
  await resetPlatformer();
  await statusShows(/위치 80, 296.*낙하 0/);

  // The spring pad left of the start throws the robot straight up to the sky shard.
  await platformerCanvas.click();
  await page.keyboard.down('ArrowLeft');
  await logged('점프대robot ↔ spring');
  await logged('별 조각robot ↔ gem-1 · 1/8');
  await page.keyboard.up('ArrowLeft');
  assert.equal(await page.locator('.game-score').textContent(), '별 조각 1 / 8');
  await resetPlatformer();
  await statusShows(/위치 80, 296.*별 조각 0 \/ 8/);
  // Past the flag, a fall restarts at the flag, and the scene applied again leaves out the shards taken.
  await platformerCanvas.click();
  await page.keyboard.down('ArrowRight');
  await platformerX(285, 356);
  await page.keyboard.press('Space');
  await platformerX(660, 720);
  await page.keyboard.up('ArrowRight');
  await logged('깃발 올림robot ↔ checkpoint');
  await page.keyboard.down('ArrowLeft');
  await logged('깃발로 복귀robot');
  await page.keyboard.up('ArrowLeft');
  await statusShows(/위치 660, 280.*낙하 1.*체크포인트 지남/);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  const respawned = JSON.parse(await platformerScene.textContent()).sceneComposition.fragments.main.instances;
  const respawnedItem = id => respawned.find(item => item.id === id);
  assert.deepEqual([respawnedItem('robot').x, respawnedItem('robot').y], [660, 280]);
  assert.equal(respawnedItem('checkpoint').props.components.visual.animationSet.initialClip, 1);
  assert(!respawnedItem('gem-2') && !respawnedItem('gem-4') && respawnedItem('gem-1') && respawnedItem('beetle'), 'the shards taken are left out');
  await resetPlatformer();
  await statusShows(/위치 80, 296.*낙하 0.*별 조각 0 \/ 8.*체크포인트 아직/);
  await page.getByRole('tab', {name: /^이벤트/}).click();

  // Jump the first gap, ride the lift across the second and finish at the beacon.
  await platformerCanvas.click();
  await page.keyboard.down('ArrowRight');
  await platformerX(285, 356);
  await page.keyboard.press('Space');
  await platformerX(690, 766);
  await page.keyboard.press('Space');
  await platformerX(851, 920);
  await page.keyboard.up('ArrowRight');
  // The lift spans X 830–936; braking can leave the robot either side of X 900.
  await statusShows(/상태 발판.*카메라 X (8[3-9]\d|9[0-3]\d)/);
  await logged('발판 탑승robot ↔ lift');
  const platformerPause = page.getByRole('button', {name: '일시정지'});
  await platformerPause.click();
  const stoppedLift = await page.locator('.stage').screenshot();
  await page.waitForTimeout(400);
  assert.deepEqual(await page.locator('.stage').screenshot(), stoppedLift, 'the lift holds its position while paused');
  await page.getByRole('button', {name: '계속'}).click();
  await platformerCanvas.click();
  await page.keyboard.down('ArrowRight');
  await page.keyboard.press('Space');
  await statusShows(/상태 도착.*카메라 X 1200.*진행 100%/);
  await page.keyboard.up('ArrowRight');
  await logged('도착robot ↔ beacon');
  await statusShows(/별 조각 [3-8] \/ 8.*체크포인트 지남/);
  await resetPlatformer();
  await statusShows(/상태 땅.*위치 80, 296.*진행 6%.*낙하 0.*별 조각 0 \/ 8.*체크포인트 아직/);
  await page.getByRole('button', {name: '다음 예제: 탑다운 슈터'}).click();
  await page.waitForURL(base + '?example=topdown-shooter');
  await page.waitForSelector('.dot[data-state=running]');
  assert.equal(await liveContexts(page), 1, 'leaving the platformer releases its context');
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['설명', '씬 파일', 'Game Spec', 'API', '소스', '엔진']);
  await statusShows(/게임 상태 대기.*점수 0.*웨이브 1.*웨이브 시간 0.0 s.*화면 내 적 0.*화면 내 탄 0.*플레이어 위치 800, 480/);
  const shooterSceneTab = page.getByRole('tab', {name: '씬 파일'});
  await shooterSceneTab.click();
  const shooterScene = JSON.parse(await page.locator('.dock-scene pre').textContent());
  assert.deepEqual(shooterScene.display.fit, {width: 960, height: 576});
  assert.equal(shooterScene.gameSpec, 'examples/topdown-shooter/public/game.json');
  const gameSpecTab = page.getByRole('tab', {name: 'Game Spec', exact: true});
  await gameSpecTab.click();
  const originalGameSpec = JSON.parse(await readFile('examples/topdown-shooter/public/game.json', 'utf8'));
  const activeGameSpec = () => page.locator('.dock-scene pre').textContent().then(JSON.parse);
  assert.deepEqual(await activeGameSpec(), originalGameSpec);
  await page.locator('.tb-language').selectOption('en');
  await page.getByText('This is the Game Spec used by the current game.', {exact: true}).waitFor();
  assert.deepEqual(await activeGameSpec(), originalGameSpec);
  await page.locator('.tb-language').selectOption('ko');
  await gameSpecTab.click();

  const shooterCanvas = page.locator('.ex-canvas');
  await shooterCanvas.click();
  await statusShows(/게임 상태 진행 중.*웨이브 1/);
  await page.keyboard.down('ArrowRight');
  try { await statusShows(/플레이어 위치 8[3-9]\d, 480/); }
  finally { await page.keyboard.up('ArrowRight'); }
  const range = await shooterCanvas.boundingBox();
  await page.mouse.move(range.x + range.width * .52, range.y + range.height * .94);
  await page.mouse.down();
  try {
    await statusShows(/웨이브 1.*화면 내 탄 [1-9]\d*/);
    await statusShows(/웨이브 1.*화면 내 적 [1-9]\d*/);
    await statusShows(/점수 [1-9]\d*.*웨이브 1/);
    // Each new bullet flashes at the muzzle: a particle over the arena.
    await statusShows(/화면 내 탄 [1-9]\d*.*입자 [1-9]\d*/);
  } finally { await page.mouse.up(); }

  await page.getByRole('button', {name: '일시정지', exact: true}).click();
  await page.getByText('일시정지', {exact: true}).waitFor();
  const shooterPaused = await page.locator('.sb').textContent();
  const drawsBeforePause = await page.evaluate(() => window.__draws);
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.sb').textContent(), shooterPaused, 'pausing holds the native wave clock');
  assert.equal(await page.evaluate(() => window.__draws), drawsBeforePause);
  const canvasSize = () => shooterCanvas.evaluate(c => [c.width, c.height]);
  const pausedSize = await canvasSize();
  await page.setViewportSize({width: 1100, height: 900});
  await page.waitForFunction(width => document.querySelector('.ex-canvas').clientWidth * devicePixelRatio !== width, pausedSize[0]);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  assert.deepEqual(await canvasSize(), pausedSize, 'resizing preserves the paused drawing buffer');
  const stillFrame = decodePng(await shooterCanvas.screenshot());
  const colors = new Set();
  for (let y = Math.floor(stillFrame.height * .15); y < stillFrame.height * .3; y++) {
    for (let x = Math.floor(stillFrame.width * .16); x < stillFrame.width * .84; x++) {
      const i = 4 * (y * stillFrame.width + x);
      colors.add((stillFrame.pixels[i] << 16) | (stillFrame.pixels[i + 1] << 8) | stillFrame.pixels[i + 2]);
    }
  }
  assert.ok(colors.size > 10, 'the resized canvas still shows the paused arena');
  assert.equal(await page.locator('.sb').textContent(), shooterPaused);
  assert.equal(await page.evaluate(() => window.__draws), drawsBeforePause);
  await page.getByRole('button', {name: '계속', exact: true}).click();
  await page.waitForFunction(() => {
    const c = document.querySelector('.ex-canvas');
    return Math.abs(c.width - c.clientWidth * devicePixelRatio) <= 1;
  });
  await page.setViewportSize(desktopSize);
  await page.waitForFunction(status => document.querySelector('.sb').textContent !== status, shooterPaused);
  await page.getByRole('button', {name: '처음 값으로'}).click();
  await statusShows(/게임 상태 대기.*점수 0.*웨이브 1.*웨이브 시간 0.0 s.*화면 내 적 0.*화면 내 탄 0.*플레이어 위치 800, 480.*폭발 0.*입자 0/);
  await gameSpecTab.click();
  assert.deepEqual(await activeGameSpec(), originalGameSpec);
  await page.locator('.brand').click(); await page.waitForSelector('.home');
  await released(page, 'leaving the top-down shooter');

  for (const [id, model] of [['hd2d-shadows', 'lantern'], ['hd2d-effects', 'window']]) {
    heldAssetPath = prefix + 'examples/' + id + '/' + model + '.glb';
    const modelUrl = new URL(heldAssetPath, base).href;
    await page.route(modelUrl, route => route.continue());
    try {
      await Promise.all([page.waitForRequest(modelUrl), page.locator('.card[href="?example=' + id + '"]').click()]);
      assert.equal(await page.locator('.dot').getAttribute('data-state'), 'loading');
      const [failure] = await Promise.all([
        page.waitForEvent('requestfailed', request => request.url() === modelUrl),
        page.locator('.brand').click(),
      ]);
      assert.equal(failure.failure()?.errorText, 'net::ERR_ABORTED');
      await page.waitForSelector('.home');
      await released(page, 'leaving while the ' + id + ' model loads');
    } finally {
      heldAssetPath = undefined;
      await page.unroute(modelUrl);
    }
  }

  await checkPlatformerJumpWhileSteering(browser, base);

  // Touch controls must work within both narrow viewport widths.
  await checkMovementJumpWithLimitChange(browser, base);
  await checkInputFocus(browser, base);
  const platformerTouch = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, locale: 'ko-KR'});
  try {
    const touchPage = await platformerTouch.newPage();
    for (const width of [390, 320]) {
      await touchPage.setViewportSize({width, height: 844});
      await touchPage.goto(base + '?example=platformer');
      await touchPage.waitForSelector('.dot[data-state=running]', {timeout: 30000});
      assert.equal(await overflow(touchPage), false, `platformer overflow at ${width}`);
      await touchPage.waitForFunction(() => /상태 땅/.test(document.querySelector('.sb').textContent));
      await touchPage.getByRole('button', {name: 'Jump'}).tap();
      await touchPage.waitForFunction(() => /상태 공중/.test(document.querySelector('.sb').textContent));

      await touchPage.goto(base + '?example=hd2d-movement');
      await touchPage.waitForSelector('.dot[data-state=running]', {timeout: 30000});
      assert.equal(await overflow(touchPage), false, `HD-2D overflow at ${width}`);
      await touchPage.waitForFunction(() => /층 0.*위치 0\.0, -64\.0/.test(document.querySelector('.sb').textContent));
      const stick = touchPage.getByRole('application', {name: '캐릭터 이동'});
      await stick.scrollIntoViewIfNeeded();
      const stickBox = await stick.boundingBox();
      const spatialTouch = await platformerTouch.newCDPSession(touchPage);
      const touchAt = y => [{x: stickBox.x + stickBox.width / 2, y}];
      const centerY = stickBox.y + stickBox.height / 2;
      try {
        await spatialTouch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: touchAt(centerY)});
        await spatialTouch.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: touchAt(centerY - 26)});
        await touchPage.waitForFunction(() => /층 0.*위치 0\.0, -(?:6[0-3]|[1-5]\d|\d)\.\d/.test(document.querySelector('.sb').textContent));
      } finally {
        await spatialTouch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
        await spatialTouch.detach();
      }

      await touchPage.goto(base + '?example=topdown-shooter');
      await touchPage.waitForSelector('.dot[data-state=running]', {timeout: 30000});
      assert.equal(await overflow(touchPage), false, `shooter overflow at ${width}`);
      await touchPage.locator('.ex-canvas').tap();
      await touchPage.waitForFunction(() => /게임 상태 진행 중/.test(document.querySelector('.sb').textContent));
      const fire = await touchPage.getByRole('button', {name: '발사', exact: true}).boundingBox();
      const touch = await platformerTouch.newCDPSession(touchPage);
      try {
        await touch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: fire.x + fire.width / 2, y: fire.y + fire.height / 2}]});
        await touchPage.waitForFunction(() => /화면 내 탄 [1-9]/.test(document.querySelector('.sb').textContent));
      } finally {
        await touch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
        await touch.detach();
      }
    }
  } finally {
    await platformerTouch.close();
  }

  // Former example addresses lead to the site.
  for (const route of formerRoutes) {
    await page.goto(base + route + '/');
    await page.waitForURL(base); await page.waitForSelector('.home');
  }

  // Narrow screens: the page scrolls and the list is a drawer.
  for (const width of [1024, 390, 320]) {
    await page.setViewportSize({width, height: 844}); await page.goto(base); await page.waitForSelector('.home');
    assert.equal(await overflow(page), false, `overflow at ${width}`);
    if (width === 1024) { assert.equal(await page.locator('.browser').isVisible(), true); }
    // The example screen: run first, then what to try and look at, then the dock.
    await page.goto(base + '?example=sprite'); await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
    assert.equal(await overflow(page), false, `example overflow at ${width}`);
    // Folding is for wide screens: fold the inspector here, and narrow screens still show all of it.
    if (width === 1024) await page.getByRole('button', {name: '인스펙터 접기'}).click();
    if (width < 900) {
      const top = async selector => (await page.locator(selector).boundingBox()).y;
      assert(await top('.viewport') < await top('.inspector') && await top('.inspector') < await top('.dock'), `example order at ${width}`);
      assert.equal(await page.locator('.insp-body').isVisible(), true, `the inspector is whole at ${width}`);
      assert.equal(await page.locator('.splitter:visible, .panel-toggle:visible').count(), 0, `no splitters or fold buttons at ${width}`);
    }
    await page.screenshot({path: resolve(run, `sprite-${width}.png`), fullPage: true});
    if (width === 320) {
      await language.selectOption('en');
      const bounds = await language.boundingBox();
      assert(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width, 'the language selector fits at 320px');
      assert((await page.getByRole('searchbox', {name: 'Search Examples'}).boundingBox()).width >= 64, 'search has room at 320px');
      await page.getByRole('tab', {name: 'About', exact: true}).click();
      assert.equal(await overflow(page), false, 'the English example fits at 320px');
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({path: resolve(run, 'sprite-en-320.png'), fullPage: true});
      await language.selectOption('ko');
    }
    await page.goto(base); await page.waitForSelector('.home');
    if (width === 1024) continue;
    const menu = page.locator('.tb-menu');
    assert.equal(await menu.isVisible(), true); assert.equal(await page.locator('.browser').isVisible(), false);
    await menu.click();
    assert.equal(await menu.getAttribute('aria-expanded'), 'true');
    await page.locator('.browser').waitFor({state: 'visible'});
    assert(await page.evaluate(() => document.activeElement?.closest('.browser') !== null), 'the drawer takes focus');
    await page.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    assert(await page.evaluate(() => document.activeElement?.classList.contains('tb-menu')), 'focus returns to the menu button');
    // Outside the drawer (at most 300px wide), the scrim closes it.
    await menu.click(); await page.locator('.scrim').click({position: {x: width - 8, y: 400}});
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    await page.screenshot({path: resolve(run, `home-${width}.png`), fullPage: true});
  }

  // Breakout combines the pause and display controls in one play bar.
  await page.setViewportSize({width: 320, height: 844});
  await page.goto(base + '?example=breakout');
  await page.waitForSelector('.dot[data-state=running]', {timeout: 30000});
  assert.equal(await overflow(page), false, 'Breakout fits at 320px with pause and display controls');
  const narrowFullscreen = await page.getByRole('button', {name: '전체 화면', exact: true}).boundingBox();
  assert(narrowFullscreen && narrowFullscreen.x + narrowFullscreen.width <= 320, 'the fullscreen control fits');

  // Spatial examples on WebGPU. SwiftShader cannot present to a canvas, so the capture shim gives the renderer an
  // offscreen target; shaders, buffers, model uploads and draws are real WebGPU. A model that was not preloaded
  // stops the first spatial frame here, which WebGL2 never shows.
  const gpuBrowser = await chromium.launch({args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader']});
  try {
    const gpuPage = await gpuBrowser.newPage({locale: 'ko-KR', viewport: {width: 1440, height: 900}}); activePage = gpuPage; watch(gpuPage);
    await gpuPage.addInitScript(installSpatialGpuTarget);
    await gpuPage.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        if (type === 'webgpu') this.dataset.spatialGpuTarget = 'true';
        return getContext.call(this, type, ...rest);
      };
    });
    for (const [id, drawn] of [['hd2d-movement', /보이는 지형 3.*빌보드 10/], ['attachments', /보이는 모델 2/], ['hd2d-shadows', /점광원 0태양 1최대 그림자 패스 1그림자 삼각형 90/], ['hd2d-effects', /켜진 효과 없음Bloom 샘플 예산 0AO 샘플 예산 0DOF 샘플 예산 0보이는 모델 1/]]) {
      await gpuPage.goto(`${base}?example=${id}&renderer=webgpu`);
      await gpuPage.waitForSelector('.dot[data-state=running]', {timeout: 30000});
      await gpuPage.waitForFunction(source => new RegExp(source).test(document.querySelector('.sb').textContent), `^WebGPU\\d.*드로우 콜 [1-9].*${drawn.source}`);
      if (id === 'hd2d-effects') {
        await gpuPage.getByRole('switch', {name: 'DOF', exact: true}).click();
        await gpuPage.waitForFunction(() => /켜진 효과 DOFBloom 샘플 예산 0AO 샘플 예산 0DOF 샘플 예산 13보이는 모델 1/.test(document.querySelector('.sb').textContent));
      }
    }
  } finally {
    await gpuBrowser.close();
  }

  assert.deepEqual(errors, []);
  const report = {ok: true, run, base, groups: 10, examples: ['sprite', 'layers', 'tilemap', 'animation', 'text', 'mass-draw', 'sprite-materials', 'pixel-postprocess', 'input', 'camera', 'pixel-perfect', 'collision', 'movement', 'rigid-bodies', 'impacts', 'physics-queries', 'fast-collisions', 'joints', 'rope-bridge', 'vehicle', 'buoyancy', 'center-of-mass', 'destructible-terrain', 'particles', 'lighting', 'postprocess', 'audio', 'interaction', 'navigation', 'dialogue', 'cutscene', 'projectiles', 'behavior-fsm', 'game-ui', 'scene-transition', 'save-load', 'hud', 'asset-loading', 'level-streaming', 'hd2d-movement', 'attachments', 'hd2d-shadows', 'hd2d-effects', 'breakout', 'pinball', 'platformer', 'topdown-shooter'], webgpu: ['hd2d-movement', 'attachments', 'hd2d-shadows', 'hd2d-effects'], locales: ['ko', 'en'], rendererSwitch, formerRoutes: formerRoutes.length, widths: [1440, 1024, 390, 320], browser: browser.version()};
  await writeFile(resolve(run, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(resolve(parent, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(`Example site passed: shell, list, bilingual search, language selection, sprite example (controls, drag, scene, 9-slice memo, primitive shapes, reset, panels, renderer ${rendererSwitch}, release), layers (walker in front of and behind the oak, draw order tags, replay, sorting by feet off, walker layers, board tap and Enter swap by sort order, pinned comparison, layer switches, narrow tags, reset), tile map (rule shapes in the caption, waves, auto tiles off, painting, erasing, keys, scene rows, grid and blocking cells, reset), animation (labels, lanterns out of step, tap to select, per-frame times, pause, frame steps, speed in the scene, reverse walking with steps, one-shot chest events, display menu, reset), text (scrolling line, fallback glyphs, board relayout by size and tracking, line height, tint, shadow, line width and alignment guide, scrolling off, Enter departure, scene sprites, reset), mass draw (atlas, grouped and mixed batches, command strip, swimming, culling when zoomed, map taps and drags, map, reset), sprite materials (team palettes per texture, Enter flash, 4-way, diagonal and 8-way outline draw calls, outline color, color mix skipping the clear-color floor, mix amount, per-frame pulse, fade, additive blend, panel, reset), pixel post-processing (palette cycling, exact palette colors, sunset and night swaps, lit windows, levels, dither, scanlines, time passing, pixel-perfect scene, palette table, reset), input (training yard: keys to controls to actions and axes, a code-bound dash, a held beacon and its release ring, a click flag and its cancel, input off, joystick and on-screen B, reset), camera (harbour town: engine follow, bounds at the gate, CameraRigController dead zone, landmark tour by button and minimap, wheel zoom across a resize, shake, pointer steering, reset), pixel perfect (mountain railway: snapped train screen x, camera pan, 4:3 letterbox in the chosen background, cursor virtual pixels and the pin, live changes, fit reapply, reset), collision example (parcel depot: fence blocking and trigger, shelves, parcel pickups, scanner gate passes, forklift toggle, events, display menu, reset), character movement (construction site: step limits, slope limit, fan wind to the deck and fan off, crane beam, spring pad onto the conveyor, crates riding off the belt, belt reverse in the scene, reset), rigid bodies (test hall: object picks, equal impulses, rebound, paths, sleep events and marks, drum and paper launch speeds, sleeping off, compound beam and convex wedge in the scene, reset), physics queries (museum vault: ray hits in order, first-only limit, circle with sensors and category targets, nearest points, sweep impact outline, direction in the scene, overlay, reset), joints (six constraints, drag, scene, reset), high-speed collision (CCD off and on, speed, reset), destructible terrain (brush, chunks, fall, reset), particles (tap and Enter bursts, presets, counts, stop, decay, reset), lighting (normals, pointer light, position, color, original, reset), post-processing (effects, strength, passes, reset), audio (gesture, panner position, distance, stop, reset), interactions (distance, switch, door guard, zone occupancy, reset), pathfinding (wall edits, native route, arrival, reset), dialogue and quests (branches, flag guard, objective state, reset), cutscenes (subtitles, audio cue, reduced motion, skip, reset), projectiles (wall impacts, penetration, bounce, reset), behavior FSM (patrol, condition, tracking, reset), game UI (health HUD, stretch, 9-slice, reset), scene transitions (fade, real loading, cached return, reset), native save and load (key, file rejection, repeated restore and door), localized HUD (independent language, text size, contrast, reduced motion, reset), asset loading (abort, missing file, retry, release), level streaming (shared ground, texture release, cancelled switch, reset), spatial movement (ramp, floors, lift exit, platforms, orbit during a route, screen-up keys, reset), parent–child attachments (translation, turn, detach, reattach, camera, reset order), spatial lights and shadows (light counts, shadow passes and triangles, sun direction, caster, reset), spatial screen effects (each effect, sample budgets, reset order), breakout (launch, bricks, spark burst, pause, miss, wide-paddle capsule, steel and spare bodies in the scene, new game), platformer (jump, lift, camera, finish, fall, spring pad to the sky shard, flag respawn with shards left out of the scene, pause, reset, touch), shooter (original Game Spec, movement, fire, muzzle flash particles, waves, pause, reset clears the effects), spatial examples on WebGPU (offscreen), missing example, ${formerRoutes.length} former routes, drawer. ${run}`);
} catch (error) {
  await activePage?.screenshot({path: resolve(run, 'failure.png'), fullPage: true}).catch(() => {});
  throw error;
} finally {
  await browser.close(); server.close();
}
