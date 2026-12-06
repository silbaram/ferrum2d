import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, siteUi, type ExampleHost, type ExampleSession } from "../../example";
import { translate } from "../../locale";
import { interactionControls as text } from "./messages";
import scene from "./scene.json";

// Inside a farm barn. A worker robot walks where you press (along the navigation grid). Pull the lever to open the
// gate between the rooms, pick up the key, and open the chest, which needs the key. The pressure plate on the rug is
// a trigger that reports when the robot steps on and off it, and the sign can be read again and again. Interactions,
// the pickup and the guard are behavior recipes in the scene; the example only reacts to the variables they set.
// Art: scripts/assets/build-example-interaction.mjs (2×).

const items = scene.sceneComposition.fragments.main.instances;
const place = (id: string) => items.find(item => item.id === id)!;
const TARGETS = (["sign", "lever", "chest"] as const).map(id => {
  const item = place(id);
  return { id, x: item.x, y: item.y, half: item.props.components.visual.width / 2 + 8 };
});
type TargetId = (typeof TARGETS)[number]["id"];
const RADIUS = scene.behaviorRecipes.entities.sign.recipes[0]!.radius;
const NAV = scene.navigation;
const GATE_CELLS = NAV.obstacles[0]!.cells;
// Sheet rows: 0 faces down, 1 faces up, 2 faces right (left is the same row flipped). Even clips stand, odd walk.
const pose = (row: number) => ({ down: { clip: row }, up: { clip: row + 2 }, left: { clip: row + 4, flipX: true }, right: { clip: row + 4 } });

function documentFor(radius: number): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  for (const id of ["sign", "lever", "chest"] as const) document.behaviorRecipes.entities[id].recipes[0]!.radius = radius;
  return document as unknown as SceneAuthoringDocumentSpec;
}

interface Progress { gateOpen: boolean; hasKey: boolean; chestOpen: boolean; reads: number; onPlate: boolean }
const START: Progress = { gateOpen: false, hasKey: false, chestOpen: false, reads: 0, onPlate: false };

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { signal, canvas } = host;
  const owner = createOwner(signal);
  try {
    let last = -Infinity, queued = false, release = false, radius = RADIUS;
    let nearest: TargetId | undefined, distance = Infinity, progress = { ...START };
    const show = { rings: true, grid: false };
    const url = (name: string) => new URL(`examples/interaction/${name}.png`, window.document.baseURI).href;
    const sheet = document.createElement("canvas");
    sheet.className = "interaction-guides";
    sheet.setAttribute("aria-hidden", "true");
    host.overlay.append(sheet);
    owner.own(() => sheet.remove());
    const context = sheet.getContext("2d");
    if (!context) throw new Error("Canvas 2D is required to draw the guides.");
    const pen = context;
    const prompt = (): string => {
      if (!nearest || distance > radius) return translate(text.approach);
      if (nearest === "sign") return translate(progress.reads ? text.signText : text.actSign);
      if (nearest === "lever") return translate(progress.gateOpen ? text.pulled : text.actLever);
      if (progress.chestOpen) return translate(text.chestOpened);
      return translate(progress.hasKey ? text.actChest : text.needKey);
    };
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(radius),
      uiParent: host.overlay, ui: siteUi,
      assets: { textures: Object.fromEntries(["barn", "lever", "gate", "chest", "sign", "plate", "key", "lamp", "worker"].map(id => [id, url(id)])) },
      engine: { includeCollisionEvents: true, fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      inputTransform(input) {
        if (release) { release = false; return { ...input, space: false }; }
        if (queued) { queued = false; release = true; return { ...input, space: true }; }
        return input;
      },
      hud: { panelId: "action", region: "top-left", components: () => [{ id: "prompt", type: "message", text: prompt() }] },
      onFrame({ frame, rendererStats, fps }) {
        const { dataScene, rendererBackend: renderer } = runtime;
        if (!dataScene || renderer === "custom") return;
        const handles = dataScene.result.entityHandles;
        const worker = handles.worker!, plate = handles["rug-plate"]!;
        for (const event of frame.collisionEvents) {
          const workerA = event.aId === worker.entityId && event.aGeneration === worker.entityGeneration;
          const workerB = event.bId === worker.entityId && event.bGeneration === worker.entityGeneration;
          const plateA = event.aId === plate.entityId && event.aGeneration === plate.entityGeneration;
          const plateB = event.bId === plate.entityId && event.bGeneration === plate.entityGeneration;
          if (!(workerA && plateB || workerB && plateA)) continue;
          if (event.kind === "trigger-enter" || event.kind === "trigger-exit") {
            const on = event.kind === "trigger-enter";
            if (on === progress.onPlate) continue;
            progress.onPlate = on;
            engine.updateDataSceneSpriteAnimations([{ entity: plate, clip: on ? 1 : 0 }]);
            host.event({ kind: text.plate, detail: translate(on ? text.stepOn : text.stepOff), tone: on ? "enter" : "exit" });
          }
        }
        follow();
        readDistance();
        draw();
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.nearest, value: nearest ? text[nearest] : "—" },
            { label: text.distance, value: Number.isFinite(distance) ? distance.toFixed(1) : "—" },
            { label: text.gate, value: progress.gateOpen ? text.open : text.shut },
            { label: text.key, value: progress.hasKey ? text.have : text.none },
            { label: text.chest, value: progress.chestOpen ? text.open : text.locked },
            { label: text.onPlate, value: Number(progress.onPlate) },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { dataScene, engine, rendererBackend: renderer } = runtime;
    if (!dataScene || renderer === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const { view } = dataScene;

    /** Turns the variables the recipes set into pictures and events: the lever, gate, lamp, key and chest. */
    function follow(): void {
      const handles = dataScene!.result.entityHandles;
      const variables = dataScene!.variables;
      const next = {
        gateOpen: variables.get("gateOpen") === true, hasKey: variables.get("hasKey") === true,
        chestOpen: variables.get("chestOpen") === true, reads: Number(variables.get("reads")),
      };
      if (next.gateOpen && !progress.gateOpen) {
        // A disabled collider stops blocking both the robot and its navigation cells.
        engine.setPhysicsColliderEnabled(handles.gate!, false);
        engine.updateDataSceneSpriteAnimations([
          { entity: handles.lever!, clip: 1 }, { entity: handles.gate!, clip: 1 }, { entity: handles.lamp!, clip: 1 },
        ]);
        host.event({ kind: text.lever, detail: translate(text.gateOpened), tone: "enter" });
      }
      if (next.hasKey && !progress.hasKey) host.event({ kind: text.key, detail: translate(text.picked), tone: "enter" });
      if (next.chestOpen && !progress.chestOpen) {
        engine.updateDataSceneSpriteAnimations([{ entity: handles.chest!, clip: 1 }]);
        host.event({ kind: text.chest, detail: translate(text.chestOpened), tone: "enter" });
      }
      if (next.reads > progress.reads) host.event({ kind: text.sign, detail: `${next.reads}`, tone: "info" });
      progress = { ...progress, ...next };
    }
    function readDistance(): void {
      const worker = dataScene!.result.entityHandles.worker;
      const position = worker && engine.getPhysicsEntity(worker);
      if (!position) return;
      distance = Infinity;
      for (const target of TARGETS) {
        const next = Math.hypot(position.x - target.x, position.y - target.y);
        if (next < distance) { distance = next; nearest = target.id; }
      }
    }
    /** The interaction rings, and the navigation grid with its blocked cells and the gate's cells. */
    function draw(): void {
      const cssWidth = canvas.clientWidth, cssHeight = canvas.clientHeight;
      if (cssWidth <= 0 || cssHeight <= 0) return;
      if (sheet.width !== canvas.width) sheet.width = canvas.width;
      if (sheet.height !== canvas.height) sheet.height = canvas.height;
      pen.setTransform(sheet.width / cssWidth, 0, 0, sheet.height / cssHeight, 0, 0);
      pen.clearRect(0, 0, cssWidth, cssHeight);
      const snapshot = view.snapshot();
      const screen = (x: number, y: number) => view.worldToScreen({ x, y }, snapshot);
      const unit = (screen(100, 0).x - screen(0, 0).x) / 100;
      if (show.grid) {
        const cell = (column: number, row: number, color: string) => {
          const corner = screen(NAV.originX + column * NAV.cellWidth, NAV.originY + row * NAV.cellHeight);
          pen.fillStyle = color;
          pen.fillRect(corner.x + 1, corner.y + 1, NAV.cellWidth * unit - 2, NAV.cellHeight * unit - 2);
        };
        NAV.costs.forEach((cost, index) => { if (cost === 0) cell(index % NAV.columns, Math.floor(index / NAV.columns), "rgba(220, 70, 60, 0.32)"); });
        if (!progress.gateOpen) for (const { column, row } of GATE_CELLS) cell(column, row, "rgba(255, 170, 60, 0.5)");
        pen.strokeStyle = "rgba(255, 255, 255, 0.12)";
        pen.lineWidth = 1;
        pen.beginPath();
        for (let column = 0; column <= NAV.columns; column++) {
          const top = screen(column * NAV.cellWidth, 0), bottom = screen(column * NAV.cellWidth, NAV.rows * NAV.cellHeight);
          pen.moveTo(top.x, top.y); pen.lineTo(bottom.x, bottom.y);
        }
        for (let row = 0; row <= NAV.rows; row++) {
          const left = screen(0, row * NAV.cellHeight), right = screen(NAV.columns * NAV.cellWidth, row * NAV.cellHeight);
          pen.moveTo(left.x, left.y); pen.lineTo(right.x, right.y);
        }
        pen.stroke();
      }
      if (show.rings) {
        pen.lineWidth = Math.max(1, unit);
        pen.setLineDash([5 * unit, 4 * unit]);
        for (const target of TARGETS) {
          const center = screen(target.x, target.y);
          pen.strokeStyle = target.id === nearest && distance <= radius ? "#7dffa8" : "rgba(255, 236, 170, 0.75)";
          pen.beginPath(); pen.arc(center.x, center.y, radius * unit, 0, Math.PI * 2); pen.stroke();
        }
        pen.setLineDash([]);
      }
    }
    function setup(): void {
      if (!engine.setInputActionBinding(scene.gameplay.interactionInputActionId, 0, { control: "space", activation: "pressed" })) {
        throw new Error("Could not bind the interaction action.");
      }
      if (!engine.configureDataSceneMovementAnimation({ idle: pose(0), walk: pose(1) })) throw new Error("The robot's walk animation was not accepted.");
    }
    let resetFrame = 0;
    owner.own(() => cancelAnimationFrame(resetFrame));
    /** A new radius or a reset applies the scene again, which starts the barn over. */
    const restart = () => {
      if (resetFrame) return;
      resetFrame = requestAnimationFrame(() => {
        resetFrame = 0;
        if (signal.aborted) return;
        const document = documentFor(radius);
        dataScene.reapply(document);
        runtime.input.clear();
        setup();
        queued = release = false;
        progress = { ...START };
        last = -Infinity;
        host.showScene(document, "chest");
      });
    };
    canvas.tabIndex = 0;
    canvas.dataset.cursor = "crosshair";
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      const point = view.pointerToWorld(event);
      if (!point) return;
      const target = TARGETS.find(({ x, y, half }) => Math.abs(x - point.x) <= half && Math.abs(y - point.y) <= half);
      readDistance();
      if (target && target.id === nearest && distance <= radius) {
        queued = true;
        return;
      }
      engine.moveDataSceneActorTo({ ...point, speed: 220, arrivalRadius: 1, cancelOnInput: false });
    }, { signal });
    const range = host.controls.slider({ label: text.radius, min: 32, max: 96, step: 8, value: RADIUS,
      onInput: value => { radius = value; restart(); } });
    host.controls.hint(text.hint);
    const resetDisplay = () => {
      show.rings = true; show.grid = false;
      host.display([
        { label: text.rings, value: true, onChange: value => { show.rings = value; } },
        { label: text.grid, value: false, onChange: value => { show.grid = value; } },
      ]);
    };
    resetDisplay();
    setup();
    host.showScene(documentFor(radius), "chest");
    runtime.start();
    return {
      reset() { radius = RADIUS; range.set(RADIUS); resetDisplay(); restart(); },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
