// path: packages\plugins\mern\src\planner\manageMongooseModel.ts


import type { PlannerExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type {
    PlannerTask,
    UpdatePlannerTask,
} from "../../../../core/src/planner/index.js";
import type { UpdateOperation } from "../../../../core/src/operations/index.js";

export const manageMongooseModelPlanner: PlannerExtension = {
    supports(task: PlannerTask): boolean {
        return task.intent === "update" &&
            task.target.type === "model";
    },

    plan(task, intelligence) {
        const update = task as UpdatePlannerTask;

        const matches = intelligence.entities
            .findByName(update.target.name)
            .filter(entity => entity.type === "model");

        if (matches.length !== 1) {
            throw new Error(
                matches.length === 0
                    ? `Unable to find model "${update.target.name}".`
                    : `Model is ambiguous: "${update.target.name}".`,
            );
        }

        const entity = matches[0]!;

        const operation: UpdateOperation = {
            kind: "update",
            entityId: entity.id,
            data: {
                type: "mongoose-model",
                fields: update.parameters.fields,
                removeFields: update.parameters.removeFields,
            },
        };

        return [operation];
    },
};
