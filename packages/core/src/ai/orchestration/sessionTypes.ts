// path: packages\core\src\ai\orchestration\sessionTypes.ts

import type { AIPlan } from "../planning/aiPlan.js";
import type { LLMMessage } from "../llm/types.js";

export type AIOrchestrationSessionStatus =
    | "active"
    | "awaiting_clarification"
    | "awaiting_input"
    | "awaiting_approval"
    | "completed"
    | "failed";

export interface AIOrchestrationSession {
    readonly id: string;

    readonly originalRequest: string;

    readonly messages: readonly LLMMessage[];

    readonly status: AIOrchestrationSessionStatus;

    readonly plan: AIPlan | null;

    readonly createdAt: number;

    readonly updatedAt: number;
}
