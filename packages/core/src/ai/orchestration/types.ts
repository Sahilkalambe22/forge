// path: packages\core\src\ai\orchestration\types.ts

import type { AIPlan } from "../planning/aiPlan.js";
import type { AIPlanApproval } from "../approval/types.js";

export type AIOrchestrationResult =
    | {
        status: "clarification";
        question: string;
        reason: string;
    }
    | {
        status: "inspection_limit";
        inspections: number;
    }
    | {
        status: "pending_approval";
        plan: AIPlan;
        approval: AIPlanApproval;
    }
    | {
        status: "failed";
        stage: "inspection" | "validation" | "approval";
        message: string;
    };