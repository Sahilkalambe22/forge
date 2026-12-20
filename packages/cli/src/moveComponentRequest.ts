// path: packages\cli\src\moveComponentRequest.ts

import type { MovePlannerTask } from "../../core/src/planner/index.js";
import { requiredValue } from "./requestValues.js";

export function parseMoveComponentRequest(
    request: string,
): MovePlannerTask | undefined {
    const match = request.trim().match(
        /^move\s+component\s+(.+?)\s+to\s+(.+)$/i,
    );

    if (!match) {
        return undefined;
    }

    return {
        intent: "move",
        target: {
            type: "component",
            name: requiredValue(match[1], "Component name"),
        },
        parameters: {
            destination: requiredValue(
                match[2],
                "Destination",
            ),
        },
    };
}