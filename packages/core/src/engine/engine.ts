// packages/core/src/engine/engine.ts

import { Analyzer } from "../analyzer/index.js";
import type { ComponentInfo } from "../analyzer/types.js";
import { Editor } from "../editor/index.js";
import type { EditResult } from "../editor/types.js";
import { RepositoryGraph } from "../graph/index.js";
import { RepositoryIntelligence } from "../intelligence/index.js";
import type { Operation } from "../operations/index.js";
import { Planner } from "../planner/index.js";
import type { PlannerTask } from "../planner/task.js";
import type { PlannerResult } from "../planner/types.js";

export class ForgeEngine {
    constructor(
        public readonly graph: RepositoryGraph,

        private readonly intelligence: RepositoryIntelligence,

        private readonly analyzer: Analyzer,

        private readonly planner: Planner,

        private readonly editor: Editor,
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

    getComponents() {
        return this.analyzer.getComponents();
    }

    getDependencies(path: string) {
        return this.analyzer.getDependencies(path);
    }
}