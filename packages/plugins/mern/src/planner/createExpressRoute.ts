import type { PlannerExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { PlannerTask } from "../../../../core/src/planner/index.js";
import { createExpressRouteOperation } from "../editor/index.js";

export const createExpressRoutePlanner: PlannerExtension = {
    supports(task: PlannerTask): boolean {
        return task.intent === "create" && task.target.type === "route";
    },

    plan(task) {
        return [createExpressRouteOperation(task.target.name)];
    },
};
