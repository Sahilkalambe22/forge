// path: packages/core/src/planner/task.ts

import type { RepositoryEntity } from "../graph/types.js";

interface TaskTarget {
    type: RepositoryEntity["type"];
    name: string;
}

export interface RenamePlannerTask {
    intent: "rename";

    target: TaskTarget;

    parameters: {
        newName: string;
    };
}

export interface CreatePlannerTask {
    intent: "create";

    target: TaskTarget;

    parameters?: Record<string, unknown>;
}

export interface UpdatePlannerTask {
    intent: "update";

    target: TaskTarget;

    parameters: Record<string, unknown>;
}

export interface MovePlannerTask {
    intent: "move";

    target: TaskTarget;

    parameters: {
        destination: string;
    };
}

export interface DeletePlannerTask {
    intent: "delete";

    target: TaskTarget;
}

export type PlannerTask =
    | RenamePlannerTask
    | CreatePlannerTask
    | UpdatePlannerTask
    | MovePlannerTask
    | DeletePlannerTask;
