import type { PlannerExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { CreatePlannerTask, PlannerTask } from "../../../../core/src/planner/index.js";
import { createMongooseModelOperation } from "../editor/index.js";

export const createMongooseModelPlanner: PlannerExtension = {
    supports(task: PlannerTask): boolean {
        return task.intent === "create" && task.target.type === "model";
    },

    plan(task) {
        const create = task as CreatePlannerTask;
        const fields = typeof create.parameters?.fields === "string"
            ? create.parameters.fields
            : undefined;

        return [createMongooseModelOperation(create.target.name, fields)];
    },
};
