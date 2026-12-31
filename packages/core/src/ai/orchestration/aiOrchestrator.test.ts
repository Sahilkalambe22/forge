// path: packages\core\src\ai\orchestration\aiOrchestrator.test.ts

import { describe, it, expect, vi, beforeEach } from "vitest";

import { AIOrchestrator } from "./aiOrchestrator.js";
import type { AIOrchestratorDependencies } from "./aiOrchestrator.js";

import { runInspectionLoop } from "../planning/inspectionLoop.js";
import { buildAIPlan } from "../planning/aiPlanValidator.js";

import type { AIPlan } from "../planning/aiPlan.js";
import { AISessionManager } from "./sessionManager.js";

vi.mock("../planning/inspectionLoop.js", () => ({
    runInspectionLoop: vi.fn(),
}));

vi.mock("../planning/aiPlanValidator.js", () => ({
    buildAIPlan: vi.fn(),
}));

describe("AIOrchestrator", () => {
    let dependencies: AIOrchestratorDependencies;
    let orchestrator: AIOrchestrator;

    const plan: AIPlan = {
        id: "plan-1",
        version: 1,
        summary: "Rename App component",
        tasks: [],
    };

    const approval = {
        status: "pending" as const,
        planId: "plan-1",
        planVersion: 1,
        planFingerprint: "fingerprint-1",
    };

        beforeEach(() => {
            vi.clearAllMocks();

            dependencies = {
                provider: {
                    generate: vi.fn(),
                },
                intelligence: {} as AIOrchestratorDependencies["intelligence"],
                planner: {} as AIOrchestratorDependencies["planner"],
                approvalManager: {
                    createPending: vi.fn().mockReturnValue(approval),
                } as unknown as AIOrchestratorDependencies["approvalManager"],
                sessionManager: new AISessionManager(),
            };

            orchestrator = new AIOrchestrator(dependencies);
        });

    it("creates a pending approval for a valid plan proposal", async () => {
        vi.mocked(runInspectionLoop).mockResolvedValue({
            status: "completed",
            response: {
                kind: "plan_proposal",
                inspection: null,
                proposal: {
                    summary: "Rename App component",
                    tasks: [],
                },
                clarification: null,
            },
            inspections: [[]],
        });

        vi.mocked(buildAIPlan).mockReturnValue(plan);

        const result = await orchestrator.createPlan(
            "Rename App to AppTest",
        );

        expect(buildAIPlan).toHaveBeenCalledOnce();
        expect(dependencies.approvalManager.createPending)
            .toHaveBeenCalledExactlyOnceWith(plan);

        expect(result).toEqual({
            status: "pending_approval",
            plan,
            approval,
        });
    });

    it("returns clarification without creating approval", async () => {
        vi.mocked(runInspectionLoop).mockResolvedValue({
            status: "completed",
            response: {
                kind: "clarification",
                inspection: null,
                proposal: null,
                clarification: {
                    question: "Which component should be renamed?",
                    reason: "Multiple matching components exist.",
                },
            },
            inspections: [],
        });

        const result = await orchestrator.createPlan(
            "Rename the component",
        );

        expect(result).toEqual({
            status: "clarification",
            question: "Which component should be renamed?",
            reason: "Multiple matching components exist.",
        });

        expect(buildAIPlan).not.toHaveBeenCalled();
        expect(dependencies.approvalManager.createPending)
            .not.toHaveBeenCalled();
    });

    it("returns inspection limit without creating approval", async () => {
        vi.mocked(runInspectionLoop).mockResolvedValue({
            status: "inspection_limit",
            response: null,
            inspections: [[], [], [], [], []],
        });

        const result = await orchestrator.createPlan(
            "Create a new feature",
        );

        expect(result).toEqual({
            status: "inspection_limit",
            inspections: 5,
        });

        expect(buildAIPlan).not.toHaveBeenCalled();
        expect(dependencies.approvalManager.createPending)
            .not.toHaveBeenCalled();
    });

    it("rejects an empty developer request", async () => {
        await expect(
            orchestrator.createPlan("   "),
        ).rejects.toThrow(
            "Developer request must not be empty.",
        );

        expect(runInspectionLoop).not.toHaveBeenCalled();
        expect(dependencies.approvalManager.createPending)
            .not.toHaveBeenCalled();
    });

    it("does not create approval when plan validation fails", async () => {
        vi.mocked(runInspectionLoop).mockResolvedValue({
            status: "completed",
            response: {
                kind: "plan_proposal",
                inspection: null,
                proposal: {
                    summary: "Rename App component",
                    tasks: [],
                },
                clarification: null,
            },
            inspections: [[]],
        });

        vi.mocked(buildAIPlan).mockImplementation(() => {
            throw new Error("Invalid plan target.");
        });

        const result = await orchestrator.createPlan("Rename App");

        expect(result).toEqual({
            status: "failed",
            stage: "validation",
            message: "Invalid plan target.",
        });

        expect(dependencies.approvalManager.createPending)
            .not.toHaveBeenCalled();
    });

    it("returns inspection failure without creating approval", async () => {
        vi.mocked(runInspectionLoop).mockRejectedValue(
            new Error("LLM provider unavailable"),
        );

        const result = await orchestrator.createPlan("Rename App");

        expect(result).toEqual({
            status: "failed",
            stage: "inspection",
            message: "LLM provider unavailable",
        });

        expect(buildAIPlan).not.toHaveBeenCalled();
        expect(dependencies.approvalManager.createPending)
            .not.toHaveBeenCalled();
    });

    it("returns validation failure without creating approval", async () => {
        vi.mocked(runInspectionLoop).mockResolvedValue({
            status: "completed",
            response: {
                kind: "plan_proposal",
                inspection: null,
                proposal: {
                    summary: "Rename App",
                    tasks: [],
                },
                clarification: null,
            },
            inspections: [[]],
        });

        vi.mocked(buildAIPlan).mockImplementation(() => {
            throw new Error("Invalid plan target.");
        });

        const result = await orchestrator.createPlan("Rename App");

        expect(result).toEqual({
            status: "failed",
            stage: "validation",
            message: "Invalid plan target.",
        });

        expect(dependencies.approvalManager.createPending)
            .not.toHaveBeenCalled();
    });

    it("returns approval failure when pending approval cannot be created", async () => {
        vi.mocked(runInspectionLoop).mockResolvedValue({
            status: "completed",
            response: {
                kind: "plan_proposal",
                inspection: null,
                proposal: {
                    summary: "Rename App",
                    tasks: [],
                },
                clarification: null,
            },
            inspections: [[]],
        });

        vi.mocked(buildAIPlan).mockReturnValue(plan);

        vi.mocked(
            dependencies.approvalManager.createPending,
        ).mockImplementation(() => {
            throw new Error("Approval record already exists.");
        });

        const result = await orchestrator.createPlan("Rename App");

        expect(result).toEqual({
            status: "failed",
            stage: "approval",
            message: "Approval record already exists.",
        });
    });

    it("starts a session and stores clarification", async () => {
        vi.mocked(runInspectionLoop).mockResolvedValue({
            status: "completed",
            response: {
                kind: "clarification",
                inspection: null,
                proposal: null,
                clarification: {
                    question: "Which component?",
                    reason: "Target is unclear.",
                },
            },
            inspections: [],
        });

        const session = await orchestrator.createSession(
            "Rename the component.",
        );

        const result = await orchestrator.startSession(session.id);

        const updated = dependencies.sessionManager!.get(session.id);

        expect(result.status).toBe("clarification");
        expect(updated?.status).toBe("awaiting_clarification");
        expect(updated?.messages).toHaveLength(2);
    });

    it("continues a session and stores the approved plan", async () => {
        const session = await orchestrator.createSession(
            "Create a calculator.",
        );
        const history = [
            {
                role: "user" as const,
                content: "Create a calculator.",
            },
            {
                role: "assistant" as const,
                content: "Which framework?",
            },
        ];

        dependencies.sessionManager!.update(session.id, {
            status: "awaiting_clarification",
            messages: history,
        });

        vi.mocked(runInspectionLoop).mockResolvedValue({
            status: "completed",
            response: {
                kind: "plan_proposal",
                inspection: null,
                proposal: {
                    summary: "Create calculator",
                    tasks: [],
                },
                clarification: null,
            },
            inspections: [[]],
        });

        vi.mocked(buildAIPlan).mockReturnValue(plan);

        const result = await orchestrator.continueSession(
            session.id,
            "Use React.",
        );

        const updated = dependencies.sessionManager!.get(session.id);

        expect(result.status).toBe("pending_approval");
        expect(updated?.status).toBe("awaiting_approval");
        expect(updated?.plan).toEqual(plan);

        expect(runInspectionLoop).toHaveBeenCalledWith(
            dependencies.provider,
            dependencies.intelligence,
            "Use React.",
            history,
        );
    });

    it("rejects continuation when session is not awaiting clarification", async () => {
        const session = await orchestrator.createSession("Create a calculator.");

        const result = await orchestrator.continueSession(
            session.id,
            "Use React.",
        );

        expect(result.status).toBe("failed");
        expect(runInspectionLoop).not.toHaveBeenCalled();
    });

    it("rejects starting a session in an invalid state", async () => {
        const session = await orchestrator.createSession("Create a calculator.");

        dependencies.sessionManager!.update(session.id, {
            status: "awaiting_approval",
        });

        const result = await orchestrator.startSession(session.id);

        expect(result.status).toBe("failed");
        expect(runInspectionLoop).not.toHaveBeenCalled();
    });

    it("throws when the session does not exist", async () => {
        await expect(
            orchestrator.startSession("missing-session"),
        ).rejects.toThrow('Session "missing-session" was not found.');
    });

    it("throws when the session manager is not configured", async () => {
        dependencies.sessionManager = undefined;

        const orchestratorWithoutSessions = new AIOrchestrator(dependencies);

        await expect(
            orchestratorWithoutSessions.createSession("Create a calculator."),
        ).rejects.toThrow("Session manager is not configured.");
    });
});
