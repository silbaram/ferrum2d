import { setUiAttribute } from "./placementLocale";
import type {
  ScenePlacementViewer,
  ScenePlacementViewerState,
} from "@ferrum2d/ferrum-web/authoring";
import { hasLockedSelection } from "./placementSelection";

/** The primary authored pivot is shared by numeric, keyboard and pointer edits. */
export function transformPlacementSelection(
  viewer: ScenePlacementViewer,
  origin: ScenePlacementViewerState,
  change: { rotation?: number; scale?: number },
): ScenePlacementViewerState {
  const primary = origin.selected;
  if (!primary || hasLockedSelection(origin)) return viewer.state();
  const angle = change.rotation ?? 0,
    ratio = change.scale ?? 1;
  if (!Number.isFinite(angle) || !Number.isFinite(ratio) || ratio <= 0)
    throw new Error("Rotation must be finite and scale must be positive.");
  const ids = new Set(origin.selectedInstanceIds);
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  return viewer.updateInstanceTransforms(
    origin.instances
      .filter((i) => ids.has(i.instanceId))
      .map((i) => {
        const dx = (i.transform.x - primary.transform.x) * ratio;
        const dy = (i.transform.y - primary.transform.y) * ratio;
        return {
          instanceId: i.instanceId,
          transform: {
            x: primary.transform.x + dx * cos - dy * sin,
            y: primary.transform.y + dx * sin + dy * cos,
            rotationRadians: i.transform.rotationRadians + angle,
            scale: i.transform.scale * ratio,
          },
        };
      }),
  );
}

const ROTATE_ICON =
  '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>';
const SCALE_CORNERS = ["nw", "ne", "se", "sw"] as const;
const SNAP_ANGLE = Math.PI / 12;

/**
 * Rotation and scale handles that ride on the selection box, as in common editors: a
 * rotate handle above the top edge turns the selection about the primary object, and the
 * corners scale it when they are not already resizing a shape. Both keep the arrow-key
 * steps of the focused handle.
 */
export function installPlacementTransformGizmo(options: {
  canvas: HTMLCanvasElement;
  stage: HTMLElement;
  /** The selection box; the handles turn with it. */
  selection: HTMLElement;
  viewer: ScenePlacementViewer;
  onChange(state: ScenePlacementViewerState): unknown;
  isAdding(): boolean;
  snapEnabled(): boolean;
  finishEdit(): void;
  selectionBounds(): DOMRect | undefined;
}) {
  const { viewer, canvas, selection } = options;
  const rotate = handle("rotate", "placement-rotate-handle", "Rotate selection", "Drag to rotate · Shift: 15° snap");
  rotate.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ROTATE_ICON}</svg>`;
  const corners = SCALE_CORNERS.map((corner) => {
    const button = handle("scale", "placement-scale-handle", "Scale selection", "Drag corner to scale · Shift: 10% snap");
    button.dataset.placementScaleHandle = corner;
    return button;
  });
  // One corner carries the keyboard steps, as the single scale control did.
  const scale = corners[2]!;
  scale.dataset.placementTransformGizmo = "scale";
  for (const corner of corners) if (corner !== scale) corner.tabIndex = -1;
  const readout = document.createElement("output");
  readout.className = "placement-transform-readout";
  readout.hidden = true;
  selection.append(rotate, ...corners);
  options.stage.append(readout);
  let drag:
    | {
        id: number;
        target: HTMLButtonElement;
        kind: "rotate" | "scale";
        origin: ScenePlacementViewerState;
        pivot: { x: number; y: number };
        start: { x: number; y: number };
        previousAngle: number;
        turned: number;
      }
    | undefined;
  function handle(kind: "rotate" | "scale", className: string, label: string, title: string) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    if (kind === "rotate") button.dataset.placementTransformGizmo = kind;
    setUiAttribute(button, "aria-label", label);
    setUiAttribute(button, "title", title);
    button.addEventListener("pointerdown", (event) => {
      const state = viewer.state();
      if (
        event.button !== 0 ||
        !state.selected ||
        hasLockedSelection(state) ||
        options.isAdding() ||
        selection.dataset.transformable !== "true"
      )
        return;
      const pivot = pivotClient(state);
      const start = { x: event.clientX, y: event.clientY };
      drag = {
        id: event.pointerId,
        target: button,
        kind,
        origin: state,
        pivot,
        start,
        previousAngle: Math.atan2(start.y - pivot.y, start.x - pivot.x),
        turned: 0,
      };
      selection.dataset.transforming = kind;
      document.documentElement.dataset.placementTransforming = kind;
      button.setPointerCapture(event.pointerId);
      event.preventDefault();
      event.stopPropagation();
    });
    button.addEventListener("pointermove", (event) => {
      if (drag?.id !== event.pointerId) return;
      if (!(event.buttons & 1)) return end(true);
      apply(event);
    });
    button.addEventListener("pointerup", (event) => {
      if (drag?.id !== event.pointerId) return;
      apply(event);
      end(false);
    });
    button.addEventListener("pointercancel", () => end(true));
    button.addEventListener("lostpointercapture", () => end(true));
    button.addEventListener("keydown", (event) => {
      if (
        !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
          event.code,
        ) ||
        drag || selection.dataset.transformable !== "true" || hasLockedSelection(viewer.state())
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      options.finishEdit();
      const direction =
        event.code === "ArrowLeft" || event.code === "ArrowDown" ? -1 : 1;
      options.onChange(
        transformPlacementSelection(
          viewer,
          viewer.state(),
          kind === "rotate"
            ? {
                rotation:
                  (direction * (event.shiftKey ? 1 : 15) * Math.PI) / 180,
              }
            : { scale: 1 + direction * (event.shiftKey ? 0.01 : 0.1) },
        ),
      );
    });
    return button;
  }
  /** The primary object's authored position on screen: the pivot of every transform. */
  function pivotClient(state: ScenePlacementViewerState) {
    const rect = canvas.getBoundingClientRect(),
      { viewport } = state,
      transform = state.selected!.transform;
    return {
      x: rect.left + (transform.x - viewport.worldMinX) * viewport.zoom,
      y: rect.top + (transform.y - viewport.worldMinY) * viewport.zoom,
    };
  }
  function apply(event: PointerEvent) {
    if (!drag) return;
    const snap = event.shiftKey || options.snapEnabled();
    const { pivot, start } = drag;
    let change: { rotation: number } | { scale: number };
    if (drag.kind === "rotate") {
      // Unwrap the pointer angle so a drag past half a turn keeps turning the same way.
      const angle = Math.atan2(event.clientY - pivot.y, event.clientX - pivot.x);
      let step = angle - drag.previousAngle;
      if (step > Math.PI) step -= 2 * Math.PI;
      else if (step < -Math.PI) step += 2 * Math.PI;
      drag.previousAngle = angle;
      drag.turned += step;
      const rotation = snap ? Math.round(drag.turned / SNAP_ANGLE) * SNAP_ANGLE : drag.turned;
      change = { rotation };
      const degrees = (drag.origin.selected!.transform.rotationRadians + rotation) * 180 / Math.PI;
      showReadout(event, `${Number(degrees.toFixed(1))}°`);
    } else {
      const from = Math.hypot(start.x - pivot.x, start.y - pivot.y);
      const to = Math.hypot(event.clientX - pivot.x, event.clientY - pivot.y);
      let ratio = from < 1 ? 1 : Math.max(0.01, Math.min(100, to / from));
      if (snap) ratio = Math.max(0.1, Math.round(ratio * 10) / 10);
      change = { scale: ratio };
      const percent = drag.origin.selected!.transform.scale * ratio * 100;
      showReadout(event, `${Number(percent.toFixed(1))}%`);
    }
    options.onChange(transformPlacementSelection(viewer, drag.origin, change));
  }
  function showReadout(event: PointerEvent, text: string) {
    const stage = options.stage.getBoundingClientRect();
    readout.textContent = text;
    readout.hidden = false;
    readout.style.left = `${event.clientX - stage.left + 16}px`;
    readout.style.top = `${event.clientY - stage.top + 16}px`;
  }
  function end(cancel: boolean) {
    const previous = drag;
    if (!previous) return;
    drag = undefined;
    delete selection.dataset.transforming;
    delete document.documentElement.dataset.placementTransforming;
    readout.hidden = true;
    if (previous.target.hasPointerCapture(previous.id))
      previous.target.releasePointerCapture(previous.id);
    if (cancel) {
      options.onChange(viewer.cancelEdit());
      options.finishEdit();
    }
    sync(viewer.state());
  }
  window.addEventListener("blur", () => end(true));
  options.stage.addEventListener("placement-navigation-change", () => sync(viewer.state()));
  function sync(state: ScenePlacementViewerState) {
    const panning = ["pan", "panning"].includes(options.stage.dataset.navigationTool ?? "");
    const canvasRect = canvas.getBoundingClientRect(), bounds = options.selectionBounds();
    // An object panned out of view leaves no handles at the canvas edge.
    const offscreen = !!bounds && (
      bounds.right <= canvasRect.left || bounds.left >= canvasRect.right ||
      bounds.bottom <= canvasRect.top || bounds.top >= canvasRect.bottom);
    const transformable =
      !!state.selected &&
      !hasLockedSelection(state) &&
      !options.isAdding() &&
      !panning &&
      (!!drag || (!!bounds && !offscreen));
    selection.dataset.transformable = String(transformable);
    if (transformable && !drag) placeRotateHandle(canvasRect);
  }
  // The rotate handle sits above the box unless the canvas edge would clip it;
  // then it moves below, or inside for an object larger than the view.
  function placeRotateHandle(canvasRect: DOMRect) {
    let best = "above", bestArea = -1;
    for (const place of ["above", "below", "inside"]) {
      selection.dataset.rotateHandle = place;
      const r = rotate.getBoundingClientRect();
      const visible =
        Math.max(0, Math.min(r.right, canvasRect.right) - Math.max(r.left, canvasRect.left)) *
        Math.max(0, Math.min(r.bottom, canvasRect.bottom) - Math.max(r.top, canvasRect.top));
      if (visible >= r.width * r.height - 0.5) return;
      if (visible > bestArea) [best, bestArea] = [place, visible];
    }
    selection.dataset.rotateHandle = best;
  }
  return {
    cancel: () => end(true),
    sync,
  };
}
