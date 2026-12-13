import { DATA_SCENE_PRIMITIVE_TEXTURES } from "./dataSceneComponents.js";
import type { AssetLoadOptions, LoadedAssets } from "./assetLoader.js";
import type { AssetHost } from "./engineTypes.js";

/** White shapes for `kind: "primitive"` visuals; the visual's color tints them. The circle has a smooth alpha edge. */
const PRIMITIVE_TEXTURE_URLS: Readonly<Record<keyof typeof DATA_SCENE_PRIMITIVE_TEXTURES, string>> = Object.freeze({
  rect: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAADklEQVR42mP4DwUMMAYAj4IP8SHNGCcAAAAASUVORK5CYII=",
  circle: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAwklEQVR42u2X3Q3DIAyEPQIjMEJHYiNGYBRGYJSMcCWSW6G0VLRNfX7oJ/kpjrkA8Y8AkEUL3VK30q3ikarPkvouxV1xihr4XYq++7GA/Ssyvie/2pHZ4pduDefRNOaSgN1xw/lsz0RYLT4VcTzzht/TxjsxCsiwIx8FRNgTRwGFIKDcBATwCKKpk0Vibf/9GGRSWKyoAjJ/AS4E0C8h/TekJyJ6KqYXIxflmN6QuGjJ6E2pi7bcxWDiYjRzMZyajOdXgLQXdieNlo8AAAAASUVORK5CYII=",
  point: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAADklEQVR42mP4DwUMMAYAj4IP8SHNGCcAAAAASUVORK5CYII=",
});

/**
 * Loads the built-in primitive shape textures under `DATA_SCENE_PRIMITIVE_TEXTURES` names that the host has not
 * registered yet. `createFerrumRuntime` calls it when its first Data Scene draws a primitive; call it yourself before
 * a later reapply or transition introduces primitives. Returns undefined when every name is already registered.
 */
export async function loadDataScenePrimitiveTextures(
  assetHost: Pick<AssetHost, "loadAssets" | "textureId">, options?: AssetLoadOptions,
): Promise<LoadedAssets | undefined> {
  const textures = Object.fromEntries(Object.entries(DATA_SCENE_PRIMITIVE_TEXTURES)
    .filter(([, name]) => !textureRegistered(assetHost, name))
    .map(([shape, name]) => [name, PRIMITIVE_TEXTURE_URLS[shape as keyof typeof DATA_SCENE_PRIMITIVE_TEXTURES]]));
  if (Object.keys(textures).length === 0) return undefined;
  return assetHost.loadAssets({ textures }, undefined, options);
}

/** @internal Cold startup scan: true when the document draws a primitive visual anywhere. */
export function documentUsesPrimitiveVisuals(document: unknown): boolean {
  const seen = new Set<unknown>();
  const visit = (value: unknown): boolean => {
    if (typeof value !== "object" || value === null || seen.has(value)) return false;
    seen.add(value);
    if (!Array.isArray(value) && (value as { kind?: unknown }).kind === "primitive") return true;
    return Object.values(value).some(visit);
  };
  return visit(document);
}

function textureRegistered(assetHost: Pick<AssetHost, "textureId">, name: string): boolean {
  try {
    assetHost.textureId(name);
    return true;
  } catch {
    return false;
  }
}
