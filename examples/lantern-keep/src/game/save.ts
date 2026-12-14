import {
  createNativeGameFileSession, NativeGameFileError,
  type FerrumEngine, type FrameState, type NativeGameFileSession,
} from "@ferrum2d/ferrum-web/core";
import { createStage, type Stage } from "./stage";

const KEY = "lantern-keep.save";

/** What the player sees when a save cannot be opened. */
export type LoadFailure = "none" | "older" | "damaged" | "other";

/**
 * Saves the whole running game (bodies, wisps, time, variables) as a Native game file in localStorage and
 * opens it again on a new stage. A save written by another build of the game is refused with VERSION.
 */
export class SaveSlot {
  private constructor(private readonly session: NativeGameFileSession, private pending: Stage | undefined) {}

  static async create(engine: FerrumEngine, parent: HTMLElement, onFrame: (stage: Stage, frame: FrameState) => void,
    signal: AbortSignal, initialCleanup: () => void): Promise<SaveSlot> {
    let slot: SaveSlot | undefined;
    const session = await createNativeGameFileSession(engine, {
      initialCleanup,
      async preparePlatform() {
        const next = await createStage(parent, onFrame, signal);
        next.show(false);
        if (slot) slot.pending = next;
        return {
          assetHost: next.assets, callbacks: next.callbacks,
          configure: target => next.connect(target),
          validate() {
            // The file must hold a Lantern Keep room: its variables and the hero.
            const restored = next.runtime.reconnectDataScene();
            if (!restored.variables.has("shards") || !restored.variables.has("room") || !restored.result.entityHandles.hero)
              throw new Error("The save is not a Lantern Keep room.");
          },
          assertCurrent() { signal.throwIfAborted(); },
          dispose() { next.dispose(); if (slot?.pending === next) slot.pending = undefined; },
        };
      },
    });
    slot = new SaveSlot(session, undefined);
    return slot;
  }

  hasSave(): boolean { return localStorage.getItem(KEY) !== null; }

  async save(): Promise<void> {
    const bytes = await this.session.capture();
    let text = "";
    for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    localStorage.setItem(KEY, btoa(text));
  }

  /** Swaps in the saved game. The caller stops the running loop first and starts the returned stage. */
  async load(): Promise<Stage> {
    const text = localStorage.getItem(KEY);
    if (text === null) throw new Error("There is no save.");
    const bytes = Uint8Array.from(atob(text), ch => ch.charCodeAt(0));
    const ready = await this.session.prepare(bytes);
    await this.session.commit(ready);
    const next = this.pending;
    this.pending = undefined;
    if (!next) throw new Error("The restored stage is missing.");
    return next;
  }

  static failure(error: unknown): LoadFailure {
    if (!(error instanceof NativeGameFileError)) return "other";
    return error.code === "VERSION" ? "older" : error.code === "DATA" ? "damaged" : "other";
  }

  dispose(): Promise<void> { return this.session.dispose(); }
}
