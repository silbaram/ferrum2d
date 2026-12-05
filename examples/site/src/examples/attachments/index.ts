import { createFerrumRuntime, loadSpatialGlb } from "@ferrum2d/ferrum-web/core";
import { WebGPURenderer } from "@ferrum2d/ferrum-web/labs";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { bindSpatialExample, type SpatialSceneDocument } from "../../spatialExample";
import { attachmentsControls as text } from "./messages";
import scene from "./scene.json";

// A dock trolley carrying a crate, with a flag stuck in the crate and a lantern hanging from the handle. The links form
// a small tree: cart → crate → flag, and cart → lantern. Move or turn the cart and everything on it follows; detach
// the crate and it stays behind with its flag; give the flag to the cart instead and it rides on the deck.
// A billboard draws its body's yaw as a turn on screen, and a link hands the parent's yaw to the child, so each
// billboard's link carries the opposite turn to keep it standing upright (see "공간 부착 빌보드의 기울어짐" in
// docs/planning/feature-candidates.md).
// Art: scripts/assets/build-example-attachments.mjs (models and 1× billboards).

const initial = scene as unknown as SpatialSceneDocument;
const [cart, cargo, ...riders] = initial.sceneComposition.fragments!.dock!.instances!;
type FlagParent = "cargo" | "cart";
/** The flag's link for each parent: on top of the crate, or on the deck's front corner. */
const FLAG_LINKS: Record<FlagParent, { parent: string; x: number; y?: number; elevation: number }> = {
  cargo: { parent: "cargo", x: 4, elevation: 14 },
  cart: { parent: "cart", x: -26, y: -10, elevation: 14 },
};
/** The link with the turn that cancels its parent's yaw (within the ±360° a link accepts); none at 0°. */
function upright<T extends object>(link: T, parentDegrees: number): T & { yawDegrees?: number } {
  const yawDegrees = -(((parentDegrees % 360) + 540) % 360 - 180);
  return yawDegrees ? { ...link, yawDegrees } : link;
}
const clearColor: [number, number, number, number] = [.05, .11, .16, 1];

function coordinate(value: number): string {
  return (Math.round(value * 10) / 10).toFixed(1);
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, controls, signal } = host;
  const owner = createOwner(signal);
  const asset = (file: string) => new URL(`examples/attachments/${file}`, document.baseURI).href;
  try {
    // The scene's models name these assets: the cart and the crate it carries.
    const assets = ["cart", "crate"] as const;
    const models = await Promise.all(assets.map(name => loadSpatialGlb(asset(`${name}.glb`), { materialProfile: "diffuse", signal })));
    signal.throwIfAborted();
    let lastReport = -Infinity;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      // The runtime applies its first scene before the models can be registered on its engine. Start without the
      // models, and without the link, because a root parent must be an authored model or billboard.
      dataScene: { ...initial, spatial: { ...initial.spatial, models: {}, attachments: {} } },
      // A spatial document with heightSpan bodies selects this path; pinning it keeps heightSpan readable.
      engine: { physicsBackend: "legacy" },
      webgl2: { clearColor }, webgpu: { clearColor }, assets: { textures: { blank: asset("blank.png"), flag: asset("flag.png"), lantern: asset("lantern.png") } },
      onFrame({ frame, fps, rendererStats }) {
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const root = engine.getPhysicsEntity(dataScene.result.entityHandles.cart!);
        const child = engine.getPhysicsEntity(dataScene.result.entityHandles.cargo!);
        const flag = engine.getPhysicsEntity(dataScene.result.entityHandles.flag!);
        host.report({ renderer: rendererBackend, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, extra: [
            { label: text.activeLinks, value: Object.keys(dataScene.document().spatial?.attachments ?? {}).length },
            { label: text.cartPose, value: root ? `${coordinate(root.x)} / ${Math.round(root.rotationRadians * 180 / Math.PI)}°` : "—" },
            { label: text.cargoPose, value: child?.heightSpan ? [child.x, child.y, child.heightSpan.elevation].map(coordinate).join(", ") : "—" },
            { label: text.flagPose, value: flag?.heightSpan ? [flag.x, flag.y, flag.heightSpan.elevation].map(coordinate).join(", ") : "—" },
            { label: text.models, value: rendererStats.spatial?.visibleModelCount ?? "—" },
            { label: text.billboards, value: rendererStats.spatial?.billboardCount ?? "—" },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    if (!runtime.dataScene || runtime.rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const { dataScene, engine, rendererBackend } = runtime;
    assets.forEach((name, index) => {
      if (!engine.registerDataSceneSpatialModel(name, models[index]!)) throw new Error(`Could not register the ${name} model.`);
    });
    // WebGPU draws only models uploaded before the scene uses them; WebGL2 uploads on the first draw.
    // The runtime's renderer port does not list preloadSpatialModels, so check the WebGPU class from /labs.
    if (runtime.renderer instanceof WebGPURenderer) await runtime.renderer.preloadSpatialModels(models);
    signal.throwIfAborted();

    let x = 0, degrees = 0, attached = true, queued = 0, flagParent: FlagParent = "cargo";
    function install(): void {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        // Reapplying respawns both bodies. A detached crate keeps its last x, y and turn from the engine;
        // its elevation comes from the authored heightSpan.
        const free = attached ? undefined : engine.getPhysicsEntity(dataScene.result.entityHandles.cargo!);
        const rotationRadians = degrees * Math.PI / 180;
        const document: SpatialSceneDocument = {
          ...initial,
          sceneComposition: { ...initial.sceneComposition, fragments: { dock: { instances: [
            { ...cart!, x },
            free ? { ...cargo!, x: free.x, y: free.y } : cargo!,
            ...riders,
          ] } } },
          spatial: { ...initial.spatial, attachments: Object.fromEntries(Object.entries(initial.spatial.attachments ?? {})
            .filter(([id]) => attached || id !== "cargo")) },
        };
        // Billboards stand upright: each link cancels the yaw its parent passes down.
        const crateDegrees = attached ? degrees : (free?.rotationRadians ?? 0) * 180 / Math.PI;
        document.spatial = { ...document.spatial, attachments: { ...document.spatial.attachments,
          flag: upright(FLAG_LINKS[flagParent], flagParent === "cart" ? degrees : crateDegrees),
          lantern: upright(initial.spatial.attachments!.lantern!, degrees) } };
        const result = view.reapply(document);
        // An instance's rotationRadians turns only its sprite and collider, not the body yaw that the model and the
        // link follow. Setting both would turn the collider twice, so the turn is applied to the body only.
        // See "공간 부모의 초기 바디 회전" in docs/planning/feature-candidates.md.
        if (degrees !== 0 && !engine.setPhysicsBodyRotation(result.entityHandles.cart!, rotationRadians)) {
          throw new Error("Could not rotate the cart body.");
        }
        if (free?.rotationRadians && !engine.setPhysicsBodyRotation(result.entityHandles.cargo!, free.rotationRadians)) {
          throw new Error("Could not keep the crate's turn.");
        }
        lastReport = -Infinity;
      });
    }
    owner.own(() => cancelAnimationFrame(queued));

    const position = controls.slider({ label: text.position, min: -64, max: 64, step: 1, value: x,
      onInput(value) { x = value; install(); } });
    const rotation = controls.slider({ label: text.rotation, min: -180, max: 180, step: 1, value: degrees, unit: "°",
      onInput(value) { degrees = value; install(); } });
    const link = controls.toggle({ label: text.attach, value: attached,
      onChange(value) { attached = value; install(); } });
    const flagChoice = controls.choice({ label: text.flagParent, value: flagParent,
      options: [{ value: "cargo", text: text.onCrate }, { value: "cart", text: text.onCart }],
      onChange(value) { flagParent = value as FlagParent; install(); } });
    const view = bindSpatialExample(host, runtime, initial, "cargo");
    view.reapply(initial);
    runtime.start();
    return {
      reset() {
        x = degrees = 0;
        attached = true;
        flagParent = "cargo";
        flagChoice.set(flagParent);
        view.resetOrbit();
        position.set(x);
        rotation.set(degrees);
        link.set(attached);
        install();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
