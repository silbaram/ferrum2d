import type { LocalizedText } from "./locale";

/** The contract between the site frame and one example module
 * (examples/site/README.md, "예제 모듈 계약").
 *
 * The frame owns the play bar, the viewport, the inspector shell, the bottom dock and the status bar.
 * An example receives a fresh canvas and fills only what is its own: the "해 보기" rows, the scene
 * document it runs, and the engine numbers it reads. It ends when `signal` aborts. */

export type RendererChoice = "webgl2" | "webgpu";

/** Engine numbers an example reads from its runtime. The status bar and the engine tab show the same values. */
export interface EngineNumbers {
  /** The backend that actually runs, which can differ from the requested one. */
  renderer: RendererChoice;
  fps: number;
  entities: number;
  commands: number;
  drawCalls: number;
  textures?: number;
  textureBytes?: number;
  /** Numbers this example adds after the common ones, such as contact counts. A word such as a state name is
   * LocalizedText, so it follows the language switch. */
  extra?: readonly { label: LocalizedText; value: number | string | LocalizedText }[];
}

export interface SliderOptions {
  label: LocalizedText;
  min: number;
  max: number;
  step: number;
  value: number;
  /** Shown after the number field, such as "°" or "%". */
  unit?: string;
  onInput(value: number): void;
}
export interface ChoiceOptions {
  label: LocalizedText;
  options: readonly { value: string; text: LocalizedText; color?: string }[];
  value: string;
  onChange(value: string): void;
}
export interface ToggleOptions {
  label: LocalizedText;
  value: boolean;
  onChange(value: boolean): void;
}
export interface TextOptions {
  label: LocalizedText;
  value: string;
  /** The longest text the field takes. */
  maxLength?: number;
  /** Called on every edit. */
  onInput(value: string): void;
}
export interface Control<T> {
  set(value: T): void;
}

/** Setting rows in the inspector's "해 보기" section: a 76px name and one control. */
export interface ExampleControls {
  slider(options: SliderOptions): Control<number>;
  choice(options: ChoiceOptions): Control<string>;
  toggle(options: ToggleOptions): Control<boolean>;
  /** A one-line text field, such as the words an example draws. */
  text(options: TextOptions): Control<string>;
  /** One line under the rows about what the canvas itself accepts. */
  hint(text: LocalizedText): void;
}

/** A check item in the play bar's "표시" menu: something drawn over the picture to help read it. */
export interface DisplayOption {
  label: LocalizedText;
  value: boolean;
  onChange(value: boolean): void;
}

/** One line in the "이벤트" tab. */
export interface ExampleEvent {
  /** What happened, such as "trigger enter". */
  kind: LocalizedText;
  /** Between what, such as "robot ↔ zone" (scene ids read the same in both languages). */
  detail: string | LocalizedText;
  /** "enter" and "exit" pair up visually; "info" is anything else. */
  tone?: "enter" | "exit" | "info";
}

export interface ExampleHost {
  /** A fresh canvas for a runtime-owned renderer with releaseCanvasContext enabled. */
  canvas: HTMLCanvasElement;
  /** A layer the size of the canvas, for markers over the picture. It does not take pointer input. */
  overlay: HTMLElement;
  renderer: RendererChoice;
  /** Aborts when the example leaves the screen or restarts with another renderer. */
  signal: AbortSignal;
  controls: ExampleControls;
  /** The scene document as it runs now, shown in the "씬 파일" tab; `focus` marks one instance. */
  showScene(document: unknown, focus?: string): void;
  /** Read-only Game Spec of a game; its catalog entry must opt in to the tab. */
  showGameSpec(document: unknown): void;
  /** Call at a low rate (a few times a second), not every frame. */
  report(numbers: EngineNumbers): void;
  /** Fills the play bar's "표시" menu. Call once while starting. */
  display(options: readonly DisplayOption[]): void;
  /** Adds a line to the "이벤트" tab; the catalog entry must set `events`. Report changes (enter, exit), not every frame. */
  event(entry: ExampleEvent): void;
}

export interface ExampleSession {
  /** The play bar's reset: back to the first values. */
  reset(): void;
  /**
   * Games: when given, the play bar shows pause and resume. The picture keeps drawing while paused.
   * Exception: the built-in Shooter has no simulation-only pause, so the top-down shooter stops its loop.
   */
  setPaused?(paused: boolean): void;
  /** Releases everything the example made. Safe to call more than once. */
  destroy(): void;
}

export type ExampleStart = (host: ExampleHost) => Promise<ExampleSession>;

/**
 * Engine UI overlay options for examples that show HUD text. The engine's HUD theme uses the system font,
 * which has no Hangul on some machines; the site's bundled UI font does.
 */
export const siteUi = { theme: { font: "13px/1.35 var(--ff-ui)" } } as const;

/** Runs a single scene action from a primary tap or the keyboard when the canvas has focus. */
export function onCanvasActivate(canvas: HTMLCanvasElement, signal: AbortSignal, activate: () => void): void {
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-keyshortcuts", "Enter Space");
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.focus({ preventScroll: true });
    activate();
  }, { signal });
  canvas.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (!event.repeat) activate();
  }, { signal });
}

/** Cleanup that also covers resources created after the example already left. */
export function createOwner(signal: AbortSignal) {
  const disposers: (() => void)[] = [];
  let destroyed = false;
  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    for (const dispose of disposers.splice(0).reverse()) {
      try { dispose(); } catch (error) { console.warn(error); }
    }
  };
  signal.addEventListener("abort", destroy, { once: true });
  return {
    /** Adopts a resource; one that arrives after the abort is released at once. */
    own(dispose: () => void): void {
      if (destroyed) dispose(); else disposers.push(dispose);
    },
    destroy,
  };
}
