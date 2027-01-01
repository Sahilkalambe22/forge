// path: packages\core\src\ai\execution\taskBatchApprovalService.test.ts

import { describe, expect, it, vi } from "vitest";

import type { ForgeEngine } from "../../engine/engine.js";
import type { AIPlan } from "../planning/aiPlan.js";
import type { AITaskBatchPreview } from "./types.js";

import { AIExecutionManager } from "./executionManager.js";
import { AITaskBatchApprovalService } from "./taskBatchApprovalService.js";

function createPlan(): AIPlan {
    return {
        id: "plan-1",
        version: 1,
        summary: "Rename component.",
        tasks: [
            {
                id: "task-1",
                description: "Rename App.",
                dependsOn: [],
                task: {
                    intent: "rename",
                    target: {
                        type: "component",
                        name: "App",
                    },
                    parameters: {
                        newName: "AppUpdated",
                    },
                },
            },
        ],
    };
}

function prepareBatch(
    manager: AIExecutionManager,
    plan: AIPlan,
): AITaskBatchPreview {
    manager.create(plan);
    manager.updateTask(plan.id, "task-1", "previewing");
    manager.updateTask(
        plan.id,
        "task-1",
        "awaiting_batch_approval",
    );

    return {
        planId: plan.id,
        planVersion: plan.version,
        planFingerprint: manager.get(plan.id)!.planFingerprint,
        repositoryRevision: 0,
        success: true,
        tasks: manager.get(plan.id)!.tasks,
        edits: [],
        diffFingerprint: "diff-1",
        diagnostics: [],
    };
}

function createEngine(): ForgeEngine {
    return {
        approveAITaskBatch: vi.fn(),
        rejectAITaskBatch: vi.fn(),
    } as unknown as ForgeEngine;
}

describe("AITaskBatchApprovalService", () => {
    it("approves the batch and updates execution state", () => {
        const plan = createPlan();
        const manager = new AIExecutionManager();
        const preview = prepareBatch(manager, plan);
        const engine = createEngine();

        const service = new AITaskBatchApprovalService(
            engine,
            manager,
        );

        service.approve(plan, preview);

        expect(engine.approveAITaskBatch).toHaveBeenCalledWith(
            plan,
            preview,
        );

        expect(manager.get(plan.id)?.status).toBe("approved");
        expect(manager.get(plan.id)?.tasks[0]?.status).toBe(
            "approved",
        );
    });

    it("rejects the batch and records the reason", () => {
        const plan = createPlan();
        const manager = new AIExecutionManager();
        const preview = prepareBatch(manager, plan);
        const engine = createEngine();

        const service = new AITaskBatchApprovalService(
            engine,
            manager,
        );

        service.reject(
            plan,
            preview,
            "Changes need revision.",
        );

        expect(engine.rejectAITaskBatch).toHaveBeenCalledWith(
            plan,
            preview,
            "Changes need revision.",
        );

        expect(manager.get(plan.id)?.status).toBe("rejected");
        expect(manager.get(plan.id)?.tasks[0]?.diagnostics).toContain(
            "Changes need revision.",
        );
    });

    it("does not update execution state when engine approval fails", () => {
        const plan = createPlan();
        const manager = new AIExecutionManager();
        const preview = prepareBatch(manager, plan);
        const engine = createEngine();

        vi.mocked(engine.approveAITaskBatch).mockImplementation(
            () => {
                throw new Error("Diff approval failed.");
            },
        );

        const service = new AITaskBatchApprovalService(
            engine,
            manager,
        );

        expect(() => service.approve(plan, preview)).toThrow(
            "Diff approval failed.",
        );

        expect(manager.get(plan.id)?.status).toBe(
            "awaiting_approval",
        );
    });
});