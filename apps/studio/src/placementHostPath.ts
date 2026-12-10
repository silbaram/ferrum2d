/**
 * Windows hosts canonicalize to verbatim paths (`\\?\C:\…`, `\\?\UNC\server\…`). Show the
 * familiar form in labels and messages; calls back to the host keep the path they were given.
 */
export function placementDisplayPath(text: string): string {
  return text.replace(/\\\\\?\\UNC\\/g, "\\\\").replace(/\\\\\?\\(?=[A-Za-z]:\\)/g, "");
}
