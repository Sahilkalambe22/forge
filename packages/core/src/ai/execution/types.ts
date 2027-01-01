// path: packages\core\src\ai\execution\types.ts

import type { FileEdit } from "../../editor/types.js";
import type { Operation } from "../../operations/index.js";

export type AITaskExecutionStatus =
    | "pending"
    | "previewing"
    | "awaiting_batch_approval"
    | "approved"
    | "executing"
    | "completed"
    | "failed"
    | "blocked"
    | "rejected";

export type AIPlanExecutionStatus =
    | "preparing"
    | "awaiting_approval"
    | "approved"
    | "executing"
    | "completed"
    | "failed"
    | "rejected";

export interface AITaskPreview {
    readonly taskId: string;
    readonly success: boolean;
    readonly operations: readonly Operation[];
    readonly edits: readonly FileEdit[];
    readonly diagnostics: readonly string[];
    readonly diffFingerprint: string;
}

export interface AITaskExecution {
    readonly taskId: string;
    readonly status: AITaskExecutionStatus;
    readonly preview?: AITaskPreview;
    readonly diagnostics: readonly string[];
}

export interface AIPlanExecution {
    readonly planId: string;
    readonly planVersion: number;
    readonly planFingerprint: string;
    readonly status: AIPlanExecutionStatus;
    readonly tasks: readonly AITaskExecution[];
    readonly createdAt: number;
    readonly updatedAt: number;
}

export interface AITaskBatchPreview {
    readonly planId: string;
    readonly planVersion: number;
    readonly planFingerprint: string;
    readonly repositoryRevision: number;
    readonly success: boolean;
    readonly tasks: readonly AITaskExecution[];
    readonly edits: readonly FileEdit[];
    readonly diffFingerprint: string;
    readonly diagnostics: readonly string[];
}