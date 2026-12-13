/**
 * Which field overrides an inspector control shows. An instance that follows its prefab reports the
 * fields it changes as dotted paths (`visual.color`); a control covers one or more of those paths,
 * and a path that replaces a whole component (`visual`) covers every control of that component.
 */
const fieldPaths: Readonly<Record<string, readonly string[]>> = {
  "component:visualKind": ["visual.kind", "sprite"],
  "component:primitiveShape": ["visual.shape"],
  "component:visualWidth": ["visual.width", "sprite.width"],
  "component:visualHeight": ["visual.height", "sprite.height"],
  "component:visualRadius": ["visual.radius"],
  "component:visualColor": ["visual.color", "visual.tint", "sprite.color", "sprite.tint"],
  "component:colliderType": ["collider.type"],
  "component:colliderWidth": ["collider.halfWidth"],
  "component:colliderHeight": ["collider.halfHeight"],
  "component:colliderRadius": ["collider.radius"],
  "component:colliderStartX": ["collider.startX"],
  "component:colliderStartY": ["collider.startY"],
  "component:colliderEndX": ["collider.endX"],
  "component:colliderEndY": ["collider.endY"],
  "component:colliderRotation": ["collider.rotationRadians"],
  "component:colliderVertices": ["collider.vertices"],
  "component:colliderOffsetX": ["collider.offsetX"],
  "component:colliderOffsetY": ["collider.offsetY"],
  "component:colliderEnabled": ["collider.enabled"],
  "component:colliderTrigger": ["collider.isTrigger"],
  "component:layer": ["layer"],
  // Render-layer edits of a sprite land on its visual.
  "transform:layer": ["visual.layer", "sprite.layer"],
  "transform:sortOrder": ["visual.sortOrder", "sprite.sortOrder"],
  "transform:depthSort": ["visual.depthSort", "sprite.depthSort"],
};

/** The overridden paths a control with this property key shows, in the instance's order; empty when none. */
export function placementComponentOverridePaths(key: string, overridden: readonly string[] | undefined): string[] {
  const candidates = Object.hasOwn(fieldPaths, key) ? fieldPaths[key] : undefined;
  if (!candidates || !overridden?.length) return [];
  return overridden.filter((path) => candidates.some((candidate) =>
    candidate === path || candidate.startsWith(`${path}.`) || path.startsWith(`${candidate}.`)));
}
