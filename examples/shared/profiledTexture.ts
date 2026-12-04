interface ProfiledTextureTarget {
  readonly renderer: {
    loadTexture(textureId: number, url: string, options?: { signal?: AbortSignal }): Promise<unknown>;
  };
  // Structural subset of the SDK's AssetLoadProgress; shared/ cannot resolve the SDK in every example.
  readonly profiler?: {
    recordAssetProgress(progress: { loaded: number; total: number; elapsedMs: number; kind: "texture"; name: string; url: string }): unknown;
  };
}

/**
 * Loads one renderer texture and records its load time in the runtime profiler,
 * so runtime budget smokes measure a real asset load instead of an empty list.
 */
export async function loadProfiledTexture(
  target: ProfiledTextureTarget,
  textureId: number,
  url: string,
  name: string,
  signal: AbortSignal,
): Promise<void> {
  const startedAtMs = performance.now();
  await target.renderer.loadTexture(textureId, url, { signal });
  target.profiler?.recordAssetProgress({
    loaded: 1,
    total: 1,
    elapsedMs: performance.now() - startedAtMs,
    kind: "texture",
    name,
    url,
  });
}
