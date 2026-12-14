import type { DataSceneRuntimeComponentTemplates } from "./dataSceneRuntimeTarget.js";
import { resolveDataScenePhysicsBody, type DataScenePhysicsBodySpec } from "./dataScenePhysics.js";
import { resolveSpriteLightingMaterial, type SpriteLightingMaterialSpec } from "./spriteLighting.js";
import {resolveSpriteSurfaceMaterial,SPRITE_SURFACE_TEXTURE_NONE,type SpriteSurfaceMaterialSpec} from "./spriteSurface.js";
import { resolveSpriteNineSlice, type SpriteNineSliceSpec } from "./spriteNineSlice.js";
import { resolveDataSceneGroundShadow, type DataSceneGroundShadowSpec, type ResolvedDataSceneGroundShadow } from "./dataSceneSun.js";
import { resolveDataSceneSpriteAnimationSet, type DataSceneSpriteAnimationSetSpec } from "./dataSceneSpriteAnimation.js";
import { dataSceneVisualColor } from "./dataSceneVisualColor.js";
import { sceneCompositionDiagnosticError } from "./diagnostics.js";
import type { PhysicsBodyHeightSpan, PhysicsKinematicControllerOptions } from "./engineTypes/physicsBodies.js";
import { resolveDataSceneKinematicControllerOptions } from "./dataSceneKinematicController.js";
import type { ResolvedSceneCompositionInstance } from "./sceneComposition.js";

export const DATA_SCENE_COMPONENTS_PROP = "components" as const;
export const DATA_SCENE_MAX_CONVEX_POLYGON_VERTICES = 16 as const;
export const DATA_SCENE_DEFAULT_PRIMITIVE_SIZE = 32 as const;
export const DATA_SCENE_DEFAULT_POINT_SIZE = 12 as const;

export const DATA_SCENE_PRIMITIVE_TEXTURES = Object.freeze({
  rect: "__ferrum2d.primitive.rect",
  circle: "__ferrum2d.primitive.circle",
  point: "__ferrum2d.primitive.point",
} as const);

export const DATA_SCENE_COLLISION_LAYER_CODES = Object.freeze({
  player: 0,
  enemy: 1,
  bullet: 2,
  wall: 3,
  pickup: 4,
} as const);

const DATA_SCENE_COLLISION_LAYER_NAMES = Object.freeze([
  "player",
  "enemy",
  "bullet",
  "wall",
  "pickup",
] as const);

export type DataSceneCollisionLayerName = keyof typeof DATA_SCENE_COLLISION_LAYER_CODES;
export type DataSceneCollisionLayerSpec = DataSceneCollisionLayerName | number;
export type DataSceneTextureRefSpec = string | number;
export interface DataSceneSpriteSurfaceSpec extends Pick<SpriteSurfaceMaterialSpec,"emission"|"specular"|"roughness"> {
  emissionTexture?:DataSceneTextureRefSpec;
  specularTexture?:DataSceneTextureRefSpec;
  roughnessTexture?:DataSceneTextureRefSpec;
}
export interface ResolvedDataSceneSpriteSurface extends Pick<SpriteSurfaceMaterialSpec,"emission"|"specular"|"roughness"> {
  emissionTexture?:ResolvedDataSceneTextureRef;
  specularTexture?:ResolvedDataSceneTextureRef;
  roughnessTexture?:ResolvedDataSceneTextureRef;
}
export type DataScenePrimitiveVisualShape = keyof typeof DATA_SCENE_PRIMITIVE_TEXTURES;

export interface DataSceneSpriteFrameSpec {
  u0?: number;
  v0?: number;
  u1?: number;
  v1?: number;
}

export interface DataSceneSpriteAnimationSpec {
  frameCount: number;
  fps: number;
}

export interface DataSceneSpriteComponentSpec {
  texture: DataSceneTextureRefSpec;
  normalTexture?: DataSceneTextureRefSpec;
  lighting?: SpriteLightingMaterialSpec;
  surface?:DataSceneSpriteSurfaceSpec;
  nineSlice?: SpriteNineSliceSpec;
  width: number;
  height: number;
  frame?: DataSceneSpriteFrameSpec;
  animation?: DataSceneSpriteAnimationSpec;
  animationSet?: DataSceneSpriteAnimationSetSpec;
}

export interface DataScenePrimitiveVisualSpec {
  kind: "primitive";
  projection?: "ground" | "upright";
  shadow?: DataSceneGroundShadowSpec;
  shape: DataScenePrimitiveVisualShape;
  color?: string;
  width?: number;
  height?: number;
  radius?: number;
}

export interface DataSceneSpriteVisualSpec {
  kind: "sprite";
  projection?: "ground" | "upright";
  shadow?: DataSceneGroundShadowSpec;
  texture?: DataSceneTextureRefSpec;
  normalTexture?: DataSceneTextureRefSpec;
  lighting?: SpriteLightingMaterialSpec;
  surface?:DataSceneSpriteSurfaceSpec;
  nineSlice?: SpriteNineSliceSpec;
  asset?: DataSceneTextureRefSpec;
  width: number;
  height: number;
  frame?: DataSceneSpriteFrameSpec;
  animation?: DataSceneSpriteAnimationSpec;
  animationSet?: DataSceneSpriteAnimationSetSpec;
  originX?: number;
  originY?: number;
  layer?: number;
  sortOrder?: number;
  depthSort?: "layer" | "hd2d";
  tint?: string;
  color?: string;
}

export type DataSceneObjectVisualSpec =
  | DataScenePrimitiveVisualSpec
  | DataSceneSpriteVisualSpec;

export interface DataSceneColliderBaseSpec {
  offsetX?: number;
  offsetY?: number;
  enabled?: boolean;
  isTrigger?: boolean;
}

export interface DataSceneNoneColliderSpec {
  type: "none";
}

export interface DataSceneAabbColliderSpec extends DataSceneColliderBaseSpec {
  type: "aabb";
  halfWidth: number;
  halfHeight: number;
}

export interface DataSceneCircleColliderSpec extends DataSceneColliderBaseSpec {
  type: "circle";
  radius: number;
}

export interface DataSceneCapsuleColliderSpec extends DataSceneColliderBaseSpec {
  type: "capsule";
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  radius: number;
}

export interface DataSceneOrientedBoxColliderSpec extends DataSceneColliderBaseSpec {
  type: "orientedBox";
  halfWidth: number;
  halfHeight: number;
  rotationRadians?: number;
}

export interface DataSceneConvexPolygonVertexSpec {
  x: number;
  y: number;
}

export interface DataSceneConvexPolygonColliderSpec extends DataSceneColliderBaseSpec {
  type: "convexPolygon";
  vertices: readonly DataSceneConvexPolygonVertexSpec[];
  rotationRadians?: number;
}

export type DataSceneColliderComponentSpec =
  | "none"
  | DataSceneNoneColliderSpec
  | DataSceneAabbColliderSpec
  | DataSceneCircleColliderSpec
  | DataSceneCapsuleColliderSpec
  | DataSceneOrientedBoxColliderSpec
  | DataSceneConvexPolygonColliderSpec;

/** Optional body on the same entity; omitting it preserves collider-only authoring. */
export type DataSceneBodySpec = DataScenePhysicsBodySpec | {
  type: "static";
  heightSpan?: PhysicsBodyHeightSpan;
} | {
  type: "kinematic";
  heightSpan?: PhysicsBodyHeightSpan;
  /** Automatic planar controller overrides; omission restores defaults when the body is recreated. */
  kinematicController?: PhysicsKinematicControllerOptions;
} | {
  type: "dynamic";
  heightSpan?: PhysicsBodyHeightSpan;
  /** Explicit mass, independent of collider area and instance scale. Defaults to 1. */
  mass?: number;
  canSleep?: boolean;
  gravityScale?: number;
  linearDamping?: number;
  angularDamping?: number;
  material?: { friction?: number; restitution?: number };
};

export interface DataSceneComponentsSpec {
  template?: string;
  body?: DataSceneBodySpec;
  visual?: DataSceneObjectVisualSpec;
  sprite?: DataSceneSpriteComponentSpec;
  collider?: DataSceneColliderComponentSpec;
  layer?: DataSceneCollisionLayerSpec;
}

export interface ResolvedDataSceneTextureRef {
  kind: "asset" | "id";
  value: string | number;
  name?: string;
  id?: number;
}

export interface ResolvedDataSceneSpriteFrame {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

export interface ResolvedDataSceneSpriteAnimation {
  frameCount: number;
  fps: number;
}

export interface ResolvedDataSceneSpriteComponent {
  texture: ResolvedDataSceneTextureRef;
  normalTexture?: ResolvedDataSceneTextureRef;
  lighting?: SpriteLightingMaterialSpec;
  surface?:ResolvedDataSceneSpriteSurface;
  nineSlice?: SpriteNineSliceSpec;
  width: number;
  height: number;
  frame: ResolvedDataSceneSpriteFrame;
  animation?: ResolvedDataSceneSpriteAnimation;
  animationSet?: DataSceneSpriteAnimationSetSpec;
}

export interface ResolvedDataSceneObjectVisualBounds {
  width: number;
  height: number;
}

export type ResolvedDataSceneObjectVisual =
  | {
      kind: "primitive";
      projection?: "ground" | "upright";
      shadow?: ResolvedDataSceneGroundShadow;
      shape: DataScenePrimitiveVisualShape;
      color?: string;
      width: number;
      height: number;
      radius?: number;
      bounds: ResolvedDataSceneObjectVisualBounds;
    }
  | {
      kind: "sprite";
      projection?: "ground" | "upright";
      shadow?: ResolvedDataSceneGroundShadow;
      texture: ResolvedDataSceneTextureRef;
      normalTexture?: ResolvedDataSceneTextureRef;
  lighting?: SpriteLightingMaterialSpec;
      surface?:ResolvedDataSceneSpriteSurface;
      nineSlice?: SpriteNineSliceSpec;
      width: number;
      height: number;
      frame: ResolvedDataSceneSpriteFrame;
      animation?: ResolvedDataSceneSpriteAnimation;
      animationSet?: DataSceneSpriteAnimationSetSpec;
      originX: number;
      originY: number;
      layer?: number;
      sortOrder?: number;
      depthSort?: "layer" | "hd2d";
      tint?: string;
      color?: string;
      bounds: ResolvedDataSceneObjectVisualBounds;
    };

export interface ResolvedDataSceneCollisionLayer {
  name: DataSceneCollisionLayerName;
  code: number;
}

export interface ResolvedDataSceneColliderBase {
  offsetX: number;
  offsetY: number;
  enabled: boolean;
  isTrigger: boolean;
}

export type ResolvedDataSceneColliderComponent =
  | { type: "none" }
  | (ResolvedDataSceneColliderBase & { type: "aabb"; halfWidth: number; halfHeight: number })
  | (ResolvedDataSceneColliderBase & { type: "circle"; radius: number })
  | (ResolvedDataSceneColliderBase & {
      type: "capsule";
      startX: number;
      startY: number;
      endX: number;
      endY: number;
      radius: number;
    })
  | (ResolvedDataSceneColliderBase & {
      type: "orientedBox";
      halfWidth: number;
      halfHeight: number;
      rotationRadians: number;
    })
  | (ResolvedDataSceneColliderBase & {
      type: "convexPolygon";
      vertices: readonly ResolvedDataSceneConvexPolygonVertex[];
      rotationRadians: number;
    });

export interface ResolvedDataSceneConvexPolygonVertex {
  x: number;
  y: number;
}

export type ResolvedDataSceneComponents =
  | {
      mode: "template";
      template: string;
    }
  | {
      mode: "inline";
      visual: ResolvedDataSceneObjectVisual;
      sprite: ResolvedDataSceneSpriteComponent;
      collider: ResolvedDataSceneColliderComponent;
      layer: ResolvedDataSceneCollisionLayer;
      body?: DataSceneBodySpec;
    };

export interface ResolveDataSceneComponentsOptions {
  /** Cold catalog lookup for tools that need resolved components instead of raw references. */
  componentTemplates?: DataSceneRuntimeComponentTemplates;
  path?: string;
  allowTemplate?: boolean;
}

export interface ResolveDataSceneInstanceComponentsOptions {
  componentTemplates?: DataSceneRuntimeComponentTemplates;
  path?: string;
  allowTemplate?: boolean;
}

export function resolveDataSceneComponentsSpec(
  spec: unknown,
  options: ResolveDataSceneComponentsOptions = {},
): ResolvedDataSceneComponents {
  const path = options.path ?? DATA_SCENE_COMPONENTS_PROP;
  const components = requiredRecord(spec, path);
  const template = optionalString(components.template, `${path}.template`);

  if (template !== undefined) {
    rejectTemplateMixedWithInlineFields(components, path);
    if (options.allowTemplate === false) {
      throw sceneCompositionDiagnosticError(
        `${path}.template`,
        "is not supported here; provide inline sprite, collider, and layer components",
      );
    }
    if (options.componentTemplates !== undefined) {
      const catalog = options.componentTemplates;
      const value = typeof catalog === "function" ? catalog(template) : Object.prototype.hasOwnProperty.call(catalog, template) ? catalog[template] : undefined;
      if (value === undefined) throw sceneCompositionDiagnosticError(`${path}.template`, `missing component template: ${template}`);
      return resolveDataSceneComponentsSpec(value, { allowTemplate: false, path: `${path}.template(${template})` });
    }
    return {
      mode: "template",
      template,
    };
  }

  // Visual first: a wrong visual is reported as that, not as the next missing field.
  const visual = resolveInlineVisualComponents(components, path);
  // A collider on a body blocks unless it says otherwise; one without a body is a trigger area by default.
  const collider = resolveColliderComponent(requiredProperty(components, "collider", path), `${path}.collider`, components.body === undefined);
  const body = components.body === undefined ? undefined : resolveBody(components.body, `${path}.body`);
  if (body?.type !== undefined && collider.type === "none") {
    throw sceneCompositionDiagnosticError(`${path}.body`, "requires a collider; omit body for a visual-only object");
  }
  if (body?.type === "kinematic" && body.kinematicController !== undefined
    && (collider.type === "none" || !collider.enabled || collider.isTrigger)) {
    throw sceneCompositionDiagnosticError(`${path}.body.kinematicController`, "requires an enabled solid convex collider");
  }
  return {
    mode: "inline",
    ...visual,
    ...(body === undefined ? {} : { body }),
    collider,
    layer: resolveCollisionLayer(requiredProperty(components, "layer", path), `${path}.layer`),
  };
}

export function dataSceneObjectVisualBounds(
  components: Extract<ResolvedDataSceneComponents, { mode: "inline" }>,
): ResolvedDataSceneObjectVisualBounds {
  return {
    width: components.visual.bounds.width,
    height: components.visual.bounds.height,
  };
}

export function resolveDataSceneInstanceComponents(
  instance: ResolvedSceneCompositionInstance,
  options: ResolveDataSceneInstanceComponentsOptions = {},
): ResolvedDataSceneComponents {
  const path = options.path ?? `sceneComposition.instances.${instance.id}`;
  return resolveDataSceneComponentsSpec(instance.props[DATA_SCENE_COMPONENTS_PROP], {
    allowTemplate: options.allowTemplate,
    componentTemplates: options.componentTemplates,
    path: `${path}.props.${DATA_SCENE_COMPONENTS_PROP}`,
  });
}

function rejectTemplateMixedWithInlineFields(
  components: Readonly<Record<string, unknown>>,
  path: string,
): void {
  for (const key of ["visual", "sprite", "collider", "layer", "body"] as const) {
    if (components[key] !== undefined) {
      throw sceneCompositionDiagnosticError(
        `${path}.${key}`,
        "must not be provided when components.template references a catalog template",
      );
    }
  }
}

function resolveInlineVisualComponents(
  components: Readonly<Record<string, unknown>>,
  path: string,
): { visual: ResolvedDataSceneObjectVisual; sprite: ResolvedDataSceneSpriteComponent } {
  if (components.visual !== undefined && components.sprite !== undefined) {
    throw sceneCompositionDiagnosticError(
      `${path}.visual`,
      "must not be provided together with legacy components.sprite",
    );
  }
  if (components.visual !== undefined) {
    const visual = resolveObjectVisual(components.visual, `${path}.visual`);
    return {
      visual,
      sprite: runtimeSpriteForVisual(visual),
    };
  }
  if (components.sprite === undefined) {
    // Name the current field; legacy components.sprite is still read below.
    throw sceneCompositionDiagnosticError(`${path}.visual`, "is required");
  }
  const sprite = resolveSpriteComponent(components.sprite, `${path}.sprite`);
  return {
    visual: spriteVisualFromResolvedSprite(sprite),
    sprite,
  };
}

function resolveObjectVisual(value: unknown, path: string): ResolvedDataSceneObjectVisual {
  const visual = requiredRecord(value, path);
  const kind = requiredString(visual.kind, `${path}.kind`);
  const projection = visual.projection;
  if (projection !== undefined && projection !== "ground" && projection !== "upright") {
    throw sceneCompositionDiagnosticError(`${path}.projection`, "must be ground or upright");
  }
  switch (kind) {
    case "primitive":
      return { ...withGroundShadow(resolvePrimitiveVisual(visual, path), visual.shadow, path), ...(projection === undefined ? {} : { projection }) };
    case "sprite":
      return { ...withGroundShadow(resolveSpriteVisual(visual, path), visual.shadow, path), ...(projection === undefined ? {} : { projection }) };
    default:
      throw sceneCompositionDiagnosticError(`${path}.kind`, "must be one of primitive or sprite");
  }
}

function withGroundShadow<T extends ResolvedDataSceneObjectVisual>(visual: T, shadow: unknown, path: string): T & { shadow?: ResolvedDataSceneGroundShadow } {
  if (shadow === undefined) return visual;
  const resolved = resolveDataSceneGroundShadow(shadow, visual.width, visual.height, `${path}.shadow`);
  if (visual.kind === "sprite" && visual.nineSlice && resolved.shape === "alpha") throw sceneCompositionDiagnosticError(`${path}.shadow`, "9-slice supports ellipse/box ground shadows, not alpha silhouettes");
  return {...visual, shadow:resolved};
}

function resolvePrimitiveVisual(
  visual: Readonly<Record<string, unknown>>,
  path: string,
): Extract<ResolvedDataSceneObjectVisual, { kind: "primitive" }> {
  if (visual.lighting !== undefined) throw sceneCompositionDiagnosticError(`${path}.lighting`, "flat lighting receivers currently require a sprite visual");
  if(visual.surface!==undefined)throw sceneCompositionDiagnosticError(`${path}.surface`,"surface materials require a sprite visual");
  const shape = requiredPrimitiveVisualShape(visual.shape, `${path}.shape`);
  const color = optionalString(visual.color, `${path}.color`);
  dataSceneVisualColor(color, `${path}.color`);
  if (shape === "circle") {
    const radius = positiveNumber(visual.radius ?? DATA_SCENE_DEFAULT_PRIMITIVE_SIZE * 0.5, `${path}.radius`);
    const size = radius * 2;
    return {
      kind: "primitive",
      shape,
      ...(color === undefined ? {} : { color }),
      width: size,
      height: size,
      radius,
      bounds: { width: size, height: size },
    };
  }
  if (shape === "point") {
    const size = positiveNumber(visual.width ?? visual.height ?? DATA_SCENE_DEFAULT_POINT_SIZE, `${path}.width`);
    return {
      kind: "primitive",
      shape,
      ...(color === undefined ? {} : { color }),
      width: size,
      height: size,
      bounds: { width: size, height: size },
    };
  }
  const width = positiveNumber(visual.width ?? DATA_SCENE_DEFAULT_PRIMITIVE_SIZE, `${path}.width`);
  const height = positiveNumber(visual.height ?? DATA_SCENE_DEFAULT_PRIMITIVE_SIZE, `${path}.height`);
  return {
    kind: "primitive",
    shape,
    ...(color === undefined ? {} : { color }),
    width,
    height,
    bounds: { width, height },
  };
}

function resolveSpriteVisual(
  visual: Readonly<Record<string, unknown>>,
  path: string,
): Extract<ResolvedDataSceneObjectVisual, { kind: "sprite" }> {
  const textureValue = visual.texture ?? visual.asset;
  const sprite = resolveSpriteComponent({
    texture: textureValue,
    ...(visual.normalTexture === undefined ? {} : {normalTexture:visual.normalTexture}),
    ...(visual.lighting === undefined ? {} : {lighting:visual.lighting}),
    ...(visual.surface === undefined ? {} : {surface:visual.surface}),
    ...(visual.nineSlice === undefined ? {} : {nineSlice:visual.nineSlice}),
    width: visual.width,
    height: visual.height,
    ...(visual.frame === undefined ? {} : { frame: visual.frame }),
    ...(visual.animation === undefined ? {} : { animation: visual.animation }),
    ...(visual.animationSet === undefined ? {} : { animationSet: visual.animationSet }),
  }, path);
  const originX = finiteNumber(visual.originX ?? 0.5, `${path}.originX`);
  const originY = finiteNumber(visual.originY ?? 0.5, `${path}.originY`);
  if (![originX, originY].every((v) => Number.isFinite(Math.fround(v)))) {
    throw sceneCompositionDiagnosticError(path, "originX and originY must fit finite f32 values");
  }
  const layer = visual.layer === undefined ? undefined : finiteNumber(visual.layer, `${path}.layer`);
  const sortOrder = visual.sortOrder === undefined ? undefined : finiteNumber(visual.sortOrder, `${path}.sortOrder`);
  if (layer !== undefined && (!Number.isInteger(layer) || layer < -2147483648 || layer > 2147482647)) {
    throw sceneCompositionDiagnosticError(`${path}.layer`, "must be an integer render layer in [-2147483648, 2147482647]");
  }
  if (sortOrder !== undefined && !Number.isFinite(Math.fround(sortOrder))) {
    throw sceneCompositionDiagnosticError(`${path}.sortOrder`, "must fit a finite f32 value");
  }
  const depthSort = visual.depthSort;
  if (depthSort !== undefined && depthSort !== "layer" && depthSort !== "hd2d") {
    throw sceneCompositionDiagnosticError(`${path}.depthSort`, "must be layer or hd2d");
  }
  const tint = optionalString(visual.tint, `${path}.tint`);
  dataSceneVisualColor(tint, `${path}.tint`);
  const color = optionalString(visual.color, `${path}.color`);
  dataSceneVisualColor(color, `${path}.color`);
  return {
    kind: "sprite",
    texture: sprite.texture,
    ...(sprite.normalTexture === undefined ? {} : {normalTexture:sprite.normalTexture}),
    ...(sprite.lighting === undefined ? {} : {lighting:sprite.lighting}),
    ...(sprite.surface === undefined ? {} : {surface:sprite.surface}),
    ...(sprite.nineSlice === undefined ? {} : {nineSlice:sprite.nineSlice}),
    width: sprite.width,
    height: sprite.height,
    frame: sprite.frame,
    ...(sprite.animation === undefined ? {} : { animation: sprite.animation }),
    ...(sprite.animationSet === undefined ? {} : { animationSet: sprite.animationSet }),
    originX,
    originY,
    ...(layer === undefined ? {} : { layer }),
    ...(sortOrder === undefined ? {} : { sortOrder }),
    ...(depthSort === undefined ? {} : { depthSort }),
    ...(tint === undefined ? {} : { tint }),
    ...(color === undefined ? {} : { color }),
    bounds: { width: sprite.width, height: sprite.height },
  };
}

function runtimeSpriteForVisual(visual: ResolvedDataSceneObjectVisual): ResolvedDataSceneSpriteComponent {
  if (visual.kind === "sprite") {
    return {
      texture: visual.texture,
      ...(visual.normalTexture === undefined ? {} : {normalTexture:visual.normalTexture}),
      ...(visual.lighting === undefined ? {} : {lighting:visual.lighting}),
      ...(visual.surface === undefined ? {} : {surface:visual.surface}),
      ...(visual.nineSlice === undefined ? {} : {nineSlice:visual.nineSlice}),
      width: visual.width,
      height: visual.height,
      frame: visual.frame,
      ...(visual.animation === undefined ? {} : { animation: visual.animation }),
      ...(visual.animationSet === undefined ? {} : { animationSet: visual.animationSet }),
    };
  }
  return {
    texture: {
      kind: "asset",
      value: DATA_SCENE_PRIMITIVE_TEXTURES[visual.shape],
      name: DATA_SCENE_PRIMITIVE_TEXTURES[visual.shape],
    },
    width: visual.width,
    height: visual.height,
    frame: { u0: 0, v0: 0, u1: 1, v1: 1 },
  };
}

function spriteVisualFromResolvedSprite(
  sprite: ResolvedDataSceneSpriteComponent,
): Extract<ResolvedDataSceneObjectVisual, { kind: "sprite" }> {
  return {
    kind: "sprite",
    texture: sprite.texture,
    ...(sprite.normalTexture === undefined ? {} : {normalTexture:sprite.normalTexture}),
    ...(sprite.lighting === undefined ? {} : {lighting:sprite.lighting}),
    ...(sprite.surface === undefined ? {} : {surface:sprite.surface}),
    ...(sprite.nineSlice === undefined ? {} : {nineSlice:sprite.nineSlice}),
    width: sprite.width,
    height: sprite.height,
    frame: sprite.frame,
    ...(sprite.animation === undefined ? {} : { animation: sprite.animation }),
    ...(sprite.animationSet === undefined ? {} : { animationSet: sprite.animationSet }),
    originX: 0.5,
    originY: 0.5,
    bounds: { width: sprite.width, height: sprite.height },
  };
}

function resolveSpriteComponent(value: unknown, path: string): ResolvedDataSceneSpriteComponent {
  const sprite = requiredRecord(value, path);
  const lighting=sprite.lighting===undefined?undefined:resolveSpriteLightingMaterial(sprite.lighting,`${path}.lighting`);
  if(sprite.surface!==undefined&&lighting?.mode!=="opaque"&&lighting?.mode!=="cutout")throw sceneCompositionDiagnosticError(`${path}.surface`,"requires an explicit opaque/cutout receiver");
  const animationValue = sprite.animation;
  if (animationValue !== undefined && sprite.animationSet !== undefined) {
    throw sceneCompositionDiagnosticError(path, "animation and animationSet are mutually exclusive");
  }
  return {
    texture: resolveTextureRef(requiredProperty(sprite, "texture", path), `${path}.texture`),
    ...(sprite.normalTexture === undefined ? {} : {normalTexture:resolveTextureRef(sprite.normalTexture,`${path}.normalTexture`)}),
    ...(lighting===undefined?{}:{lighting}),
    ...(sprite.surface===undefined?{}:{surface:resolveSpriteSurface(sprite.surface,`${path}.surface`)}),
    ...(sprite.nineSlice === undefined ? {} : {nineSlice:resolveSpriteNineSlice(sprite.nineSlice, `${path}.nineSlice`)}),
    width: positiveNumber(requiredProperty(sprite, "width", path), `${path}.width`),
    height: positiveNumber(requiredProperty(sprite, "height", path), `${path}.height`),
    frame: resolveSpriteFrame(sprite.frame, `${path}.frame`),
    ...(sprite.animationSet === undefined ? {} : { animationSet: resolveDataSceneSpriteAnimationSet(sprite.animationSet, `${path}.animationSet`) }),
    ...(animationValue === undefined
      ? {}
      : { animation: resolveSpriteAnimation(animationValue, `${path}.animation`) }),
  };
}

function resolveSpriteSurface(value:unknown,path:string):ResolvedDataSceneSpriteSurface{
  const input=requiredRecord(value,path);
  for(const key of Object.keys(input))if(!["emission","specular","roughness","emissionTexture","specularTexture","roughnessTexture"].includes(key))throw sceneCompositionDiagnosticError(`${path}.${key}`,"is not supported");
  const {emissionTexture,specularTexture,roughnessTexture,...factors}=input;
  return {...resolveSpriteSurfaceMaterial(factors,path),
    ...(emissionTexture===undefined?{}:{emissionTexture:resolveSurfaceTextureRef(emissionTexture,`${path}.emissionTexture`)}),
    ...(specularTexture===undefined?{}:{specularTexture:resolveSurfaceTextureRef(specularTexture,`${path}.specularTexture`)}),
    ...(roughnessTexture===undefined?{}:{roughnessTexture:resolveSurfaceTextureRef(roughnessTexture,`${path}.roughnessTexture`)})};
}
function resolveSurfaceTextureRef(value:unknown,path:string):ResolvedDataSceneTextureRef{
  const ref=resolveTextureRef(value,path);
  if(ref.kind==="id"&&(ref.id??Number(ref.value))>=SPRITE_SURFACE_TEXTURE_NONE)throw sceneCompositionDiagnosticError(path,"requires a texture ID below16777215");
  return ref;
}
function resolveTextureRef(value: unknown, path: string): ResolvedDataSceneTextureRef {
  if (typeof value === "string" && value.length > 0) {
    return {
      kind: "asset",
      value,
      name: value,
    };
  }
  if (isU32(value)) {
    return {
      kind: "id",
      value,
      id: value,
    };
  }
  throw sceneCompositionDiagnosticError(path, "must be a non-empty texture asset id string or non-negative u32 texture id");
}

function resolveSpriteFrame(value: unknown, path: string): ResolvedDataSceneSpriteFrame {
  if (value === undefined) {
    return {
      u0: 0,
      v0: 0,
      u1: 1,
      v1: 1,
    };
  }
  const frame = requiredRecord(value, path);
  const u0 = unitNumber(frame.u0 ?? 0, `${path}.u0`);
  const v0 = unitNumber(frame.v0 ?? 0, `${path}.v0`);
  const u1 = unitNumber(frame.u1 ?? 1, `${path}.u1`);
  const v1 = unitNumber(frame.v1 ?? 1, `${path}.v1`);
  if (u1 <= u0) {
    throw sceneCompositionDiagnosticError(`${path}.u1`, "must be greater than frame.u0");
  }
  if (v1 <= v0) {
    throw sceneCompositionDiagnosticError(`${path}.v1`, "must be greater than frame.v0");
  }
  return { u0, v0, u1, v1 };
}

function resolveSpriteAnimation(value: unknown, path: string): ResolvedDataSceneSpriteAnimation {
  const animation = requiredRecord(value, path);
  return {
    frameCount: positiveInteger(requiredProperty(animation, "frameCount", path), `${path}.frameCount`),
    fps: positiveNumber(requiredProperty(animation, "fps", path), `${path}.fps`),
  };
}

function resolveColliderComponent(value: unknown, path: string, defaultTrigger: boolean): ResolvedDataSceneColliderComponent {
  if (value === "none") {
    return { type: "none" };
  }
  const collider = requiredRecord(value, path);
  const type = requiredString(collider.type, `${path}.type`);
  if (type === "none") {
    return { type: "none" };
  }
  const base = resolveColliderBase(collider, path, defaultTrigger);
  switch (type) {
    case "aabb":
      return {
        type,
        ...base,
        halfWidth: positiveNumber(requiredProperty(collider, "halfWidth", path), `${path}.halfWidth`),
        halfHeight: positiveNumber(requiredProperty(collider, "halfHeight", path), `${path}.halfHeight`),
      };
    case "circle":
      return {
        type,
        ...base,
        radius: positiveNumber(requiredProperty(collider, "radius", path), `${path}.radius`),
      };
    case "capsule":
      return {
        type,
        ...base,
        startX: finiteNumber(requiredProperty(collider, "startX", path), `${path}.startX`),
        startY: finiteNumber(requiredProperty(collider, "startY", path), `${path}.startY`),
        endX: finiteNumber(requiredProperty(collider, "endX", path), `${path}.endX`),
        endY: finiteNumber(requiredProperty(collider, "endY", path), `${path}.endY`),
        radius: positiveNumber(requiredProperty(collider, "radius", path), `${path}.radius`),
      };
    case "orientedBox":
      return {
        type,
        ...base,
        halfWidth: positiveNumber(requiredProperty(collider, "halfWidth", path), `${path}.halfWidth`),
        halfHeight: positiveNumber(requiredProperty(collider, "halfHeight", path), `${path}.halfHeight`),
        rotationRadians: finiteNumber(collider.rotationRadians ?? 0, `${path}.rotationRadians`),
      };
    case "convexPolygon":
      return {
        type,
        ...base,
        vertices: resolveConvexPolygonVertices(requiredProperty(collider, "vertices", path), `${path}.vertices`),
        rotationRadians: finiteNumber(collider.rotationRadians ?? 0, `${path}.rotationRadians`),
      };
    default:
      throw sceneCompositionDiagnosticError(
        `${path}.type`,
        "must be one of none, aabb, circle, capsule, orientedBox, or convexPolygon",
      );
  }
}

function resolveColliderBase(value: Readonly<Record<string, unknown>>, path: string, defaultTrigger: boolean): ResolvedDataSceneColliderBase {
  return {
    offsetX: finiteNumber(value.offsetX ?? 0, `${path}.offsetX`),
    offsetY: finiteNumber(value.offsetY ?? 0, `${path}.offsetY`),
    enabled: booleanValue(value.enabled ?? true, `${path}.enabled`),
    isTrigger: booleanValue(value.isTrigger ?? defaultTrigger, `${path}.isTrigger`),
  };
}

function resolveConvexPolygonVertices(
  value: unknown,
  path: string,
): readonly ResolvedDataSceneConvexPolygonVertex[] {
  if (!Array.isArray(value)) {
    throw sceneCompositionDiagnosticError(path, "must be an array");
  }
  if (value.length < 3 || value.length > DATA_SCENE_MAX_CONVEX_POLYGON_VERTICES) {
    throw sceneCompositionDiagnosticError(
      path,
      `must contain between 3 and ${DATA_SCENE_MAX_CONVEX_POLYGON_VERTICES} vertices`,
    );
  }
  return value.map((entry, index) => {
    const vertex = requiredRecord(entry, `${path}.${index}`);
    return {
      x: finiteNumber(requiredProperty(vertex, "x", `${path}.${index}`), `${path}.${index}.x`),
      y: finiteNumber(requiredProperty(vertex, "y", `${path}.${index}`), `${path}.${index}.y`),
    };
  });
}

function resolveCollisionLayer(value: unknown, path: string): ResolvedDataSceneCollisionLayer {
  if (typeof value === "string" && Object.prototype.hasOwnProperty.call(DATA_SCENE_COLLISION_LAYER_CODES, value)) {
    return {
      name: value as DataSceneCollisionLayerName,
      code: DATA_SCENE_COLLISION_LAYER_CODES[value as DataSceneCollisionLayerName],
    };
  }
  if (Number.isInteger(value) && typeof value === "number") {
    const name = DATA_SCENE_COLLISION_LAYER_NAMES[value];
    if (name !== undefined) {
      return {
        name,
        code: value,
      };
    }
  }
  throw sceneCompositionDiagnosticError(path, "must be one of player, enemy, bullet, wall, pickup, or layer code 0..4");
}

function requiredProperty(value: Readonly<Record<string, unknown>>, key: string, path: string): unknown {
  const property = value[key];
  if (property === undefined) {
    throw sceneCompositionDiagnosticError(`${path}.${key}`, "is required");
  }
  return property;
}

function requiredRecord(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw sceneCompositionDiagnosticError(path, "must be an object");
  }
  return value;
}

function requiredPrimitiveVisualShape(value: unknown, path: string): DataScenePrimitiveVisualShape {
  if (
    typeof value === "string"
    && Object.prototype.hasOwnProperty.call(DATA_SCENE_PRIMITIVE_TEXTURES, value)
  ) {
    return value as DataScenePrimitiveVisualShape;
  }
  throw sceneCompositionDiagnosticError(path, "must be one of rect, circle, or point");
}

function requiredString(value: unknown, path: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw sceneCompositionDiagnosticError(path, "must be a non-empty string");
  }
  return value;
}

function optionalString(value: unknown, path: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  return requiredString(value, path);
}

function positiveInteger(value: unknown, path: string): number {
  if (!Number.isInteger(value) || typeof value !== "number" || value <= 0) {
    throw sceneCompositionDiagnosticError(path, "must be a positive integer");
  }
  return value;
}

function positiveNumber(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw sceneCompositionDiagnosticError(path, "must be a positive finite number");
  }
  return value;
}

function finiteNumber(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw sceneCompositionDiagnosticError(path, "must be a finite number");
  }
  return value;
}

function unitNumber(value: unknown, path: string): number {
  const number = finiteNumber(value, path);
  if (number < 0 || number > 1) {
    throw sceneCompositionDiagnosticError(path, "must be between 0 and 1");
  }
  return number;
}

function booleanValue(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") {
    throw sceneCompositionDiagnosticError(path, "must be a boolean");
  }
  return value;
}

function isU32(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function resolveBody(value: unknown, path: string): DataSceneBodySpec {
  const body = requiredRecord(value, path);
  if (body.type === undefined) return resolveDataScenePhysicsBody(body, path);
  if (body.type !== "static" && body.type !== "kinematic" && body.type !== "dynamic") {
    throw sceneCompositionDiagnosticError(`${path}.type`, "must be static, kinematic, or dynamic");
  }
  const dynamicKeys = ["mass", "canSleep", "gravityScale", "linearDamping", "angularDamping", "material"];
  for (const key of Object.keys(body)) if (key !== "type" && key !== "heightSpan" &&
    !(body.type === "kinematic" && key === "kinematicController") &&
    !(body.type === "dynamic" && dynamicKeys.includes(key))) {
    throw sceneCompositionDiagnosticError(`${path}.${key}`, "is not supported by Data Scene body authoring");
  }
  const result: Exclude<DataSceneBodySpec, DataScenePhysicsBodySpec> = { type: body.type };
  if (result.type === "kinematic" && body.kinematicController !== undefined) {
    result.kinematicController = resolveDataSceneKinematicControllerOptions(
      body.kinematicController, `${path}.kinematicController`, sceneCompositionDiagnosticError,
    );
  }
  if (result.type === "dynamic") {
    for (const key of ["mass", "gravityScale", "linearDamping", "angularDamping"] as const) {
      if (body[key] === undefined) continue;
      const value = bodyF32(body[key], `${path}.${key}`, key !== "gravityScale");
      if (key === "mass" && (Math.fround(value) <= 0 || !Number.isFinite(Math.fround(1 / Math.fround(value))))) {
        throw sceneCompositionDiagnosticError(`${path}.mass`, "must be positive finite f32 with a finite reciprocal");
      }
      result[key] = value;
    }
    if (body.canSleep !== undefined) {
      if (typeof body.canSleep !== "boolean") {
        throw sceneCompositionDiagnosticError(`${path}.canSleep`, "must be a boolean");
      }
      result.canSleep = body.canSleep;
    }
    if (body.material !== undefined) {
      const material = requiredRecord(body.material, `${path}.material`);
      result.material = {};
      for (const key of Object.keys(material)) {
        if (key !== "friction" && key !== "restitution") {
          throw sceneCompositionDiagnosticError(`${path}.material.${key}`, "is not supported by Data Scene body authoring");
        }
        result.material[key] = bodyF32(material[key], `${path}.material.${key}`, true);
      }
    }
  }
  if (body.heightSpan === undefined) return result;
  const span = requiredRecord(body.heightSpan, `${path}.heightSpan`);
  const floorId = finiteNumber(span.floorId, `${path}.heightSpan.floorId`);
  const elevation = finiteNumber(span.elevation, `${path}.heightSpan.elevation`);
  const height = finiteNumber(span.height, `${path}.heightSpan.height`);
  if (!Number.isInteger(floorId) || floorId < 0 || floorId > 0xffffffff) {
    throw sceneCompositionDiagnosticError(`${path}.heightSpan.floorId`, "must be a uint32");
  }
  if (Math.fround(height) <= 0 || !Number.isFinite(Math.fround(height))) {
    throw sceneCompositionDiagnosticError(`${path}.heightSpan.height`, "must be positive finite f32");
  }
  if (!Number.isFinite(Math.fround(elevation)) || !Number.isFinite(Math.fround(Math.fround(elevation) + Math.fround(height)))) {
    throw sceneCompositionDiagnosticError(`${path}.heightSpan.elevation`, "must form a finite f32 height span");
  }
  return { ...result, heightSpan: { floorId, elevation, height } };
}

function bodyF32(value: unknown, path: string, nonNegative: boolean): number {
  const number = finiteNumber(value, path);
  if (!Number.isFinite(Math.fround(number)) || (nonNegative && number < 0)) {
    throw sceneCompositionDiagnosticError(path, nonNegative ? "must be non-negative finite f32" : "must be finite f32");
  }
  return number;
}
