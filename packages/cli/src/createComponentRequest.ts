// path: packages\cli\src\createComponentRequest.ts

import type { CreatePlannerTask } from "../../core/src/planner/index.js";
import {
    optionalValue,
    requiredValue,
} from "./requestValues.js";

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

    const name = requiredValue(match[1], "Component name");
    const directory = optionalValue(match[2], "Directory");
    const parent = optionalValue(
        renderMatch?.[1],
        "Parent component",
    );
    const props = optionalValue(
        propsMatch?.[1],
        "Component props",
    );
    const values = optionalValue(
        valuesMatch?.[1],
        "Component prop values",
    );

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
