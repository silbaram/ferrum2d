/**
 * Field-level changes an instance or a prefab variant makes on top of the `components` it inherits.
 * A layer with `components` replaces the whole set; a layer with `componentOverrides` changes only
 * the fields it names, so the rest keeps following the prefab.
 */
export const DATA_SCENE_COMPONENT_OVERRIDES_PROP = "componentOverrides" as const;

type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };
type JsonObject = { readonly [key: string]: Json };

/**
 * A visual, collider or shadow of another kind or shape shares no fields with the one it replaces:
 * a rect's width and height mean nothing to a circle.
 */
const SHAPE_KEYS = ["kind", "type", "shape"] as const;

/**
 * Objects merge key by key, arrays and plain values replace, and `null` removes the key. An object
 * that names another `kind`, `type` or `shape` replaces the inherited one instead of merging into it.
 */
export function applyDataSceneComponentOverrides<T extends JsonObject>(components: T, overrides: JsonObject): T {
  const result: Record<string, Json> = { ...components };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === null) {
      delete result[key];
      continue;
    }
    const inherited = result[key];
    result[key] = isObject(value) && isObject(inherited) && !changesShape(inherited, value)
      ? applyDataSceneComponentOverrides(inherited, value)
      : clone(value);
  }
  return result as T;
}

/**
 * The overrides that turn `inherited` into `components`: empty when they are the same. The reverse
 * of applyDataSceneComponentOverrides, except that a `null` value in `components` reads as absent.
 */
export function diffDataSceneComponents(inherited: JsonObject, components: JsonObject): Record<string, Json> {
  const overrides: Record<string, Json> = {};
  for (const key of new Set([...Object.keys(inherited), ...Object.keys(components)])) {
    const before = inherited[key];
    const after = components[key];
    if (after === undefined || after === null) {
      if (before !== undefined && before !== null) overrides[key] = null;
    } else if (before === undefined || before === null) {
      overrides[key] = clone(after);
    } else if (isObject(before) && isObject(after) && !changesShape(before, after)) {
      const nested = diffDataSceneComponents(before, after);
      if (Object.keys(nested).length > 0) overrides[key] = nested;
    } else if (!same(before, after)) {
      overrides[key] = clone(after);
    }
  }
  return overrides;
}

/**
 * The fields an overrides object changes, as dotted paths such as `visual.color`. `inherited` is
 * what the overrides apply to: an object that replaces a different shape is one path, not its fields.
 */
export function dataSceneComponentOverridePaths(overrides: JsonObject, inherited?: JsonObject): string[] {
  const paths: string[] = [];
  const visit = (value: JsonObject, base: JsonObject | undefined, prefix: string): void => {
    for (const [key, child] of Object.entries(value)) {
      const before = base?.[key];
      const path = prefix === "" ? key : `${prefix}.${key}`;
      if (isObject(child) && (base === undefined || (isObject(before) && !changesShape(before, child))))
        visit(child, isObject(before) ? before : undefined, path);
      else paths.push(path);
    }
  };
  visit(overrides, inherited, "");
  // A visual that takes the place of a legacy sprite component drops it; both are one change.
  return replacesLegacySprite(overrides) ? paths.filter((path) => path !== "sprite") : paths;
}

/** The overrides without the field at `path`; undefined when that was the last one. */
export function removeDataSceneComponentOverride(overrides: JsonObject, path: string): Record<string, Json> | undefined {
  const [key, ...rest] = path.split(".");
  if (!Object.prototype.hasOwnProperty.call(overrides, key)) return { ...overrides };
  const result: Record<string, Json> = { ...overrides };
  const child = overrides[key];
  const nested = rest.length > 0 && isObject(child) ? removeDataSceneComponentOverride(child, rest.join(".")) : undefined;
  if (nested === undefined) {
    delete result[key];
    // The legacy sprite component a visual took the place of comes back with the inherited visual.
    if (key === "visual" && replacesLegacySprite(overrides)) delete result.sprite;
  } else result[key] = nested;
  return Object.keys(result).length > 0 ? result : undefined;
}

function replacesLegacySprite(overrides: JsonObject): boolean {
  return overrides.sprite === null && isObject(overrides.visual);
}

function changesShape(inherited: JsonObject, value: JsonObject): boolean {
  return SHAPE_KEYS.some((key) => value[key] !== undefined && value[key] !== null && value[key] !== inherited[key]);
}

function isObject(value: Json | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clone<T extends Json>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => clone(item as Json)) as unknown as T;
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, clone(child)])) as T;
  return value;
}

function same(left: Json, right: Json): boolean {
  if (Array.isArray(left) || Array.isArray(right))
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length &&
      left.every((item, index) => same(item as Json, right[index] as Json));
  if (isObject(left) || isObject(right)) {
    if (!isObject(left) || !isObject(right)) return false;
    const keys = Object.keys(left);
    return keys.length === Object.keys(right).length && keys.every((key) => right[key] !== undefined && same(left[key], right[key]));
  }
  return left === right;
}
