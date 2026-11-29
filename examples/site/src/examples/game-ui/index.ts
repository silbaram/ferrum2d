import { createFerrumRuntime, decodeRenderCommands } from "@ferrum2d/ferrum-web/core";
import type { SceneAuthoringDocumentSpec } from "@ferrum2d/ferrum-web/authoring";
import { createOwner, siteUi, type ExampleHost, type ExampleSession } from "../../example";
import { translate } from "../../locale";
import { gameUiControls as text } from "./messages";
import scene from "./scene.json";

const DEFAULTS = { width: 216, height: 128, health: 75 };

function documentFor(values: typeof DEFAULTS): SceneAuthoringDocumentSpec {
  const document = structuredClone(scene);
  for (const item of document.sceneComposition.fragments.main.instances) {
    if (item.id === "room") continue;
    const visual = item.props.components.visual;
    visual.width = values.width;
    visual.height = values.height;
  }
  document.variables[0]!.default = values.health;
  return document as unknown as SceneAuthoringDocumentSpec;
}

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const owner = createOwner(host.signal);
  try {
    let values = { ...DEFAULTS }, active = { ...DEFAULTS }, last = -Infinity, queued = 0;
    const url = (file: string) => new URL(`examples/game-ui/${file}.png`, document.baseURI).href;
    const runtime = await createFerrumRuntime({
      canvas: host.canvas, rendererPreference: host.renderer, signal: host.signal, releaseCanvasContext: true,
      autostart: false, dataScene: documentFor(values),
      assets: { textures: { room: url("room"), panel: url("panel") } },
      uiParent: host.overlay, ui: siteUi,
      hud: {
        panelId: "party", region: "top-left",
        components: () => [{ id: "health", type: "meter", label: translate(text.health), max: 100, value: active.health }],
      },
      onFrame: ({ fps, frame, rendererStats }) => {
        const now = performance.now();
        if (now - last < 200) return;
        last = now;
        const commands = decodeRenderCommands(frame.renderCommandBuffer).filter(command => command.textureId === panelId);
        const stretched = commands.filter(command => command.width === active.width && command.height === active.height).length;
        const minWidth = Math.min(...commands.map(command => command.width));
        const minHeight = Math.min(...commands.map(command => command.height));
        const resources = runtime.renderer.resourceStats?.();
        host.report({
          renderer, fps, entities: frame.entityCount, commands: rendererStats.renderCommandCount,
          drawCalls: rendererStats.drawCalls, textures: resources?.textureCount, textureBytes: resources?.textureBytes,
          extra: [
            { label: text.health, value: `${active.health}%` },
            { label: text.comparison, value: `${stretched} / ${commands.length - stretched}` },
            { label: text.corner, value: commands.length ? `${minWidth} × ${minHeight}` : "—" },
          ],
        });
      },
    });
    owner.own(() => runtime.destroy());
    host.signal.throwIfAborted();
    const { dataScene, engine, rendererBackend } = runtime;
    if (!dataScene || rendererBackend === "custom") throw new Error("Expected a Data Scene and an owned renderer.");
    const renderer = rendererBackend, panelId = engine.textureId("panel");
    const apply = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (host.signal.aborted) return;
        const document = documentFor(values);
        dataScene.reapply(document);
        active = { ...values, health: Number(dataScene.variables.get("player.health")) };
        host.showScene(document, "sliced");
      });
    };
    owner.own(() => cancelAnimationFrame(queued));
    const width = host.controls.slider({
      label: text.width, min: 144, max: 280, step: 8, value: DEFAULTS.width,
      onInput: value => { values.width = value; apply(); },
    });
    const height = host.controls.slider({
      label: text.height, min: 80, max: 192, step: 8, value: DEFAULTS.height,
      onInput: value => { values.height = value; apply(); },
    });
    const health = host.controls.slider({
      label: text.health, min: 0, max: 100, step: 5, value: DEFAULTS.health, unit: "%",
      onInput: value => { values.health = value; apply(); },
    });
    host.controls.hint(text.hint);
    host.showScene(documentFor(values), "sliced");
    runtime.start();
    return {
      reset() {
        values = { ...DEFAULTS };
        width.set(DEFAULTS.width); height.set(DEFAULTS.height); health.set(DEFAULTS.health); apply();
      },
      destroy: owner.destroy,
    };
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
