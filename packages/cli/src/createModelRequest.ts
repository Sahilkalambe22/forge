import type { CreatePlannerTask } from "../../core/src/planner/index.js";

export function parseCreateModelRequest(
    request: string,
): CreatePlannerTask | undefined {
    const fieldsMatch = request.trim().match(/\s+with\s+fields\s+(.+)$/i);
    const modelRequest = fieldsMatch
        ? request.trim().slice(0, fieldsMatch.index)
        : request.trim();
    const match = modelRequest.match(/^create\s+(?:a\s+)?model\s+(.+)$/i);

    if (!match) {
        return undefined;
    }

    const task: CreatePlannerTask = {
        intent: "create",
        target: {
            type: "model",
            name: match[1].trim().replace(/^['"]|['"]$/g, ""),
        },
    };

    if (fieldsMatch) {
        task.parameters = {
            fields: fieldsMatch[1].trim().replace(/^['"]|['"]$/g, ""),
        };
    }

    return task;
}
