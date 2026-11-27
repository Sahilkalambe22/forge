import type { PlannerExtension } from "../extensions/index.js";

export class PlannerRegistry {
    private readonly planners: PlannerExtension[] = [];

    register(
        planner: PlannerExtension,
    ): void {
        if (!this.planners.includes(planner)) {
            this.planners.push(planner);
        }
    }

    getAll(): readonly PlannerExtension[] {
        return [...this.planners];
    }

    clear(): void {
        this.planners.length = 0;
    }
}
