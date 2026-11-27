import type { PlannerTask } from "../../core/src/planner/index.js";

export function parseRenameRequest(
    request: string,
): PlannerTask {
    // shortcut: only component renames are supported until Planner adds more intents.
    const match = request.trim().match(
        /^rename\s+(?:the\s+)?component\s+(.+?)\s+to\s+(.+)$/i,
    );

    if (!match) {
        throw new Error(
            'Unsupported request. Use: rename component "OldName" to "NewName".',
        );
    }

    const name = unquote(match[1]);
    const newName = unquote(match[2]);

    if (!name || !newName) {
        throw new Error(
            'Component names are required. Use: rename component "OldName" to "NewName".',
        );
    }

    return {
        intent: "rename",
        target: {
            type: "component",
            name,
        },
        parameters: {
            newName,
        },
    };
}

function unquote(
    value: string,
): string {
    return value.trim().replace(/^['"]|['"]$/g, "");
}
