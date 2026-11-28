import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";

declare const __FERRUM_STUDIO_EXAMPLES__: boolean;
declare const __FERRUM_STUDIO_REGRESSION_FIXTURES__: boolean;

/** What this build ships, from `studioBuildProfile` in `server/exampleContent.mjs` (Vite defines). */
export interface StudioBuildProfile {
  /** Bundled example scenes and assets: the web demo, regression builds and the dev server. */
  readonly examples: boolean;
  /** Minimal regression documents replace the default scenes (`--mode test`). */
  readonly regressionFixtures: boolean;
}

export const studioBuild: StudioBuildProfile = {
  // Outside Vite (unit tests) the defines are absent: behave like the product build.
  examples: typeof __FERRUM_STUDIO_EXAMPLES__ === "boolean" && __FERRUM_STUDIO_EXAMPLES__,
  regressionFixtures: typeof __FERRUM_STUDIO_REGRESSION_FIXTURES__ === "boolean" && __FERRUM_STUDIO_REGRESSION_FIXTURES__,
};

export type PlacementExampleId = "garden" | "village";

export interface PlacementExample {
  readonly id: PlacementExampleId;
  /** File → Examples label (translated through the Studio locale table). */
  readonly label: string;
  readonly url: string;
  /** `?scene=` names that open this example. */
  readonly aliases: readonly string[];
}

/** The bundled examples, in menu order. Their files live in `apps/studio/examples/`. */
export const PLACEMENT_EXAMPLES: readonly PlacementExample[] = [
  { id: "garden", label: "2D Lantern Garden", url: "./placement.garden.scene-authoring.json", aliases: ["garden", "2d"] },
  { id: "village", label: "HD-2D Village", url: "./placement.village.scene-authoring.json", aliases: ["village", "hd2d"] },
];

/** Source label of the new, empty 2D scene a build without examples starts with. It is never fetched. */
export const BLANK_SCENE_SOURCE = "new-scene.scene-authoring.json";

const REGRESSION_2D_URL = "./placement.scene-authoring.json";
const REGRESSION_HD2D_URL = "./placement.hd2d.scene-authoring.json";

export interface PlacementStartupScene {
  /** Document to load, or `BLANK_SCENE_SOURCE` for a new scene. */
  readonly url: string;
  /** An example name was requested, but this build has no examples. */
  readonly exampleUnavailable: boolean;
}

/** The default document for this build: regression fixture, the garden example, or a new scene. */
export function defaultPlacementSceneUrl(build: StudioBuildProfile = studioBuild): string {
  if (build.regressionFixtures) return REGRESSION_2D_URL;
  return build.examples ? exampleById("garden").url : BLANK_SCENE_SOURCE;
}

/** Resolves the `?scene=` value for this build. Unknown names throw. */
export function resolvePlacementStartupScene(
  scene: string | null,
  build: StudioBuildProfile = studioBuild,
): PlacementStartupScene {
  if (scene === null || scene === "" || scene === "default")
    return { url: defaultPlacementSceneUrl(build), exampleUnavailable: false };
  // Regression builds keep a minimal HD-2D document under the generic name.
  if (build.regressionFixtures && scene === "hd2d") return { url: REGRESSION_HD2D_URL, exampleUnavailable: false };
  const example = PLACEMENT_EXAMPLES.find(item => item.aliases.includes(scene));
  if (!example) throw new Error(`Unsupported placement scene fixture '${scene}'.`);
  return build.examples
    ? { url: example.url, exampleUnavailable: false }
    : { url: BLANK_SCENE_SOURCE, exampleUnavailable: true };
}

export function exampleById(id: PlacementExampleId): PlacementExample {
  const example = PLACEMENT_EXAMPLES.find(item => item.id === id);
  if (!example) throw new Error(`Unknown placement example '${id}'.`);
  return example;
}

/** A new, empty 2D scene with one empty object definition for placing objects. */
export function placementBlankSceneDocument(): SceneAuthoringDocumentSpec {
  return {
    format: "ferrum2d.consumer.scene-authoring",
    version: 1,
    sceneComposition: {
      initialFragment: "main",
      prefabs: { object: { props: {} } },
      fragments: { main: { instances: [] } },
    },
    behaviorRecipes: { entities: {} },
  };
}
