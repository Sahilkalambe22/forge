import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { PlannerTask } from "../../planner/task.js";
import type { PlannerResult } from "../../planner/types.js";

export interface PlannerExtension {
    supports(
        task: PlannerTask,
    ): boolean;

    plan(
        task: PlannerTask,
        intelligence: RepositoryIntelligence,
    ): PlannerResult;
}
