import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import {
  LocalizationBundle, createHudOverlayState, resolveAccessibilityOptions, type HudComponentSpec, type SceneAuthoringDocumentSpec,
} from "@ferrum2d/ferrum-web/authoring";
import { createOwner, siteUi, type ExampleHost, type ExampleSession } from "../../example";
import { gameStrings, hudControls as text } from "./messages";
import scene from "./scene.json";

// A weather station on a mountain top at night. The HUD panel reports the station in the game's own language, which
// is separate from the site's, and follows the player's text scale, contrast, and motion settings. Wind and battery
// drive the readings: strong wind, a low battery, a weak signal, and frost each raise a warning, and the icon over that
// instrument blinks between its symbol and a warning sign (or shows the sign still with reduced motion). The panel's
// Acknowledge button, which the keyboard reaches too, stops the blinking until a new warning comes up.
// Art: scripts/assets/build-example-hud.mjs (2×).

const sceneDocument = scene as unknown as SceneAuthoringDocumentSpec;
const DEFAULTS = { locale: "ko", scale: 100, contrast: "default", reduced: false, wind: 12, battery: 80 } as const;
const INSTRUMENTS = ["signal", "battery", "wind", "temperature"] as const;
type Instrument = (typeof INSTRUMENTS)[number];
/** Marker clips: 0 the instrument's icon, 1 blinking with the warning sign, 2 the warning sign held still. */
const CLIP = { ok: 0, blinking: 1, still: 2 };

/** The station's readings and the warnings they raise. */
function readings(wind: number, battery: number) {
  const temperature = Math.round(-3 - wind * .2);
  const warnings: Instrument[] = [];
  if (battery < 15) warnings.push("signal");
  if (battery < 25) warnings.push("battery");
  if (wind >= 25) warnings.push("wind");
  if (temperature <= -9) warnings.push("temperature");
  return { temperature, warnings };
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { signal, overlay, controls } = host;
  const owner = createOwner(signal);
  try {
    const strings = LocalizationBundle.create({ defaultLocale: "ko", fallbackLocale: "en", locales: gameStrings });
    const theme = {
      ...siteUi.theme, font: "var(--demo-hud-size, 13px)/1.35 var(--ff-ui)",
      textColor: "var(--demo-hud-text)", panelBackground: "var(--demo-hud-background)",
      panelBorder: "var(--demo-hud-border)",
    };
    let last = -Infinity, scale: number = DEFAULTS.scale, wind: number = DEFAULTS.wind, battery: number = DEFAULTS.battery;
    let contrast: "default" | "high-contrast" = DEFAULTS.contrast;
    let accessibility = resolveAccessibilityOptions({ reducedMotion: false });
    let reduced: boolean = DEFAULTS.reduced;
    /** Warnings the player has acknowledged; a new one starts the blinking again. */
    let acknowledged = new Set<Instrument>();
    const clips = new Map<Instrument, number>();
    // The language and theme are scoped to the game viewport.
    const panel = document.createElement("div");
    panel.style.cssText = "position:absolute;inset:0;pointer-events:none";
    overlay.append(panel);
    owner.own(() => panel.remove());
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: sceneDocument,
      assets: { textures: Object.fromEntries(["station", "icons"].map(id => [id, new URL(`examples/hud/${id}.png`, document.baseURI).href])) },
      uiParent: panel, ui: { theme, onAction: ({ id }) => {
        if (id !== "acknowledge") return;
        acknowledged = new Set(readings(wind, battery).warnings);
        applySettings();
        panel.querySelector<HTMLElement>("[data-ferrum-ui-panel=station]")?.focus({ preventScroll: true });
      } },
      onFrame({ frame, rendererStats, fps }) {
        const renderer = runtime.rendererBackend, now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        const { warnings } = readings(wind, battery);
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.language, value: strings.locale() === "ko" ? text.ko : text.en },
            { label: text.scale, value: `${scale}%` },
            { label: text.contrast, value: accessibility.contrastPalette.id === "high-contrast" ? text.high : text.normal },
            { label: text.motion, value: accessibility.reducedMotion ? text.on : text.off },
            { label: text.warnings, value: warnings.length },
            { label: text.blinking, value: warnings.filter(id => clips.get(id) === CLIP.blinking).length },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, dataScene } = runtime;
    if (!dataScene) throw new Error("Expected the station Data Scene.");
    function applySettings(): void {
      accessibility = resolveAccessibilityOptions({ reducedMotion: reduced, contrastPalette: contrast });
      const palette = accessibility.contrastPalette.hudTheme;
      panel.lang = strings.locale();
      panel.style.setProperty("--demo-hud-size", `${13 * scale / 100}px`);
      panel.style.setProperty("--demo-hud-text", palette.textColor);
      panel.style.setProperty("--demo-hud-background", palette.panelBackground);
      panel.style.setProperty("--demo-hud-border", palette.panelBorder);
      const { temperature, warnings } = readings(wind, battery);
      for (const id of [...acknowledged]) if (!warnings.includes(id)) acknowledged.delete(id);
      // Each warning's icon blinks until acknowledged; reduced motion holds the warning sign still.
      const updates = INSTRUMENTS.flatMap(id => {
        const clip = !warnings.includes(id) ? CLIP.ok : accessibility.reducedMotion || acknowledged.has(id) ? CLIP.still : CLIP.blinking;
        if (clips.get(id) === clip) return [];
        clips.set(id, clip);
        return [{ entity: dataScene!.result.entityHandles[id]!, clip }];
      });
      if (updates.length) engine.updateDataSceneSpriteAnimations(updates);
      const pending = warnings.filter(id => !acknowledged.has(id));
      const tone = (id: Instrument) => warnings.includes(id) ? "danger" as const : undefined;
      const components: HudComponentSpec[] = [
        { id: "signal", type: "counter", label: strings.t("signal"), value: strings.t(warnings.includes("signal") ? "weak" : "clear"), tone: tone("signal") },
        { id: "battery", type: "meter", label: strings.t("battery"), value: battery, max: 100 },
        { id: "wind", type: "counter", label: strings.t("wind"), value: strings.t("speed", { values: { speed: wind } }), tone: tone("wind") },
        { id: "temperature", type: "counter", label: strings.t("temperature"), value: strings.t("degrees", { values: { degrees: temperature } }), tone: tone("temperature") },
        warnings.length
          ? { id: "warnings", type: "prompt", tone: "danger", text: warnings.map(id => strings.t(`warn.${id}`)).join(" · "),
            ...(pending.length ? { action: { id: "acknowledge", label: strings.t("acknowledge") } } : {}) }
          : { id: "warnings", type: "message", text: strings.t("allClear") },
      ];
      runtime.uiOverlay?.update(createHudOverlayState(components, {
        panelId: "station", title: strings.t("title"), ariaLabel: strings.t("title"), region: "top-left", ariaLive: "polite",
      }));
      last = -Infinity;
    }
    applySettings();
    const language = controls.choice({ label: text.language, value: DEFAULTS.locale, options: [
      { value: "ko", text: text.ko }, { value: "en", text: text.en },
    ], onChange(value) { strings.setLocale(value); applySettings(); } });
    const size = controls.slider({ label: text.scale, min: 100, max: 160, step: 20, value: DEFAULTS.scale, unit: "%",
      onInput(value) { scale = value; applySettings(); },
    });
    const palette = controls.choice({ label: text.contrast, value: DEFAULTS.contrast, options: [
      { value: "default", text: text.normal }, { value: "high-contrast", text: text.high },
    ], onChange(value) { contrast = value === "high-contrast" ? value : "default"; applySettings(); } });
    const motion = controls.toggle({ label: text.motion, value: DEFAULTS.reduced,
      onChange(value) { reduced = value; applySettings(); },
    });
    const windSlider = controls.slider({ label: text.wind, min: 0, max: 40, step: 1, value: DEFAULTS.wind, unit: " m/s",
      onInput(value) { wind = value; applySettings(); },
    });
    const batterySlider = controls.slider({ label: text.battery, min: 0, max: 100, step: 5, value: DEFAULTS.battery, unit: "%",
      onInput(value) { battery = value; applySettings(); },
    });
    host.showScene(sceneDocument, "wind");
    runtime.start();
    return {
      reset() {
        strings.setLocale(DEFAULTS.locale); scale = DEFAULTS.scale; contrast = DEFAULTS.contrast; reduced = DEFAULTS.reduced;
        wind = DEFAULTS.wind; battery = DEFAULTS.battery; acknowledged = new Set();
        language.set(DEFAULTS.locale); size.set(scale); palette.set(contrast); motion.set(reduced);
        windSlider.set(wind); batterySlider.set(battery);
        applySettings();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
