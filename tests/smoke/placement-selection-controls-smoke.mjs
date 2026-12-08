import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { showPlacementViewOptions } from "./placement-panel-navigation.mjs";

/** Small sprites carry rotate and scale handles on the object rather than unexplained collision marks. */
export async function smokePlacementSelectionControls(parent, timeoutMs = 30000) {
  const output = "artifacts/2d-selection-controls";
  await mkdir(output, { recursive: true });
  const results = [];
  for (const dpr of [1, 2]) {
    const page = await parent.context().browser().newPage({ viewport: { width: 1110, height: 920 }, deviceScaleFactor: dpr });
    const errors = []; page.on("pageerror", error => errors.push(error.message));
    const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: timeoutMs });
    const paint = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    const snapshot = () => page.evaluate(() => {
      const rect = element => { const r = element.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
      const selection = document.querySelector(".placement-selection");
      return { canvas: rect(document.querySelector("canvas.demo-canvas")), visual: rect(selection), tools: rect(document.querySelector(".placement-rotate-handle")),
        hidden: selection.dataset.transformable !== "true",
        collider: document.querySelector(".placement-collider-overlay").dataset.visible,
        history: window.ferrumPlacementViewerHistory, selected: window.ferrumPlacementViewerState.selectedInstanceId,
        patch: window.ferrumPlacementViewerExportPatch() ?? null };
    });
    const inside = sample => {
      assert(!sample.hidden);
      assert(sample.tools.left >= sample.canvas.left && sample.tools.top >= sample.canvas.top);
      assert(sample.tools.right <= sample.canvas.right + 1 && sample.tools.bottom <= sample.canvas.bottom + 1);
    };
    const pivot = () => page.evaluate(() => {
      const state = window.ferrumPlacementViewerState, r = document.querySelector("canvas.demo-canvas").getBoundingClientRect();
      return { x: r.left + (state.selected.transform.x - state.viewport.worldMinX) * state.viewport.zoom, y: r.top + (state.selected.transform.y - state.viewport.worldMinY) * state.viewport.zoom };
    });
    // Drags the rotate handle around the object's position by the given angle.
    const turn = async (handle, radians, { release = true } = {}) => {
      const center = await pivot(), box = await handle.boundingBox();
      const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      const radius = Math.hypot(start.x - center.x, start.y - center.y), from = Math.atan2(start.y - center.y, start.x - center.x);
      await page.mouse.move(start.x, start.y); await page.mouse.down();
      for (let step = 1; step <= 6; step++) {
        const angle = from + radians * step / 6;
        await page.mouse.move(center.x + radius * Math.cos(angle), center.y + radius * Math.sin(angle));
      }
      if (release) await page.mouse.up();
    };
    const undo = async () => { await page.locator('[data-placement-action="undo"]').click(); await wait(() => !window.ferrumPlacementViewerHistory.transactionLabel && !window.ferrumPlacementViewerExportPatch()); };
    try {
      await page.goto(new URL("?scene=garden", parent.url()).href, { waitUntil: "networkidle" });
      await wait(() => window.ferrumPlacementViewerRuntimeFrame?.entityCount === 465);
      await page.locator("[data-placement-language]").selectOption("ko");
      await page.locator("[data-placement-viewport-expand]").click(); await paint();
      await page.locator("canvas.demo-canvas").focus(); await page.keyboard.press("Home"); await paint();
      const point = await page.evaluate(() => {
        const state = window.ferrumPlacementViewerState, actor = state.instances.find(i => i.instanceId === "garden_lantern_3");
        const r = document.querySelector("canvas.demo-canvas").getBoundingClientRect();
        return { x: r.left + (actor.transform.x - state.viewport.worldMinX) * state.viewport.zoom,
          y: r.top + (actor.transform.y - actor.visual.height / 2 - state.viewport.worldMinY) * state.viewport.zoom };
      });
      await page.mouse.click(point.x, point.y);
      await wait(() => window.ferrumPlacementViewerState.selectedInstanceId === "garden_lantern_3");
      await wait(() => !window.ferrumPlacementViewerHistory.transactionLabel);
      const initial = await snapshot(); inside(initial);
      assert.equal(initial.collider, "false"); assert.equal(initial.patch, null);
      assert(initial.tools.bottom <= initial.visual.top, "The rotate handle should sit above a small sprite");
      const rotate = page.locator('[data-placement-transform-gizmo="rotate"]'), scale = page.locator('[data-placement-transform-gizmo="scale"]');
      assert.equal(await rotate.getAttribute("aria-label"), "선택 객체 회전"); assert.match(await scale.getAttribute("title"), /모서리를 드래그/);
      assert(await scale.isVisible(), "A sprite scales from its corners");
      // The HD-2D Add Object palette belongs to the spatial workspace only.
      assert(await page.locator(".placement-spatial-palette").count() === 0 || !await page.locator(".placement-spatial-palette").first().isVisible(), "2D must not show the HD-2D Add Object palette");
      await page.screenshot({ path: `${output}/lantern-ko-dpr${dpr}.png`, fullPage: true });
      await showPlacementViewOptions(page);
      await page.locator("[data-placement-collider-bounds]").check(); await page.keyboard.press("Escape");
      const collision = await snapshot(); assert.equal(collision.collider, "true"); assert.deepEqual(collision.history, initial.history); assert.equal(collision.patch, null);
      assert.equal(await page.locator(".placement-collider-caption").textContent(), "충돌 영역");
      assert(await page.locator("[data-placement-collider-offset-handle] svg").isVisible());
      await page.screenshot({ path: `${output}/collision-ko-dpr${dpr}.png`, fullPage: true });
      await showPlacementViewOptions(page); await page.locator("[data-placement-collider-bounds]").uncheck(); await page.keyboard.press("Escape");
      await page.keyboard.down("Shift"); await turn(rotate, Math.PI / 6); await page.keyboard.up("Shift");
      await wait(() => Math.abs(window.ferrumPlacementViewerState.selected.transform.rotationRadians - Math.PI / 6) < 1e-6);
      await wait(() => window.ferrumPlacementViewerHistory.undoCount === 1 && !window.ferrumPlacementViewerHistory.transactionLabel); await undo();
      await rotate.focus(); await page.keyboard.press("ArrowRight");
      await wait(() => Math.abs(window.ferrumPlacementViewerState.selected.transform.rotationRadians - Math.PI / 12) < 1e-6);
      inside(await snapshot());
      await undo(); await scale.focus(); await page.keyboard.press("ArrowRight");
      await wait(() => Math.abs(window.ferrumPlacementViewerState.selected.transform.scale - 1.1) < 1e-6); await undo();
      await page.locator("canvas.demo-canvas").focus(); await page.keyboard.press("h");
      assert((await snapshot()).hidden, "Pan must hide editing actions"); await page.keyboard.press("v"); inside(await snapshot());
      await page.keyboard.down("Space"); assert((await snapshot()).hidden); await page.keyboard.up("Space"); inside(await snapshot());
      await page.locator('[data-placement-selection-action="lock"]').click();
      assert(!await rotate.isVisible() && !await scale.isVisible());
      await page.locator('[data-placement-selection-action="unlock"]').click();
      // Real pan moves the sprite near and then outside the right canvas edge.
      await page.locator("canvas.demo-canvas").focus(); await page.keyboard.press("h");
      const beforePan = await snapshot(), x = (beforePan.canvas.left + beforePan.canvas.right) / 2, y = beforePan.canvas.top + 40;
      const dx = beforePan.canvas.right - beforePan.visual.right - 40;
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y, { steps: 5 }); await page.mouse.up(); await page.keyboard.press("v");
      const edge = await snapshot(); inside(edge);
      await turn(rotate, Math.PI / 2, { release: false });
      const captured = await snapshot();
      assert(!captured.hidden, "Pointer capture must keep the handles until release or cancellation");
      await page.keyboard.press("Escape"); await page.mouse.up(); await paint(); inside(await snapshot());
      assert.equal((await snapshot()).patch, null);
      await page.keyboard.press("h"); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 100, y, { steps: 4 }); await page.mouse.up(); await page.keyboard.press("v");
      assert((await snapshot()).hidden, "Fully offscreen objects must not leave handles at the edge");
      await page.keyboard.press("Home"); await paint(); inside(await snapshot());
      await page.locator("[data-placement-language]").selectOption("en"); await paint();
      assert.equal(await rotate.getAttribute("aria-label"), "Rotate selection"); assert.match(await scale.getAttribute("title"), /Drag corner to scale/);
      await page.screenshot({ path: `${output}/lantern-en-dpr${dpr}.png`, fullPage: true });
      await page.setViewportSize({ width: 390, height: 500 }); await paint();
      await page.locator("canvas.demo-canvas").focus(); await page.keyboard.press("f"); await paint(); inside(await snapshot());
      await page.screenshot({ path: `${output}/compact-dpr${dpr}.png`, fullPage: true });
      await page.locator("[data-placement-playback=play]").click(); assert(!await rotate.isVisible());
      await page.locator("[data-placement-playback=stop]").click(); await paint(); inside(await snapshot());
      const canvas = await page.locator("canvas.demo-canvas").boundingBox(); await page.mouse.click(canvas.x + 2, canvas.y + 2);
      await wait(() => window.ferrumPlacementViewerState.selectedInstanceIds.length === 0); assert((await snapshot()).hidden);
      const stats = await page.evaluate(() => window.ferrumRuntime.renderer.stats());
      assert.equal(await page.evaluate(() => window.ferrumPlacementViewerRuntimeFrame.entityCount), 465);
      assert(stats.drawCalls > 0 && stats.drawCalls <= 64); assert.equal(stats.pointLightCount, 4);
      if (dpr === 1) {
        await page.locator("[data-placement-language]").selectOption("ko");
        const source = { format: "ferrum2d.consumer.scene-authoring", version: 1, behaviorRecipes: { entities: {} },
          sceneComposition: { initialFragment: "main", prefabs: { item: { props: { components: {
            visual: { kind: "primitive", shape: "rect", width: 24, height: 24 }, collider: "none", layer: "wall" } } } },
            fragments: { main: { instances: [{ id: "Rotate", prefab: "item", x: 800, y: 450 }] } } } };
        await page.locator("[data-placement-document-file]").setInputFiles({ name: "raw-name.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(source)) });
        await wait(() => window.ferrumPlacementViewerState.selectedInstanceId === "Rotate");
        await page.locator("canvas.demo-canvas").focus(); await page.keyboard.press("Home"); await paint();
        // The open document's inspector names the selection by its raw id, even when the panel is folded.
        const headers = await page.locator("[data-placement-selection-header]").allTextContents();
        assert(headers.some(text => /^Rotate · /.test(text)) && !headers.some(text => text.startsWith("회전")), `Object IDs must never be translated as UI messages: ${headers}`);
      }
      assert.deepEqual(errors, []);
      results.push({ dpr, initial, collision, edge, captured, stats, checks: ["small sprite bounds and legible actions", "explicit collider display without document edits", "trusted rotate-handle drag and one Undo", "keyboard rotation and scale with Undo", "pan and Space", "locks", "edge handles and offscreen hiding", "captured drag and Escape restore", "both locales and raw object IDs", "compact bounds", "Play/Stop", "blank deselection"], errors });
    } catch (error) { await page.screenshot({ path: `${output}/failure-dpr${dpr}.png`, fullPage: true }); throw error; }
    finally { await page.close(); }
  }
  await writeFile(`${output}/report.json`, JSON.stringify({ ok: true, results }, null, 2) + "\n");
  return results;
}
