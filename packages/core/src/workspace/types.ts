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

export interface WorkspaceRecoveryFailure {
    operation:
        | "restore-file"
        | "remove-created-file"
        | "remove-directory";
    path: string;
    error: unknown;
}

export class WorkspaceApplyError extends Error {
    constructor(
        message: string,
        public readonly applyError: unknown,
        public readonly recoveryFailures:
            readonly WorkspaceRecoveryFailure[],
    ) {
        super(message);
        this.name = "WorkspaceApplyError";
    }

    get potentiallyUnrecoveredPaths(): string[] {
        return [
            ...new Set(
                this.recoveryFailures.map(
                    (failure) => failure.path,
                ),
            ),
        ];
    }
}