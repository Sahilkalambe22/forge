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
import type { AnalyzerRunner } from "../analyzer/index.js";
import type { AnalysisResult } from "../analyzer/index.js";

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
    ) {}

    private assertSynchronized(): void {
        if (!this.synchronized) {
            throw new Error(
                "Repository state is stale. Rebuild the Forge engine before continuing.",
            );
        }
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

        return {
            success: editorSuccess && diagnostics.length === 0,
            operations,
            edits,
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

        const workspaceResult = await this.workspace.apply(
            result.edits,
        );

        try {
            const refreshed = await this.refresh();

            this.repository = refreshed.repository;
            this.intelligence = refreshed.intelligence;
            this.planner = refreshed.planner;
            this.analyzerRunner = refreshed.analyzerRunner;
            this.editor = refreshed.editor;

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
}
