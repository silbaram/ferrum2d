/** A frame's place in its atlas, in texture coordinates from 0 to 1. */
export interface PlacementFrameUv {
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
}

/**
 * CSS background size and position that fill a box with one frame of an atlas, or
 * undefined when the rectangle covers the whole image or is empty.
 */
export function placementFrameBackground(
  uv: PlacementFrameUv | undefined,
): { size: string; position: string } | undefined {
  if (uv === undefined) return undefined;
  const du = uv.u1 - uv.u0,
    dv = uv.v1 - uv.v0;
  if (!(du > 0 && dv > 0) || (du >= 1 && dv >= 1)) return undefined;
  return {
    size: `${100 / du}% ${100 / dv}%`,
    position: `${du >= 1 ? 0 : (100 * uv.u0) / (1 - du)}% ${dv >= 1 ? 0 : (100 * uv.v0) / (1 - dv)}%`,
  };
}

/**
 * Shows an image in a thumbnail box. A frame is cropped from its atlas and keeps its own
 * aspect: the box centres a child sized by `--placement-frame-aspect`. Returns false when
 * there is no image to show, so the caller can label the box instead.
 */
export function showPlacementThumbnail(
  node: HTMLElement,
  url: string | undefined,
  frame?: { readonly uv?: PlacementFrameUv; readonly aspect?: number },
): boolean {
  node.replaceChildren();
  node.style.backgroundImage = "";
  node.style.backgroundSize = "";
  node.style.backgroundPosition = "";
  if (url === undefined) return false;
  const image = `url(${JSON.stringify(url)})`;
  const crop = placementFrameBackground(frame?.uv);
  if (crop === undefined) {
    node.style.backgroundImage = image;
    return true;
  }
  const uv = frame!.uv!;
  const aspect = frame?.aspect !== undefined && frame.aspect > 0 ? frame.aspect : (uv.u1 - uv.u0) / (uv.v1 - uv.v0);
  const child = document.createElement("span");
  child.className = "placement-frame-crop";
  child.style.backgroundImage = image;
  child.style.backgroundSize = crop.size;
  child.style.backgroundPosition = crop.position;
  child.style.setProperty("--placement-frame-aspect", String(aspect));
  node.append(child);
  return true;
}
