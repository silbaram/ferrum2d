import { deepEqual, equal, ok, throws } from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { createEngine, encodeUnifiedPhysicsCharacter, initializeFerrumWasm, UNIFIED_PHYSICS_STATE_LAYOUT as B,
  UNIFIED_PHYSICS_CHARACTER_LAYOUT as C, UNIFIED_PHYSICS_CHARACTER_SUPPORT_LAYOUT as S } from "../src/core.js";
import { applyDataSceneAuthoringDocument, resolveSceneAuthoringDocument,
  type SceneAuthoringDocumentSpec } from "../src/authoring.js";

async function fixture(): Promise<SceneAuthoringDocumentSpec> {
  return JSON.parse(new TextDecoder().decode(await readFile(new URL("../../../../docs/engine/samples/data-scene-constraints.scene-authoring.json", import.meta.url))));
}
test("native spatial actor resolves world-unit traversal defaults without mutating the document", async () => {
  const doc = await fixture(), original = structuredClone(doc);
  const resolved = resolveSceneAuthoringDocument(doc);
  equal(resolved.spatial!.actor!.maxStepHeight, 0.3);
  equal(resolved.spatial!.actor!.maxDropHeight, 0.2);
  deepEqual(doc, original);
  doc.spatial!.actor!.maxStepHeight = 0;
  doc.spatial!.actor!.maxDropHeight = 0.05;
  equal(resolveSceneAuthoringDocument(doc).spatial!.actor!.maxStepHeight, 0);
  equal(resolveSceneAuthoringDocument(doc).spatial!.actor!.maxDropHeight, 0.05);
});
test("authored native actor supports swept cold movement and path requests through actual Wasm", async () => {
  await initializeFerrumWasm(await readFile(new URL("../pkg/ferrum_core_bg.wasm", import.meta.url)));
  const e = await createEngine();
  try {
    const doc = await fixture(), result = applyDataSceneAuthoringDocument(e, doc, { textureId: () => 11 });
    const actor = result.entityHandles.actor, ids = new Uint32Array([actor.entityId, actor.entityGeneration]);
    for (let i = 0; i < 200; i++) e.stepRigidBodies(Math.fround(0.01));
    ok(e.queryUnifiedPhysicsCharacterStates(ids).words[C.flags] & C.groundedFlag);
    ok(e.moveDataSceneSpatialBody(actor, 0.5, 0.25, { maxStepHeight: 0.3, maxDropHeight: 0.2 }));
    const position = [...e.queryUnifiedPhysicsBodyStates(ids).floats.slice(B.position, B.position + 3)];
    ok(Math.abs(position[0] - 0.5) < 0.002 && Math.abs(position[2] + 0.25) < 0.002);
    ok(e.moveDataSceneSpatialActorTo({ x: -1, y: 1, floorId: 0, speed: 2, cellSize: 0.5 }));
    equal(e.dataSceneSpatialMoveStatus(), "moving");
    ok(e.dataSceneSpatialMoveStats()!.edgeProbeCount > 0);
    equal(e.dataSceneSpatialMoveStats()!.lastRequest!.status, "accepted");
    ok(e.cancelDataSceneSpatialMove());
    equal(e.dataSceneSpatialMoveStatus(), "cancelled");
    e.setUnifiedPhysicsCharacterInputs(ids, new Float32Array([0, 0, 0, 0.5]));
    e.stepRigidBodies(Math.fround(0.01));
    const verticalSpeed = e.queryUnifiedPhysicsCharacterStates(ids).floats[C.verticalSpeed];
    ok(verticalSpeed > 0);
    ok(e.moveDataSceneSpatialBody(actor, 0.01, 0, { maxStepHeight: 0.3, maxDropHeight: 0.2 }));
    const rising = e.queryUnifiedPhysicsCharacterStates(ids);
    equal(rising.floats[C.verticalSpeed], verticalSpeed);
    equal(rising.words[C.flags] & C.groundedFlag, 0);
  } finally { e.destroy(); }
});
test("invalid native actor configuration is rejected before replacing the live scene", async () => {
  await initializeFerrumWasm(await readFile(new URL("../pkg/ferrum_core_bg.wasm", import.meta.url)));
  const e = await createEngine();
  try {
    const doc = await fixture(), result = applyDataSceneAuthoringDocument(e, doc, { textureId: () => 11 });
    const actor = result.entityHandles.actor, ids = new Uint32Array([actor.entityId, actor.entityGeneration]);
    const before = [...e.queryUnifiedPhysicsBodyStates(ids).floats];
    for (const edit of [
      (d: SceneAuthoringDocumentSpec) => { d.physics!.space = "planar-xy"; },
      (d: SceneAuthoringDocumentSpec) => { d.spatial!.actor!.maxStepHeight = 10001; },
      (d: SceneAuthoringDocumentSpec) => { d.spatial!.actor!.speed = 1e7; },
    ]) {
      const bad = structuredClone(doc); edit(bad);
      throws(() => applyDataSceneAuthoringDocument(e, bad, { textureId: () => 11 }), /spatial.actor/);
      equal(e.entityCount(), 3);
      deepEqual([...e.queryUnifiedPhysicsBodyStates(ids).floats], before);
    }
  } finally { e.destroy(); }
});

test("applying the current encoded limits preserves grounded state and a pending jump in Wasm", async () => {
  await initializeFerrumWasm(await readFile(new URL("../pkg/ferrum_core_bg.wasm", import.meta.url)));
  const engine = await createEngine();
  try {
    const { entityHandles: { actor } } = applyDataSceneAuthoringDocument(engine, await fixture(), { textureId: () => 11 });
    const handles = new Uint32Array([actor.entityId, actor.entityGeneration]);
    const options = { maxSlopeAngle: 0.63, stepHeight: 0.17, pushMass: 1.25 };
    engine.configureUnifiedPhysicsCharacter(actor, options);
    const step = Math.fround(0.01);
    for (let i = 0; i < 120; i++) engine.stepRigidBodies(step);
    const before = engine.queryUnifiedPhysicsCharacterStates(handles).words.slice();
    ok(before[C.flags] & C.groundedFlag);
    engine.setUnifiedPhysicsCharacterInputs(handles, new Float32Array([0, 0, 0, 4]));
    engine.updateUnifiedPhysicsCharacterLimits(handles, encodeUnifiedPhysicsCharacter(options));
    deepEqual(engine.queryUnifiedPhysicsCharacterStates(handles).words, before);
    engine.stepRigidBodies(step);
    ok(engine.queryUnifiedPhysicsCharacterStates(handles).floats[C.verticalSpeed] > 3);
  } finally { engine.destroy(); }
});

test("Wasm rejects invalid character limits that can be encoded as f32 rows", async () => {
  await initializeFerrumWasm(await readFile(new URL("../pkg/ferrum_core_bg.wasm", import.meta.url)));
  const engine = await createEngine();
  try {
    const { entityHandles: { actor } } = applyDataSceneAuthoringDocument(engine, await fixture(), { textureId: () => 11 });
    const handles = new Uint32Array([actor.entityId, actor.entityGeneration]);
    engine.configureUnifiedPhysicsCharacter(actor, {});
    engine.updateUnifiedPhysicsCharacterLimits(handles, encodeUnifiedPhysicsCharacter({}));
    for (const options of [{ stepHeight: -1 }, { up: [0, 0, 0] }, { maxSlopeAngle: 1, slideAngle: 0.1 }] as const) {
      const row = encodeUnifiedPhysicsCharacter(options);
      equal(row.length, 11);
      throws(() => engine.configureUnifiedPhysicsCharacter(actor, options), /invalid character settings/);
      throws(() => engine.updateUnifiedPhysicsCharacterLimits(handles, row), /invalid character settings/);
    }
  } finally { engine.destroy(); }
});

test("constraints scene reports the capsule foot and the authored support floor", async () => {
  await initializeFerrumWasm(await readFile(new URL("../pkg/ferrum_core_bg.wasm", import.meta.url)));
  const e = await createEngine();
  try {
    const {entityHandles:{actor}} = applyDataSceneAuthoringDocument(e, await fixture(), {textureId:()=>11});
    const handles = new Uint32Array([actor.entityId,actor.entityGeneration]);
    const airborne = e.queryUnifiedPhysicsCharacterSupport(handles);
    deepEqual(Array.from(airborne), [1.25,S.airborne,S.noFloor,0]);
    for (let i=0;i<120;i++) e.stepRigidBodies(Math.fround(.01));
    const support = e.queryUnifiedPhysicsCharacterSupport(handles);
    const centerY = e.queryUnifiedPhysicsBodyStates(handles).floats[B.position+1];
    ok(Math.abs(support[S.footElevation] - (centerY-.75)) < 1e-5);
    deepEqual(Array.from(support.slice(1)), [S.spatialTerrain,0,0]);
    equal(airborne[S.kind], S.airborne);
  } finally { e.destroy(); }
});

test("overlapping spatial floors report the upper support's own ID and height", async () => {
  await initializeFerrumWasm(await readFile(new URL("../pkg/ferrum_core_bg.wasm", import.meta.url)));
  const e = await createEngine();
  try {
    const doc = await fixture(), floor = doc.spatial!.terrain![0];
    doc.spatial!.terrain = [floor,{...floor,id:"upper",floorId:17,baseElevation:.8,elevation:1}];
    const {entityHandles:{actor}} = applyDataSceneAuthoringDocument(e,doc,{textureId:()=>11});
    const handles = new Uint32Array([actor.entityId,actor.entityGeneration]);
    for(let i=0;i<100;i++) e.stepRigidBodies(Math.fround(.01));
    const row = e.queryUnifiedPhysicsCharacterSupport(handles);
    equal(row[S.kind], S.spatialTerrain);
    equal(row[S.floorId], 17);
    equal(row[S.surfaceElevation], 1);
    ok(Math.abs(row[S.footElevation]-1) < .035);
  } finally { e.destroy(); }
});

test("an inverted capsule reports the underside of its support", async () => {
  await initializeFerrumWasm(await readFile(new URL("../pkg/ferrum_core_bg.wasm", import.meta.url)));
  const engine = await createEngine();
  try {
    const doc = await fixture();
    delete doc.spatial!.actor;
    doc.physics!.gravity = [0, 10, 0];
    Object.assign(doc.spatial!.terrain![0], { baseElevation: 1, elevation: 2, floorId: 17 });
    const { body } = doc.sceneComposition.prefabs.actor.props!.components as {
      body: { elevation: number; character: { up?: number[] } };
    };
    body.elevation = 0;
    body.character.up = [0, -1, 0];
    const { entityHandles: { actor } } = applyDataSceneAuthoringDocument(engine, doc, { textureId: () => 11 });
    const handles = new Uint32Array([actor.entityId, actor.entityGeneration]);
    for (let i = 0; i < 130; i++) engine.stepRigidBodies(Math.fround(0.01));
    const row = engine.queryUnifiedPhysicsCharacterSupport(handles);
    equal(row[S.kind], S.spatialTerrain);
    equal(row[S.floorId], 17);
    ok(Math.abs(row[S.footElevation] - 1) < 0.035);
    equal(row[S.surfaceElevation], 1);
  } finally { engine.destroy(); }
});

test("an upright capsule samples a ramp at the horizontal position of its foot", async () => {
  await initializeFerrumWasm(await readFile(new URL("../pkg/ferrum_core_bg.wasm", import.meta.url)));
  const engine = await createEngine();
  try {
    const doc = await fixture();
    const floor = doc.spatial!.terrain![0];
    Object.assign(floor, { kind: "ramp", rampAxis: "x", elevation: 0, endElevation: 2, floorId: 13 });
    const { entityHandles: { actor } } = applyDataSceneAuthoringDocument(engine, doc, { textureId: () => 11 });
    const handles = new Uint32Array([actor.entityId, actor.entityGeneration]);
    for (let i = 0; i < 130; i++) engine.stepRigidBodies(Math.fround(0.01));
    const row = engine.queryUnifiedPhysicsCharacterSupport(handles);
    const x = engine.queryUnifiedPhysicsBodyStates(handles).floats[B.position];
    equal(row[S.kind], S.spatialTerrain);
    equal(row[S.floorId], 13);
    ok(Math.abs(row[S.surfaceElevation] - 2 * (x - floor.x) / floor.width) < 1e-5);
  } finally { engine.destroy(); }
});

test("a capsule overhanging a ledge reports the edge supporting its lower cap", async () => {
  await initializeFerrumWasm(await readFile(new URL("../pkg/ferrum_core_bg.wasm", import.meta.url)));
  const engine = await createEngine();
  try {
    const doc = await fixture();
    delete doc.spatial!.actor;
    doc.spatial!.terrain![0].width = 10; // Right edge at world X = 0, top at Y = 0.
    doc.sceneComposition.fragments!.main.instances![0].x = 0.1;
    const { entityHandles: { actor } } = applyDataSceneAuthoringDocument(engine, doc, { textureId: () => 11 });
    const handles = new Uint32Array([actor.entityId, actor.entityGeneration]);
    for (let i = 0; i < 80; i++) {
      engine.stepRigidBodies(Math.fround(0.01));
      const row = engine.queryUnifiedPhysicsCharacterSupport(handles);
      if (row[S.kind] === S.spatialTerrain) {
        ok(engine.queryUnifiedPhysicsBodyStates(handles).floats[B.position] > 0);
        ok(row[S.footElevation] < 0);
        equal(row[S.surfaceElevation], 0);
        return;
      }
    }
    ok(false, "the capsule must land on the ledge");
  } finally { engine.destroy(); }
});
