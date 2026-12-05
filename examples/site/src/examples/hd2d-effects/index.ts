import type { SpatialEnvironmentSpec } from "@ferrum2d/ferrum-web/core";
import type { ExampleHost } from "../../example";
import type { SpatialSceneDocument } from "../../spatialExample";
import { startSpatialEnvironment } from "../../spatialEnvironmentExample";
import { effectControls as text } from "./messages";
import scene from "./scene.json";

const initial = scene as unknown as SpatialSceneDocument;
const effects = ["fog", "bloom", "ambientOcclusion", "depthOfField", "colorGrading"] as const;
const presets = {
  fog: { color: [.31, .48, .61], start: 208, end: 405 },
  bloom: { threshold: .55, strength: 1.3, radius: 8 },
  ambientOcclusion: { strength: .95, radius: 14, bias: .18 },
  depthOfField: { focusDistance: 302, focusRange: 8, aperture: 6, maxBlurRadius: 8 },
  colorGrading: { toneMapping: "aces", exposure: 1 },
} satisfies SpatialEnvironmentSpec;

export default function start(host: ExampleHost) {
  return startSpatialEnvironment(host, {
    initial, focus: "window", folder: "hd2d-effects", model: "window", textures: ["pine"],
    // Bloom writes its glow over background pixels on black instead of the clear color, which leaves a dark rim
    // around bright edges. A black clear color hides the rim. See the SDK candidate for bloom over the background.
    clearColor: [0, 0, 0, 1],
    controls(controls, apply) {
      const enabled = new Set<typeof effects[number]>();
      const toggles = effects.map(key => controls.toggle({ label: text[key], value: false, onChange(on) {
        if (on) enabled.add(key); else enabled.delete(key);
        apply();
      } }));
      return {
        document() {
          const environment: SpatialEnvironmentSpec = { ...initial.spatial.environment };
          for (const key of enabled) Object.assign(environment, { [key]: presets[key] });
          return { ...initial, spatial: { ...initial.spatial, environment } };
        },
        reset() { enabled.clear(); for (const toggle of toggles) toggle.set(false); apply(); },
      };
    },
    metrics(stats, environment) {
      const active = effects.filter(key => environment?.[key]);
      const list = active.length ? {
        ko: active.map(key => text[key].ko).join(" + "), en: active.map(key => text[key].en).join(" + "),
      } : text.none;
      return [{ label: text.active, value: list }, { label: text.bloomSamples, value: stats.bloomSampleBudget ?? "—" },
        { label: text.aoSamples, value: stats.ambientOcclusionSampleBudget ?? "—" }, { label: text.dofSamples, value: stats.dofSampleBudget },
        { label: text.drawn, value: stats.visibleModelCount }];
    },
  });
}
