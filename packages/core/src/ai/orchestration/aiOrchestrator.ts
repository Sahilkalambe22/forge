// path: packages\core\src\ai\orchestration\aiOrchestrator.ts

import type { LLMProvider } from "../llm/index.js";
import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { Planner } from "../../planner/index.js";
import type { AIPlanApprovalManager } from "../approval/approvalManager.js";

import { runInspectionLoop } from "../planning/inspectionLoop.js";
import { buildAIPlan } from "../planning/aiPlanValidator.js";

import type { AIOrchestrationResult } from "./types.js";
import { AIPlan } from "../planning/aiPlan.js";

export interface AIOrchestratorDependencies {
    provider: LLMProvider;
    intelligence: RepositoryIntelligence;
    planner: Planner;
    approvalManager: AIPlanApprovalManager;
}

export class AIOrchestrator {
    constructor(
        private readonly dependencies: AIOrchestratorDependencies,
    ) { }

    async createPlan(
        request: string,
    ): Promise<AIOrchestrationResult> {
        if (!request.trim()) {
            throw new Error("Developer request must not be empty.");
        }

        const {
            provider,
            intelligence,
            planner,
            approvalManager,
        } = this.dependencies;

        let result;

        try {
            result = await runInspectionLoop(
                provider,
                intelligence,
                request,
            );
        } catch (error) {
            return {
                status: "failed",
                stage: "inspection",
                message: getErrorMessage(error),
            };
        }

        if (result.status === "inspection_limit") {
            return {
                status: "inspection_limit",
                inspections: result.inspections.length,
            };
        }

        if (result.response?.kind === "clarification") {
            return {
                status: "clarification",
                question: result.response.clarification.question,
                reason: result.response.clarification.reason,
            };
        }

        if (result.response?.kind !== "plan_proposal") {
            return {
                status: "failed",
                stage: "inspection",
                message: "Inspection completed without a valid plan proposal.",
            };
        }

        let plan: AIPlan;

        try {
            plan = buildAIPlan(
                JSON.stringify(result.response),
                intelligence,
                planner,
            );
        } catch (error) {
            return {
                status: "failed",
                stage: "validation",
                message: getErrorMessage(error),
            };
        }

        try {
            const approval = approvalManager.createPending(plan);

            return {
                status: "pending_approval",
                plan,
                approval,
            };
        } catch (error) {
            return {
                status: "failed",
                stage: "approval",
                message: getErrorMessage(error),
            };
        }
    }
}

function getErrorMessage(error: unknown): string {
    return error instanceof Error
        ? error.message
        : String(error);
}