import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import { LocalizationBundle, createHudOverlayState, resolveAccessibilityOptions, type SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, siteUi, type ExampleHost, type ExampleSession } from "../../example";
import { gameStrings, hudControls as text } from "./messages";
import scene from "./scene.json";

const sceneDocument = scene as unknown as SceneAuthoringDocumentSpec;
const DEFAULTS = { locale: "ko", scale: 100, contrast: "default", reduced: false } as const;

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
    let last = -Infinity, scale = 100;
    let contrast: "default" | "high-contrast" = DEFAULTS.contrast;
    let accessibility = resolveAccessibilityOptions({ reducedMotion: false });
    let reduced: boolean = DEFAULTS.reduced;
    // The language and theme are scoped to the game viewport.
    const panel = document.createElement("div");
    panel.style.cssText = "position:absolute;inset:0;pointer-events:none";
    overlay.append(panel);
    owner.own(() => panel.remove());
    const beacon = document.createElement("span");
    beacon.className = "hud-demo-beacon";
    beacon.setAttribute("aria-hidden", "true");
    beacon.style.cssText = "position:absolute;left:66%;top:56%;width:34px;height:34px;margin:-17px;border:2px solid var(--demo-hud-beacon);border-radius:50%";
    panel.append(beacon);
    const pulse = beacon.animate([{ opacity: 1, transform: "scale(.75)" }, { opacity: .35, transform: "scale(1.4)" }], {
      duration: 1050, iterations: Infinity, direction: "alternate", easing: "ease-in-out",
    });
    owner.own(() => pulse.cancel());
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      dataScene: sceneDocument,
      assets: { textures: { radar: new URL("examples/hud/radar.png", document.baseURI).href } },
      uiParent: panel, ui: { theme },
      onFrame({ frame, rendererStats, fps }) {
        const renderer = runtime.rendererBackend, now = performance.now();
        if (renderer === "custom" || now - last < 200) return;
        last = now;
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount, drawCalls: rendererStats.drawCalls,
          extra: [
            { label: text.language, value: strings.locale() === "ko" ? text.ko : text.en },
            { label: text.scale, value: `${scale}%` },
            { label: text.contrast, value: accessibility.contrastPalette.id === "high-contrast" ? text.high : text.normal },
            { label: text.motion, value: accessibility.reducedMotion ? text.on : text.off },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    function applySettings(): void {
      accessibility = resolveAccessibilityOptions({ reducedMotion: reduced, contrastPalette: contrast });
      const palette = accessibility.contrastPalette.hudTheme;
      panel.lang = strings.locale();
      panel.style.setProperty("--demo-hud-size", `${13 * scale / 100}px`);
      panel.style.setProperty("--demo-hud-text", palette.textColor);
      panel.style.setProperty("--demo-hud-background", palette.panelBackground);
      panel.style.setProperty("--demo-hud-border", palette.panelBorder);
      panel.style.setProperty("--demo-hud-beacon", palette.accentTextColor);
      if (accessibility.reducedMotion) pulse.cancel();
      else pulse.play();
      runtime.uiOverlay?.update(createHudOverlayState([
        { id: "title", type: "message", text: strings.t("title") },
        { id: "signal", type: "counter", label: strings.t("signal"), value: strings.t("clear") },
        { id: "beacon", type: "counter", label: strings.t("marker"), value: strings.t(accessibility.reducedMotion ? "still" : "pulse") },
      ], { panelId: "station", ariaLabel: strings.t("title"), region: "top-left", ariaLive: "polite" }));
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
    host.showScene(sceneDocument, "radar");
    runtime.start();
    return {
      reset() {
        strings.setLocale(DEFAULTS.locale); scale = DEFAULTS.scale; contrast = DEFAULTS.contrast; reduced = DEFAULTS.reduced;
        language.set(DEFAULTS.locale); size.set(scale); palette.set(contrast); motion.set(reduced);
        pulse.currentTime = 0;
        applySettings();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
