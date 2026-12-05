// path: packages\plugins\mern\src\planner\manageExpressRoute.ts


import type {
    PlannerExtension,
} from "../../../../core/src/pluginManager/extensions/index.js";

import type {
    PlannerTask,
    UpdatePlannerTask,
} from "../../../../core/src/planner/index.js";

import type {
    UpdateOperation,
} from "../../../../core/src/operations/index.js";

export const manageExpressRoutePlanner: PlannerExtension = {
    supports(task: PlannerTask): boolean {
        return task.intent === "update" &&
            task.target.type === "route";
    },

    plan(task, intelligence) {
        const update = task as UpdatePlannerTask;

        const matches = intelligence.entities
            .findByName(update.target.name)
            .filter(entity => entity.type === "route");

        if (matches.length !== 1) {
            throw new Error(
                matches.length === 0
                    ? `Unable to find route "${update.target.name}".`
                    : `Route is ambiguous: "${update.target.name}".`,
            );
        }

        const entity = matches[0];

        if (!entity) {
            throw new Error(
                `Unable to find route "${update.target.name}".`,
            );
        }

        const operation: UpdateOperation = {
            kind: "update",
            entityId: entity.id,
            data: {
                type: "express-route",
                ...update.parameters,
            },
        };

        return [operation];
    },
};
