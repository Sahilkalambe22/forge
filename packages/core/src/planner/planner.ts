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

    assertCanPlan(task: PlannerTask): void {
        if (task.intent === "rename") {
            return;
        }

        this.resolveExtension(task);
    }

    plan(task: PlannerTask): PlannerResult {
        if (task.intent === "rename") {
            return this.planRename(task);
        }

        return this.resolveExtension(task).plan(
            task,
            this.intelligence,
        );
    }

    private resolveExtension(
        task: PlannerTask,
    ): PlannerExtension {
        const matchingExtensions = this.extensions.filter(
            candidate => candidate.supports(task),
        );

        if (matchingExtensions.length === 0) {
            throw new Error(
                `Unsupported planner intent: ${task.intent}`,
            );
        }

        if (matchingExtensions.length > 1) {
            throw new Error(
                `Ambiguous planner intent "${task.intent}": ` +
                `${matchingExtensions.length} planner extensions support this task.`,
            );
        }

        return matchingExtensions[0]!;
    }

    private planRename(task: RenamePlannerTask): PlannerResult {
        const entities = this.intelligence.entities
            .findByName(task.target.name)
            .filter(entity => entity.type === task.target.type);

        if (entities.length === 0) {
            throw new Error(
                `Unable to find ${task.target.type} "${task.target.name}".`,
            );
        }

        if (entities.length > 1) {
            throw new Error(
                `Ambiguous rename target: multiple ${task.target.type} entities ` +
                `named "${task.target.name}" were found.`,
            );
        }

        const entity = entities[0]!;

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
