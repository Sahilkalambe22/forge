// path: packages/core/src/planner/task.ts

import type { RepositoryEntity } from "../graph/types.js";

export interface PlannerTask {
    intent: "rename";

    target: {
        type: RepositoryEntity["type"];
        name: string;
    };

    parameters: {
        newName: string;
    };
}