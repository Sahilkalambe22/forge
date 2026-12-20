// path: packages\cli\src\updateComponentRequest.ts

import type { UpdatePlannerTask } from "../../core/src/planner/index.js";
import { requiredValue } from "./requestValues.js";

export function parseUpdateComponentRequest(
    request: string,
): UpdatePlannerTask | undefined {
    const match = request.trim().match(
        /^add\s+prop\s+(.+?)\s+to\s+component\s+(.+)$/i,
    );

    if (!match) {
        return undefined;
    }

    return {
        intent: "update",
        target: {
            type: "component",
            name: requiredValue(
                match[2],
                "Component name",
            ),
        },
        parameters: {
            prop: requiredValue(
                match[1],
                "Component prop",
            ),
        },
    };
}