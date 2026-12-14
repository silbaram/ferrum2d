import type { VirtualInputState } from "./inputManager.js";

/** The part of `FerrumRuntime` a play check drives. */
export interface PlayCheckRuntime {
  readonly input: { setVirtualInput(sourceId: string, state?: VirtualInputState): void };
  pause(): void;
  resume(): void;
  stepFrame(deltaSeconds?: number): void;
}

export interface PlayCheckOptions {
  /** Virtual input source id. Defaults to "play-check". */
  inputSource?: string;
  /** Seconds per frame for `step`. Defaults to 1/60. */
  deltaSeconds?: number;
}

/**
 * Plays a game frame by frame from a test: hold the loop, press controls, step, read the game's own state.
 * Expose it only in development builds, for example as `globalThis.ferrumPlayCheck`, and drive it from
 * Playwright with `page.evaluate`.
 */
export interface PlayCheck<State> {
  /** Pauses the animation loop, so only `step` advances the game. */
  hold(): void;
  /** Replaces the held controls and buttons. `press({})` releases everything. */
  press(state: VirtualInputState): void;
  /**
   * Runs `frames` frames (default 1) and returns the state after the last one. Between frames it lets
   * pending microtasks run, as the live loop does, so scene changes deferred with `queueMicrotask` happen.
   */
  step(frames?: number): Promise<State>;
  state(): State;
  /** Releases the held input and resumes the loop. */
  release(): void;
}

export function createPlayCheck<State>(runtime: PlayCheckRuntime, state: () => State,
  options: PlayCheckOptions = {}): PlayCheck<State> {
  if (typeof state !== "function") throw new Error("createPlayCheck() requires a state function.");
  const source = options.inputSource ?? "play-check";
  const deltaSeconds = options.deltaSeconds ?? 1 / 60;
  if (typeof source !== "string" || source.trim().length === 0) throw new Error("createPlayCheck() inputSource must be non-empty.");
  return {
    hold: () => runtime.pause(),
    press: (input) => runtime.input.setVirtualInput(source, input),
    step: async (frames = 1) => {
      if (!Number.isSafeInteger(frames) || frames < 1) throw new Error("PlayCheck.step() frames must be a positive integer.");
      for (let frame = 0; frame < frames; frame++) {
        runtime.stepFrame(deltaSeconds);
        await Promise.resolve();
      }
      return state();
    },
    state,
    release: () => {
      runtime.input.setVirtualInput(source);
      runtime.resume();
    },
  };
}
