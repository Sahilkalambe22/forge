// path: packages\core\src\ai\execution\executionManager.test.ts

import { describe, expect, it } from "vitest";

import type { AIPlan } from "../planning/aiPlan.js";
import { AIExecutionManager } from "./executionManager.js";

function createPlan(): AIPlan {
    return {
        id: "plan-1",
        version: 1,
        summary: "Rename two components.",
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
                        newName: "AppTest",
                    },
                },
            },
            {
                id: "task-2",
                description: "Rename Header.",
                dependsOn: ["task-1"],
                task: {
                    intent: "rename",
                    target: {
                        type: "component",
                        name: "Header",
                    },
                    parameters: {
                        newName: "HeaderTest",
                    },
                },
            },
            {
                id: "task-3",
                description: "Rename Footer.",
                dependsOn: [],
                task: {
                    intent: "rename",
                    target: {
                        type: "component",
                        name: "Footer",
                    },
                    parameters: {
                        newName: "FooterTest",
                    },
                },
            },
        ],
    };
}

function prepareBatch(
    manager: AIExecutionManager,
    plan: AIPlan,
): void {
    manager.create(plan);

    for (const task of plan.tasks) {
        manager.updateTask(
            plan.id,
            task.id,
            "previewing",
        );

        manager.updateTask(
            plan.id,
            task.id,
            "awaiting_batch_approval",
        );
    }
}

describe("AIExecutionManager", () => {
    it("creates execution state for every plan task", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        const execution = manager.create(plan);

        expect(execution).toMatchObject({
            planId: plan.id,
            planVersion: plan.version,
            status: "preparing",
        });

        expect(execution.tasks).toEqual([
            {
                taskId: "task-1",
                status: "pending",
                diagnostics: [],
            },
            {
                taskId: "task-2",
                status: "pending",
                diagnostics: [],
            },
            {
                taskId: "task-3",
                status: "pending",
                diagnostics: [],
            },
        ]);
    });

    it("rejects duplicate execution creation", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        manager.create(plan);

        expect(() => manager.create(plan)).toThrow(
            "Execution already exists",
        );
    });

    it("returns undefined for a missing execution", () => {
        const manager = new AIExecutionManager();

        expect(manager.get("missing-plan")).toBeUndefined();
    });

    it("updates task status and diagnostics", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        manager.create(plan);

        const updated = manager.updateTask(
            plan.id,
            "task-1",
            "previewing",
        );

        expect(updated.tasks[0]).toMatchObject({
            taskId: "task-1",
            status: "previewing",
        });
    });

    it("rejects invalid task state transitions", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        manager.create(plan);

        expect(() => manager.updateTask(
            plan.id,
            "task-1",
            "completed",
        )).toThrow("Invalid task transition");
    });

    it("rejects updates for unknown tasks", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        manager.create(plan);

        expect(() => manager.updateTask(
            plan.id,
            "missing-task",
            "previewing",
        )).toThrow("was not found");
    });

    it("moves execution to awaiting approval when all previews are ready", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        prepareBatch(manager, plan);

        expect(manager.get(plan.id)?.status).toBe(
            "awaiting_approval",
        );
    });

    it("approves the complete batch", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        prepareBatch(manager, plan);

        const execution = manager.approveBatch(plan.id);

        expect(execution.status).toBe("approved");

        expect(
            execution.tasks.every(
                task => task.status === "approved",
            ),
        ).toBe(true);
    });

    it("rejects a batch and records the reason", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        prepareBatch(manager, plan);

        const execution = manager.rejectBatch(
            plan.id,
            "Changes need revision.",
        );

        expect(execution.status).toBe("rejected");

        expect(
            execution.tasks.every(
                task => task.status === "rejected",
            ),
        ).toBe(true);

        expect(execution.tasks[0]?.diagnostics).toContain(
            "Changes need revision.",
        );
    });

    it("allows partial batch approval when an independent task fails", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        manager.create(plan);

        // Task 1 succeeds.
        manager.updateTask(plan.id, "task-1", "previewing");
        manager.updateTask(
            plan.id,
            "task-1",
            "awaiting_batch_approval",
        );

        // Task 2 is blocked because its dependency failed.
        manager.updateTask(plan.id, "task-2", "blocked", {
            diagnostics: ["Dependency task-1 failed."],
        });

        // Task 3 fails independently.
        manager.updateTask(plan.id, "task-3", "previewing");
        manager.updateTask(plan.id, "task-3", "failed", {
            diagnostics: ["Preview failed."],
        });

        const execution = manager.get(plan.id);

        expect(execution?.status).toBe("awaiting_approval");

        const approved = manager.approveBatch(plan.id);

        expect(approved.status).toBe("approved");
        expect(approved.tasks.map(task => task.status)).toEqual([
            "approved",
            "blocked",
            "failed",
        ]);
    });

    it("rejects only previewable tasks in a partial batch", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        manager.create(plan);

        manager.updateTask(plan.id, "task-1", "previewing");
        manager.updateTask(
            plan.id,
            "task-1",
            "awaiting_batch_approval",
        );

        manager.updateTask(plan.id, "task-2", "blocked");
        manager.updateTask(plan.id, "task-3", "previewing");
        manager.updateTask(plan.id, "task-3", "failed");

        const execution = manager.rejectBatch(
            plan.id,
            "Changes need revision.",
        );

        expect(execution.status).toBe("rejected");
        expect(execution.tasks.map(task => task.status)).toEqual([
            "rejected",
            "blocked",
            "failed",
        ]);
    });

    it("does not allow approval when no task preview succeeded", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        manager.create(plan);

        manager.updateTask(plan.id, "task-1", "previewing");
        manager.updateTask(plan.id, "task-1", "failed");

        manager.updateTask(plan.id, "task-2", "blocked");

        manager.updateTask(plan.id, "task-3", "previewing");
        manager.updateTask(plan.id, "task-3", "failed");

        expect(manager.get(plan.id)?.status).toBe("failed");

        expect(() => manager.approveBatch(plan.id)).toThrow(
            "not ready for batch approval",
        );
    });

    it("does not approve a batch before all previews are ready", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        manager.create(plan);

        manager.updateTask(
            plan.id,
            "task-1",
            "previewing",
        );

        manager.updateTask(
            plan.id,
            "task-1",
            "awaiting_batch_approval",
        );

        expect(() => manager.approveBatch(plan.id)).toThrow(
            "not ready for batch approval",
        );
    });

    it("prevents task execution before dependencies complete", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        prepareBatch(manager, plan);
        manager.approveBatch(plan.id);

        expect(() => manager.updateTask(
            plan.id,
            "task-2",
            "executing",
        )).toThrow(
            'cannot execute before dependency "task-1" is completed.',
        );
    });

    it("allows dependent tasks after prerequisites complete", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        prepareBatch(manager, plan);
        manager.approveBatch(plan.id);

        manager.updateTask(
            plan.id,
            "task-1",
            "executing",
        );

        manager.updateTask(
            plan.id,
            "task-1",
            "completed",
        );

        const execution = manager.updateTask(
            plan.id,
            "task-2",
            "executing",
        );

        expect(execution.status).toBe("executing");
        expect(execution.tasks[1]?.status).toBe("executing");
    });

    it("marks execution completed when every task completes", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        prepareBatch(manager, plan);
        manager.approveBatch(plan.id);

        manager.updateTask(plan.id, "task-1", "executing");
        manager.updateTask(plan.id, "task-1", "completed");

        manager.updateTask(plan.id, "task-2", "executing");
        manager.updateTask(plan.id, "task-2", "completed");

        manager.updateTask(plan.id, "task-3", "executing");

        const execution = manager.updateTask(
            plan.id,
            "task-3",
            "completed",
        );

        expect(execution.status).toBe("completed");
    });

    it("marks execution failed after remaining tasks finish following a task failure", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        prepareBatch(manager, plan);
        manager.approveBatch(plan.id);

        // Task 1 fails during execution.
        manager.updateTask(plan.id, "task-1", "executing");

        let execution = manager.updateTask(
            plan.id,
            "task-1",
            "failed",
            {
                diagnostics: ["Editor operation failed."],
            },
        );

        // The plan must remain active because other tasks are approved.
        expect(execution.status).toBe("executing");

        // Task 2 depends on Task 1, so it is blocked.
        execution = manager.updateTask(
            plan.id,
            "task-2",
            "blocked",
            {
                diagnostics: ["Dependency task-1 failed."],
            },
        );

        expect(execution.status).toBe("executing");

        // Task 3 is independent and can still complete.
        manager.updateTask(plan.id, "task-3", "executing");

        execution = manager.updateTask(
            plan.id,
            "task-3",
            "completed",
        );

        // No approved tasks remain, but Task 1 failed.
        expect(execution.status).toBe("failed");

        expect(execution.tasks[0]?.diagnostics).toContain(
            "Editor operation failed.",
        );

        expect(execution.tasks.map(task => task.status)).toEqual([
            "failed",
            "blocked",
            "completed",
        ]);
    });

    it("does not expose mutable internal execution state", () => {
        const manager = new AIExecutionManager();
        const plan = createPlan();

        const execution = manager.create(plan);

        (execution.tasks as {
            taskId: string;
            status: string;
            diagnostics: string[];
        }[])[0]!.status = "completed";

        expect(manager.get(plan.id)?.tasks[0]?.status).toBe(
            "pending",
        );
    });
});
