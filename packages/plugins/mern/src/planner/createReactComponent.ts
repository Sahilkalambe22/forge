import type { PlannerExtension } from "../../../../core/src/pluginManager/extensions/index.js";
import type { CreatePlannerTask, PlannerTask } from "../../../../core/src/planner/index.js";
import { createReactComponentOperation } from "../editor/index.js";

export const createReactComponentPlanner: PlannerExtension = {
    supports(
        task: PlannerTask,
    ): boolean {
        return task.intent === "create" &&
            task.target.type === "component";
    },

    plan(
        task: PlannerTask,
    ) {
        const create = task as CreatePlannerTask;
        const directory =
            typeof create.parameters?.directory === "string"
                ? create.parameters.directory
                : undefined;
        const parent =
            typeof create.parameters?.parent === "string"
                ? create.parameters.parent
                : undefined;

        return [
            createReactComponentOperation(
                create.target.name,
                directory,
                parent,
            ),
        ];
    },
};
