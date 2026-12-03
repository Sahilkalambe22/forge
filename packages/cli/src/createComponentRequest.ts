import type { CreatePlannerTask } from "../../core/src/planner/index.js";

export function parseCreateComponentRequest(
    request: string,
): CreatePlannerTask | undefined {
    const renderMatch = request.trim().match(
        /\s+and\s+render\s+in\s+(.+)$/i,
    );
    const createRequest = renderMatch
        ? request.trim().slice(0, renderMatch.index)
        : request.trim();
    const valuesMatch = createRequest.match(
        /\s+with\s+values\s+(.+)$/i,
    );
    const propRequest = valuesMatch
        ? createRequest.slice(0, valuesMatch.index)
        : createRequest;
    const propsMatch = propRequest.match(
        /\s+with\s+props\s+(.+)$/i,
    );
    const componentRequest = propsMatch
        ? propRequest.slice(0, propsMatch.index)
        : propRequest;
    const match = componentRequest.match(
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
    const parent = renderMatch?.[1]
        .trim()
        .replace(/^['"]|['"]$/g, "");
    const props = propsMatch?.[1]
        .trim()
        .replace(/^['"]|['"]$/g, "");
    const values = valuesMatch?.[1]
        .trim()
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

    if (directory || parent || props || values) {
        task.parameters = {
            ...(directory ? { directory } : {}),
            ...(parent ? { parent } : {}),
            ...(props ? { props } : {}),
            ...(values ? { values } : {}),
        };
    }

    return task;
}
