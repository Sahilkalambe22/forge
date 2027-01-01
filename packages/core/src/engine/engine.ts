// packages/core/src/engine/engine.ts

import { Editor } from "../editor/index.js";
import type {
    EditResult,
    FileEdit,
} from "../editor/types.js";
import type { Repository } from "../repository/index.js";
import type { Operation } from "../operations/index.js";
import type {
    Planner,
    PlannerResult,
    PlannerTask,
} from "../planner/index.js";
import type { Workspace } from "../workspace/index.js";
import type { EngineResult } from "./types.js";
import type { RepositoryIntelligence } from "../intelligence/index.js";
import type { AnalyzerRunner, AnalysisResult } from "../analyzer/index.js";
import type { PluginManager } from "../pluginManager/index.js";
import type { AIPlan } from "../ai/planning/aiPlan.js";
import type { RepositoryFileOverlay } from "../shared/types.js";
import {
    fingerprintAIPlan,
} from "../ai/approval/fingerprint.js";
import {
    fingerprintAIDiff,
} from "../ai/approval/diffFingerprint.js";
import type {
    AIPlanApprovalManager,
} from "../ai/approval/approvalManager.js";
import type {
    AIDiffApprovalManager,
} from "../ai/approval/diffApprovalManager.js";
import type { AIPlanPreview } from "./types.js";
import type {
    AIDiffApproval,
} from "../ai/approval/diffApprovalTypes.js";
import type {
    AITaskBatchPreview,
} from "../ai/execution/types.js";

export class ForgeEngine {
    private synchronized = true;

    constructor(
        public repository: Repository,
        public intelligence: RepositoryIntelligence,
        private planner: Planner,
        private analyzerRunner: AnalyzerRunner,
        private editor: Editor,
        private readonly workspace: Workspace,
        private readonly refresh: () => Promise<ForgeEngine>,
        private readonly pluginManager?: PluginManager,
        private readonly aiPlanApprovalManager?: AIPlanApprovalManager,
        private readonly aiDiffApprovalManager?: AIDiffApprovalManager,
        private readonly createOverlayEngine?: (overlay: RepositoryFileOverlay,) => Promise<ForgeEngine>,
    ) { }

    private assertSynchronized(): void {
        if (!this.synchronized) {
            throw new Error(
                "Repository state is stale. Call refreshRepository() before continuing.",
            );
        }
    }

    private adopt(refreshed: ForgeEngine): void {
        this.repository = refreshed.repository;
        this.intelligence = refreshed.intelligence;
        this.planner = refreshed.planner;
        this.analyzerRunner = refreshed.analyzerRunner;
        this.editor = refreshed.editor;
        this.synchronized = true;
    }

    private assertValidAITaskBatchPreview(
        plan: AIPlan,
        preview: AITaskBatchPreview,
    ): void {
        this.assertSynchronized();

        if (!this.aiPlanApprovalManager || !this.aiDiffApprovalManager) {
            throw new Error("AI approval services are not configured.");
        }

        if (!preview.success) {
            throw new Error("Cannot approve a failed batch preview.");
        }

        if (
            preview.planId !== plan.id ||
            preview.planVersion !== plan.version
        ) {
            throw new Error("Batch preview does not match the supplied AI plan.");
        }

        if (preview.planFingerprint !== fingerprintAIPlan(plan)) {
            throw new Error("AI plan changed after batch preview generation.");
        }

        if (!this.aiPlanApprovalManager.isApproved(plan)) {
            throw new Error("AI plan approval is no longer valid.");
        }

        if (preview.repositoryRevision !== this.repositoryRevision) {
            throw new Error("Repository changed after batch preview generation.");
        }

        if (preview.diffFingerprint !== fingerprintAIDiff(preview.edits)) {
            throw new Error("Batch diff changed after preview generation.");
        }
    }

    async refreshRepository(): Promise<void> {
        this.synchronized = false;

        const refreshed = await this.refresh();
        this.adopt(refreshed);

        this.repositoryRevision++;
    }
    async dispose(): Promise<void> {
        await this.pluginManager?.deactivate();
    }

    plan(task: PlannerTask): PlannerResult {
        this.assertSynchronized();
        return this.planner.plan(task);
    }

    execute(operation: Operation): EditResult {
        this.assertSynchronized();
        return this.editor.execute(operation);
    }

    async analyze(): Promise<AnalysisResult> {
        this.assertSynchronized();

        return this.analyzerRunner.run({
            intelligence: this.intelligence,
        });
    }

    async run(task: PlannerTask): Promise<EngineResult> {
        const operations = this.plan(task);
        const edits: FileEdit[] = [];
        const diagnostics: string[] = [];

        let editorSuccess = true;

        for (const operation of operations) {
            const result = this.execute(operation);

            editorSuccess = editorSuccess && result.success;
            edits.push(...result.edits);
            diagnostics.push(...result.diagnostics);
        }

        const success = editorSuccess && diagnostics.length === 0;

        return {
            success,
            operations,
            edits: success ? edits : [],
            diagnostics,
            workspace: {
                applied: 0,
            },
        };
    }


    async apply(result: EngineResult): Promise<EngineResult> {
        this.assertSynchronized();

        if (!result.success) {
            return result;
        }

        if (result.edits.length === 0) {
            return {
                ...result,
                workspace: { applied: 0 },
            };
        }

        let workspaceResult;

        try {
            workspaceResult = await this.workspace.apply(result.edits);
        } catch (workspaceError) {
            try {
                await this.refreshRepository();
            } catch (refreshError) {
                this.synchronized = false;

                throw new AggregateError(
                    [workspaceError, refreshError],
                    "Workspace apply failed and repository refresh also failed.",
                );
            }

            throw workspaceError;
        }

        try {
            await this.refreshRepository();

            return {
                ...result,
                workspace: workspaceResult,
            };
        } catch (error) {
            this.synchronized = false;

            const message = error instanceof Error
                ? error.message
                : String(error);

            return {
                ...result,
                success: false,
                diagnostics: [
                    ...result.diagnostics,
                    `Workspace changes were applied, but repository refresh failed: ${message}`,
                ],
                workspace: workspaceResult,
            };
        }
    }

    assertAIPlanApproved(plan: AIPlan): void {
        this.assertSynchronized();

        if (!this.aiPlanApprovalManager) {
            throw new Error(
                "AI plan approval service is not configured.",
            );
        }

        if (!this.aiPlanApprovalManager.isApproved(plan)) {
            throw new Error(
                `AI plan "${plan.id}" is not approved or has changed.`,
            );
        }
    }

    previewAIPlan(plan: AIPlan): AIPlanPreview {
        this.assertSynchronized();

        if (!this.aiPlanApprovalManager || !this.aiDiffApprovalManager) {
            throw new Error(
                "AI approval services are not configured.",
            );
        }

        this.assertAIPlanApproved(plan);

        const operations: Operation[] = [];
        const edits: FileEdit[] = [];
        const diagnostics: string[] = [];

        for (const task of plan.tasks) {
            try {
                const plannedOperations = this.planner.plan(task.task);

                for (const operation of plannedOperations) {
                    operations.push(operation);

                    const result = this.editor.execute(operation);

                    if (!result.success) {
                        diagnostics.push(
                            ...result.diagnostics.map(
                                message => `Task "${task.id}": ${message}`,
                            ),
                        );
                        continue;
                    }

                    edits.push(...result.edits);
                }
            } catch (error) {
                diagnostics.push(
                    `Task "${task.id}" failed: ${error instanceof Error
                        ? error.message
                        : String(error)
                    }`,
                );
            }
        }

        const success = diagnostics.length === 0;
        const previewEdits = success ? edits : [];

        const planFingerprint = fingerprintAIPlan(plan);
        const diffFingerprint = fingerprintAIDiff(previewEdits);

        if (success) {
            this.aiDiffApprovalManager.createPending(
                plan,
                previewEdits,
            );
        }

        return {
            planId: plan.id,
            planVersion: plan.version,
            planFingerprint,
            diffFingerprint,
            success,
            operations,
            edits: previewEdits,
            diagnostics,
            repositoryRevision: this.repositoryRevision,
        };
    }

    approveAIDiff(
        plan: AIPlan,
        preview: AIPlanPreview,
    ): AIDiffApproval {
        this.assertSynchronized();

        if (!this.aiPlanApprovalManager || !this.aiDiffApprovalManager) {
            throw new Error(
                "AI approval services are not configured.",
            );
        }

        if (!preview.success) {
            throw new Error(
                "Cannot approve a failed AI preview.",
            );
        }

        if (
            preview.planId !== plan.id ||
            preview.planVersion !== plan.version
        ) {
            throw new Error(
                "Preview does not match the supplied AI plan.",
            );
        }

        const planFingerprint = fingerprintAIPlan(plan);

        if (
            preview.planFingerprint !== planFingerprint
        ) {
            throw new Error(
                "AI plan changed after preview generation.",
            );
        }

        if (!this.aiPlanApprovalManager.isApproved(plan)) {
            throw new Error(
                "AI plan approval is no longer valid.",
            );
        }

        const diffFingerprint = fingerprintAIDiff(
            preview.edits,
        );

        if (
            preview.diffFingerprint !== diffFingerprint
        ) {
            throw new Error(
                "Generated diff changed after preview generation.",
            );
        }

        return this.aiDiffApprovalManager.approve(
            plan,
            preview.edits,
        );
    }

    async applyApprovedAIDiff(
        plan: AIPlan,
        preview: AIPlanPreview,
    ): Promise<EngineResult> {
        this.assertSynchronized();

        if (!this.aiPlanApprovalManager || !this.aiDiffApprovalManager) {
            throw new Error(
                "AI approval services are not configured.",
            );
        }

        if (!preview.success) {
            throw new Error(
                "Cannot apply a failed AI preview.",
            );
        }

        if (
            preview.planId !== plan.id ||
            preview.planVersion !== plan.version
        ) {
            throw new Error(
                "Preview does not match the supplied AI plan.",
            );
        }

        if (
            preview.planFingerprint !== fingerprintAIPlan(plan)
        ) {
            throw new Error(
                "AI plan changed after preview generation.",
            );
        }

        if (!this.aiPlanApprovalManager.isApproved(plan)) {
            throw new Error(
                "AI plan approval is no longer valid.",
            );
        }

        if (
            preview.repositoryRevision !== this.repositoryRevision
        ) {
            throw new Error(
                "Repository changed after AI preview generation.",
            );
        }

        if (
            preview.diffFingerprint !== fingerprintAIDiff(preview.edits)
        ) {
            throw new Error(
                "Generated diff changed after preview generation.",
            );
        }

        if (!this.aiDiffApprovalManager.isApproved(plan, preview.edits)) {
            throw new Error(
                "Generated diff has not been approved or approval is no longer valid.",
            );
        }

        this.aiDiffApprovalManager.markApplied(
            plan,
            preview.edits,
        );

        return this.apply({
            success: true,
            operations: [...preview.operations],
            edits: [...preview.edits],
            diagnostics: [...preview.diagnostics],
            workspace: {
                applied: 0,
            },
        });
    }
    private repositoryRevision = 0;

    async createPreviewEngine(
        overlay: RepositoryFileOverlay,
    ): Promise<ForgeEngine> {
        this.assertSynchronized();

        if (!this.createOverlayEngine) {
            throw new Error(
                "Overlay engine creation is not configured.",
            );
        }

        return this.createOverlayEngine(overlay);
    }

    getRepositoryRevision(): number {
        this.assertSynchronized();
        return this.repositoryRevision;
    }

    createPendingAITaskBatchApproval(
        plan: AIPlan,
        preview: AITaskBatchPreview,
    ): AIDiffApproval {
        this.assertValidAITaskBatchPreview(plan, preview);

        return this.aiDiffApprovalManager!.createPending(
            plan,
            preview.edits,
        );
    }

    approveAITaskBatch(
        plan: AIPlan,
        preview: AITaskBatchPreview,
    ): AIDiffApproval {
        this.assertValidAITaskBatchPreview(plan, preview);

        return this.aiDiffApprovalManager!.approve(
            plan,
            preview.edits,
        );
    }

    rejectAITaskBatch(
        plan: AIPlan,
        preview: AITaskBatchPreview,
        reason?: string,
    ): AIDiffApproval {
        this.assertValidAITaskBatchPreview(plan, preview);

        return this.aiDiffApprovalManager!.reject(
            plan,
            preview.edits,
            reason,
        );
    }
}
