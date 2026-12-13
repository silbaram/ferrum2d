import type { DialogueView } from "../game/keeper";

export interface MenuAction { id: string; label: string; disabled?: boolean }

/**
 * The game's DOM layer over the canvas: the status bar, the prompt line, a short message, the keeper's dialogue
 * and one modal panel at a time (title, pause menu, ending, game over). It owns no game state.
 */
export class Hud {
  readonly root: HTMLElement;
  readonly stage: HTMLElement;
  private readonly hearts: HTMLElement;
  private readonly shards: HTMLElement;
  private readonly room: HTMLElement;
  private readonly prompt: HTMLElement;
  private readonly toastLine: HTMLElement;
  private readonly dialogue: HTMLElement;
  private readonly panel: HTMLElement;
  private toastTimer = 0;
  private last = "";

  constructor(parent: HTMLElement) {
    parent.innerHTML = `
      <main class="game" aria-label="Lantern Keep">
        <div class="stage" data-role="stage"></div>
        <div class="status" role="status">
          <span class="hearts" data-role="hearts"></span>
          <span class="shards" data-role="shards"></span>
          <span class="room" data-role="room"></span>
          <span class="keys">이동 WASD·방향키 · 조사 Space·E · 메뉴 Esc</span>
        </div>
        <p class="prompt" data-role="prompt"></p>
        <p class="toast" data-role="toast" aria-live="polite"></p>
        <section class="dialogue" data-role="dialogue" hidden></section>
        <section class="panel" data-role="panel" hidden role="dialog" aria-modal="true"></section>
      </main>`;
    const find = (role: string) => parent.querySelector<HTMLElement>(`[data-role="${role}"]`)!;
    this.root = parent.querySelector<HTMLElement>(".game")!;
    this.stage = find("stage");
    this.hearts = find("hearts");
    this.shards = find("shards");
    this.room = find("room");
    this.prompt = find("prompt");
    this.toastLine = find("toast");
    this.dialogue = find("dialogue");
    this.panel = find("panel");
  }

  status(hearts: number, shards: number, room: string): void {
    const key = `${hearts}|${shards}|${room}`;
    if (key === this.last) return;
    this.last = key;
    this.hearts.textContent = `생명 ${"♥".repeat(Math.max(0, hearts))}${"♡".repeat(Math.max(0, 3 - hearts))}`;
    this.shards.textContent = `빛의 조각 ${shards}/3`;
    this.room.textContent = room;
  }

  setPrompt(text: string): void {
    if (this.prompt.textContent !== text) this.prompt.textContent = text;
  }

  toast(text: string): void {
    this.toastLine.textContent = text;
    this.toastLine.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastLine.classList.remove("show"), 2400);
  }

  showDialogue(view: DialogueView, choose: (id: string) => void): void {
    this.dialogue.hidden = false;
    this.dialogue.replaceChildren();
    const speaker = document.createElement("h2");
    speaker.textContent = view.speaker;
    const text = document.createElement("p");
    text.textContent = view.text;
    const list = document.createElement("div");
    list.className = "choices";
    const choices = view.ended ? [{ id: "", label: "닫기" }] : view.choices;
    choices.forEach((choice, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `${index + 1}. ${choice.label}`;
      button.dataset.choice = choice.id;
      button.addEventListener("click", () => choose(choice.id));
      list.append(button);
    });
    this.dialogue.append(speaker, text, list);
    list.querySelector("button")?.focus();
  }

  hideDialogue(): void {
    this.dialogue.hidden = true;
    this.dialogue.replaceChildren();
  }

  /** The numbered choice for keys 1-9, if the dialogue is open. */
  dialogueChoice(index: number): HTMLButtonElement | undefined {
    if (this.dialogue.hidden) return undefined;
    return this.dialogue.querySelectorAll<HTMLButtonElement>("button")[index];
  }

  showPanel(title: string, text: string, actions: readonly MenuAction[], pick: (id: string) => void): void {
    this.panel.hidden = false;
    this.panel.replaceChildren();
    const heading = document.createElement("h1");
    heading.textContent = title;
    const body = document.createElement("p");
    body.textContent = text;
    const list = document.createElement("div");
    list.className = "actions";
    for (const action of actions) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = action.label;
      button.disabled = action.disabled === true;
      button.dataset.action = action.id;
      button.addEventListener("click", () => pick(action.id));
      list.append(button);
    }
    this.panel.append(heading, body, list);
    list.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
  }

  hidePanel(): void {
    this.panel.hidden = true;
    this.panel.replaceChildren();
  }

  get panelOpen(): boolean { return !this.panel.hidden; }
  get dialogueOpen(): boolean { return !this.dialogue.hidden; }
}
