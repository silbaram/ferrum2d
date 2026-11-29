// A runtime physics scene profile on the real Wasm Engine: the rigid Spec
// selects the native backend, its bodies simulate with the Spec's fixed step,
// and clear() removes them. The auto-step option mapping (gravity, iteration
// counts) is covered by packages/ferrum-web/test/physicsSceneIntegration.test.ts.
import { readFile } from "node:fs/promises";
import {
  createEngine,
  initializeFerrumWasm,
  UNIFIED_PHYSICS_STATE_LAYOUT as L,
} from "../../packages/ferrum-web/dist/core.js";
import { applyPhysicsSceneProfile } from "../../packages/ferrum-web/dist/index.js";

function fail(message) {
  console.error(`physics scene smoke failed: ${message}`);
  process.exit(1);
}

await initializeFerrumWasm(await readFile(new URL("../../packages/ferrum-web/pkg/ferrum_core_bg.wasm", import.meta.url)));
const engine = await createEngine(() => {});
engine.useDataScene();

const scene = applyPhysicsSceneProfile(engine, {
  profile: "runtime",
  physics: {
    mode: "rigid",
    gravity: [0, 720],
    solver: {
      stepSeconds: 1 / 120,
      velocityIterations: 5,
      positionIterations: 3,
    },
    bodies: {
      ground: { type: "static", collider: { shape: "box", size: [320, 24] } },
      crate: { type: "dynamic", position: [40, 12], collider: { shape: "box", size: [16, 16] } },
    },
  },
});

if (!scene.autoStep || scene.bodyCount !== 2 || scene.stepSeconds !== 1 / 120) {
  fail("the profile did not apply the expected runtime world");
}
if (engine.physicsBackend() !== "unified-3d") {
  fail(`a rigid Spec must select the native backend, got ${engine.physicsBackend()}`);
}

const ids = (handle) => new Uint32Array([handle.entityId, handle.entityGeneration]);
const positionY = (handle) => engine.queryUnifiedPhysicsBodyStates(ids(handle)).floats[L.position + 1];
const { crate, ground } = scene.world.bodies;
const crateStart = positionY(crate);
const groundStart = positionY(ground);

// The Spec's step reached the native clock: another duration is rejected.
let otherStepRejected = false;
try {
  engine.stepRigidBodies(1 / 60);
} catch {
  otherStepRejected = true;
}
if (!otherStepRejected) {
  fail("a step other than the Spec's 1/120 s was accepted");
}

for (let step = 0; step < 12; step += 1) {
  engine.stepRigidBodies(scene.stepSeconds);
}
const crateEnd = positionY(crate);
if (!(crateEnd > crateStart + 1)) {
  fail(`the dynamic crate did not fall under +Y gravity (${crateStart} -> ${crateEnd})`);
}
if (positionY(ground) !== groundStart) {
  fail("the static ground moved");
}

scene.clear();
for (const [name, handle] of [["crate", crate], ["ground", ground]]) {
  let stale = false;
  try {
    engine.queryUnifiedPhysicsBodyStates(ids(handle));
  } catch (error) {
    stale = String(error).includes("StaleEntity");
  }
  if (!stale) {
    fail(`clear() left the ${name} body in the native world`);
  }
}
engine.destroy();

console.log(JSON.stringify({
  physicsSceneSmoke: {
    profile: scene.profile,
    autoStep: scene.autoStep,
    bodyCount: scene.bodyCount,
    stepSeconds: scene.stepSeconds,
    backend: "unified-3d",
    crateFall: Number((crateEnd - crateStart).toFixed(4)),
  },
}, null, 2));
