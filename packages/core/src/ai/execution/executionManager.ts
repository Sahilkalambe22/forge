// path: packages\core\src\ai\execution\executionManager.ts

import type { AIPlan } from "../planning/aiPlan.js";
import type {
    AIPlanExecution,
    AIPlanExecutionStatus,
    AITaskExecution,
    AITaskExecutionStatus,
    AITaskPreview,
} from "./types.js";

import { fingerprintAIPlan } from "../approval/fingerprint.js";

const transitions: Record<
    AITaskExecutionStatus,
    readonly AITaskExecutionStatus[]
> = {
    pending: ["previewing", "blocked"],
    previewing: [
        "awaiting_batch_approval",
        "failed",
    ],
    awaiting_batch_approval: [
        "approved",
        "rejected",
    ],
    approved: ["executing", "blocked"],
    executing: ["completed", "failed"],
    completed: [],
    failed: [],
    blocked: [],
    rejected: [],
};

export class AIExecutionManager {
    private readonly executions = new Map<
        string,
        AIPlanExecution
    >();

    private readonly plans = new Map<string, AIPlan>();

    create(plan: AIPlan): AIPlanExecution {
        if (this.executions.has(plan.id)) {
            throw new Error(
                `Execution already exists for plan "${plan.id}".`,
            );
        }

        const now = Date.now();

        const execution: AIPlanExecution = {
            planId: plan.id,
            planVersion: plan.version,
            planFingerprint: fingerprintAIPlan(plan),
            status: "preparing",
            tasks: plan.tasks.map(task => ({
                taskId: task.id,
                status: "pending",
                diagnostics: [],
            })),
            createdAt: now,
            updatedAt: now,
        };

        this.plans.set(plan.id, copyPlan(plan));
        this.executions.set(plan.id, execution);

        return copyExecution(execution);
    }

    get(planId: string): AIPlanExecution | undefined {
        const execution = this.executions.get(planId);

        return execution
            ? copyExecution(execution)
            : undefined;
    }

    updateTask(
        planId: string,
        taskId: string,
        status: AITaskExecutionStatus,
        options: {
            preview?: AITaskPreview;
            diagnostics?: readonly string[];
        } = {},
    ): AIPlanExecution {
        const execution = this.getExecution(planId);

        const task = execution.tasks.find(
            item => item.taskId === taskId,
        );

        if (!task) {
            throw new Error(
                `Task "${taskId}" was not found in plan "${planId}".`,
            );
        }

        if (!transitions[task.status].includes(status)) {
            throw new Error(
                `Invalid task transition: "${task.status}" -> "${status}".`,
            );
        }

        if (status === "executing") {
            if (execution.status !== "approved" &&
                execution.status !== "executing") {
                throw new Error(
                    "Plan execution has not been approved.",
                );
            }

            this.assertDependenciesCompleted(planId, taskId);
        }

        const updatedTask: AITaskExecution = {
            taskId,
            status,
            diagnostics: [
                ...(options.diagnostics ?? task.diagnostics),
            ],
            ...(options.preview
                ? { preview: copyPreview(options.preview) }
                : task.preview
                    ? { preview: copyPreview(task.preview) }
                    : {}),
        };

        const tasks = execution.tasks.map(item =>
            item.taskId === taskId ? updatedTask : item,
        );

        const previewSettledStatuses: AITaskExecutionStatus[] = [
            "awaiting_batch_approval",
            "failed",
            "blocked",
        ];

        const allPreviewSettled = tasks.every(
            item => previewSettledStatuses.includes(item.status),
        );

        const hasAwaitingApproval = tasks.some(
            item => item.status === "awaiting_batch_approval",
        );

        const hasFailedTask = tasks.some(
            item => item.status === "failed",
        );

        const allCompleted = tasks.every(
            item => item.status === "completed",
        );

        const anyExecuting = tasks.some(
            item => item.status === "executing",
        );

        let planStatus = execution.status;

        if (
            execution.status === "approved" ||
            execution.status === "executing"
        ) {
            const hasUnfinishedApprovedTask = tasks.some(
                item =>
                    item.status === "approved" ||
                    item.status === "executing",
            );

            if (allCompleted) {
                planStatus = "completed";
            } else if (hasUnfinishedApprovedTask || anyExecuting) {
                planStatus = "executing";
            } else if (
                hasFailedTask ||
                tasks.some(item => item.status === "blocked")
            ) {
                planStatus = "failed";
            }
        } else if (allPreviewSettled) {
            planStatus = hasAwaitingApproval
                ? "awaiting_approval"
                : "failed";
        }

        const updated: AIPlanExecution = {
            ...execution,
            status: planStatus,
            tasks,
            updatedAt: Date.now(),
        };

        this.executions.set(planId, updated);

        return copyExecution(updated);
    }

    approveBatch(planId: string): AIPlanExecution {
        const execution = this.getExecution(planId);

        const hasAwaitingApproval = execution.tasks.some(
            task => task.status === "awaiting_batch_approval",
        );

        const allTasksSettled = execution.tasks.every(
            task =>
                task.status === "awaiting_batch_approval" ||
                task.status === "failed" ||
                task.status === "blocked",
        );

        if (
            execution.status !== "awaiting_approval" ||
            !hasAwaitingApproval ||
            !allTasksSettled
        ) {
            throw new Error(
                "Execution is not ready for batch approval.",
            );
        }

        const updated: AIPlanExecution = {
            ...execution,
            status: "approved",
            tasks: execution.tasks.map(task => ({
                ...task,
                status: task.status === "awaiting_batch_approval"
                    ? "approved"
                    : task.status,
            })),
            updatedAt: Date.now(),
        };

        this.executions.set(planId, updated);

        return copyExecution(updated);
    }

    rejectBatch(
        planId: string,
        reason: string,
    ): AIPlanExecution {
        const execution = this.getExecution(planId);

        if (execution.status !== "awaiting_approval") {
            throw new Error(
                "Execution is not awaiting batch approval.",
            );
        }

        const updated: AIPlanExecution = {
            ...execution,
            status: "rejected",
            tasks: execution.tasks.map(task => ({
                ...task,
                status: task.status === "awaiting_batch_approval"
                    ? "rejected"
                    : task.status,
                diagnostics: task.status === "awaiting_batch_approval"
                    ? [...task.diagnostics, reason]
                    : [...task.diagnostics],
            })),
            updatedAt: Date.now(),
        };

        this.executions.set(planId, updated);

        return copyExecution(updated);
    }

    private assertDependenciesCompleted(
        planId: string,
        taskId: string,
    ): void {
        const plan = this.plans.get(planId);

        if (!plan) {
            throw new Error(
                `Plan "${planId}" was not found.`,
            );
        }

        const execution = this.getExecution(planId);

        const task = plan.tasks.find(
            item => item.id === taskId,
        );

        if (!task) {
            throw new Error(
                `Task "${taskId}" was not found in plan "${planId}".`,
            );
        }

        for (const dependencyId of task.dependsOn) {
            const dependency = execution.tasks.find(
                item => item.taskId === dependencyId,
            );

            if (dependency?.status !== "completed") {
                throw new Error(
                    `Task "${taskId}" cannot execute before dependency "${dependencyId}" is completed.`,
                );
            }
        }
    }

    private getExecution(planId: string): AIPlanExecution {
        const execution = this.executions.get(planId);

        if (!execution) {
            throw new Error(
                `Execution for plan "${planId}" was not found.`,
            );
        }

        return execution;
    }
}

function copyPlan(plan: AIPlan): AIPlan {
    return {
        ...plan,
        tasks: plan.tasks.map(task => ({
            ...task,
            dependsOn: [...task.dependsOn],
        })),
    };
}

function copyPreview(preview: AITaskPreview): AITaskPreview {
    return {
        ...preview,
        operations: [...preview.operations],
        edits: preview.edits.map(edit => ({ ...edit })),
        diagnostics: [...preview.diagnostics],
    };
}

function copyExecution(
    execution: AIPlanExecution,
): AIPlanExecution {
    return {
        ...execution,
        tasks: execution.tasks.map(task => ({
            ...task,
            diagnostics: [...task.diagnostics],
            ...(task.preview
                ? { preview: copyPreview(task.preview) }
                : {}),
        })),
    };
}
