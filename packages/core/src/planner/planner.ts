// path: packages/core/src/planner/planner.ts

import { RepositoryIntelligence } from "../intelligence/index.js";
import type { PlannerTask, RenamePlannerTask } from "./task.js";
import type { PlannerResult } from "./types.js";
import type { RenameOperation } from "../operations/index.js";
import type { PlannerExtension } from "../pluginManager/extensions/index.js";

export class Planner {
    constructor(
        private readonly intelligence: RepositoryIntelligence,
        private readonly extensions: readonly PlannerExtension[] = [],
    ) { }

    plan(task: PlannerTask): PlannerResult {
        switch (task.intent) {
            case "rename":
                return this.planRename(task);
        }

        const extension = this.extensions.find(
            (candidate) => candidate.supports(task),
        );

        if (!extension) {
            throw new Error(
                `Unsupported planner intent: ${task.intent}`,
            );
        }

        return extension.plan(task, this.intelligence);
    }

    private planRename(task: RenamePlannerTask): PlannerResult {
        const entity = this.intelligence.entities.findOneByName(
            task.target.type,
            task.target.name,
        );

        if (!entity) {
            throw new Error(
                `Unable to find ${task.target.type} "${task.target.name}".`,
            );
        }

        const operation: RenameOperation = {
            kind: "rename",
            entityId: entity.id,
            data: {
                newName: task.parameters.newName,
            },
        };

        return [operation];
    }
}
