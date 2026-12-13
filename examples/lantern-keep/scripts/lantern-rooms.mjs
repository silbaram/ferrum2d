#!/usr/bin/env node
// Instance components replace the prefab's components as a whole, so walls, doors and the backdrop write all of theirs.
// Writes Lantern Keep's first room documents and prefab library. After that the JSON files are the source:
// edit them by hand, with the Placement Viewer, or with placement patches.
//   node scripts/lantern-rooms.mjs          write every file (overwrites)
//   node scripts/lantern-rooms.mjs --walls  only replace the wall-* instances from scripts/lantern-layouts.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { ROOMS, SCALE, TILE, wallRects } from "./lantern-layouts.mjs";

const PUBLIC = new URL("../public/", import.meta.url);
const CELL = TILE * SCALE;
export const ROOM_FILES = { gatehouse: "scene-authoring.json", hall: "room-hall.json", vault: "room-vault.json" };

const frames = (columns, rows, row, list) => list.map(column => ({
  u0: column / columns, v0: row / rows, u1: (column + 1) / columns, v1: (row + 1) / rows,
}));
const still = (id, columns, rows, column, row) => ({ id, frames: frames(columns, rows, row, [column]), fps: 1, loop: true });

const prefabs = {
  hero: { props: { components: {
    visual: { kind: "sprite", texture: "hero", width: 32, height: 32, layer: 3, animationSet: { initialClip: 0, clips: [
      still(0, 4, 3, 0, 0), { id: 1, frames: frames(4, 3, 0, [0, 1, 2, 3]), frameDurationsMs: [140, 120, 140, 120], loop: true },
      still(2, 4, 3, 0, 1), { id: 3, frames: frames(4, 3, 1, [0, 1, 2, 3]), frameDurationsMs: [140, 120, 140, 120], loop: true },
      still(4, 4, 3, 0, 2), { id: 5, frames: frames(4, 3, 2, [0, 1, 2, 3]), frameDurationsMs: [140, 120, 140, 120], loop: true },
    ] } },
    collider: { type: "aabb", halfWidth: 9, halfHeight: 12, isTrigger: false },
    layer: "player",
    body: { type: "kinematic" },
  } } },
  wisp: { props: { components: {
    visual: { kind: "sprite", texture: "wisp", width: 32, height: 32, layer: 4, animationSet: { initialClip: 0, clips: [
      { id: 0, frames: frames(4, 1, 0, [0, 1, 2, 3]), fps: 6, loop: true },
    ] } },
    collider: { type: "circle", radius: 11, isTrigger: true },
    layer: "enemy",
    body: { type: "kinematic" },
  } } },
  keeper: { props: { components: {
    visual: { kind: "sprite", texture: "keeper", width: 32, height: 32, layer: 2, animationSet: { initialClip: 0, clips: [
      { id: 0, frames: frames(2, 1, 0, [0, 0, 0, 1]), fps: 2, loop: true },
    ] } },
    collider: { type: "aabb", halfWidth: 10, halfHeight: 12, isTrigger: false },
    layer: "wall",
    body: { type: "static" },
  } } },
  shard: { props: { components: {
    visual: { kind: "sprite", texture: "shard", width: 32, height: 32, layer: 1, animationSet: { initialClip: 0, clips: [
      { id: 0, frames: frames(4, 1, 0, [0, 1, 2, 3]), fps: 6, loop: true },
    ] } },
    collider: { type: "circle", radius: 10, isTrigger: true },
    layer: "pickup",
  } } },
  lever: { props: { components: {
    visual: { kind: "sprite", texture: "lever", width: 32, height: 32, layer: 1, animationSet: { initialClip: 0, clips: [
      still(0, 2, 1, 0, 0), still(1, 2, 1, 1, 0),
    ] } },
    collider: "none",
    layer: "wall",
  } } },
  gate: { props: { components: {
    visual: { kind: "sprite", texture: "gate", width: 32, height: 64, layer: 2, animationSet: { initialClip: 0, clips: [
      still(0, 2, 1, 0, 0), still(1, 2, 1, 1, 0),
    ] } },
    collider: { type: "aabb", halfWidth: 16, halfHeight: 32, isTrigger: false },
    layer: "wall",
    body: { type: "static" },
  } } },
  beacon: { props: { components: {
    visual: { kind: "sprite", texture: "beacon", width: 32, height: 64, layer: 2, animationSet: { initialClip: 0, clips: [
      still(0, 2, 1, 0, 0), still(1, 2, 1, 1, 0),
    ] } },
    collider: { type: "aabb", halfWidth: 12, halfHeight: 14, isTrigger: false },
    layer: "wall",
    body: { type: "static" },
  } } },
};

/** Every room declares the same variables, so the global ones carry over when the player changes rooms. */
const variables = [
  { name: "hearts", scope: "global", type: "integer", default: 3 },
  { name: "shards", scope: "global", type: "integer", default: 0 },
  { name: "talks", scope: "global", type: "integer", default: 0 },
  { name: "gateOpen", scope: "global", type: "bool", default: false },
  { name: "lit", scope: "global", type: "bool", default: false },
  { name: "shard.gatehouse", scope: "global", type: "bool", default: false },
  { name: "shard.hall", scope: "global", type: "bool", default: false },
  { name: "shard.vault", scope: "global", type: "bool", default: false },
  { name: "room", scope: "global", type: "integer", default: 0 },
];
const recipes = {
  hero: { recipes: [
    { kind: "collisionPickup", target: "other" },
    { kind: "incrementVariable", variable: "shards", amount: 1, when: { type: "gameplayEvent", event: "pickupCollected", item: "shard" } },
    { kind: "incrementVariable", variable: "talks", amount: 1, when: { type: "gameplayEvent", event: "interaction", action: "talk" } },
    { kind: "setVariable", variable: "gateOpen", value: true, when: { type: "gameplayEvent", event: "interaction", action: "pull" } },
    { kind: "setVariable", variable: "lit", value: true, when: { type: "gameplayEvent", event: "interaction", action: "light" } },
  ] },
  shard: { recipes: [{ kind: "pickup", item: "shard", count: 1, despawn: true }] },
  talk: { recipes: [{ kind: "interaction", action: "talk", radius: 60, once: false }] },
  pull: { recipes: [{ kind: "interaction", action: "pull", radius: 52, once: true }] },
  light: { recipes: [{ kind: "interaction", action: "light", radius: 64, once: true, guard: { variable: "shards", op: ">=", value: 3 } }] },
};

const at = (column, row) => ({ x: column * CELL + CELL / 2, y: row * CELL + CELL / 2 });
const place = (id, prefab, x, y, extra = {}) => ({ id, prefab, x, y, ...extra });
// Every component set needs a visual; walls and door zones draw a fully transparent rectangle.
const hidden = (width, height) => ({ kind: "primitive", shape: "rect", width, height, color: "#00000000", layer: -50 });
const uses = (...names) => ({ props: { behaviorRecipes: names.length === 1 ? names[0] : names } });

// Walls, doors and the backdrop are prefabs of each room document; instances only override what differs
// (props.componentOverrides merges item by item, props.components would replace the whole set).
function walls(name) {
  return wallRects(ROOMS[name]).map((rect, index) => place(`wall-${index + 1}`, "wall",
    (rect.column + rect.width / 2) * CELL, (rect.row + rect.height / 2) * CELL,
    { props: { componentOverrides: {
      visual: { width: rect.width * CELL, height: rect.height * CELL },
      collider: { halfWidth: rect.width * CELL / 2, halfHeight: rect.height * CELL / 2 },
    } } }));
}
const door = (id, x, y, halfWidth, halfHeight) => place(id, "door", x, y, { props: { componentOverrides: {
  visual: { width: halfWidth * 2, height: halfHeight * 2 },
  collider: { halfWidth, halfHeight },
} } });
const backdrop = (name) => place("backdrop", "backdrop", 320, 192, { props: { componentOverrides: { visual: { texture: `room-${name}` } } } });

const content = {
  gatehouse: [
    backdrop("gatehouse"),
    place("hero", "hero", 96, 192, uses("hero")),
    place("keeper", "keeper", at(4, 3).x, at(4, 3).y, uses("talk")),
    place("lever", "lever", at(16, 3).x, at(16, 3).y, uses("pull")),
    place("gate", "gate", 624, 192),
    place("shard-gatehouse", "shard", at(17, 10).x, at(17, 10).y, uses("shard")),
    door("door-east", 636, 192, 4, 30),
  ],
  hall: [
    backdrop("hall"),
    place("hero", "hero", 64, 192, uses("hero")),
    place("beacon", "beacon", 320, 176, uses("light")),
    place("shard-hall", "shard", at(17, 10).x, at(17, 10).y, uses("shard")),
    place("wisp-north", "wisp", 200, 112),
    place("wisp-south", "wisp", 440, 272),
    door("door-west", 4, 192, 4, 30),
    door("door-north", 320, 4, 30, 4),
  ],
  vault: [
    backdrop("vault"),
    place("hero", "hero", 320, 320, uses("hero")),
    place("shard-vault", "shard", 320, 112, uses("shard")),
    // Sleeps in the corner until the shard is taken. The `chase` recipe runs only with `gameplay.combat`,
    // so src/game drives this wisp.
    place("wisp-vault", "wisp", 48, 48),
    door("door-south", 320, 380, 30, 4),
  ],
};

function room(name) {
  return {
    format: "ferrum2d.consumer.scene-authoring",
    version: 1,
    display: { fit: { width: 640, height: 384 } },
    gameplay: { primaryActor: "hero", interactionInputActionId: 91 },
    ids: { actions: { talk: 1, pull: 2, light: 3 }, items: { shard: 1 } },
    variables,
    behaviorRecipes: { entities: Object.fromEntries(Object.entries(recipes).filter(([key]) =>
      key === "hero" || content[name].some(instance => JSON.stringify(instance.props?.behaviorRecipes ?? "").includes(`"${key}"`)))) },
    sceneComposition: {
      initialFragment: name,
      prefabLibraries: ["lantern-prefabs.json"],
      prefabs: {
        wall: { props: { components: { visual: hidden(32, 32), collider: { type: "aabb", halfWidth: 16, halfHeight: 16, isTrigger: false }, layer: "wall", body: { type: "static" } } } },
        door: { props: { components: { visual: hidden(8, 60), collider: { type: "aabb", halfWidth: 4, halfHeight: 30, isTrigger: true }, layer: "wall", body: { type: "static" } } } },
        backdrop: { props: { components: { visual: { kind: "sprite", texture: "room-gatehouse", width: 640, height: 384, layer: -100 }, collider: "none", layer: "wall" } } },
      },
      fragments: { [name]: { instances: [...content[name], ...walls(name)] } },
    },
  };
}

const write = (file, value) => writeFileSync(new URL(file, PUBLIC), `${JSON.stringify(value, null, 2)}\n`);
if (process.argv.includes("--walls")) {
  for (const name of Object.keys(ROOM_FILES)) {
    const document = JSON.parse(readFileSync(new URL(ROOM_FILES[name], PUBLIC), "utf8"));
    const fragment = document.sceneComposition.fragments[name];
    fragment.instances = [...fragment.instances.filter(instance => !instance.id.startsWith("wall-")), ...walls(name)];
    write(ROOM_FILES[name], document);
  }
  console.log("Wall colliders rewritten.");
} else {
  write("lantern-prefabs.json", { format: "ferrum2d.consumer.prefab-library", version: 1, prefabs });
  for (const name of Object.keys(ROOM_FILES)) write(ROOM_FILES[name], room(name));
  console.log("Room documents and prefab library written to public/.");
}
