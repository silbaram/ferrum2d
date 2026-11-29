import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { showPlacementMenu } from "./placement-panel-navigation.mjs";

const exampleFiles = [
  "/placement.garden.scene-authoring.json",
  "/placement.village.scene-authoring.json",
  "/assets/lantern-garden/manifest.json",
  "/assets/rpg-village/manifest.json",
];

/** The real product bundle (installed desktop Studio) ships no examples and starts from a new 2D scene. */
export async function smokePlacementProductionDefault(browser, origin, timeoutMs) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }), errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    for (const file of ["/placement.scene-authoring.json", "/placement.hd2d.scene-authoring.json", ...exampleFiles])
      assert.equal((await page.request.get(origin + file)).status(), 404, `${file} must not ship in the product build`);
    const catalog = await (await page.request.get(origin + "/placement-scenes.json")).json();
    assert.deepEqual(catalog.scenes, [], "the product build lists no project scenes");
    const requests = [];
    page.on("request", request => requests.push(new URL(request.url()).pathname));
    for (const [route, notice] of [["/", false], ["/?scene=default", false], ["/?scene=2d", true], ["/?scene=garden", true], ["/?scene=village", true], ["/?scene=hd2d", true]]) {
      requests.length = 0;
      await page.goto(origin + route, { waitUntil: "networkidle" });
      await page.waitForFunction(() => window.ferrumPlacementViewerRuntimeFrame !== undefined
        && window.ferrumPlacementViewerState?.instances !== undefined, undefined, { timeout: timeoutMs });
      assert.equal(await page.evaluate(() => window.ferrumPlacementViewerState.instances.length), 0, `${route} starts with an empty scene`);
      assert.equal(await page.evaluate(() => window.ferrumPlacementWorkspaceMode), "2d", `${route} starts in 2D`);
      assert(!requests.some(path => exampleFiles.includes(path) || path.startsWith("/assets/lantern-garden/") || path.startsWith("/assets/rpg-village/")),
        `${route} must not request example files: ${requests.join(", ")}`);
      assert.equal(await page.locator("[data-placement-examples-unavailable]").count(), notice ? 1 : 0, `${route} example notice`);
    }
    await page.locator("[data-placement-language]").selectOption("en");
    await showPlacementMenu(page, "file");
    assert.equal(await page.locator("[data-placement-example]").count(), 0, "the File menu has no Examples entry");
    assert.equal(await page.locator(".placement-file-examples").count(), 0);
    assert.equal(await page.locator('[data-placement-action="open-sample-scene-document"]').count(), 0, "no development sample button");
    assert.match(await page.locator(".placement-inspector").first().textContent(), /This new scene has no file yet/);
    await page.keyboard.press("Escape");
    // A garden scene exported from the web demo is refused with the reason before any example
    // asset request; the new scene stays open and editable.
    requests.length = 0;
    await page.locator("input[data-placement-document-file]").setInputFiles({
      name: "placement.garden.scene-authoring.json", mimeType: "application/json",
      buffer: await readFile("apps/studio/examples/placement.garden.scene-authoring.json"),
    });
    await page.waitForFunction(() => /bundled Studio example/.test(document.querySelector(".placement-workspace-message")?.textContent ?? "")
      && !document.querySelector(".demo-shell").inert, undefined, { timeout: timeoutMs });
    assert.equal(await page.evaluate(() => window.ferrumPlacementWorkspaceDocuments.length), 1, "the example document did not open");
    assert.equal(await page.evaluate(() => window.ferrumPlacementViewerState.instances.length), 0, "the new scene stays active");
    assert(!requests.some(path => path.startsWith("/assets/lantern-garden/") || path.startsWith("/assets/rpg-village/")),
      `opening an example document must not request example assets: ${requests.join(", ")}`);
    assert.deepEqual(errors, []);
    return { realProductionBundle: true, defaultScene: "new 2D scene", instances: 0, publicScenes: 0, examplesAbsent: true, exampleAliasesStartBlank: true, examplesMenuAbsent: true, sampleButtonAbsent: true, exampleDocumentRefused: true };
  } finally { await page.close(); }
}

/** The web demo build (`--mode demo`, published on Pages) opens the bundled examples as before. */
export async function smokePlacementDemoDefault(browser, origin, timeoutMs) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }), errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    assert.equal((await page.request.get(origin + "/placement.scene-authoring.json")).status(), 404);
    assert.equal((await page.request.get(origin + "/placement.hd2d.scene-authoring.json")).status(), 404);
    const catalog = await (await page.request.get(origin + "/placement-scenes.json")).json();
    assert.deepEqual(catalog.scenes.map(scene => scene.relativePath).sort(), ["placement.garden.scene-authoring.json", "placement.village.scene-authoring.json"]);
    for (const route of ["/", "/?scene=default", "/?scene=2d"]) {
      await page.goto(origin + route, { waitUntil: "networkidle" });
      await page.waitForFunction(() => window.ferrumPlacementViewerRuntimeFrame?.entityCount === 465, undefined, { timeout: timeoutMs });
      assert.equal(await page.evaluate(() => window.ferrumPlacementViewerState.instances.some(i => i.instanceId === "garden_hero")), true);
    }
    await page.locator("[data-placement-language]").selectOption("en");
    const sceneTabs = page.getByRole("tablist", { name: "Scene dock sections" });
    const tabGeometry = await sceneTabs.evaluate(element => {
      const area = element.getBoundingClientRect();
      return { height: area.height, fullyVisible: [...element.querySelectorAll("button")].every(button => {
        const rect = button.getBoundingClientRect();
        return rect.top >= area.top && rect.bottom <= area.bottom && rect.left >= area.left && rect.right <= area.right;
      }) };
    });
    assert(tabGeometry.height >= 32 && tabGeometry.fullyVisible, "A populated object tree must not shrink or clip scene tabs");
    await sceneTabs.getByRole("tab", { name: "Project scenes", exact: true }).click();
    await page.waitForFunction(() => document.querySelectorAll(".placement-scene-explorer [role=option]").length === 2, undefined, { timeout: timeoutMs });
    await page.keyboard.press("ArrowLeft");
    assert.equal(await sceneTabs.getByRole("tab", { name: "Objects", exact: true }).getAttribute("aria-selected"), "true");
    assert(await page.getByRole("searchbox", { name: "Search scene", exact: true }).isVisible());
    assert.equal(await page.locator('[data-placement-action="open-sample-scene-document"]').count(), 1, "the demo keeps the sample button");
    await showPlacementMenu(page, "file"); await showPlacementMenu(page, "examples");
    assert.deepEqual(await page.locator("[data-placement-example]").evaluateAll(elements => elements.map(element => element.dataset.placementExample)), ["garden", "village"]);
    await page.locator('[data-placement-example="garden"]').click();
    await page.waitForFunction(() => !document.querySelector(".demo-shell").inert, undefined, { timeout: timeoutMs });
    assert.equal(await page.evaluate(() => window.ferrumPlacementWorkspaceDocuments.length), 1);
    await page.locator('[data-placement-playback="play"]').click();
    await page.waitForFunction(() => window.ferrumPlacementWorkspaceMode === "game", undefined, { timeout: timeoutMs });
    await page.locator('[data-placement-playback="stop"]').click();
    await page.waitForFunction(() => window.ferrumPlacementWorkspaceMode === "2d", undefined, { timeout: timeoutMs });
    for (const route of ["/?scene=hd2d", "/?scene=village"]) {
      await page.goto(origin + route, { waitUntil: "networkidle" });
      await page.waitForFunction(() => window.ferrumPlacementWorkspaceMode === "spatial"
        && window.ferrumPlacementViewerRuntimeFrame?.spatial?.modelDraws === 42, undefined, { timeout: timeoutMs });
      assert.deepEqual(await page.evaluate(() => {
        const engine = window.ferrumEngine;
        const hero = window.ferrumPlacementViewerState.instances.find(i => i.instanceId === "village_hero");
        return { backend: engine.physicsBackend(), heroColliders: engine.queryUnifiedPhysicsColliders(hero.entity).length };
      }), { backend: "unified-3d", heroColliders: 1 });
      assert.equal(await page.evaluate(() => window.ferrumPlacementViewerState.instances.some(i => i.instanceId === "crate_ground")), false);
    }
    assert.deepEqual(errors, []);
    return { demoBundle: true, defaultScene: "garden", instances: 465, publicScenes: 2, basicExampleAbsent: true, basicHd2dExampleAbsent: true, hd2dAlias: "village", aliases: true, sceneTabsUnclipped: true, exampleDeduplication: true, playStop: true };
  } finally { await page.close(); }
}
