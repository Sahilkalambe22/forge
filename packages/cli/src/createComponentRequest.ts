import type { CreatePlannerTask } from "../../core/src/planner/index.js";

export function parseCreateComponentRequest(
    request: string,
): CreatePlannerTask | undefined {
    const match = request.trim().match(
        /^create\s+(?:a\s+)?(?:react\s+)?component\s+(.+)$/i,
    );

    if (!match) {
        return undefined;
    }

    const name = match[1]
        .trim()
        .replace(/^['"]|['"]$/g, "");

    if (!name) {
        throw new Error(
            'Component name is required. Use: create component "Name".',
        );
    }

    return {
        intent: "create",
        target: {
            type: "component",
            name,
        },
    };
}
