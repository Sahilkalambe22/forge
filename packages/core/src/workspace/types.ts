// path: packages\core\src\workspace\types.ts

import type { FileEdit } from "../editor/types.js";

export interface WorkspaceResult {
    applied: number;
}

export interface Workspace {
    apply(
        edits: readonly FileEdit[],
    ): Promise<WorkspaceResult>;
}