// path: packages\plugins\mern\src\planner\manageMongooseModel.ts


import type { PlannerExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type {
    PlannerTask,
    UpdatePlannerTask,
    MovePlannerTask,
} from "../../../../core/src/planner/index.js";
import type {
    DeleteOperation,
    MoveOperation,
    UpdateOperation,
} from "../../../../core/src/operations/index.js";

export const manageMongooseModelPlanner: PlannerExtension = {
    supports(task: PlannerTask): boolean {
        return (
            (task.intent === "update" ||
                task.intent === "move" ||
                task.intent === "delete") &&
            task.target.type === "model"
        );
    },

    plan(task, intelligence) {
        const matches = intelligence.entities
            .findByName(task.target.name)
            .filter(entity => entity.type === "model");

        if (matches.length !== 1) {
            throw new Error(
                matches.length === 0
                    ? `Unable to find model "${task.target.name}".`
                    : `Model is ambiguous: "${task.target.name}".`,
            );
        }

        const entity = matches[0]!;

        if (task.intent === "delete") {
            if (
                !intelligence.entities.isUnused(entity.id) ||
                !intelligence.files.isUnused(entity.file)
            ) {
                throw new Error(
                    `Mongoose model is still in use: "${task.target.name}".`,
                );
            }

            const operation: DeleteOperation = {
                kind: "delete",
                entityId: entity.id,
            };

            return [operation];
        }

        if (task.intent === "move") {
            const move = task as MovePlannerTask;

            const operation: MoveOperation = {
                kind: "move",
                entityId: entity.id,
                data: {
                    destination: move.parameters.destination,
                },
            };

            return [operation];
        }

        const update = task as UpdatePlannerTask;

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
