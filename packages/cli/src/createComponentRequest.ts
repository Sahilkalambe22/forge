import type { CreatePlannerTask } from "../../core/src/planner/index.js";

export function parseCreateComponentRequest(
    request: string,
): CreatePlannerTask | undefined {
    const match = request.trim().match(
        /^create\s+(?:a\s+)?(?:react\s+)?component\s+(.+?)(?:\s+in\s+(.+))?$/i,
    );

    if (!match) {
        return undefined;
    }

    const name = match[1]
        .trim()
        .replace(/^['"]|['"]$/g, "");
    const directory = match[2]
        ?.trim()
        .replace(/^['"]|['"]$/g, "");

    if (!name) {
        throw new Error(
            'Component name is required. Use: create component "Name".',
        );
    }

    const task: CreatePlannerTask = {
        intent: "create",
        target: {
            type: "component",
            name,
        },
    };

    if (directory) {
        task.parameters = { directory };
    }

    return task;
}
