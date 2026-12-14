import { DialogueSession, resolveDialogueGraph, type DialogueGraphSpec } from "@ferrum2d/ferrum-web/authoring";

/** The keeper's lines. The first visit explains the goal; later visits answer what the player asks. */
const GRAPH: DialogueGraphSpec = {
  initialNode: "hello",
  nodes: {
    hello: {
      speaker: "문지기",
      text: "등불이 꺼져 성채가 어둠에 잠겼네. 빛의 조각 세 개를 모아 전당의 등불을 다시 밝혀 주게.",
      choices: [
        { id: "where", label: "조각은 어디에 있나요?", to: "where" },
        { id: "wisps", label: "떠도는 불빛은 뭔가요?", to: "wisps" },
        { id: "bye", label: "다녀올게요.", to: "bye" },
      ],
    },
    where: {
      speaker: "문지기",
      text: "하나는 이 방 구석에, 하나는 전당에, 마지막은 지하 보관실에 있네. 동쪽 문은 레버로 열 수 있지.",
      choices: [{ id: "back", label: "다른 것도 물어볼게요.", to: "hello" }, { id: "bye", label: "고마워요.", to: "bye" }],
    },
    wisps: {
      speaker: "문지기",
      text: "어둠에서 생긴 도깨비불이네. 닿으면 기운을 잃고 방 입구로 돌아가게 되지. 하트를 모두 잃으면 마지막 저장으로 돌아가야 하네.",
      choices: [{ id: "back", label: "다른 것도 물어볼게요.", to: "hello" }, { id: "bye", label: "조심할게요.", to: "bye" }],
    },
    bye: { speaker: "문지기", text: "Esc를 누르면 언제든 저장할 수 있네. 조심하게.", end: true },
  },
};
const RESOLVED = resolveDialogueGraph(GRAPH, { path: "keeper" });


export interface DialogueView {
  speaker: string;
  text: string;
  choices: readonly { id: string; label: string }[];
  ended: boolean;
}

/** A dialogue session lives in the Engine's Wasm, so it is made on the first talk, after the Engine starts. */
export class KeeperDialogue {
  private session: DialogueSession | undefined;

  start(): DialogueView {
    this.session?.destroy();
    this.session = new DialogueSession(RESOLVED);
    return this.view(this.session);
  }

  choose(id: string): DialogueView {
    if (!this.session) throw new Error("The keeper is not talking.");
    this.session.choose(id);
    return this.view(this.session);
  }

  private view(session: DialogueSession): DialogueView {
    const node = session.currentNode();
    return {
      speaker: node.speaker ?? "",
      text: node.text,
      choices: session.availableChoices().map(choice => ({ id: choice.id, label: choice.label })),
      ended: node.end === true,
    };
  }
}
