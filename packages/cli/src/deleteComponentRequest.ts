// path: packages\cli\src\deleteComponentRequest.ts

import type { DeletePlannerTask } from "../../core/src/planner/index.js";
import { requiredValue } from "./requestValues.js";

export function parseDeleteComponentRequest(
    request: string,
): DeletePlannerTask | undefined {
    const match = request.trim().match(
        /^delete\s+component\s+(.+)$/i,
    );

    if (!match) {
        return undefined;
    }

    return {
        intent: "delete",
        target: {
            type: "component",
            name: requiredValue(match[1], "Component name"),
        },
    };
}