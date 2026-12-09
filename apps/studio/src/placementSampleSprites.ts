import type {
  ScenePlacementAssetProvider,
  ScenePlacementSpriteAsset,
} from "@ferrum2d/ferrum-web/authoring";
import { studioBuild } from "./placementStartupScene";

/**
 * One-pixel placeholder sprites built into Studio for the web demo and regression tests.
 * They are not in any game project's assets.
 */
export const PLACEMENT_SAMPLE_TEXTURES = {
  floor:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPwCgv6DwAD0gHyPaP/ZQAAAABJRU5ErkJggg==",
  crate:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGM4MsHjPwAGVAKcjTneKQAAAABJRU5ErkJggg==",
  turret:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGOI2FL3HwAFfAKKSdpdewAAAABJRU5ErkJggg==",
  agent:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNIWHbnPwAGLgLidJoamwAAAABJRU5ErkJggg==",
} as const;

interface SampleSpriteHost {
  readonly examples: boolean;
  readonly desktop: boolean;
}

function currentHost(): SampleSpriteHost {
  const tauri = (globalThis as { __TAURI__?: { core?: { invoke?: unknown } } })
    .__TAURI__;
  return {
    examples: studioBuild.examples,
    desktop: typeof tauri?.core?.invoke === "function",
  };
}

/**
 * Whether Studio offers the samples for new placements. The installed desktop app ships
 * no examples and offers only the project's own images; the demo, the dev server and
 * the browser builds the smokes drive keep them.
 */
export function placementOffersSampleSprites(
  host: SampleSpriteHost = currentHost(),
): boolean {
  return host.examples || !host.desktop;
}

/** A built-in sample, not a project image that happens to share its id. */
export function isPlacementSampleSprite(asset: ScenePlacementSpriteAsset): boolean {
  return (
    Object.hasOwn(PLACEMENT_SAMPLE_TEXTURES, asset.id) &&
    asset.thumbnailUrl ===
      PLACEMENT_SAMPLE_TEXTURES[asset.id as keyof typeof PLACEMENT_SAMPLE_TEXTURES]
  );
}

/**
 * The sprites Studio offers for new placements. Samples a scene already uses still
 * resolve through the provider, so they keep rendering; they are only not offered.
 */
export function placeablePlacementSpriteAssets(
  provider: ScenePlacementAssetProvider,
  host: SampleSpriteHost = currentHost(),
): readonly ScenePlacementSpriteAsset[] {
  const assets = provider.listSpriteAssets();
  return placementOffersSampleSprites(host)
    ? assets
    : assets.filter((asset) => !isPlacementSampleSprite(asset));
}
