import {
  createFerrumRuntime, resolveInputActionProfile, VirtualControls,
  UNIFIED_PHYSICS_CHARACTER_LAYOUT as CHARACTER, UNIFIED_PHYSICS_STATE_LAYOUT as BODY,
  type PhysicsEntityHandle,
} from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, uiText } from "../../locale";
import { platformerControls as text } from "./messages";
import scene from "./scene.json";

// A platformer on a mountain ridge: run, jump the gaps, ride the lift and reach the beacon. Along the way are eight
// star shards (one only the spring pad by the start reaches), a checkpoint flag that a fall returns to, and a beetle
// on the high ledge that a jump from above stomps and a touch from the side sends back. A fall or a hurt applies the
// scene again with the progress written into it: shards taken and a stomped beetle left out, the robot at the flag.
// Art: scripts/assets/build-example-platformer.mjs.

type Instance = (typeof scene.sceneComposition.fragments.main.instances)[number];
const GRAVITY = scene.physics.gravity[1]!;
const SPEED = 255;
const JUMP = 598;
const GOAL_X = scene.sceneComposition.fragments.main.instances.find(item => item.id === "beacon")!.x;
const LIFT = scene.sceneComposition.fragments.main.instances.find(item => item.id === "lift")!;
const GEMS = scene.sceneComposition.fragments.main.instances.filter(item => item.id.startsWith("gem-"));
/** The spring pad: where it stands, how far from it the robot's center still stands on it, its jump speed, and how
 *  long it shows sprung. It throws the robot straight up: pressing into the side wall on the way up would slow it. */
const SPRING = { x: 48, reach: 16, jump: 860, seconds: 0.35 };
/** The flag's pole, and where the robot starts again once the flag is up. */
const CHECKPOINT = { x: 640, spawn: { x: 660, y: 280 } };
/** The beetle walks the high ledge back and forth around its start; a stomp bounces the robot up. */
const BEETLE = { x: 1310, y: 210, range: 48, speed: 40 }, STOMP = 420;
const KEYS = { a: ["KeyA", "ArrowLeft"], d: ["KeyD", "ArrowRight"], space: ["Space", "KeyW", "ArrowUp"] };
const ACTIONS = resolveInputActionProfile({
  actions: { left: [{ control: "a" }], right: [{ control: "d" }], jump: [{ control: "space" }, { virtualButton: "jump" }] },
  axes: { moveX: { negative: "left", positive: "right" } },
});
const pose = (clip: number) => ({ up: { clip }, down: { clip }, left: { clip, flipX: true }, right: { clip } });
const POSES = { idle: pose(0), walk: pose(1) };
const pair = (handle: PhysicsEntityHandle) => new Uint32Array([handle.entityId, handle.entityGeneration]);

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let gravity = GRAVITY;
    /** Progress through this run: shards taken, the flag, the beetle. */
    const collected = new Set<string>();
    let checkpoint = false, stomped = false;
    const sceneFor = () => {
      const copy = structuredClone(scene);
      copy.physics.gravity[1] = gravity;
      const main = copy.sceneComposition.fragments.main;
      main.instances = main.instances.filter(item => !collected.has(item.id) && !(stomped && item.id === "beetle"));
      if (checkpoint) {
        const robot = main.instances.find(item => item.id === "robot")!;
        robot.x = CHECKPOINT.spawn.x; robot.y = CHECKPOINT.spawn.y;
        const flag = main.instances.find(item => item.id === "checkpoint") as Instance & { props: { components: { visual: { animationSet: { initialClip: number } } } } };
        flag.props.components.visual.animationSet.initialClip = 1;
      }
      return copy as unknown as SceneAuthoringDocumentSpec;
    };
    const newRun = () => { collected.clear(); checkpoint = false; stomped = false; falls = 0; };
    let lastReport = -Infinity, liftTime = 0, previousTime: number | undefined;
    let robotPair = new Uint32Array(2), liftPair = new Uint32Array(2);
    let ready = false, paused = false, arrived = false, falls = 0;
    let flags = 0, sentSpeed = NaN, queued = 0, springUntil = 0, springArmed = true, springLanding = false, bounce = false, beetleLeft = false, beetleX = BEETLE.x;
    const jumpInput = new Float32Array([0, 0, 0, JUMP]);
    const springInput = new Float32Array([0, 0, 0, SPRING.jump]), bounceInput = new Float32Array([0, 0, 0, STOMP]);
    const beetleTarget = new Float32Array([BEETLE.x, BEETLE.y, 0, 0, 0, 0, 1]);
    let beetlePair: Uint32Array | undefined;
    const counter = el("span", "game-score");
    const counterValue = el("b", undefined, `0 / ${GEMS.length}`);
    counter.append(uiText(text.gems), " ", counterValue);
    Object.assign(counter.style, { left: "14px", top: "18px" });
    overlay.append(counter);
    const velocity = new Float32Array(3);
    const liftTarget = new Float32Array([LIFT.x, LIFT.y, 0, 0, 0, 0, 1]);
    const touch = new VirtualControls(overlay, {
      className: "move-virtual", joystick: { label: "Move" },
      buttons: [{ id: "jump", label: "Jump", controls: ["space"], virtualButton: "jump" }],
    });
    owner.own(() => touch.destroy());
    const touchRoot = overlay.querySelector<HTMLElement>(".move-virtual");
    if (touchRoot) touchRoot.hidden = !matchMedia("(pointer: coarse)").matches;

    const url = (name: string) => new URL(`examples/platformer/${name}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      assets: { textures: Object.fromEntries(["ridge", "robot", "ground", "platform", "beacon", "gem", "beetle", "checkpoint", "spring"].map(name => [name, url(name)])) },
      dataScene: sceneFor(),
      inputOptions: { keyBindings: KEYS, actionProfile: ACTIONS, virtualControls: touch },
      engine: { fixedTimestep: { enabled: true, stepSeconds: 1 / 60 } },
      onFrame: ({ frame, rendererStats, fps }) => {
        if (!ready) return;
        const position = engine.queryUnifiedPhysicsBodyStates(robotPair).floats;
        const x = position[BODY.position]!, y = position[BODY.position + 1]!, fallSpeed = position[BODY.linearVelocity + 1]!;
        if (!paused) {
          const next = engine.queryUnifiedPhysicsCharacterStates(robotPair).words[CHARACTER.flags]!;
          if (next & CHARACTER.carryPresentFlag && !(flags & CHARACTER.carryPresentFlag)) {
            host.event({ kind: text.boarded, detail: "robot ↔ lift", tone: "enter" });
          }
          flags = next;
          if (y > 446 && !queued) {
            falls++;
            host.event({ kind: checkpoint ? text.toCheckpoint : text.fell, detail: "robot", tone: "exit" });
            restart();
          }
          if (!arrived && Math.abs(x - GOAL_X) <= 34 && y < 319 && (flags & CHARACTER.groundedFlag)) {
            arrived = true;
            host.event({ kind: text.arrived, detail: "robot ↔ beacon", tone: "enter" });
          }
          move(frame.timeSeconds);
          if (!queued) play(x, y, fallSpeed, frame.timeSeconds);
        }
        const now = performance.now();
        if (now - lastReport < 200) return;
        lastReport = now;
        const resources = runtime.renderer.resourceStats?.();
        const shown = view.snapshot(frame);
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.state, value: arrived ? text.arrived : flags & CHARACTER.carryPresentFlag ? text.riding : flags & CHARACTER.groundedFlag ? text.ground : text.air },
            { label: text.position, value: `${Math.round(x)}, ${Math.round(y)}` },
            { label: text.camera, value: Math.round(shown.cameraX) },
            { label: text.progress, value: `${arrived ? 100 : Math.min(99, Math.round(Math.max(0, x) / GOAL_X * 100))}%` },
            { label: text.falls, value: falls },
            { label: text.gems, value: `${collected.size} / ${GEMS.length}` },
            { label: text.checkpoint, value: checkpoint ? text.passed : text.notYet },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, input, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");

    const { view } = dataScene;
    const entities = () => dataScene.result.entityHandles;
    const renderer = rendererBackend;

    function move(time: number): void {
      const actions = input.actionSnapshot();
      const speed = arrived ? 0 : (actions.axes.moveX ?? 0) * SPEED;
      if (!arrived && (flags & CHARACTER.groundedFlag) && actions.justPressedActions.includes("jump")) {
        jumpInput[0] = speed;
        engine.setUnifiedPhysicsCharacterInputs(robotPair, jumpInput);
      } else if (speed !== sentSpeed) {
        velocity[0] = speed;
        engine.setUnifiedPhysicsCharacterVelocities(robotPair, velocity);
      }
      sentSpeed = speed;
      liftTime += previousTime === undefined ? 0 : Math.min(0.1, Math.max(0, time - previousTime));
      previousTime = time;
      liftTarget[1] = LIFT.y - 22 * Math.sin(liftTime * Math.PI / 2);
      engine.setUnifiedPhysicsKinematicTargets(liftPair, liftTarget);
      // The beetle walks at a steady pace and turns at the ends of its stretch: a triangle wave over the lift's clock.
      if (beetlePair) {
        const span = 2 * BEETLE.range, walked = (liftTime * BEETLE.speed + BEETLE.range) % (2 * span);
        const left = walked > span;
        beetleX = BEETLE.x - BEETLE.range + (left ? 2 * span - walked : walked);
        beetleTarget[0] = beetleX;
        engine.setUnifiedPhysicsKinematicTargets(beetlePair, beetleTarget);
        if (left !== beetleLeft) {
          beetleLeft = left;
          engine.updateDataSceneSpriteAnimations([{ entity: entities().beetle!, flipX: left }]);
        }
      }
    }

    /** The pickups, the flag, the spring pad and the beetle, from the robot's center and fall speed. */
    function play(x: number, y: number, fallSpeed: number, time: number): void {
      const handles = entities();
      for (const gem of GEMS) {
        if (collected.has(gem.id) || Math.abs(x - gem.x) > 18 || Math.abs(y - gem.y) > 26) continue;
        collected.add(gem.id);
        if (handles[gem.id]) engine.despawnPhysicsEntity(handles[gem.id]!);
        counterValue.textContent = `${collected.size} / ${GEMS.length}`;
        host.event({ kind: text.gem, detail: `robot ↔ ${gem.id} · ${collected.size}/${GEMS.length}`, tone: "enter" });
      }
      if (!checkpoint && x >= CHECKPOINT.x && x < CHECKPOINT.x + 140 && y < 300) {
        checkpoint = true;
        engine.updateDataSceneSpriteAnimations([{ entity: handles.checkpoint!, clip: 1 }]);
        host.event({ kind: text.flag, detail: "robot ↔ checkpoint", tone: "enter" });
      }
      const grounded = (flags & CHARACTER.groundedFlag) !== 0;
      // The pad fires once each time the robot steps onto it; after the landing, the held direction applies again.
      const overPad = Math.abs(x - SPRING.x) < SPRING.reach && y < 320;
      if (!overPad) springArmed = true;
      if (springLanding && grounded && time >= springUntil) { springLanding = false; sentSpeed = NaN; }
      if (grounded && springArmed && overPad) {
        springArmed = false; springLanding = true;
        engine.setUnifiedPhysicsCharacterInputs(robotPair, springInput);
        springUntil = time + SPRING.seconds;
        engine.updateDataSceneSpriteAnimations([{ entity: handles.spring!, clip: 1 }]);
        host.event({ kind: text.spring, detail: "robot ↔ spring", tone: "info" });
      } else if (springUntil && time >= springUntil) {
        springUntil = 0;
        engine.updateDataSceneSpriteAnimations([{ entity: handles.spring!, clip: 0 }]);
      }
      // A stomp bounces the robot once it lands; the beetle is a sensor, so the robot lands on the ledge.
      if (bounce && grounded) {
        bounce = false;
        bounceInput[0] = sentSpeed || 0;
        engine.setUnifiedPhysicsCharacterInputs(robotPair, bounceInput);
      }
      if (!beetlePair || stomped) return;
      const dx = x - beetleX, dy = y - BEETLE.y;
      if (Math.abs(dx) >= 25 || Math.abs(dy) >= 34) return;
      if (fallSpeed > 50 && dy <= -22) {
        stomped = true; bounce = true;
        engine.despawnPhysicsEntity(handles.beetle!);
        beetlePair = undefined;
        host.event({ kind: text.stomp, detail: "robot ↔ beetle", tone: "enter" });
      } else if (!queued) {
        host.event({ kind: text.hurt, detail: "robot ↔ beetle", tone: "exit" });
        restart();
      }
    }

    const setup = () => {
      const { robot, lift, beetle } = dataScene.result.entityHandles;
      if (!robot || !lift) throw new Error("Expected the robot and lift to be present in the scene.");
      robotPair = pair(robot);
      liftPair = pair(lift);
      beetlePair = beetle ? pair(beetle) : undefined;
      flags = 0; sentSpeed = NaN; arrived = false;
      previousTime = undefined; liftTime = 0; springUntil = 0; springArmed = true; springLanding = false; bounce = false; beetleLeft = false; beetleX = BEETLE.x;
      counterValue.textContent = `${collected.size} / ${GEMS.length}`;
      if (!engine.configureDataSceneMovementAnimation(POSES)) throw new Error("The robot's animation was not accepted.");
      view.setCamera({ follow: robot, bounds: { minX: 0, minY: 0, maxX: 1520, maxY: 384 } });
    };
    const restart = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const document = sceneFor();
        dataScene.reapply(document);
        setup();
        if (paused) dataScene.pause();
        lastReport = -Infinity;
        host.showScene(document, "robot");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));

    canvas.tabIndex = 0;
    canvas.addEventListener("pointerdown", () => canvas.focus({ preventScroll: true }), { signal });
    const gravitySetting = controls.slider({
      label: text.gravity, min: 1200, max: 1800, step: 200, value: GRAVITY,
      onInput: value => { gravity = value; newRun(); restart(); },
    });
    controls.hint(text.hint);
    setup();
    host.showScene(sceneFor(), "robot");
    ready = true;
    runtime.start();

    return {
      setPaused(next) {
        paused = next;
        input.clear();
        touch.releaseAll();
        previousTime = undefined;
        if (paused) dataScene.pause(); else dataScene.resume();
      },
      reset() {
        gravity = GRAVITY; newRun();
        gravitySetting.set(GRAVITY);
        input.clear(); touch.releaseAll();
        restart();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
