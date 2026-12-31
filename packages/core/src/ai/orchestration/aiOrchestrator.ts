// path: packages\core\src\ai\orchestration\aiOrchestrator.ts

import type { LLMProvider } from "../llm/index.js";
import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { Planner } from "../../planner/index.js";
import type { AIPlanApprovalManager } from "../approval/approvalManager.js";

import { runInspectionLoop } from "../planning/inspectionLoop.js";
import { buildAIPlan } from "../planning/aiPlanValidator.js";

import type { AIOrchestrationResult } from "./types.js";
import { AIPlan } from "../planning/aiPlan.js";

import type { LLMMessage } from "../llm/index.js";
import type { AISessionManager } from "./sessionManager.js";
import type { AIOrchestrationSession } from "./sessionTypes.js";

export interface AIOrchestratorDependencies {
    provider: LLMProvider;
    intelligence: RepositoryIntelligence;
    planner: Planner;
    approvalManager: AIPlanApprovalManager;
    sessionManager?: AISessionManager;
}

export class AIOrchestrator {
    constructor(
        private readonly dependencies: AIOrchestratorDependencies,
    ) { }

    async createPlan(
        request: string,
        history: readonly LLMMessage[] = [],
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
                history,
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

    async createSession(
        request: string,
    ): Promise<AIOrchestrationSession> {
        const sessionManager = this.dependencies.sessionManager;

        if (!sessionManager) {
            throw new Error("Session manager is not configured.");
        }

        return sessionManager.create(request);
    }

    async startSession(
        sessionId: string,
    ): Promise<AIOrchestrationResult> {
        const session = this.getSession(sessionId);

        if (session.status !== "active") {
            return {
                status: "failed",
                stage: "inspection",
                message: `Cannot start session in "${session.status}" state.`,
            };
        }

        return this.processSessionMessage(
            session,
            session.originalRequest,
        );
    }

    async continueSession(
        sessionId: string,
        message: string,
    ): Promise<AIOrchestrationResult> {
        if (!message.trim()) {
            throw new Error("Developer message must not be empty.");
        }

        const session = this.getSession(sessionId);

        if (
            session.status !== "awaiting_clarification" &&
            session.status !== "awaiting_input"
        ) {
            return {
                status: "failed",
                stage: "inspection",
                message: `Cannot continue session in "${session.status}" state.`,
            };
        }

        return this.processSessionMessage(
            session,
            message.trim(),
        );
    }

    private getSession(sessionId: string): AIOrchestrationSession {
        const manager = this.dependencies.sessionManager;

        if (!manager) {
            throw new Error("Session manager is not configured.");
        }

        const session = manager.get(sessionId);

        if (!session) {
            throw new Error(`Session "${sessionId}" was not found.`);
        }

        return session;
    }

    private async processSessionMessage(
        session: AIOrchestrationSession,
        message: string,
    ): Promise<AIOrchestrationResult> {
        const result = await this.createPlan(
            message,
            session.messages,
        );

        const assistantMessage: LLMMessage = {
            role: "assistant",
            content: JSON.stringify(result),
        };

        const messages: LLMMessage[] = [
            ...session.messages,
            {
                role: "user",
                content: message,
            },
            assistantMessage,
        ];

        const status =
            result.status === "clarification"
                ? "awaiting_clarification"
                : result.status === "inspection_limit"
                    ? "awaiting_input"
                    : result.status === "pending_approval"
                        ? "awaiting_approval"
                        : result.status === "failed"
                            ? "failed"
                            : "active";

        this.dependencies.sessionManager!.update(
            session.id,
            {
                messages,
                status,
                plan: result.status === "pending_approval"
                    ? result.plan
                    : null,
            },
        );

        return result;
    }
}

function getErrorMessage(error: unknown): string {
    return error instanceof Error
        ? error.message
        : String(error);
}