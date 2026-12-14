import { AudioManager } from "@ferrum2d/ferrum-web/core";

const SOUNDS = { pickup: 1, hurt: 2, lever: 3, door: 4, talk: 5, light: 6, save: 7 } as const;
export type SoundName = keyof typeof SOUNDS;

/**
 * Sound effects, listed with their files in public/assets/audio.manifest.json (checked by npm run ferrum:asset-validate).
 * The browser allows audio only after a click or key press, so `unlock` runs from the start button.
 */
export class Sound {
  private readonly audio = new AudioManager();
  private ready = false;

  async unlock(signal: AbortSignal): Promise<void> {
    if (this.ready) return;
    if (!await this.audio.unlock()) return;
    const response = await fetch(new URL("assets/audio.manifest.json", document.baseURI), { signal });
    if (!response.ok) throw new Error(`The audio manifest could not be read (${response.status}).`);
    const files = (await response.json() as { sounds?: Record<string, string> }).sounds ?? {};
    await Promise.all(Object.entries(SOUNDS).map(([name, id]) => {
      const file = files[name];
      if (!file) throw new Error(`The audio manifest has no "${name}" sound.`);
      return this.audio.loadSound(id, new URL(file, document.baseURI).href, { signal });
    }));
    this.ready = true;
  }

  play(name: SoundName): void {
    if (this.ready) this.audio.playSfx(SOUNDS[name]);
  }

  destroy(): void { this.audio.destroy(); }
}
