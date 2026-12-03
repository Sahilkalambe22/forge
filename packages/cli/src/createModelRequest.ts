import type { CreatePlannerTask } from "../../core/src/planner/index.js";

export function parseCreateModelRequest(
    request: string,
): CreatePlannerTask | undefined {
    const match = request.trim().match(/^create\s+(?:a\s+)?model\s+(.+)$/i);

    if (!match) {
        return undefined;
    }

    return {
        intent: "create",
        target: {
            type: "model",
            name: match[1].trim().replace(/^['"]|['"]$/g, ""),
        },
    };
}
