import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import type { SpriteMaterialPreset } from "@ferrum2d/ferrum-web/labs";
import { createOwner, type ExampleHost, type ExampleSession } from "../../example";
import { el, setUiText } from "../../locale";
import { spriteMaterialsControls as text } from "./messages";
import scene from "./scene.json";

// Sprite materials: four robots circle an arena. The renderer's sprite material is one value for every sprite,
// but its palette swap is set per texture, so each robot loads the same bot.png under its own texture name.
// The runtime asks for the material every frame (createFerrumRuntime's spriteMaterial provider), so a flash ends
// by itself and the pulse moves the mix amount. Art comes from scripts/assets/build-example-sprite-materials.mjs.

const TEAMS = ["blue", "red", "green", "gold"] as const;
type Team = typeof TEAMS[number];
type Color = [number, number, number, number];
const BLENDS = ["alpha", "additive"] as const;
type Blend = typeof BLENDS[number];
const OUTLINES = ["off", "cardinal", "diagonal", "eight"] as const;
type Outline = typeof OUTLINES[number];
const LINE_COLORS = { sky: [0.37, 0.83, 1, 1], black: [0.03, 0.04, 0.06, 1], white: [1, 1, 1, 1], gold: [1, 0.8, 0.28, 1] } satisfies Record<string, Color>;
type LineColor = keyof typeof LINE_COLORS;
const MIXES = ["none", "night", "alarm", "fade"] as const;
type Mix = typeof MIXES[number];
const DEFAULTS = {
  teams: true, blend: "alpha" as Blend, outline: "off" as Outline, line: "sky" as LineColor, thickness: 2,
  mix: "none" as Mix, amount: 40, pulse: false,
};
type Values = typeof DEFAULTS;

/** bot.png's colors in the order the team palettes list their replacements: shell, shell light, shell dark,
 * trim, trim dark, eyes. The flash also turns the visor, bulb and flame white. */
const BOT = ["#46768b", "#6a9da9", "#345a6b", "#b6c3bd", "#8e9c97", "#c0f7e9"];
const FLASHED = [...BOT, "#1f394c", "#efbb77", "#fff3c4", "#ffd27a", "#ff9a4a"];
const TEAM_COLORS: Record<Team, string[] | undefined> = {
  blue: undefined,
  red: ["#b84c4c", "#d97070", "#8a3434", "#f0d0b0", "#c4a284", "#ffe0a0"],
  green: ["#3f8f5a", "#62b37c", "#2c6a42", "#d8e6c0", "#aab896", "#e0ffd0"],
  gold: ["#c49a2e", "#e6c25a", "#957420", "#f3ead6", "#c9bd9f", "#fff6c0"],
};
/** colorMix mixes each sprite's color (its tint, which multiplies the texture), so night and alarm darken toward a
 * hue. Fade mixes alpha too (preserveAlpha: false) toward 0, so the sprites fade out. */
const MIX_SPECS: Record<Exclude<Mix, "none">, { color: Color; preserveAlpha: boolean }> = {
  night: { color: [0.22, 0.32, 0.72, 1], preserveAlpha: true },
  alarm: { color: [1, 0.18, 0.12, 1], preserveAlpha: true },
  fade: { color: [1, 1, 1, 0], preserveAlpha: false },
};
/** The pulse: the mix amount rises and falls this many times a second. */
const PULSE_HZ = 1.2;
const FLASH_MS = 160;
const hex = (color: Color) => `#${color.slice(0, 3).map(c => Math.round(c * 255).toString(16).padStart(2, "0")).join("")}`;
/** The formation: the robots' shadows go round this ellipse on the ground (the arena's dashed lane), a quarter
 * turn apart, and each robot hovers LIFT above its shadow. */
const ORBIT = { x: 320, y: 224, rx: 190, ry: 105, speed: 0.32, bob: 4 };
const LIFT = 44;
const SIZE = 64;
/** The arena floor (2c3a44). It is the clear color, not a sprite: see the art script. */
const FLOOR: [number, number, number, number] = [0.173, 0.227, 0.267, 1];

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const { canvas, overlay, controls, signal } = host;
  const owner = createOwner(signal);
  try {
    let values = { ...DEFAULTS }, last = -Infinity, time = 0, hits = 0, next = 0;
    let ids: Record<Team, number> | undefined;
    const flashUntil: Record<Team, number> = { blue: 0, red: 0, green: 0, gold: 0 };
    const positions = new Map<Team, { x: number; y: number }>();
    const url = new URL("examples/sprite-materials/bot.png", document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas, signal, rendererPreference: host.renderer, releaseCanvasContext: true, autostart: false,
      webgl2: { clearColor: FLOOR }, webgpu: { clearColor: FLOOR },
      spriteMaterial: frame => material(frame.timeSeconds),
      dataScene: scene as unknown as SceneAuthoringDocumentSpec,
      assets: {
        // The same picture under four names, so each robot has a texture id of its own for the palette swap.
        textures: {
          arena: new URL("examples/sprite-materials/arena.png", document.baseURI).href,
          props: new URL("examples/sprite-materials/props.png", document.baseURI).href,
          ...Object.fromEntries(TEAMS.map(team => [team, `${url}?team=${team}`])),
        },
        textureOptions: Object.fromEntries(TEAMS.map(team => [team, { colorSpace: "none" as const }])),
      },
      onFrame({ frame, rendererStats, fps }) {
        time = frame.timeSeconds;
        fly();
        const now = performance.now();
        if (rendererBackend === "custom" || now - last < 200) return;
        last = now;
        showPanel();
        host.report({ renderer: rendererBackend, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, extra: [
            { label: text.paletteTextures, value: swaps().length },
            { label: text.hits, value: hits },
          ] });
      },
    });
    owner.own(() => runtime.destroy());
    signal.throwIfAborted();
    const { engine, renderer, rendererBackend, dataScene } = runtime;
    if (!dataScene || !renderer.setSpriteMaterial) throw new Error("Expected a Data Scene and sprite materials.");
    const { view } = dataScene;
    ids = Object.fromEntries(TEAMS.map(team => [team, engine.textureId(team)])) as Record<Team, number>;

    // The robots and their shadows follow the formation as position-kinematic bodies.
    const bodies = TEAMS.flatMap(team => [team, `shadow-${team}`]).map(id => dataScene.result.entityHandles[id]!);
    const handles = new Uint32Array(bodies.flatMap(body => [body.entityId, body.entityGeneration]));
    const poses = new Float32Array(bodies.length * 7);
    const fly = () => {
      for (const [i, team] of TEAMS.entries()) {
        const angle = time * ORBIT.speed + i * Math.PI / 2;
        const x = ORBIT.x + Math.cos(angle) * ORBIT.rx, ground = ORBIT.y + Math.sin(angle) * ORBIT.ry;
        const y = ground - LIFT + Math.sin(time * 2.1 + i) * ORBIT.bob;
        positions.set(team, { x, y });
        poses.set([x, y, 0, 0, 0, 0, 1], i * 14);
        poses.set([x, ground, 0, 0, 0, 0, 1], i * 14 + 7);
      }
      engine.setUnifiedPhysicsKinematicTargets(handles, poses);
    };

    // The material, asked for every frame: palette swaps per robot texture (a robot in its flash turns white), then
    // the blend, the outline, and the color mix for every sprite.
    const swaps = () => TEAMS.flatMap(team => {
      const flashing = flashUntil[team] > performance.now();
      const to = flashing ? FLASHED.map(() => "#ffffff") : values.teams ? TEAM_COLORS[team] : undefined;
      const from = flashing ? FLASHED : BOT;
      return to && ids ? [{ textureId: ids[team], colors: to.map((color, i) => ({ from: from[i]!, to: color })) }] : [];
    });
    const mixAmount = (seconds: number) => values.amount / 100 * (values.pulse ? 0.5 - 0.5 * Math.cos(seconds * Math.PI * 2 * PULSE_HZ) : 1);
    function material(seconds: number): SpriteMaterialPreset | false {
      if (!ids) return false;
      const palette = swaps();
      const preset: SpriteMaterialPreset = {
        ...(palette.length ? { paletteSwap: palette } : {}),
        ...(values.blend !== "alpha" ? { blendMode: values.blend } : {}),
        ...(values.outline !== "off" ? { outline: { color: LINE_COLORS[values.line], thickness: values.thickness, directions: values.outline } } : {}),
        ...(values.mix !== "none" ? { colorMix: { ...MIX_SPECS[values.mix], amount: mixAmount(seconds) } } : {}),
      };
      return Object.keys(preset).length ? preset : false;
    }

    // "재질 값": what the material holds now, one line per part.
    const panel = el("div", "material-panel");
    const line = (name: string) => {
      const row = el("div", "material-row");
      const value = document.createTextNode("");
      const detail = el("span", "material-value");
      detail.append(value);
      row.append(el("code", "material-key", name), detail);
      panel.append(row);
      return { row, value };
    };
    panel.append(el("div", "material-title", "spriteMaterial(frame)"));
    const rows = { palette: line("paletteSwap"), blend: line("blendMode"), outline: line("outline"), mix: line("colorMix") };
    overlay.append(panel);
    owner.own(() => panel.remove());
    const resetDisplay = () => {
      panel.hidden = false;
      host.display([{ label: text.panel, value: true, onChange: show => { panel.hidden = !show; } }]);
    };
    resetDisplay();

    function showPanel() {
      const palette = swaps();
      rows.palette.row.dataset.off = String(!palette.length);
      setUiText(rows.palette.value, palette.length ? text.paletteLine(palette.length, palette.reduce((sum, swap) => sum + swap.colors.length, 0)) : text.off);
      rows.blend.row.dataset.off = String(values.blend === "alpha");
      setUiText(rows.blend.value, text[values.blend]);
      rows.outline.row.dataset.off = String(values.outline === "off");
      setUiText(rows.outline.value, values.outline === "off" ? text.off : text.outlineLine(text[values.outline], values.thickness, text[values.line]));
      rows.mix.row.dataset.off = String(values.mix === "none");
      setUiText(rows.mix.value, values.mix === "none" ? text.off : text.mixLine(text[values.mix], values.amount, values.pulse));
    }
    const flash = (team: Team) => {
      flashUntil[team] = performance.now() + FLASH_MS;
      hits++;
      last = -Infinity;
    };

    const set = (patch: Partial<Values>) => { values = { ...values, ...patch }; showPanel(); last = -Infinity; };
    const teams = controls.toggle({ label: text.teams, value: DEFAULTS.teams, onChange: value => set({ teams: value }) });
    const blend = controls.choice({ label: text.blend, value: DEFAULTS.blend, onChange: value => set({ blend: value as Blend }),
      options: BLENDS.map(value => ({ value, text: text[value] })) });
    const outline = controls.choice({ label: text.outline, value: DEFAULTS.outline, onChange: value => set({ outline: value as Outline }),
      options: OUTLINES.map(value => ({ value, text: text[value] })) });
    const lineColor = controls.choice({ label: text.lineColor, value: DEFAULTS.line, onChange: value => set({ line: value as LineColor }),
      options: (Object.keys(LINE_COLORS) as LineColor[]).map(value => ({ value, text: text[value], color: hex(LINE_COLORS[value]) })) });
    const thickness = controls.slider({ label: text.thickness, min: 1, max: 4, step: 1, unit: "px", value: DEFAULTS.thickness, onInput: value => set({ thickness: value }) });
    const mix = controls.choice({ label: text.mix, value: DEFAULTS.mix, onChange: value => set({ mix: value as Mix }),
      options: MIXES.map(value => ({ value, text: text[value] })) });
    const amount = controls.slider({ label: text.amount, min: 10, max: 100, step: 10, unit: "%", value: DEFAULTS.amount, onInput: value => set({ amount: value }) });
    const pulse = controls.toggle({ label: text.pulse, value: DEFAULTS.pulse, onChange: value => set({ pulse: value }) });
    controls.hint(text.hint);

    // A tap flashes the robot under it, by the picture's own pixels; Enter flashes the next robot.
    const pixels = await (async () => {
      const image = new Image();
      image.src = url;
      await image.decode();
      const sample = document.createElement("canvas");
      sample.width = image.naturalWidth; sample.height = image.naturalHeight;
      const context = sample.getContext("2d", { willReadFrequently: true })!;
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, sample.width, sample.height);
    })();
    signal.throwIfAborted();
    const robotAt = (point: { x: number; y: number }) => [...TEAMS].reverse().find(team => {
      const at = positions.get(team);
      if (!at) return false;
      const u = (point.x - at.x) / SIZE + 0.5, v = (point.y - at.y) / SIZE + 0.5;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
      return pixels.data[(Math.floor(v * 32) * pixels.width + Math.floor(u * 32)) * 4 + 3]! > 40;
    });
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-keyshortcuts", "Enter Space");
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      const team = robotAt(view.pointerToWorld({ x: event.clientX, y: event.clientY }));
      if (team) flash(team);
    }, { signal });
    canvas.addEventListener("pointermove", event => {
      canvas.dataset.cursor = robotAt(view.pointerToWorld({ x: event.clientX, y: event.clientY })) ? "pointer" : "";
    }, { signal });
    canvas.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) { flash(TEAMS[next]!); next = (next + 1) % TEAMS.length; }
    }, { signal });

    showPanel();
    host.showScene(scene, "blue");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS }; hits = 0; next = 0;
        for (const team of TEAMS) flashUntil[team] = 0;
        teams.set(DEFAULTS.teams); blend.set(DEFAULTS.blend); outline.set(DEFAULTS.outline); lineColor.set(DEFAULTS.line);
        thickness.set(DEFAULTS.thickness); mix.set(DEFAULTS.mix); amount.set(DEFAULTS.amount); pulse.set(DEFAULTS.pulse);
        resetDisplay();
        showPanel();
        last = -Infinity;
      },
      destroy: owner.destroy,
    };
  } catch (error) { owner.destroy(); throw error; }
}
