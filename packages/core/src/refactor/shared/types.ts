// path: packages/core/src/refactor/shared/types.ts

import type { File } from "@babel/types";

export interface RefactorResult {
    ast: File;
    changed: boolean;
}