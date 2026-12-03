import type { CreatePlannerTask } from "../../core/src/planner/index.js";

export function parseCreateRouteRequest(
    request: string,
): CreatePlannerTask | undefined {
    const match = request.trim().match(/^create\s+(?:an?\s+)?route\s+(.+)$/i);

    if (!match) {
        return undefined;
    }

    return {
        intent: "create",
        target: {
            type: "route",
            name: match[1].trim().replace(/^['"]|['"]$/g, ""),
        },
    };
}
