import { createFerrumRuntime, initializeFerrumWasm } from "@ferrum2d/ferrum-web/core";
import {
  DialogueSession, QuestLog, dialogueNodeToUiOverlayState, type DialogueGraphSpec, type SceneAuthoringDocumentSpec,
} from "@ferrum2d/ferrum-web/authoring";
import { createOwner, siteUi, type ExampleHost, type ExampleSession } from "../../example";
import { siteLocale, translate } from "../../locale";
import { dialogueControls as text } from "./messages";
import scene from "./scene.json";

const document = scene as unknown as SceneAuthoringDocumentSpec;
const questDocument = { quests: { delivery: { title: "delivery", stages: { parcel: {
  title: "delivery", objectives: { handedOver: "deliver" },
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
    { id: "take", label: "take", to: "handoff", setFlags: ["parcel"] }, complete,
  ] },
  handoff: { speaker: "neighbor", text: "handoff", choices: [complete] },
  done: { speaker: "neighbor", text: "done", end: true },
} } satisfies DialogueGraphSpec;
const localize = (key: string) => translate(text[key as keyof typeof text]);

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
    let last = -Infinity, displayedLocale = siteLocale();
    host.overlay.tabIndex = -1;
    const url = (name: string) => new URL(`examples/dialogue/${name}.png`, window.document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: document, assets: { textures: { room: url("room"), keeper: url("keeper"), neighbor: url("neighbor") } },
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
            { label: text.objectives, value: `${quest?.completedObjectives.length ?? 0} / 1` },
            { label: text.parcel, value: state.flags.includes("parcel") ? text.yes : text.no },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    // Keep the choice buttons mounted between changes so keyboard focus survives a frame.
    function draw(): void {
      const dialog = dialogueNodeToUiOverlayState(dialogue).dialog!;
      runtime.uiOverlay?.update({ dialog: {
        ...dialog, id: "delivery", title: localize(dialog.title!), body: localize(dialog.body!),
        actions: dialog.actions?.map(action => ({ ...action, label: localize(action.label) })),
      } });
      displayedLocale = siteLocale();
      last = -Infinity;
    }
    draw();
    host.controls.hint(text.hint);
    host.showScene(document, "keeper");
    runtime.start();
    return {
      reset() {
        dialogue.restore(firstDialogue);
        quests.restore(firstQuests);
        draw();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
