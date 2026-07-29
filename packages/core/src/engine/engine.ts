// packages/core/src/engine/engine.ts

import { Analyzer } from "../analyzer/index.js";
import type { ComponentInfo } from "../analyzer/types.js";
import { Editor } from "../editor/index.js";
import type {
    EditResult,
    FileEdit,
} from "../editor/types.js";
import { RepositoryGraph } from "../graph/index.js";
import type { Operation } from "../operations/index.js";
import { Planner } from "../planner/index.js";
import type { PlannerTask } from "../planner/task.js";
import type { PlannerResult } from "../planner/types.js";
import type { Workspace } from "../workspace/index.js";
import type { EngineResult } from "./types.js";

export class ForgeEngine {
    constructor(
        public readonly graph: RepositoryGraph,

        private readonly analyzer: Analyzer,

        private readonly planner: Planner,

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

        const workspace =
            await this.workspace.apply(
                edits,
            );

        return {
            success:
                editorSuccess &&
                diagnostics.length === 0 &&
                workspace.failed === 0,

            operations,

            edits,

            diagnostics,

            workspace,
        };
    }

    getComponents(): ComponentInfo[] {
        return this.analyzer.getComponents();
    }

    getDependencies(
        path: string,
    ) {
        return this.analyzer.getDependencies(
            path,
        );
    }
}