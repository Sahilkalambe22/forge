import type { PlannerExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { DeletePlannerTask, MovePlannerTask, PlannerTask, UpdatePlannerTask } from "../../../../core/src/planner/index.js";
import type { DeleteOperation, MoveOperation, UpdateOperation } from "../../../../core/src/operations/index.js";

export const manageReactComponentPlanner: PlannerExtension = {
    supports(task: PlannerTask): boolean {
        return (task.intent === "update" || task.intent === "move" || task.intent === "delete") &&
            task.target.type === "component";
    },

    plan(task, intelligence) {
        const matches = intelligence.entities.findByName(task.target.name)
            .filter((entity) => entity.type === "component");

        if (matches.length !== 1) {
            throw new Error(
                matches.length === 0
                    ? `Unable to find component "${task.target.name}".`
                    : `Component is ambiguous: "${task.target.name}".`,
            );
        }

        const [entity] = matches;

        if (task.intent === "delete") {
            const deletion = task as DeletePlannerTask;

            if (!intelligence.entities.isUnused(entity.id) ||
                !intelligence.files.isUnused(entity.file)) {
                throw new Error(`Component is still in use: "${deletion.target.name}".`);
            }

            const operation: DeleteOperation = {
                kind: "delete",
                entityId: entity.id,
            };
            return [operation];
        }

        if (task.intent === "update") {
            const update = task as UpdatePlannerTask;
            const operation: UpdateOperation = {
                kind: "update",
                entityId: entity.id,
                data: {
                    type: "react-component-prop",
                    prop: update.parameters.prop,
                },
            };
            return [operation];
        }

        const move = task as MovePlannerTask;
        const operation: MoveOperation = {
            kind: "move",
            entityId: entity.id,
            data: { destination: move.parameters.destination },
        };
        return [operation];
    },
};
