import type { MovePlannerTask } from "../../core/src/planner/index.js";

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
            name: unquote(match[1]),
        },
        parameters: {
            destination: unquote(match[2]),
        },
    };
}

function unquote(value: string): string {
    return value.trim().replace(/^['"]|['"]$/g, "");
}
