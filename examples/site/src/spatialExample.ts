import type { DataSceneSpatialSpec, FerrumRuntime, SpatialCameraSpec } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import type { ExampleHost } from "./example";

export type SpatialSceneDocument = SceneAuthoringDocumentSpec & { spatial: DataSceneSpatialSpec };

const orbitLabel = { ko: "카메라 회전", en: "Camera Orbit" };

function orbit(camera: SpatialCameraSpec, degrees: number): SpatialCameraSpec {
  if (degrees === 0) return camera;
  const angle = degrees * Math.PI / 180;
  const { position, target } = camera;
  const x = position.x - target.x, y = position.y - target.y;
  return { ...camera, position: { ...position,
    x: target.x + Math.cos(angle) * x - Math.sin(angle) * y,
    y: target.y + Math.sin(angle) * x + Math.cos(angle) * y,
  } };
}

/** Binds the shared spatial inspector control to the scene and its live camera. */
export function bindSpatialExample(host: ExampleHost, runtime: FerrumRuntime, initial: SpatialSceneDocument, focus: string) {
  const { dataScene, engine, renderer } = runtime;
  if (!dataScene) throw new Error("Expected a running spatial Data Scene.");
  // Each apply leases the scene's registered models from the renderer, so a model stays alive across reapplies.
  const prepare = renderer.prepareSpatialModels?.bind(renderer);
  const models = prepare ? { spatialModelPreparer: { prepareSpatialModels: prepare } } : undefined;

  let source = initial, angle = 0;
  function setOrbit(next: number): void {
    const camera = orbit(source.spatial.camera, next);
    if (!engine.setDataSceneSpatialCamera(camera, renderer.viewportSize())) {
      rotation.set(angle);
      return;
    }
    angle = next;
    rotation.set(angle);
    host.showScene({ ...source, spatial: { ...source.spatial, camera } }, focus);
  }
  const rotation = host.controls.slider({ label: orbitLabel, min: -60, max: 60, step: 1, unit: "°", value: angle,
    onInput: setOrbit,
  });
  host.showScene(initial, focus);
  return {
    /** Call from reset() itself, not from a queued apply, so an orbit input after the reset is kept. */
    resetOrbit() { setOrbit(0); },
    /** Applies the document at the current orbit angle. */
    reapply(document: SpatialSceneDocument) {
      const next = { ...document, spatial: { ...document.spatial, camera: orbit(document.spatial.camera, angle) } };
      const result = dataScene.reapply(next, models);
      source = document;
      host.showScene(next, focus);
      return result;
    },
  };
}
