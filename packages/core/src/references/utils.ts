// path: packages/core/src/references/utils.ts

import type { SourceLocation } from "@babel/types";

export function referenceId(
  relativePath: string,
  name: string,
  location: SourceLocation | null,
): string {
  if (!location?.start) {
    return `${relativePath}::${name}`;
  }

  return `${relativePath}::${name}@${location.start.line}:${location.start.column}`;
}