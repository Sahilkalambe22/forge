// path: packages/core/src/planner/planner.ts

import { RepositoryIntelligence } from "../intelligence/index.js";
import type { PlannerTask } from "./task.js";
import type { PlannerResult } from "./types.js";
import type { RenameOperation } from "../operations/index.js";

export class Planner {
    constructor(
        private readonly intelligence: RepositoryIntelligence,
    ) {}

    plan(task: PlannerTask): PlannerResult {
        switch (task.intent) {
            case "rename":
                return this.planRename(task);
        }
    }

    private planRename(task: PlannerTask): PlannerResult {
        const entity = this.intelligence.findEntitiesByName(task.target.name)
            .find(e => e.type === task.target.type);

        if (!entity) {
            throw new Error(
                `Unable to find ${task.target.type} "${task.target.name}".`,
            );
        }

        const operation: RenameOperation = {
            kind: "rename",
            entityType: entity.type,
            entityId: entity.id,
            data: {
                newName: task.parameters.newName,
            },
        };

        return [operation];
    }
}