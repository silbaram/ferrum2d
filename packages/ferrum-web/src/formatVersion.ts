/**
 * Added to a version rejection when the file is newer than this build reads, so a game can tell a player
 * or author to update instead of reporting damaged data. See docs/engine/public-api/format-versions.md.
 */
export function newerFormatVersionHint(version: unknown, newest: number): string {
  return typeof version === "number" && Number.isInteger(version) && version > newest
    ? ` (version ${version} comes from a newer Ferrum2D; update the engine to read it)`
    : "";
}
