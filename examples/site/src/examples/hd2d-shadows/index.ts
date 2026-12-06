import type { ExampleHost } from "../../example";
import type { SpatialSceneDocument } from "../../spatialExample";
import { startSpatialEnvironment } from "../../spatialEnvironmentExample";
import { shadowControls as text } from "./messages";
import scene from "./scene.json";

// A stone court at dusk: a lamp, a tree, a fence, and a villager stand on it as billboards. The lamp's shadow comes
// from a hidden volume, its own flat billboard, or nothing; the other three always cast as flat billboards, and the
// Scenery Shadows switch turns them off to show what they add to the shadow map (two triangles each per pass).
// Art: scripts/assets/build-example-hd2d-shadows.mjs (1×).

const initial = scene as unknown as SpatialSceneDocument;
const SCENERY = ["tree", "fence", "villager"] as const;
const lighting = initial.spatial.environment!.lighting!;
const sun = lighting.directional!;
const lightModes = ["point", "sun", "mixed"] as const;
const sources = ["volume", "billboard", "off"] as const;
const filters = ["hard", "pcf3"] as const;

export default function start(host: ExampleHost) {
  return startSpatialEnvironment(host, {
    initial, focus: "lamp", folder: "hd2d-shadows", textures: ["lamp", ...SCENERY], model: "lantern", clearColor: [.05, .09, .14, 1],
    controls(controls, apply) {
      let mode: typeof lightModes[number] = "sun", source: typeof sources[number] = "volume";
      let filter: typeof filters[number] = "hard", azimuth = -135, elevation = 35, scenery = true;
      const lights = controls.choice({ label: text.mode, value: mode, options: lightModes.map(value => ({ value, text: text[value] })),
        onChange(value) { mode = value as typeof lightModes[number]; apply(); } });
      const bearing = controls.slider({ label: text.azimuth, value: azimuth, min: -180, max: 180, step: 5, unit: "°",
        onInput(value) { azimuth = value; apply(); } });
      const height = controls.slider({ label: text.elevation, value: elevation, min: 10, max: 80, step: 5, unit: "°",
        onInput(value) { elevation = value; apply(); } });
      const caster = controls.choice({ label: text.source, value: source, options: sources.map(value => ({ value, text: text[value] })),
        onChange(value) { source = value as typeof sources[number]; apply(); } });
      const edge = controls.choice({ label: text.filter, value: filter, options: filters.map(value => ({ value, text: text[value] })),
        onChange(value) { filter = value as typeof filters[number]; apply(); } });
      const props = controls.toggle({ label: text.scenery, value: scenery, onChange(value) { scenery = value; apply(); } });
      return {
        document() {
          const a = azimuth * Math.PI / 180, e = elevation * Math.PI / 180;
          const shadows = source !== "off";
          return { ...initial, spatial: { ...initial.spatial,
            // The hidden volume stands where the lamp is drawn and would stripe it with its own shadow,
            // so the scene keeps the lamp from receiving shadows. See the SDK candidate for shadow-only volumes.
            billboards: { ...initial.spatial.billboards, lamp: { ...initial.spatial.billboards.lamp, castShadow: source === "billboard" },
              ...Object.fromEntries(SCENERY.map(id => [id, { ...initial.spatial.billboards[id], castShadow: scenery }])) },
            models: { volume: { ...initial.spatial.models!.volume!, castShadow: source === "volume" } },
            environment: { lighting: { ...lighting, shadowFilter: filter,
              lights: mode === "sun" ? [] : [{ position: { x: -62, y: -38, elevation: 64 }, radius: 280, color: [.65, .84, 1], intensity: 2 }],
              shadows: shadows && mode !== "sun" ? { lightIndex: 0, resolution: 256, bias: .1 } : undefined,
              directional: mode === "point" ? undefined : { ...sun, shadows: shadows ? sun.shadows : undefined,
                direction: { x: Math.cos(a) * Math.cos(e), y: Math.sin(a) * Math.cos(e), elevation: Math.sin(e) } },
            } },
          } };
        },
        reset() { lights.set(mode = "sun"); caster.set(source = "volume"); edge.set(filter = "hard"); props.set(scenery = true);
          bearing.set(azimuth = -135); height.set(elevation = 35); apply(); },
      };
    },
    metrics(stats, _environment, shadows) {
      return [{ label: text.point, value: stats.lightCount }, { label: text.sun, value: stats.directionalLightCount },
        { label: text.passes, value: shadows.passes }, { label: text.triangles, value: shadows.triangles }];
    },
  });
}
