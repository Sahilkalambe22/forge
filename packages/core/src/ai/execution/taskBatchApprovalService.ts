// path: packages\core\src\ai\execution\taskBatchApprovalService.ts

import type { ForgeEngine } from "../../engine/engine.js";
import type { AIPlan } from "../planning/aiPlan.js";
import type { AITaskBatchPreview } from "./types.js";
import type { AIExecutionManager } from "./executionManager.js";

export class AITaskBatchApprovalService {
    constructor(
        private readonly engine: ForgeEngine,
        private readonly executionManager: AIExecutionManager,
    ) {}

    approve(
        plan: AIPlan,
        preview: AITaskBatchPreview,
    ): void {
        this.engine.approveAITaskBatch(plan, preview);
        this.executionManager.approveBatch(plan.id);
    }

    reject(
        plan: AIPlan,
        preview: AITaskBatchPreview,
        reason: string,
    ): void {
        this.engine.rejectAITaskBatch(
            plan,
            preview,
            reason,
        );

        this.executionManager.rejectBatch(
            plan.id,
            reason,
        );
    }
}