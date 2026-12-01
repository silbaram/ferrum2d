import { createFerrumRuntime, UNIFIED_PHYSICS_JOINT_LAYOUT as JOINT, UNIFIED_PHYSICS_STATE_LAYOUT as BODY } from "@ferrum2d/ferrum-web/core";
import type { DataScenePhysicsJointSpec, SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { jointsControls as text } from "./messages";
import scene from "./scene.json";

const span = scene.physics.joints.link.kind.length;
const hingeRotation = [0, -Math.SQRT1_2, 0, Math.SQRT1_2] as const;
const kinds = {
  distance: { kind: { type: "distance", length: span } },
  rope: { kind: { type: "rope", maxLength: span } },
  spring: { kind: { type: "spring", restLength: span, stiffness: 75, damping: 4 } },
  revolute: { kind: { type: "revolute" }, localFrameA: { rotation: hingeRotation }, localFrameB: { position: [0, -span, 0], rotation: hingeRotation } },
  prismatic: { kind: { type: "prismatic", limits: [-126, 126] }, localFrameA: { position: [0, span, 0] } },
  fixed: { kind: { type: "fixed" }, localFrameA: { position: [0, span, 0] } },
} satisfies Record<string, Omit<DataScenePhysicsJointSpec, "bodyA" | "bodyB">>;
type Kind = keyof typeof kinds;
const documentFor = (kind: Kind) => ({ ...scene, physics: { ...scene.physics, joints: { link: {
  bodyA: "anchor", bodyB: "load", ...kinds[kind],
} } } }) as unknown as SceneAuthoringDocumentSpec;
const names: Record<number, Kind> = {
  [JOINT.distance]: "distance", [JOINT.rope]: "rope", [JOINT.spring]: "spring",
  [JOINT.revolute]: "revolute", [JOINT.prismatic]: "prismatic", [JOINT.fixed]: "fixed",
};
type Point = { x: number; y: number };

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, signal, controls } = host;
  const owner = createOwner(signal);
  try {
    let kind: Kind = "distance", queued = 0, last = -Infinity;
    const bars = document.createElement("div");
    bars.style.cssText = "position:absolute;height:2px;background:#e3d39b;transform-origin:left center;pointer-events:none";
    host.overlay.append(bars);
    owner.own(() => bars.remove());
    let anchor = { x: 320, y: 104 }, load = { x: 320, y: 232 };
    let handles: Uint32Array, pinned: Uint32Array, payload: Uint32Array, link: Uint32Array;
    let drag: { pointer: number; target: "anchor" | "load"; point: Point } | undefined;
    const impulse = new Float32Array(6);
    const pose = new Float32Array([0, 0, 0, 0, 0, 0, 1]);
    const url = (id: string) => new URL(`examples/joints/${id}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: documentFor(kind), assets: { textures: { room: url("room"), anchor: url("anchor"), load: url("load") } },
      onFrame({ frame, rendererStats, fps }) {
        const state = engine.queryUnifiedPhysicsBodyStates(handles);
        const a = BODY.position, b = state.stride + BODY.position, v = state.stride + BODY.linearVelocity;
        anchor = { x: state.floats[a]!, y: state.floats[a + 1]! };
        load = { x: state.floats[b]!, y: state.floats[b + 1]! };
        const vx = state.floats[v]!, vy = state.floats[v + 1]!;
        const screen = view.snapshot();
        const first = view.worldToScreen(anchor, screen), second = view.worldToScreen(load, screen);
        bars.style.left = `${first.x}px`;
        bars.style.top = `${first.y}px`;
        bars.style.width = `${Math.hypot(second.x - first.x, second.y - first.y)}px`;
        bars.style.transform = `rotate(${Math.atan2(second.y - first.y, second.x - first.x)}rad)`;
        if (drag?.target === "anchor") {
          pose[0] = drag.point.x;
          pose[1] = drag.point.y;
          engine.setUnifiedPhysicsKinematicTargets(pinned, pose);
        } else if (drag && frame.physics.fixedConsumedSeconds > 0) {
          const dt = frame.physics.fixedConsumedSeconds;
          const force = (error: number, velocity: number) => Math.max(-2400, Math.min(2400, error * 54 - velocity * 12)) * dt;
          impulse[0] = force(drag.point.x - load.x, vx);
          impulse[1] = force(drag.point.y - load.y, vy);
          engine.applyUnifiedPhysicsImpulses(payload, impulse);
        }
        const now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        // Count every live joint before the handle query; each read replaces the previous view.
        const live = engine.queryUnifiedPhysicsJointStates().count;
        const joints = engine.queryUnifiedPhysicsJointStates(link);
        const current = names[joints.words[JOINT.code]!];
        host.report({ renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [{ label: text.joint, value: current ? text[current] : "—" }, { label: text.count, value: live },
          { label: text.gap, value: Math.hypot(load.x - anchor.x, load.y - anchor.y).toFixed(1) },
          { label: text.offset, value: `${Math.round(load.x)}, ${Math.round(load.y)}` }],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene, rendererBackend: renderer } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene for joints.");
    const { view } = dataScene;
    function bind(): void {
      const result = runtime.dataScene!.result;
      const body = (id: string) => {
        const h = result.entityHandles[id]!;
        return new Uint32Array([h.entityId, h.entityGeneration]);
      };
      pinned = body("anchor"); payload = body("load");
      handles = new Uint32Array([...pinned, ...payload]);
      const h = result.physicsJoints!.link!;
      link = new Uint32Array([h.slot, h.generation]);
    }
    const drop = () => {
      if (drag && canvas.hasPointerCapture(drag.pointer)) canvas.releasePointerCapture(drag.pointer);
      drag = undefined;
    };
    const point = (event: PointerEvent) => {
      const at = view.pointerToWorld(event);
      return { x: Math.max(60, Math.min(580, at.x)), y: Math.max(55, Math.min(308, at.y)) };
    };
    canvas.addEventListener("pointerdown", event => {
      if (event.button !== 0 || drag) return;
      const at = view.pointerToWorld(event);
      const target = Math.hypot(at.x - load.x, at.y - load.y) < 38 ? "load"
        : Math.hypot(at.x - anchor.x, at.y - anchor.y) < 32 ? "anchor" : undefined;
      if (!target) return;
      drag = { pointer: event.pointerId, target, point: point(event) };
      canvas.setPointerCapture(event.pointerId);
    }, { signal });
    canvas.addEventListener("pointermove", event => { if (drag?.pointer === event.pointerId) drag.point = point(event); }, { signal });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      canvas.addEventListener(type, event => { if (drag?.pointer === event.pointerId) drop(); }, { signal });
    }
    function queueApply(): void {
      drop();
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (signal.aborted) return;
        const next = documentFor(kind);
        runtime.dataScene!.reapply(next); bind(); last = -Infinity;
        host.showScene(next, "load");
      });
    }
    const selection = controls.choice({ label: text.joint, value: kind, options: (Object.keys(kinds) as Kind[]).map(value => ({ value, text: text[value] })),
      onChange(value) { kind = value as Kind; queueApply(); } });
    controls.hint(jointsCopyHint);
    owner.own(() => { cancelAnimationFrame(queued); drop(); });
    bind();
    host.showScene(documentFor(kind), "load");
    runtime.start();
    return { reset() { kind = "distance"; selection.set(kind); queueApply(); }, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}

const jointsCopyHint = { ko: "추나 위쪽 연결점을 끌어 보세요.", en: "Drag the weight or the upper anchor." };
