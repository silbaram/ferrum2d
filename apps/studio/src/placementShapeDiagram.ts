/** A small, read-only drawing of a visual or collider shape with its sizes. */
export type PlacementShapeDiagramSpec =
  | { kind: "box"; width: number; height: number; rotationRadians?: number }
  | { kind: "circle"; radius: number }
  | { kind: "point" }
  | {
      kind: "capsule";
      radius: number;
      start: { x: number; y: number };
      end: { x: number; y: number };
    }
  | {
      kind: "polygon";
      vertices: readonly { x: number; y: number }[];
      rotationRadians?: number;
    };

const SVG = "http://www.w3.org/2000/svg";
// The drawing area leaves room for the width label below and the height label at the right.
const VIEW = { width: 168, height: 80 };
const AREA = { left: 8, top: 6, right: 132, bottom: 58 };

export function createPlacementShapeDiagram(): {
  element: SVGSVGElement;
  /** Draws the shape, or hides the drawing when the sizes are incomplete. Returns whether it drew. */
  update(spec: PlacementShapeDiagramSpec | undefined): boolean;
} {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", `0 0 ${VIEW.width} ${VIEW.height}`);
  svg.setAttribute("role", "img");
  svg.classList.add("placement-shape-diagram");
  return {
    element: svg,
    update(spec) {
      const drawable = spec !== undefined && isDrawable(spec);
      svg.toggleAttribute("hidden", !drawable);
      svg.replaceChildren();
      if (drawable) svg.append(...drawShape(spec));
      return drawable;
    },
  };
}

function isDrawable(spec: PlacementShapeDiagramSpec): boolean {
  const finite = (...values: number[]) => values.every(Number.isFinite);
  switch (spec.kind) {
    case "box":
      return finite(spec.width, spec.height, spec.rotationRadians ?? 0) && spec.width > 0 && spec.height > 0;
    case "circle":
      return finite(spec.radius) && spec.radius > 0;
    case "capsule":
      return finite(spec.radius, spec.start.x, spec.start.y, spec.end.x, spec.end.y) && spec.radius > 0;
    case "polygon":
      return spec.vertices.length >= 3 && spec.vertices.every((v) => finite(v.x, v.y)) && finite(spec.rotationRadians ?? 0);
    case "point":
      return true;
  }
}

function drawShape(spec: PlacementShapeDiagramSpec): SVGElement[] {
  const center = { x: (AREA.left + AREA.right) / 2, y: (AREA.top + AREA.bottom) / 2 };
  if (spec.kind === "point") {
    return [
      element("path", { d: `M${center.x - 10} ${center.y}h20M${center.x} ${center.y - 10}v20`, class: "placement-shape-diagram-dimension" }),
      element("circle", { cx: center.x, cy: center.y, r: 3, class: "placement-shape-diagram-shape" }),
    ];
  }
  if (spec.kind === "circle") {
    const r = Math.min(AREA.right - AREA.left, AREA.bottom - AREA.top) / 2;
    return [
      element("circle", { cx: center.x, cy: center.y, r, class: "placement-shape-diagram-shape" }),
      element("path", { d: `M${center.x} ${center.y}h${r}`, class: "placement-shape-diagram-dimension" }),
      label(center.x + r + 4, center.y + 3, `r ${size(spec.radius)}`, "start"),
    ];
  }
  if (spec.kind === "capsule") {
    const { start, end, radius } = spec;
    const points = [
      { x: start.x - radius, y: start.y - radius },
      { x: start.x + radius, y: start.y + radius },
      { x: end.x - radius, y: end.y - radius },
      { x: end.x + radius, y: end.y + radius },
    ];
    const fit = fitTo(points);
    const s = fit.map(start), e = fit.map(end), r = radius * fit.scale;
    const dx = e.x - s.x, dy = e.y - s.y, length = Math.hypot(dx, dy);
    const shape = length < 1e-6
      ? element("circle", { cx: s.x, cy: s.y, r, class: "placement-shape-diagram-shape" })
      : (() => {
          const nx = (-dy / length) * r, ny = (dx / length) * r;
          return element("path", {
            d: `M${s.x + nx} ${s.y + ny}L${e.x + nx} ${e.y + ny}A${r} ${r} 0 0 0 ${e.x - nx} ${e.y - ny}L${s.x - nx} ${s.y - ny}A${r} ${r} 0 0 0 ${s.x + nx} ${s.y + ny}Z`,
            class: "placement-shape-diagram-shape",
          });
        })();
    return [
      shape,
      element("path", { d: `M${s.x} ${s.y}L${e.x} ${e.y}`, class: "placement-shape-diagram-dimension" }),
      label(center.x, AREA.bottom + 14, `r ${size(radius)}`, "middle"),
    ];
  }
  const rotation = spec.rotationRadians ?? 0;
  const local = spec.kind === "box"
    ? [
        { x: -spec.width / 2, y: -spec.height / 2 },
        { x: spec.width / 2, y: -spec.height / 2 },
        { x: spec.width / 2, y: spec.height / 2 },
        { x: -spec.width / 2, y: spec.height / 2 },
      ]
    : spec.vertices;
  const cos = Math.cos(rotation), sin = Math.sin(rotation);
  const turned = local.map((v) => ({ x: v.x * cos - v.y * sin, y: v.x * sin + v.y * cos }));
  const fit = fitTo(turned);
  const drawn = turned.map(fit.map);
  const parts: SVGElement[] = [
    element("path", { d: `M${drawn.map((p) => `${p.x} ${p.y}`).join("L")}Z`, class: "placement-shape-diagram-shape" }),
  ];
  if (spec.kind === "box" && Math.abs(rotation) < 1e-9) {
    // Dimension lines read like a drafting sketch: width below, height at the right.
    const left = drawn[0].x, right = drawn[1].x, top = drawn[0].y, bottom = drawn[2].y;
    const below = bottom + 6, beside = right + 6;
    parts.push(
      element("path", { d: `M${left} ${below - 3}v6M${left} ${below}H${right}M${right} ${below - 3}v6`, class: "placement-shape-diagram-dimension" }),
      label((left + right) / 2, below + 11, size(spec.width), "middle"),
      element("path", { d: `M${beside - 3} ${top}h6M${beside} ${top}V${bottom}M${beside - 3} ${bottom}h6`, class: "placement-shape-diagram-dimension" }),
      label(beside + 5, (top + bottom) / 2 + 3, size(spec.height), "start"),
    );
  } else if (Math.abs(rotation) >= 1e-9) {
    parts.push(label(center.x, AREA.bottom + 14, `${size((rotation * 180) / Math.PI)}°`, "middle"));
  }
  return parts;
}

/** Scales points uniformly into the drawing area, centered. */
function fitTo(points: readonly { x: number; y: number }[]) {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const width = Math.max(maxX - minX, 1e-6), height = Math.max(maxY - minY, 1e-6);
  const scale = Math.min((AREA.right - AREA.left) / width, (AREA.bottom - AREA.top) / height);
  const offsetX = (AREA.left + AREA.right) / 2 - ((minX + maxX) / 2) * scale;
  const offsetY = (AREA.top + AREA.bottom) / 2 - ((minY + maxY) / 2) * scale;
  return {
    scale,
    map: (p: { x: number; y: number }) => ({ x: round(p.x * scale + offsetX), y: round(p.y * scale + offsetY) }),
  };
}

function label(x: number, y: number, text: string, anchor: "start" | "middle"): SVGElement {
  const node = element("text", { x: round(x), y: round(y), "text-anchor": anchor, class: "placement-shape-diagram-label" });
  node.textContent = text;
  return node;
}

function element(name: string, attributes: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

function size(value: number): string {
  return String(Number(value.toFixed(1)));
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
