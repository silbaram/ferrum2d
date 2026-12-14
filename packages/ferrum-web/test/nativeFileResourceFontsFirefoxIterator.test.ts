import { equal } from "node:assert/strict";
import { test } from "node:test";

// Firefox's FontFaceSetIterator has next() but no [Symbol.iterator], so `[...document.fonts.values()]` throws
// there. The font modules read document.fonts when they load, so install the Firefox-shaped Set first and
// import them afterwards (node --test runs each file in its own process).
class FirefoxFontFace {
  constructor(private readonly name: string) {}
  get family(): string { return this.name; }
  get style(): string { return "normal"; }
  get weight(): string { return "400"; }
  get status(): string { return "loaded"; }
}
class FirefoxFontFaceSet {
  readonly faces: FirefoxFontFace[] = [];
  get size(): number { return this.faces.length; }
  values(): { next(): IteratorResult<FirefoxFontFace> } {
    let index = 0;
    const faces = this.faces;
    return { next: () => index < faces.length ? { done: false, value: faces[index++]! } : { done: true, value: undefined } };
  }
  add(face: FirefoxFontFace): this { this.faces.push(face); return this; }
  delete(face: FirefoxFontFace): boolean { const at = this.faces.indexOf(face); if (at >= 0) this.faces.splice(at, 1); return at >= 0; }
  has(face: FirefoxFontFace): boolean { return this.faces.includes(face); }
}
const fonts = new FirefoxFontFaceSet();
fonts.add(new FirefoxFontFace("Page Font"));
Reflect.set(globalThis, "FontFace", FirefoxFontFace);
Reflect.set(globalThis, "document", { fonts });

const { captureResourceNativeFontSetFence, resourceNativeFontSetFenceUnchanged } = await import("../src/nativeFileResourceFonts.js");
const { captureBoundResourceFonts } = await import("../src/nativeFileResourceFontBindings.js");
const { ResourceBudget } = await import("../src/nativeFileResourceBudget.js");

test("native font fence reads a Firefox FontFaceSet whose iterator is not iterable", () => {
  const set = fonts as unknown as FontFaceSet;
  const fence = captureResourceNativeFontSetFence(set, new ResourceBudget());
  equal(fence !== undefined, true);
  equal(resourceNativeFontSetFenceUnchanged(set, fence), true);
  fonts.add(new FirefoxFontFace("Late Font"));
  equal(resourceNativeFontSetFenceUnchanged(set, fence), false);
});

test("a game that loads no fonts captures them in Firefox instead of failing with CAPABILITY", async () => {
  const data = await captureBoundResourceFonts({}, fonts as unknown as FontFaceSet, new ResourceBudget());
  equal(data.fonts.entries.length, 0);
  equal(data.external, undefined);
});
