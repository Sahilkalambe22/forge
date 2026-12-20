// path: packages\cli\src\createRouteRequest.ts
import type { CreatePlannerTask } from "../../core/src/planner/index.js";
import { requiredValue } from "./requestValues.js";

export function parseCreateRouteRequest(
    request: string,
): CreatePlannerTask | undefined {
    const match = request.trim().match(
        /^create\s+(?:an?\s+)?route\s+(.+)$/i,
    );

    if (!match) {
        return undefined;
    }

    return {
        intent: "create",
        target: {
            type: "route",
            name: requiredValue(match[1], "Route name"),
        },
    };
}