// path: packages\core\src\ai\execution\taskPreviewService.ts

import type { ForgeEngine } from "../../engine/engine.js";
import type { FileEdit } from "../../editor/types.js";
import type { RepositoryFileOverlay } from "../../shared/types.js";
import type { AIPlan } from "../planning/aiPlan.js";
import type { AIExecutionManager } from "./executionManager.js";
import type {
    AITaskBatchPreview,
    AITaskPreview,
} from "./types.js";

import { fingerprintAIPlan } from "../approval/fingerprint.js";
import { fingerprintAIDiff } from "../approval/diffFingerprint.js";

export class AITaskPreviewService {
    constructor(
        private readonly engine: ForgeEngine,
        private readonly executionManager: AIExecutionManager,
    ) { }

    async preview(plan: AIPlan): Promise<AITaskBatchPreview> {
        this.engine.assertAIPlanApproved(plan);

        const repositoryRevision =
            this.engine.getRepositoryRevision();

        this.executionManager.create(plan);

        let overlay: RepositoryFileOverlay = new Map();
        let previewEngine = this.engine;

        for (const task of plan.tasks) {
            const execution = this.executionManager.get(plan.id)!;

            const failedDependency = task.dependsOn.find(
                dependencyId => {
                    const dependency = execution.tasks.find(
                        item => item.taskId === dependencyId,
                    );

                    return dependency?.status !== "awaiting_batch_approval";
                },
            );

            if (failedDependency) {
                this.executionManager.updateTask(
                    plan.id,
                    task.id,
                    "blocked",
                    {
                        diagnostics: [
                            `Dependency "${failedDependency}" did not produce a successful preview.`,
                        ],
                    },
                );

                continue;
            }

            this.executionManager.updateTask(
                plan.id,
                task.id,
                "previewing",
            );

            try {
                const operations = previewEngine.plan(task.task);
                const edits: FileEdit[] = [];
                const diagnostics: string[] = [];

                for (const operation of operations) {
                    const result = previewEngine.execute(operation);

                    edits.push(...result.edits);
                    diagnostics.push(...result.diagnostics);

                    if (!result.success) {
                        throw new Error(
                            diagnostics.join("\n") ||
                            "Editor operation failed.",
                        );
                    }
                }

                const preview: AITaskPreview = {
                    taskId: task.id,
                    success: true,
                    operations,
                    edits,
                    diagnostics: [],
                    diffFingerprint: fingerprintAIDiff(edits),
                };

                // Build the next virtual repository before marking
                // the current task preview as successful.
                const nextOverlay = applyEdits(overlay, edits);

                const nextPreviewEngine =
                    await this.engine.createPreviewEngine(nextOverlay);

                this.executionManager.updateTask(
                    plan.id,
                    task.id,
                    "awaiting_batch_approval",
                    { preview },
                );

                overlay = nextOverlay;
                previewEngine = nextPreviewEngine;
            } catch (error) {
                this.executionManager.updateTask(
                    plan.id,
                    task.id,
                    "failed",
                    {
                        diagnostics: [
                            error instanceof Error
                                ? error.message
                                : String(error),
                        ],
                    },
                );
            }
        }

        const execution = this.executionManager.get(plan.id)!;

        const successfulTasks = execution.tasks.filter(
            task => task.preview?.success,
        );

        const successfulPreviews = successfulTasks.flatMap(
            task => task.preview!.edits,
        );

        const diagnostics = execution.tasks.flatMap(
            task => task.diagnostics,
        );

        const batchPreview: AITaskBatchPreview = {
            planId: plan.id,
            planVersion: plan.version,
            planFingerprint: fingerprintAIPlan(plan),
            repositoryRevision,
            success: successfulTasks.length > 0,
            tasks: execution.tasks,
            edits: successfulPreviews,
            diffFingerprint: fingerprintAIDiff(successfulPreviews),
            diagnostics,
        };

        if (batchPreview.success) {
            this.engine.createPendingAITaskBatchApproval(
                plan,
                batchPreview,
            );
        }

        return batchPreview;
    }
}

function applyEdits(
    current: RepositoryFileOverlay,
    edits: readonly FileEdit[],
): RepositoryFileOverlay {
    const next = new Map(current);

    for (const edit of edits) {
        next.set(
            edit.path,
            edit.delete ? null : edit.updated,
        );
    }

    return next;
}
