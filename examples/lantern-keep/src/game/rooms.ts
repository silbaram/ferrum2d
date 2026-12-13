import { loadSceneAuthoringDocument, type SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";

export type RoomName = "gatehouse" | "hall" | "vault";
/** The `room` variable stores the index, so a restored save knows which room it is in. */
export const ROOMS: readonly RoomName[] = ["gatehouse", "hall", "vault"];
const FILES: Record<RoomName, string> = { gatehouse: "scene-authoring.json", hall: "room-hall.json", vault: "room-vault.json" };
export const ROOM_TITLES: Record<RoomName, string> = { gatehouse: "문지기 방", hall: "등불의 전당", vault: "지하 보관실" };

export interface Point { x: number; y: number }
/** Where the hero starts in each room, and where each door leads. */
export const START: Record<RoomName, Point> = { gatehouse: { x: 96, y: 192 }, hall: { x: 72, y: 192 }, vault: { x: 320, y: 320 } };
export const DOORS: Record<string, { to: RoomName; at: Point }> = {
  "door-east": { to: "hall", at: { x: 72, y: 192 } },
  "door-west": { to: "gatehouse", at: { x: 572, y: 192 } },
  "door-north": { to: "vault", at: { x: 320, y: 320 } },
  "door-south": { to: "hall", at: { x: 320, y: 76 } },
};

export type RoomDocuments = Record<RoomName, SceneAuthoringDocumentSpec>;

/** Reads the three room files with their shared prefab library. */
export async function loadRooms(signal?: AbortSignal): Promise<RoomDocuments> {
  const base = new URL("./", document.baseURI);
  const entries = await Promise.all(ROOMS.map(async room =>
    [room, await loadSceneAuthoringDocument<SceneAuthoringDocumentSpec>(new URL(FILES[room], base).href, { init: { cache: "no-cache", signal } })] as const));
  return Object.fromEntries(entries) as RoomDocuments;
}

interface Instance { id: string; x: number; y: number }
interface Editable { sceneComposition: { initialFragment: string; fragments: Record<string, { instances: Instance[] }> } }

/**
 * The room as the player finds it: a shard already taken is gone and the hero stands at `at`.
 * The gate and the beacon follow the variables after the room is applied (see `Game.syncRoom`).
 */
export function roomDocument(rooms: RoomDocuments, room: RoomName, shardTaken: boolean, at: Point): SceneAuthoringDocumentSpec {
  const document = structuredClone(rooms[room]) as unknown as Editable;
  const fragment = document.sceneComposition.fragments[document.sceneComposition.initialFragment]!;
  fragment.instances = fragment.instances.filter(instance => !(shardTaken && instance.id === `shard-${room}`));
  const hero = fragment.instances.find(instance => instance.id === "hero");
  if (!hero) throw new Error(`${room} has no hero instance.`);
  hero.x = Math.round(at.x);
  hero.y = Math.round(at.y);
  return document as unknown as SceneAuthoringDocumentSpec;
}

/** Interactable things the prompt line talks about, with the radius their interaction recipe uses. */
export const INTERACTABLES: Record<RoomName, readonly { id: string; radius: number }[]> = {
  gatehouse: [{ id: "keeper", radius: 60 }, { id: "lever", radius: 52 }],
  hall: [{ id: "beacon", radius: 64 }],
  vault: [],
};
/** Hall wisps float back and forth on these lanes. */
export const LANES: Record<string, { left: number; right: number; speed: number }> = {
  "wisp-north": { left: 96, right: 544, speed: 95 },
  "wisp-south": { left: 96, right: 544, speed: 120 },
};
/** The vault wisp sleeps until its shard is taken, then drifts toward the hero.
 *  A `chase` recipe would need the combat executor (`gameplay.combat`). */
export const CHASER = { id: "wisp-vault", speed: 62 } as const;
