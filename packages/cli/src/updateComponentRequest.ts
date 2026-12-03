import type { UpdatePlannerTask } from "../../core/src/planner/index.js";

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
            name: unquote(match[2]),
        },
        parameters: {
            prop: unquote(match[1]),
        },
    };
}

function unquote(value: string): string {
    return value.trim().replace(/^['"]|['"]$/g, "");
}
