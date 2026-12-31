// path: packages\core\src\ai\orchestration\types.ts

import type { AIPlan } from "../planning/aiPlan.js";
import type { AIPlanApproval } from "../approval/types.js";
import type { AIOrchestrationSession } from "./sessionTypes.js";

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

export type AISessionResult =
    | {
        status: "created";
        session: AIOrchestrationSession;
    }
    | {
        status: "not_found";
        sessionId: string;
    }
    | {
        status: "invalid_state";
        sessionId: string;
        message: string;
    };
