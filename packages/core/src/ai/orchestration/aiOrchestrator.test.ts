// path: packages\core\src\ai\orchestration\aiOrchestrator.test.ts

import { describe, it, expect, vi, beforeEach } from "vitest";

import { AIOrchestrator } from "./aiOrchestrator.js";
import type { AIOrchestratorDependencies } from "./aiOrchestrator.js";

import { runInspectionLoop } from "../planning/inspectionLoop.js";
import { buildAIPlan } from "../planning/aiPlanValidator.js";

import type { AIPlan } from "../planning/aiPlan.js";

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
});
