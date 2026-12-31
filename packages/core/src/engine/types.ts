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

export interface AIPlanPreview {
    readonly planId: string;
    readonly planVersion: number;
    readonly planFingerprint: string;
    readonly diffFingerprint: string;
    readonly repositoryRevision: number;

    readonly success: boolean;
    readonly operations: readonly Operation[];
    readonly edits: readonly FileEdit[];
    readonly diagnostics: readonly string[];
}