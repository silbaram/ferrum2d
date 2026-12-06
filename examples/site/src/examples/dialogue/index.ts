import { createFerrumRuntime, initializeFerrumWasm } from "@ferrum2d/ferrum-web/core";
import {
  DialogueSession, QuestLog, dialogueNodeToUiOverlayState, type DialogueGraphSpec, type SceneAuthoringDocumentSpec,
} from "@ferrum2d/ferrum-web/authoring";
import { createOwner, siteUi, type ExampleHost, type ExampleSession } from "../../example";
import { siteLocale, translate } from "../../locale";
import { dialogueControls as text } from "./messages";
import scene from "./scene.json";

// A lane between two houses. The caretaker asks you to take a parcel to the neighbor: a branching dialogue graph runs
// the conversation and a quest log keeps the delivery's two objectives. The speaker's portrait beside the dialog shows
// their mood on each line, and the parcel moves from the caretaker's door to the neighbor's as the story goes.
// Art: scripts/assets/build-example-dialogue.mjs (2×).

const items = scene.sceneComposition.fragments.main.instances;
const PARCEL = items.find(item => item.id === "parcel")!;
const NEIGHBOR = items.find(item => item.id === "neighbor")!;
/** Where the parcel is: at the caretaker's door, carried (off the lane), or at the neighbor's door. */
const PARCEL_AT = {
  waiting: { x: PARCEL.x, y: PARCEL.y },
  carried: { x: -64, y: -64 },
  delivered: { x: NEIGHBOR.x - 42, y: PARCEL.y },
};
const questDocument = { quests: { delivery: { title: "delivery", stages: { parcel: {
  title: "delivery", objectives: { pickedUp: "take", handedOver: "deliver" },
} } } } };
const complete = {
  id: "deliver", label: "deliver", to: "done", requireFlags: ["parcel"], clearFlags: ["parcel"],
  questUpdates: [
    { quest: "delivery", action: "completeObjective", stage: "parcel", objective: "handedOver" },
    { quest: "delivery", action: "complete" },
  ],
} satisfies NonNullable<DialogueGraphSpec["nodes"][string]["choices"]>[number];
const graph = { initialNode: "hello", nodes: {
  hello: { speaker: "keeper", text: "hello", choices: [
    { id: "accept", label: "accept", to: "collect", questUpdates: [{ quest: "delivery", action: "start" }] },
    { id: "decline", label: "decline", to: "declined" },
  ] },
  declined: { speaker: "keeper", text: "declined", choices: [{ id: "retry", label: "retry", to: "hello" }] },
  collect: { speaker: "keeper", text: "collect", choices: [
    { id: "take", label: "take", to: "handoff", setFlags: ["parcel"],
      questUpdates: [{ quest: "delivery", action: "completeObjective", stage: "parcel", objective: "pickedUp" }] },
    complete,
  ] },
  handoff: { speaker: "neighbor", text: "handoff", choices: [complete] },
  done: { speaker: "neighbor", text: "done", end: true },
} } satisfies DialogueGraphSpec;
/** The portrait for each line: whose face, and which of calm (0), glad (1), worried (2). */
const MOODS: Record<keyof typeof graph.nodes, { row: number; column: number }> = {
  hello: { row: 0, column: 0 }, declined: { row: 0, column: 2 }, collect: { row: 0, column: 1 },
  handoff: { row: 1, column: 0 }, done: { row: 1, column: 1 },
};
const localize = (key: string) => translate(text[key as keyof typeof text] as Parameters<typeof translate>[0]);

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { signal } = host;
  const owner = createOwner(signal);
  try {
    await initializeFerrumWasm();
    signal.throwIfAborted();
    const quests = QuestLog.create(questDocument);
    owner.own(() => quests.destroy());
    const dialogue = DialogueSession.create(graph, quests);
    owner.own(() => dialogue.destroy());
    const firstDialogue = dialogue.snapshot(), firstQuests = quests.snapshot();
    let last = -Infinity, displayedLocale = siteLocale(), parcelAt: keyof typeof PARCEL_AT = "waiting";
    host.overlay.tabIndex = -1;
    // The dialog sits at the bottom of the view, beside the speaker's portrait, so the lane stays in sight.
    host.overlay.dataset.dialogue = "bottom";
    owner.own(() => { delete host.overlay.dataset.dialogue; });
    const url = (name: string) => new URL(`examples/dialogue/${name}.png`, window.document.baseURI).href;
    const portrait = document.createElement("span");
    portrait.className = "dialogue-portrait";
    portrait.setAttribute("aria-hidden", "true");
    portrait.style.backgroundImage = `url("${url("portraits")}")`;
    host.overlay.append(portrait);
    owner.own(() => portrait.remove());
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: scene as unknown as SceneAuthoringDocumentSpec,
      assets: { textures: Object.fromEntries(["room", "keeper", "neighbor", "parcel"].map(id => [id, url(id)])) },
      uiParent: host.overlay,
      ui: { ...siteUi, onAction: ({ id }) => {
        dialogue.choose(id);
        draw();
        (host.overlay.querySelector("button") ?? host.overlay).focus({ preventScroll: true });
      } },
      onFrame({ frame, rendererStats, fps }) {
        if (displayedLocale !== siteLocale()) draw();
        const renderer = runtime.rendererBackend, now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        const state = dialogue.snapshot(), quest = quests.snapshot().quests.find(item => item.id === "delivery");
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.node, value: state.nodeId },
            { label: text.quest, value: text[quest?.status ?? "inactive"] },
            { label: text.stage, value: quest?.stage ? text.delivery : "—" },
            { label: text.objectives, value: `${quest?.completedObjectives.length ?? 0} / 2` },
            { label: text.parcel, value: text.parcelAt[parcelAt] },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene } = runtime;
    if (!dataScene) throw new Error("Expected a Data Scene.");
    /** Puts the parcel where the story has it; it has a kinematic body only so it can be moved. */
    function placeParcel(): void {
      const state = dialogue.snapshot();
      const next = state.nodeId === "done" ? "delivered" : state.flags.includes("parcel") ? "carried" : "waiting";
      if (next === parcelAt) return;
      parcelAt = next;
      const { x, y } = PARCEL_AT[next];
      engine.setPhysicsBodyPosition(dataScene!.result.entityHandles.parcel!, x, y);
    }
    // Keep the choice buttons mounted between changes so keyboard focus survives a frame.
    function draw(): void {
      const dialog = dialogueNodeToUiOverlayState(dialogue).dialog!;
      runtime.uiOverlay?.update({ dialog: {
        ...dialog, id: "delivery", title: localize(dialog.title!), body: localize(dialog.body!),
        actions: dialog.actions?.map(action => ({ ...action, label: localize(action.label) })),
      } });
      const mood = MOODS[dialogue.snapshot().nodeId as keyof typeof MOODS] ?? MOODS.hello;
      portrait.style.backgroundPosition = `${mood.column * 50}% ${mood.row * 100}%`;
      portrait.dataset.speaker = mood.row ? "neighbor" : "keeper";
      placeParcel();
      displayedLocale = siteLocale();
      last = -Infinity;
    }
    draw();
    host.controls.hint(text.hint);
    host.display([{ label: text.portrait, value: true, onChange: shown => { portrait.hidden = !shown; } }]);
    host.showScene(scene as unknown as SceneAuthoringDocumentSpec, "keeper");
    runtime.start();
    return {
      reset() {
        dialogue.restore(firstDialogue);
        quests.restore(firstQuests);
        portrait.hidden = false;
        host.display([{ label: text.portrait, value: true, onChange: shown => { portrait.hidden = !shown; } }]);
        draw();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
