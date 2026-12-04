import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { lightingControls as text } from "./messages";
import scene from "./scene.json";

const COLORS = [
  { label: text.warm, rgb: [1, 0.63, 0.27] },
  { label: text.cool, rgb: [0.28, 0.72, 1] },
] as const;
const DEFAULT_LIGHT = scene.lighting.pointLights[0]!;
const { width, height } = scene.display.fit;

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    const liveScene = structuredClone(scene) as unknown as SceneAuthoringDocumentSpec;
    const lighting = liveScene.lighting!;
    const light = lighting.pointLights![0]!;
    let colorIndex = 0;
    let sceneChanged = false;
    let lastReport = -Infinity;
    let pointer: { x: number; y: number } | undefined;
    const url = (file: string) => new URL(`examples/lighting/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, rendererPreference: host.renderer, signal, releaseCanvasContext: true, autostart: false,
      dataScene: liveScene,
      assets: {
        textures: { room: url("room"), ceramic: url("ceramic"), normal: url("ceramic-normal") },
        textureOptions: { normal: { colorSpace: "none" } },
      },
      lighting: frame => {
        if (!canvas.clientWidth || !canvas.clientHeight) return false;
        const snapshot = view.snapshot(frame);
        if (pointer) {
          const world = view.pointerToWorld(pointer, snapshot);
          pointer = undefined;
          const x = Math.max(0, Math.min(width, Math.round(world.x)));
          const y = Math.max(0, Math.min(height, Math.round(world.y)));
          if (x !== light.x || y !== light.y) {
            light.x = x;
            light.y = y;
            positionX.set(x);
            positionY.set(y);
            sceneChanged = true;
          }
        }
        return view.lighting(lighting, snapshot);
      },
      onFrame: ({ fps, frame, rendererStats }) => {
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        if (sceneChanged) {
          host.showScene(liveScene, "ceramic");
          sceneChanged = false;
        }
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.position, value: light.x },
            { label: text.positionY, value: light.y },
            { label: text.color, value: lighting.enabled ? COLORS[colorIndex]!.label : text.original },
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
    const enabled = controls.toggle({
      label: text.enabled, value: scene.lighting.enabled,
      onChange: value => { lighting.enabled = value; sceneChanged = true; },
    });
    const positionX = controls.slider({
      label: text.position, min: 0, max: width, step: 1, value: light.x,
      onInput: value => { pointer = undefined; light.x = value; sceneChanged = true; },
    });
    const positionY = controls.slider({
      label: text.positionY, min: 0, max: height, step: 1, value: light.y,
      onInput: value => { pointer = undefined; light.y = value; sceneChanged = true; },
    });
    const color = controls.choice({
      label: text.color, value: "0",
      options: COLORS.map((item, i) => ({ value: String(i), text: item.label })),
      onChange: value => { colorIndex = Number(value); light.color = COLORS[colorIndex]!.rgb; sceneChanged = true; },
    });
    const followPointer = (event: PointerEvent) => {
      if (event.isPrimary) pointer = { x: event.clientX, y: event.clientY };
    };
    canvas.dataset.cursor = "crosshair";
    canvas.addEventListener("pointerdown", followPointer, { signal });
    canvas.addEventListener("pointermove", followPointer, { signal });
    controls.hint(text.hint);
    host.showScene(liveScene, "ceramic");
    runtime.start();
    return {
      reset() {
        pointer = undefined;
        lighting.enabled = scene.lighting.enabled;
        light.x = DEFAULT_LIGHT.x;
        light.y = DEFAULT_LIGHT.y;
        colorIndex = 0;
        light.color = COLORS[0].rgb;
        enabled.set(lighting.enabled);
        positionX.set(light.x);
        positionY.set(light.y);
        color.set("0");
        sceneChanged = true;
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
