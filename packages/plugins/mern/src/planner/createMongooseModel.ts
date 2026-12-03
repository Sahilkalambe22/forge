import type { PlannerExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { PlannerTask } from "../../../../core/src/planner/index.js";
import { createMongooseModelOperation } from "../editor/index.js";

export const createMongooseModelPlanner: PlannerExtension = {
    supports(task: PlannerTask): boolean {
        return task.intent === "create" && task.target.type === "model";
    },

    plan(task) {
        return [createMongooseModelOperation(task.target.name)];
    },
};
