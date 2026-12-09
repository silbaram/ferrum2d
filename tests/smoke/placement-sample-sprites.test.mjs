import assert from "node:assert/strict";
import { test } from "node:test";
import { studioSourceModule } from "./placement-physics-summary-source.mjs";

const {
  PLACEMENT_SAMPLE_TEXTURES,
  createScenePlacementAssetProviderFromProjectAssets,
  placeablePlacementSpriteAssets,
  placementOffersSampleSprites,
} = await studioSourceModule(`
  export { PLACEMENT_SAMPLE_TEXTURES, placeablePlacementSpriteAssets, placementOffersSampleSprites } from './apps/studio/src/placementSampleSprites.ts';
  export { createScenePlacementAssetProviderFromProjectAssets } from './packages/ferrum-web/src/scenePlacementAssets.ts';
`);

const installed = { examples: false, desktop: true };
const projectImage = "ferrum-asset://localhost/project/hero.png";
const provider = (textures) =>
  createScenePlacementAssetProviderFromProjectAssets({
    textures: { ...PLACEMENT_SAMPLE_TEXTURES, ...textures },
    path: "test.assets",
  });
const ids = (assets) => assets.map((asset) => asset.id).sort();

test("only the installed desktop Studio stops offering the samples", () => {
  assert.equal(placementOffersSampleSprites(installed), false);
  assert.equal(placementOffersSampleSprites({ examples: true, desktop: true }), true);
  assert.equal(placementOffersSampleSprites({ examples: false, desktop: false }), true);
});

test("the installed Studio offers project images and keeps samples resolvable", () => {
  const assets = provider({ hero: projectImage });
  assert.deepEqual(ids(placeablePlacementSpriteAssets(assets, installed)), ["hero"]);
  assert.deepEqual(
    ids(placeablePlacementSpriteAssets(assets, { examples: true, desktop: true })),
    ["agent", "crate", "floor", "hero", "turret"],
  );
  // A scene that already places a sample still renders it.
  assert.equal(assets.resolveSpriteAsset("crate")?.thumbnailUrl, PLACEMENT_SAMPLE_TEXTURES.crate);
});

test("a project image that shares a sample's id is still offered", () => {
  const assets = provider({ crate: "ferrum-asset://localhost/project/crate.png" });
  assert.deepEqual(ids(placeablePlacementSpriteAssets(assets, installed)), ["crate"]);
});

test("a project without images offers nothing to place", () => {
  assert.deepEqual(placeablePlacementSpriteAssets(provider({}), installed), []);
});
