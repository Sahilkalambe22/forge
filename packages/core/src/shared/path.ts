// packages/core/src/shared/path.ts

import path from "node:path";

export function normalizePath(
  filePath: string,
): string {
  return path.normalize(filePath).replace(/\\/g, "/");
}