// path: packages\cli\src\renameRequest.ts

import type { PlannerTask } from "../../core/src/planner/index.js";
import { requiredValue } from "./requestValues.js";

export function parseRenameRequest(
    request: string,
): PlannerTask {
    const match = request.trim().match(
        /^rename\s+(?:the\s+)?component\s+(.+?)\s+to\s+(.+)$/i,
    );

    if (!match) {
        throw new Error(
            'Unsupported request. Use: rename component "OldName" to "NewName".',
        );
    }

    return {
        intent: "rename",
        target: {
            type: "component",
            name: requiredValue(
                match[1],
                "Component name",
            ),
        },
        parameters: {
            newName: requiredValue(
                match[2],
                "New component name",
            ),
        },
    };
}