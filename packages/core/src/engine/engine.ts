// packages/core/src/engine/engine.ts

import { Editor } from "../editor/index.js";
import type {
    EditResult,
    FileEdit,
} from "../editor/types.js";
import { Repository } from "../repository/index.js";
import type { Operation } from "../operations/index.js";
import { Planner, PlannerResult, PlannerTask } from "../planner/index.js";
import type { Workspace } from "../workspace/index.js";
import type { EngineResult } from "./types.js";
import { RepositoryIntelligence } from "../intelligence/index.js";
import { AnalyzerRunner } from "../analyzer/index.js";
import type { AnalysisResult } from "../analyzer/index.js";

export class ForgeEngine {
    constructor(
        public readonly repository: Repository,

        public readonly intelligence: RepositoryIntelligence,

        private readonly planner: Planner,

        private readonly analyzerRunner: AnalyzerRunner,

        private readonly editor: Editor,

        private readonly workspace: Workspace,
    ) { }

    plan(
        task: PlannerTask,
    ): PlannerResult {
        return this.planner.plan(task);
    }

    execute(
        operation: Operation,
    ): EditResult {
        return this.editor.execute(operation);
    }

    async analyze(): Promise<AnalysisResult> {
    return this.analyzerRunner.run({
        intelligence: this.intelligence,
    });
}

    async run(
        task: PlannerTask,
    ): Promise<EngineResult> {
        const operations =
            this.plan(task);

        const edits: FileEdit[] = [];

        const diagnostics: string[] = [];

        let editorSuccess = true;

        for (const operation of operations) {
            const result =
                this.execute(operation);

            editorSuccess =
                editorSuccess &&
                result.success;

            edits.push(
                ...result.edits,
            );

            diagnostics.push(
                ...result.diagnostics,
            );
        }

        return {
            success:
                editorSuccess &&
                diagnostics.length === 0,

            operations,

            edits,

            diagnostics,

            workspace: {
                applied: 0,
            },
        };
    }

    async apply(
        result: EngineResult,
    ): Promise<EngineResult> {
        if (!result.success) {
            return result;
        }

        return {
            ...result,
            workspace: await this.workspace.apply(
                result.edits,
            ),
        };
    }
}
