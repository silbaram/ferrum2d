/** The scene tab's text: valid JSON with two-space indentation like `JSON.stringify(value, null, 2)`, except
 * that arrays of numbers stay compact. A number array beside a numeric `columns` field (a tile grid) prints one
 * row per line, so the map reads in its own shape; any other number array prints on one line. */
export function sceneText(document: unknown): string {
  return format(document, "");
}

function format(value: unknown, indent: string, columns?: number): string {
  const inner = indent + "  ";
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    if (value.every(item => typeof item === "number")) {
      const items = value.map(item => JSON.stringify(item));
      if (columns === undefined || !Number.isInteger(columns) || columns <= 0 || items.length <= columns) {
        return "[" + items.join(", ") + "]";
      }
      const rows: string[] = [];
      for (let start = 0; start < items.length; start += columns) rows.push(inner + items.slice(start, start + columns).join(", "));
      return "[\n" + rows.join(",\n") + "\n" + indent + "]";
    }
    // As in JSON.stringify, a missing array item is null.
    return "[\n" + value.map(item => inner + (item === undefined || typeof item === "function" ? "null" : format(item, inner))).join(",\n")
      + "\n" + indent + "]";
  }
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const entries = Object.entries(record).filter(([, item]) => item !== undefined && typeof item !== "function");
    if (entries.length === 0) return "{}";
    const grid = typeof record.columns === "number" ? record.columns : undefined;
    return "{\n" + entries.map(([key, item]) => inner + JSON.stringify(key) + ": " + format(item, inner, grid)).join(",\n")
      + "\n" + indent + "}";
  }
  return JSON.stringify(value) ?? "null";
}
