import type { DeletePlannerTask } from "../../core/src/planner/index.js";

export function parseDeleteComponentRequest(
    request: string,
): DeletePlannerTask | undefined {
    const match = request.trim().match(/^delete\s+component\s+(.+)$/i);

    if (!match) {
        return undefined;
    }

    return {
        intent: "delete",
        target: {
            type: "component",
            name: match[1].trim().replace(/^['"]|['"]$/g, ""),
        },
    };
}
