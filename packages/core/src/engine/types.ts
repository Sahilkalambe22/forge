// path: packages\core\src\engine\types.ts

import type { FileEdit } from "../editor/types.js";
import type { Operation } from "../operations/index.js";
import type { WorkspaceResult } from "../workspace/index.js";

export interface EngineResult {
    success: boolean;

    operations: Operation[];

    edits: FileEdit[];

    diagnostics: string[];

    workspace: WorkspaceResult;
}