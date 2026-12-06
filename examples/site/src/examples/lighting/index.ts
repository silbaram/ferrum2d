import { createFerrumRuntime, type FlatLightingPreparer } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { lightingControls as text } from "./messages";
import scene from "./scene.json";

// An underground crypt lit by a lantern that follows the pointer and two flickering wall torches. The wall, the pillars
// and the chest carry normal maps, so their relief catches the light from the side it comes from; the two pillars are
// occluders and cast shadows away from each light. The torch flames have no normal map and stay bright.
// Art: scripts/assets/build-example-lighting.mjs (2×).

const COLORS = [
  { label: text.warm, rgb: [1, 0.63, 0.27] },
  { label: text.cool, rgb: [0.28, 0.72, 1] },
  { label: text.green, rgb: [0.45, 1, 0.5] },
] as const;
const DEFAULTS = { enabled: scene.lighting.enabled, x: scene.lighting.pointLights[0]!.x, y: scene.lighting.pointLights[0]!.y,
  color: 0, torches: true, shadows: true };
const TORCH_INTENSITY = scene.lighting.pointLights[1]!.intensity;
const { width, height } = scene.display.fit;

type Lighting = NonNullable<SceneAuthoringDocumentSpec["lighting"]>;
type Light = NonNullable<Lighting["pointLights"]>[number];

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    const liveScene = structuredClone(scene) as unknown as SceneAuthoringDocumentSpec;
    const lighting = liveScene.lighting as Lighting & { pointLights: Light[]; shadows: { enabled: boolean } };
    const lantern = lighting.pointLights[0]!;
    /** The torches stay in the document at their base intensity; each frame lights a copy that flickers. */
    const torches = lighting.pointLights.slice(1);
    let values = { ...DEFAULTS };
    let sceneChanged = false, lastReport = -Infinity;
    let pointer: { x: number; y: number } | undefined;
    const flickering = { ...lighting, pointLights: [lantern, ...torches.map(torch => ({ ...torch }))] };
    const url = (file: string) => new URL(`examples/lighting/${file}.png`, document.baseURI).href;
    // A lit document needs the renderer to check its textures before it applies, and the renderer exists only once the
    // runtime does: the runtime starts from the scene without lighting or receivers, then the lit scene is applied with it.
    const unlitScene = structuredClone(liveScene) as unknown as { lighting?: unknown; sceneComposition: { fragments: { main: { instances: { props: { components: { visual: { lighting?: unknown } } } }[] } } } };
    delete unlitScene.lighting;
    for (const instance of unlitScene.sceneComposition.fragments.main.instances) delete instance.props.components.visual.lighting;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      dataScene: unlitScene as unknown as SceneAuthoringDocumentSpec,
      assets: {
        textures: Object.fromEntries(["crypt", "crypt-normal", "pillar", "pillar-normal", "chest", "chest-normal", "torch"].map(id => [id, url(id)])),
        // Lit sprites multiply straight-alpha colors by the light; normal maps are data and skip color conversion.
        textureOptions: Object.fromEntries(["crypt", "pillar", "chest"].flatMap(id => [
          [id, { colorSpace: "srgb", alphaMode: "straight" }], [`${id}-normal`, { colorSpace: "none" }]])),
      },
      lighting: frame => {
        if (!canvas.clientWidth || !canvas.clientHeight) return false;
        const snapshot = view.snapshot(frame);
        if (pointer) {
          const world = view.pointerToWorld(pointer, snapshot);
          pointer = undefined;
          const x = Math.max(0, Math.min(width, Math.round(world.x)));
          const y = Math.max(0, Math.min(height, Math.round(world.y)));
          if (x !== lantern.x || y !== lantern.y) {
            lantern.x = x; lantern.y = y;
            values = { ...values, x, y };
            positionX.set(x); positionY.set(y);
            sceneChanged = true;
          }
        }
        // Two out-of-step waves make each flame flicker on its own.
        const t = frame.timeSeconds;
        torches.forEach((torch, index) => {
          const copy = flickering.pointLights[index + 1]!;
          copy.intensity = values.torches ? (torch.intensity ?? TORCH_INTENSITY) * (0.86 + 0.09 * Math.sin(t * 11 + index * 2.1) + 0.05 * Math.sin(t * 23 + index)) : 0;
        });
        flickering.enabled = lighting.enabled;
        flickering.shadows = lighting.shadows;
        return view.lighting(flickering, snapshot);
      },
      onFrame: ({ fps, frame, rendererStats }) => {
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        if (sceneChanged) {
          host.showScene(liveScene, "chest");
          sceneChanged = false;
        }
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.position, value: lantern.x },
            { label: text.positionY, value: lantern.y },
            { label: text.color, value: lighting.enabled ? COLORS[values.color]!.label : text.original },
            { label: text.lights, value: lighting.enabled ? 1 + (values.torches ? torches.length : 0) : 0 },
            { label: text.normals, value: rendererStats.normalDrawCalls ?? 0 },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { dataScene, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend;
    const { view } = dataScene;
    // The runtime's renderer type does not list the preparer method, so it is checked here.
    const preparer = runtime.renderer as Partial<FlatLightingPreparer>;
    if (typeof preparer.prepareFlatLighting !== "function") throw new Error("This renderer cannot light sprites.");
    dataScene.reapply(liveScene, { flatLightingPreparer: preparer as FlatLightingPreparer });
    /** The document carries what the controls set: the torches' intensity and the shadows switch. */
    const write = () => {
      lighting.enabled = values.enabled;
      lantern.x = values.x; lantern.y = values.y;
      lantern.color = COLORS[values.color]!.rgb;
      torches.forEach(torch => { torch.intensity = values.torches ? TORCH_INTENSITY : 0; });
      lighting.shadows.enabled = values.shadows;
      sceneChanged = true;
    };
    const enabled = controls.toggle({ label: text.enabled, value: DEFAULTS.enabled,
      onChange: value => { values = { ...values, enabled: value }; write(); } });
    const positionX = controls.slider({ label: text.position, min: 0, max: width, step: 1, value: DEFAULTS.x,
      onInput: value => { pointer = undefined; values = { ...values, x: value }; write(); } });
    const positionY = controls.slider({ label: text.positionY, min: 0, max: height, step: 1, value: DEFAULTS.y,
      onInput: value => { pointer = undefined; values = { ...values, y: value }; write(); } });
    const color = controls.choice({ label: text.color, value: "0",
      options: COLORS.map((item, i) => ({ value: String(i), text: item.label })),
      onChange: value => { values = { ...values, color: Number(value) }; write(); } });
    const torchToggle = controls.toggle({ label: text.torches, value: DEFAULTS.torches,
      onChange: value => { values = { ...values, torches: value }; write(); } });
    const shadowToggle = controls.toggle({ label: text.shadows, value: DEFAULTS.shadows,
      onChange: value => { values = { ...values, shadows: value }; write(); } });
    const followPointer = (event: PointerEvent) => {
      if (event.isPrimary) pointer = { x: event.clientX, y: event.clientY };
    };
    canvas.dataset.cursor = "crosshair";
    canvas.addEventListener("pointerdown", followPointer, { signal });
    canvas.addEventListener("pointermove", followPointer, { signal });
    controls.hint(text.hint);
    host.showScene(liveScene, "chest");
    runtime.start();
    return {
      reset() {
        pointer = undefined;
        values = { ...DEFAULTS };
        enabled.set(values.enabled); positionX.set(values.x); positionY.set(values.y); color.set("0");
        torchToggle.set(values.torches); shadowToggle.set(values.shadows);
        write();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
