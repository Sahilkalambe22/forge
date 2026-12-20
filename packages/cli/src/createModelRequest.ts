// path: packages\cli\src\createModelRequest.ts

import type { CreatePlannerTask } from "../../core/src/planner/index.js";
import {
    optionalValue,
    requiredValue,
} from "./requestValues.js";

export function parseCreateModelRequest(
    request: string,
): CreatePlannerTask | undefined {
    const fieldsMatch = request.trim().match(
        /\s+with\s+fields\s+(.+)$/i,
    );

    const modelRequest = fieldsMatch
        ? request.trim().slice(0, fieldsMatch.index)
        : request.trim();

    const match = modelRequest.match(
        /^create\s+(?:a\s+)?model\s+(.+)$/i,
    );

    if (!match) {
        return undefined;
    }

    const name = requiredValue(match[1], "Model name");
    const fields = optionalValue(
        fieldsMatch?.[1],
        "Model fields",
    );

    const task: CreatePlannerTask = {
        intent: "create",
        target: {
            type: "model",
            name,
        },
    };

    if (fields) {
        task.parameters = { fields };
    }

    return task;
}