// packages/core/src/symbols/utils.ts

import type { SourceLocation } from "@babel/types";

export function symbolId(
    relativePath: string,
    name: string,
    location: SourceLocation,
): string {
    return `${relativePath}::${name}@${location.start.line}:${location.start.column}`;
}
