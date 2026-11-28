import { createPlacementControlMenu } from "./placementControlMenu";
import { setUiAttribute, setUiText } from "./placementLocale";
import type { createPlacementViewportToolbar } from "./placementViewportToolbar";
import { PLACEMENT_EXAMPLES, type PlacementExampleId } from "./placementStartupScene";

/** Arrange existing controls; their owners retain document, camera and playback state. */
export function installPlacementWorkspaceChrome(root: HTMLElement, viewport: ReturnType<typeof createPlacementViewportToolbar>,
  openExample?: (name: PlacementExampleId) => void,
  showScenes?: () => void,
  showUpdates?: () => void) {
  const header = root.querySelector<HTMLElement>(".demo-toolbar"),
    title = header?.querySelector<HTMLElement>("h1"),
    actions = header?.querySelector<HTMLElement>(".demo-actions"),
    fileStrip = root.querySelector<HTMLElement>(".placement-file-strip"),
    strip = root.querySelector<HTMLElement>(".placement-workspace-strip"),
    modes = root.querySelector<HTMLElement>(".placement-workspace-modes"),
    layout = root.querySelector<HTMLElement>(".placement-layout-controls"),
    open = root.querySelector<HTMLButtonElement>('[data-placement-action="open-json-document"]');
  if (!header || !title || !actions || !strip || !modes || !layout) return;
  const brand = document.createElement("div");
  brand.className = "placement-app-menu";
  const file = createPlacementControlMenu("file", "File", "file");
  if (fileStrip) file.panel.append(fileStrip);
  if (open) file.panel.append(open);
  if (showScenes) {
    const scenes = document.createElement("button"); scenes.type = "button";
    scenes.dataset.placementAction = "scene-explorer";
    setUiText(scenes, "Project scenes");
    scenes.addEventListener("click", () => { file.close(true); showScenes(); });
    file.panel.append(scenes);
  }
  if (openExample) {
    const examples = createPlacementControlMenu("examples", "Examples", "file");
    examples.element.classList.add("placement-file-examples");
    for (const { id: name, label } of PLACEMENT_EXAMPLES) {
      const button = document.createElement("button"); button.type = "button";
      button.dataset.placementExample = name;
      setUiAttribute(button, "aria-label", label);
      const text = document.createElement("span");
      button.append(text); setUiText(text, label);
      button.addEventListener("click", () => { examples.close(); file.close(true); openExample(name); });
      examples.panel.append(button);
    }
    file.panel.append(examples.element);
  }
  const bar = document.createElement("nav");
  bar.className = "placement-menu-bar";
  setUiAttribute(bar, "aria-label", "Application menu");
  bar.append(file.element);
  brand.append(title, bar);
  header.replaceChildren(brand, modes, actions);
  root.dataset.compactChrome = "true";
  strip.insertBefore(viewport.element, layout);
  const readout = viewport.element.querySelector<HTMLElement>(".placement-tool-readout");
  // Between the document status and the review/export group, which keeps the right edge.
  const statusBar = root.querySelector<HTMLElement>(".placement-status-bar");
  if (readout && statusBar)
    statusBar.insertBefore(readout, statusBar.querySelector(":scope > [data-placement-review-summary]")).after(viewport.keyHints);
  const language = actions.querySelector<HTMLElement>(".placement-language"),
    history = actions.querySelector<HTMLElement>(".placement-session-controls"),
    playback = actions.querySelector<HTMLElement>(".placement-mode-controls");
  for (const control of [history, language, playback]) if (control) actions.append(control);
  setUiAttribute(actions, "aria-label", "History, language and playback");

  // Compact screens retain direct panel tabs. Desktop layout settings live in View.
  const viewOptions = viewport.element.querySelector<HTMLElement>(".placement-view-options"),
    viewHome = viewOptions?.parentElement, viewNext = viewOptions?.nextElementSibling ?? null,
    help = viewport.element.querySelector<HTMLDetailsElement>('[data-placement-menu="help"]'),
    helpHome = help?.parentElement, helpNext = help?.nextElementSibling ?? null;
  if (showUpdates && help) {
    const updates = document.createElement("button"); updates.type = "button"; updates.dataset.placementAction = "updates";
    setUiText(updates, "Versions and updates");
    updates.addEventListener("click", () => { help.open = false; showUpdates(); });
    help.querySelector(":scope > .placement-control-panel")?.append(updates);
  }
  function syncLayoutHome() {
    const compact = root.dataset.compact === "true";
    const home = compact ? strip! : viewport.layoutSettings;
    if (layout!.parentElement !== home) home.append(layout!);
    // Desktop gets the menu bar; compact keeps the existing single View entry.
    if (compact) {
      if (viewOptions && viewOptions.parentElement !== viewHome) viewHome?.insertBefore(viewOptions, viewNext);
      if (help && help.parentElement !== helpHome) helpHome?.insertBefore(help, helpNext);
    } else {
      if (viewOptions && viewOptions.parentElement !== bar) bar.insertBefore(viewOptions, file.element.nextElementSibling?.nextElementSibling ?? null);
      if (help && help.parentElement !== bar) bar.append(help);
    }
  }
  syncLayoutHome();
  const observer = new MutationObserver(syncLayoutHome);
  observer.observe(root, { attributes: true, attributeFilter: ["data-compact"] });
  window.addEventListener("pagehide", event => { if (!event.persisted) observer.disconnect(); });
}
