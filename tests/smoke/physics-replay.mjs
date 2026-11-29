#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createEngine, initializeFerrumWasm } from "../../packages/ferrum-web/dist/core.js";
import { createPhysicsWorldFromSpec } from "../../packages/ferrum-web/dist/physicsAuthoring.js";
import {
  createPhysicsReplayInputStream,
  verifyPhysicsReplayInputStreamRollback,
} from "../../packages/ferrum-web/dist/physicsSnapshot.js";

async function main() {
await initializeFerrumWasm(await readFile(new URL("../../packages/ferrum-web/pkg/ferrum_core_bg.wasm", import.meta.url)));
const args = process.argv.slice(2);
const runs = parseRuns(args);
const scenarioArgs = args.filter((arg) => !arg.startsWith("--runs="));
const reports = [];

for (let runIndex = 0; runIndex < runs; runIndex += 1) {
  const result = spawnSync("node", ["tests/smoke/physics-smoke.mjs", ...scenarioArgs], {
    encoding: "utf8",
    env: { ...process.env, CARGO_TERM_COLOR: "never" },
  });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  if (result.status !== 0) {
    process.stdout.write(output);
    fail(`physics smoke run ${runIndex + 1}/${runs} failed`);
  }
  const report = parseSmokeReport(output);
  report.stateReplay = await runStateReplayScenario();
  reports.push(report);
  console.log(
    `PASS physics replay run=${runIndex + 1}/${runs} seed=${report.seed} frame=${report.frame} replayHash=${report.suiteHash} stateReplayHash=${report.stateReplay.replayHash}`,
  );
}

const expected = reports[0];
const mismatch = reports.find((report) => report.suiteHash !== expected.suiteHash);
if (mismatch !== undefined) {
  reportMismatch(expected, mismatch, reports.indexOf(mismatch) + 1);
  fail(`replay hash mismatch expected=${expected.suiteHash} actual=${mismatch.suiteHash}`);
}

const stateMismatch = reports.find((report) => report.stateReplay.replayHash !== expected.stateReplay.replayHash);
if (stateMismatch !== undefined) {
  const run = reports.indexOf(stateMismatch) + 1;
  fail(
    `state replay hash mismatch run=${run} expected=${expected.stateReplay.replayHash} actual=${stateMismatch.stateReplay.replayHash}`,
  );
}

console.log(
  `physics replay rollback gate passed runs=${runs} seed=${expected.seed} frame=${expected.frame} replayHash=${expected.suiteHash} stateReplayHash=${expected.stateReplay.replayHash}`,
);
}

function parseRuns(values) {
  const entry = values.find((arg) => arg.startsWith("--runs="));
  if (entry === undefined) {
    return 2;
  }
  const value = Number(entry.slice("--runs=".length));
  if (Number.isInteger(value) && value >= 2 && value <= 10) {
    return value;
  }
  fail("--runs must be an integer between 2 and 10");
}

function parseSmokeReport(output) {
  const suiteMatch = output.match(/physics smoke suite seed=([^ ]+) frame=([^ ]+) replayHash=([a-f0-9]+)/);
  if (!suiteMatch) {
    fail("physics smoke output did not include a suite replayHash");
  }
  const scenarios = new Map();
  const scenarioPattern = /(?:PASS|FAIL) (physics:[^ ]+) tests=([0-9]+) seed=([^ ]+) frame=([^ ]+) replayHash=([a-f0-9]+)/g;
  for (const match of output.matchAll(scenarioPattern)) {
    scenarios.set(match[1], {
      testCount: Number(match[2]),
      seed: match[3],
      frame: match[4],
      replayHash: match[5],
    });
  }
  return {
    seed: suiteMatch[1],
    frame: suiteMatch[2],
    suiteHash: suiteMatch[3],
    scenarios,
  };
}

// The JSON replay helpers are the legacy-world tooling contract
// (docs/engine/physics-spec.md): an explicitly legacy Engine, a variable-clock
// arcade Spec, and geometry staged without reconfiguring the runtime. A fresh
// real Wasm Engine per run keeps the cross-run hash comparison meaningful.
async function runStateReplayScenario() {
  const engine = await createEngine(undefined, undefined, undefined, undefined, { physicsBackend: "legacy" });
  if (engine.physicsBackend() !== "legacy") {
    fail(`state replay needs the legacy backend, got ${engine.physicsBackend()}`);
  }
  const world = createPhysicsWorldFromSpec(engine, {
    mode: "arcade",
    solver: { stepSeconds: 0.25, fixedTimestep: false },
    bodies: {
      mover: {
        type: "dynamic",
        collider: { shape: "circle", radius: 5 },
        mass: 2,
        velocity: [1, 0],
      },
    },
  }, { configureRuntime: false });
  const inputStream = createPhysicsReplayInputStream({
    frameCount: 4,
    fixedStepSeconds: 0.25,
    seed: 7,
    snapshotIntervalFrames: 2,
    events: [
      { frame: 1, body: "mover", type: "setVelocity", velocityX: 2, velocityY: 0 },
      { frame: 2, body: "mover", type: "applyImpulse", impulseX: 2, impulseY: 0 },
    ],
  });
  const rollback = verifyPhysicsReplayInputStreamRollback(engine, world, inputStream);
  engine.destroy();
  if (!rollback.passed) {
    fail(`state replay rollback mismatch expected=${rollback.expectedHash} actual=${rollback.actualHash}`);
  }
  // Four 0.25 s steps: 1 u/s, then 2 u/s, then +1 u/s from the impulse on mass 2.
  const finalX = rollback.expectedRun.finalSnapshot.bodies.mover.state.x;
  if (Math.abs(finalX - 2.25) > 1e-5 || rollback.expectedRun.snapshots.length !== 3) {
    fail(`state replay moved the body to x=${finalX} with ${rollback.expectedRun.snapshots.length} snapshots`);
  }
  return {
    replayHash: rollback.expectedHash,
    finalX: rollback.expectedRun.finalSnapshot.bodies.mover.state.x,
    snapshotCount: rollback.expectedRun.snapshots.length,
  };
}

function reportMismatch(expected, actual, run) {
  console.error("physics replay mismatch report:");
  console.error(`  run=${run}`);
  console.error(`  seed=${actual.seed}`);
  console.error(`  frame=${actual.frame}`);
  console.error(`  expectedSuiteHash=${expected.suiteHash}`);
  console.error(`  actualSuiteHash=${actual.suiteHash}`);
  for (const [scenario, actualScenario] of actual.scenarios.entries()) {
    const expectedScenario = expected.scenarios.get(scenario);
    if (expectedScenario === undefined || expectedScenario.replayHash !== actualScenario.replayHash) {
      console.error(
        `  scenario=${scenario} expectedHash=${expectedScenario?.replayHash ?? "missing"} actualHash=${actualScenario.replayHash}`,
      );
    }
  }
}

function fail(message) {
  console.error(`physics replay failed: ${message}`);
  process.exit(1);
}

await main();
