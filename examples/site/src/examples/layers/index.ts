import { createFerrumRuntime, decodeRenderCommands, type DataSceneMovementAnimationSpec } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText } from "../../locale";
import { layersControls as text } from "./messages";
import scene from "./scene.json";

// Layers and draw order in a small park. Layer 0 is the ground, layer 1 holds flat props (the postcards on the
// board and the flower beds), layer 2 holds standing things sorted by their feet (depthSort "hd2d"), and
// layer 3 is the foreground. "해 보기" moves the walker between layers and turns sorting by feet off; a tap on
// the board swaps the postcards by their sort order. The art is drawn by scripts/assets/build-example-layers.mjs; every sprite
// has its own texture, so the draw commands name the sprite they draw. Turning a layer off and replaying the draws only
// hide and show sprites (dataScene.updateSprites), so every entity keeps its handle and the walker its way; the layer,
// sort order and sort-by-feet settings change the scene document and apply it again.

type Point = { x: number; y: number };
/** The "해 보기" settings, the walker's layer and whether standing things sort by their feet, and the amber
 * postcard's sort order, which a tap on the board switches between 3 and 1 (both postcards stay on layer 1). */
type Values = { walkerLayer: number; feet: boolean; amberOrder: number };
type Instance = (typeof scene.sceneComposition.fragments.main.instances)[number];

const DEFAULTS: Values = { walkerLayer: 2, feet: true, amberOrder: 3 };
const INSTANCES: readonly Instance[] = scene.sceneComposition.fragments.main.instances;
/** Scene instance ids, which are also the texture names. */
const SPRITES = ["ground", "teal", "amber", "flowersA", "flowersB", "oak", "pine", "birch", "lamp", "bench", "walker", "leaves", "grass"] as const;
type Sprite = (typeof SPRITES)[number];
const instance = (id: Sprite) => INSTANCES.find(item => item.id === id)!;
/** Standing sprites stand on their feet (originY 1), so their scene y is where they touch the ground. */
const STANDING = ["oak", "pine", "birch", "lamp", "bench"] as const satisfies readonly Sprite[];
/** Sprites that sort by their feet while "발 위치 정렬" is on. */
const FEET_SORTED: readonly string[] = [...STANDING, "walker"];
const START: Point = { x: instance("walker").x, y: instance("walker").y };
/** The stroll: behind the oak, in front of the pine, behind the bench, in front of the lamp and the birch,
 * into the foreground grass, and behind the birch on the way back. */
const ROUTE: readonly Point[] = [
  { x: 304, y: 208 }, { x: 448, y: 208 }, { x: 600, y: 272 }, { x: 464, y: 362 },
  { x: 240, y: 366 }, { x: 96, y: 366 }, { x: 112, y: 240 },
];
const SPEED = 72;
/** Where a tap swaps the postcards instead of walking: the notice board and its posts. */
const BOARD = { left: 40, top: 0, right: 264, bottom: 186 };
/** Seconds the walker rests after reaching a tapped spot, before the stroll goes on. */
const REST = 2.5;
const REPLAY_STEP_MS = 450, REPLAY_HOLD_MS = 1400;
/** Walk and idle clips of the walker's sheet: down 0/1, up 2/3, right 4/5 (left mirrors right). */
const POSES: DataSceneMovementAnimationSpec = {
  idle: { down: { clip: 0 }, up: { clip: 2 }, right: { clip: 4 }, left: { clip: 4, flipX: true } },
  walk: { down: { clip: 1 }, up: { clip: 3 }, right: { clip: 5 }, left: { clip: 5, flipX: true } },
};
/** Where each tag sits, in world units, and which side of the anchor it grows to. Standing sprites put the
 * number on their feet; the walker's tag follows it above its head. */
const TAG_ANCHORS: Record<Exclude<Sprite, "walker">, Point & { side: "right" | "left" | "above" | "below" }> = {
  ground: { x: 24, y: 192, side: "right" },
  teal: { x: 72, y: 30, side: "above" },
  amber: { x: 232, y: 144, side: "below" },
  flowersA: { x: 560, y: 334, side: "above" },
  flowersB: { x: 392, y: 298, side: "above" },
  oak: { x: 372, y: 236, side: "right" },
  pine: { x: 528, y: 196, side: "right" },
  birch: { x: 206, y: 330, side: "right" },
  lamp: { x: 456, y: 330, side: "right" },
  bench: { x: 588, y: 296, side: "left" },
  leaves: { x: 636, y: 128, side: "below" },
  grass: { x: 164, y: 342, side: "right" },
};

const layerOf = (item: Instance, values: Values) => item.id === "walker" ? values.walkerLayer : item.props.components.visual.layer;

/** The scene with the settings applied and the walker where it stands now. */
function documentFor(values: Values, walker: Point): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  const { instances } = document.sceneComposition.fragments.main;
  instances.find(item => item.id === "amber")!.props.components.visual.sortOrder = values.amberOrder;
  const actor = instances.find(item => item.id === "walker")!;
  actor.x = Math.round(walker.x); actor.y = Math.round(walker.y);
  actor.props.components.visual.layer = values.walkerLayer;
  // Without "hd2d" the standing things fall back to their sort order, then to their order in the scene.
  if (!values.feet) {
    for (const item of instances) if (FEET_SORTED.includes(item.id)) delete (item.props.components.visual as { depthSort?: string }).depthSort;
  }
  return document as unknown as SceneAuthoringDocumentSpec;
}

/** Layer and sort order of a postcard, as the scene document gives them. */
function drawValues(sprite: "teal" | "amber", values: Values): { layer: number; sortOrder: number } {
  const visual = instance(sprite).props.components.visual;
  return { layer: visual.layer, sortOrder: sprite === "amber" ? values.amberOrder : visual.sortOrder ?? 0 };
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, applied = { ...DEFAULTS }, queued = 0, last = -Infinity, shown = "";
    /** The instance the scene file tab marks: the one the last setting changed. */
    let focus: "walker" | "amber" = "walker";
    let stroll = true, routeIndex = 0, restUntil = 0, tapped = false, time = 0, startOver = false;
    /** The stroll point being walked to; undefined while resting after a tapped spot. */
    let heading: number | undefined;
    let walkerAt: Point = { ...START }, tappedAt: Point = START;
    let order: Sprite[] = [];
    let replay: { order: Sprite[]; count: number } | undefined, replayTimer = 0, shownFeet = NaN;
    const hidden = new Set<number>();
    const url = (file: string) => new URL(`examples/layers/${file}.png`, document.baseURI).href;

    // Tags over the picture: the engine's draw order and a short name; the postcards add their layer and sort
    // order, standing things mark their feet, and the walker draws a line at its feet across the view.
    const tagLayer = el("div", "layer-tags");
    const footLine = el("div", "layer-foot-line");
    const legend = el("div", "layer-legend");
    legend.append(el("span", "layer-legend-title", text.legendTitle));
    text.legend.forEach((name, layer) => {
      const item = el("span", "layer-legend-item", name);
      item.dataset.layer = String(layer);
      legend.append(item);
    });
    tagLayer.append(footLine, legend);
    const tags = new Map(SPRITES.map(sprite => {
      const root = el("span", "layer-tag");
      root.dataset.sprite = sprite;
      root.dataset.side = sprite === "walker" ? "head" : TAG_ANCHORS[sprite].side;
      root.dataset.layer = String(layerOf(instance(sprite), DEFAULTS));
      const number = el("b", "layer-tag-order", "–");
      const values = document.createTextNode("");
      const detail = el("span", "layer-tag-values");
      detail.append(values);
      root.append(number, el("span", "layer-tag-name", text.tagNames[sprite]), detail);
      const foot = (STANDING as readonly Sprite[]).includes(sprite) ? el("span", "layer-foot") : undefined;
      if (foot) tagLayer.append(foot);
      tagLayer.append(root);
      return [sprite, { root, number, values, foot }] as const;
    }));
    host.overlay.append(tagLayer);
    owner.own(() => tagLayer.remove());
    const resetDisplay = () => {
      tagLayer.hidden = false;
      hidden.clear();
      host.display([
        { label: text.tags, value: true, onChange: show => { tagLayer.hidden = !show; } },
        ...text.layers.map((label, layer) => ({
          label, value: true,
          onChange: (show: boolean) => { if (show) hidden.delete(layer); else hidden.add(layer); stopReplay(false); showSprites(); },
        })),
      ]);
    };
    resetDisplay();

    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(values, START),
      assets: { textures: Object.fromEntries(SPRITES.map(sprite => [sprite, url(sprite)])) },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame: ({ frame, rendererStats, fps }) => {
        time = frame.timeSeconds;
        follow();
        steer();
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        // The engine sorts by layer, then by feet for depth-sorted sprites, then by sort order, and submits
        // its draw commands in that order.
        order = decodeRenderCommands(frame.renderCommandBuffer)
          .map(command => sprites.get(command.textureId))
          .filter((sprite): sprite is Sprite => sprite !== undefined);
        const cards = order.filter(sprite => sprite === "teal" || sprite === "amber");
        const top = cards.length === 2 ? cards[1] : undefined;
        showTags(top);
        const at = order.indexOf("walker");
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            ...(top ? [{ label: text.front, value: top === "teal" ? text.teal : text.amber }] : []),
            ...(at < 0 ? [] : [{ label: text.walkerOrder, value: `${at + 1} / ${order.length}` }]),
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const sprites = new Map(SPRITES.map(sprite => [engine.textureId(sprite), sprite]));
    const { view } = dataScene;

    /** Animates the walker again after each apply, because an apply makes new entities. */
    const setup = () => {
      if (!engine.configureDataSceneMovementAnimation(POSES)) throw new Error("The walker's animation was not accepted.");
    };
    setup();

    function walkTo(point: Point): boolean {
      return engine.moveDataSceneActorTo({ ...point, speed: SPEED, arrivalRadius: 1, cancelOnInput: false });
    }
    /** Keeps the walker going: the next stroll point after each arrival, or a rest after a tapped spot and then
     * the nearest stroll point. A cancelled walk (an apply, or the stroll switched off) resumes the same point. */
    function steer(): void {
      if (replay || walkerHidden()) return;
      const status = engine.dataSceneMoveStatus();
      if (status === "moving") return;
      if (tapped) { tapped = false; restUntil = time + REST; routeIndex = nearestStop(); heading = undefined; return; }
      if (!stroll || time < restUntil) return;
      if (heading !== undefined && (status === "arrived" || status === "blocked")) routeIndex = (heading + 1) % ROUTE.length;
      heading = routeIndex;
      walkTo(ROUTE[routeIndex]!);
    }
    /** The stroll point nearest to the walker, to go on from after a tapped spot. */
    const nearestStop = () => ROUTE.reduce((best, point, index) =>
      Math.hypot(point.x - walkerAt.x, point.y - walkerAt.y) < Math.hypot(ROUTE[best]!.x - walkerAt.x, ROUTE[best]!.y - walkerAt.y) ? index : best, 0);

    function showTags(top: Sprite | undefined): void {
      const key = `${order.join()}|${JSON.stringify(applied)}`;
      if (key === shown) return;
      shown = key;
      tagLayer.toggleAttribute("data-feet-off", !applied.feet);
      tags.get("walker")!.root.dataset.layer = String(applied.walkerLayer);
      for (const [sprite, tag] of tags) {
        const index = order.indexOf(sprite);
        tag.root.hidden = index < 0;
        if (tag.foot) tag.foot.hidden = index < 0;
        tag.number.textContent = index < 0 ? "–" : String(index + 1);
        tag.root.toggleAttribute("data-top", sprite === top);
        if (sprite === "teal" || sprite === "amber") {
          const draw = drawValues(sprite, applied);
          tag.root.dataset.layer = String(draw.layer);
          setUiText(tag.values, text.tagValues(draw.layer, draw.sortOrder));
        }
      }
      footLine.hidden = !order.includes("walker");
    }
    /** Places a tag, a foot mark or the foot line over the picture from world units. */
    const at = (node: HTMLElement, point: Point, snapshot: ReturnType<typeof view.snapshot>) => {
      const screen = view.worldToScreen(point, snapshot);
      node.style.left = `${screen.x}px`; node.style.top = `${screen.y}px`;
    };
    function place(): void {
      if (canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
      const snapshot = view.snapshot();
      for (const [sprite, tag] of tags) {
        if (sprite === "walker") continue;
        at(tag.root, TAG_ANCHORS[sprite], snapshot);
        if (tag.foot) at(tag.foot, TAG_ANCHORS[sprite], snapshot);
      }
      at(legend, { x: 284, y: 6 }, snapshot);
      follow();
    }
    /** The walker's tag and foot line follow it every frame. */
    function follow(): void {
      const handle = dataScene!.result.entityHandles.walker;
      const body = handle && engine.getPhysicsEntity(handle);
      if (body) walkerAt = { x: body.x, y: body.y };
      if (canvas.clientWidth <= 0 || canvas.clientHeight <= 0) return;
      const snapshot = view.snapshot();
      at(tags.get("walker")!.root, { x: walkerAt.x, y: walkerAt.y - 66 }, snapshot);
      at(footLine, { x: 0, y: walkerAt.y }, snapshot);
      const feet = Math.round(walkerAt.y);
      if (feet !== shownFeet) { shownFeet = feet; setUiText(tags.get("walker")!.values, text.footValue(feet)); }
    }
    const resize = new ResizeObserver(place);
    resize.observe(canvas);
    owner.own(() => resize.disconnect());
    place();

    const walkerHidden = () => hidden.has(applied.walkerLayer);
    /** Shows the sprites that should show now and hides the rest: those on a layer turned off and, during a
     * replay, those not drawn yet. Hidden sprites keep their entity and handle. A hidden walker waits where it
     * stands; shown again, steer() resumes a stroll and a walk to a tapped spot goes on here. */
    function showSprites(): void {
      const drawn = replay && new Set<string>(replay.order.slice(0, replay.count));
      dataScene!.updateSprites(SPRITES.map(sprite => ({
        instance: sprite, visible: !hidden.has(layerOf(instance(sprite), applied)) && (!drawn || drawn.has(sprite)),
      })));
      shown = "";
      if (replay) return;
      if (walkerHidden()) engine.cancelDataSceneMove();
      else if (tapped && engine.dataSceneMoveStatus() !== "moving") walkTo(tappedAt);
    }
    /** Applies the scene with the current settings (layer, sort order, sort by feet), the walker where it stands. */
    function rebuild(): void {
      if (startOver) { startOver = false; walkerAt = { ...START }; }
      dataScene!.reapply(documentFor(values, walkerAt));
      applied = { ...values };
      setup();
      // The apply cancels the walk; showSprites() and steer() take it up again.
      showSprites();
    }
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        rebuild();
        host.showScene(documentFor(values, START), focus);
      });
    };
    owner.own(() => cancelAnimationFrame(queued));

    // Replay: the frame builds up again one draw command at a time, in the order the engine drew it last.
    function startReplay(): void {
      if (replay || !order.length) return;
      engine.cancelDataSceneMove();
      replay = { order: order.slice(), count: 1 };
      showSprites();
      replayTimer = window.setTimeout(stepReplay, REPLAY_STEP_MS);
    }
    function stepReplay(): void {
      if (!replay || signal.aborted) return;
      if (replay.count >= replay.order.length) { stopReplay(true); return; }
      replay.count++;
      showSprites();
      replayTimer = window.setTimeout(stepReplay, replay.count >= replay.order.length ? REPLAY_HOLD_MS : REPLAY_STEP_MS);
    }
    /** Ends a replay; `show` is false when the caller shows the sprites (or applies the scene) itself right after,
     * which also takes up the walk the replay stopped. */
    function stopReplay(show: boolean): void {
      if (!replay) return;
      clearTimeout(replayTimer);
      replay = undefined;
      replaySwitch.set(false);
      if (show) showSprites();
    }
    owner.own(() => clearTimeout(replayTimer));

    const swap = () => {
      stopReplay(false);
      // Teal has sort order 2; on a tie the amber postcard, later in the scene, is drawn last.
      values.amberOrder = values.amberOrder >= 2 ? 1 : 3;
      focus = "amber";
      apply();
    };
    // A tap on the board swaps the postcards; anywhere else the walker walks there. Enter or Space on the
    // focused view swaps the postcards too.
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "Enter Space");
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      const point = view.pointerToWorld(event);
      if (!point) return;
      if (point.x >= BOARD.left && point.x <= BOARD.right && point.y >= BOARD.top && point.y <= BOARD.bottom) { swap(); return; }
      if (replay) stopReplay(true);
      // A hidden walker stays where it stands, as it would if it had left the scene.
      if (walkerHidden() || !walkTo(point)) return;
      tapped = true; tappedAt = point; restUntil = 0;
    }, { signal });
    canvas.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) swap();
    }, { signal });

    const change = (next: Partial<Values>, target: typeof focus) => { stopReplay(false); Object.assign(values, next); focus = target; apply(); };
    const layer = host.controls.slider({ label: text.walkerLayer, min: 0, max: 3, step: 1, value: DEFAULTS.walkerLayer,
      onInput: value => change({ walkerLayer: value }, "walker") });
    const feet = host.controls.toggle({ label: text.feet, value: DEFAULTS.feet, onChange: value => change({ feet: value }, "walker") });
    const strollSwitch = host.controls.toggle({ label: text.stroll, value: true, onChange: value => {
      stroll = value;
      if (!value && !tapped && !replay) engine.cancelDataSceneMove();
    } });
    const replaySwitch = host.controls.toggle({ label: text.replay, value: false,
      onChange: value => { if (value) startReplay(); else stopReplay(true); } });
    host.controls.hint(text.hint);
    host.showScene(documentFor(values, START), focus);
    runtime.start();
    return {
      reset() {
        clearTimeout(replayTimer);
        replay = undefined;
        values = { ...DEFAULTS }; focus = "walker";
        stroll = true; tapped = false; routeIndex = 0; restUntil = 0; heading = undefined; startOver = true;
        layer.set(DEFAULTS.walkerLayer); feet.set(DEFAULTS.feet);
        strollSwitch.set(true); replaySwitch.set(false);
        resetDisplay();
        apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
