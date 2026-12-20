// path: packages\cli\src\plannerRequest.ts

import type { PlannerTask } from "../../core/src/planner/index.js";
import { parseCreateComponentRequest } from "./createComponentRequest.js";
import { parseRenameRequest } from "./renameRequest.js";
import { parseUpdateComponentRequest } from "./updateComponentRequest.js";
import { parseMoveComponentRequest } from "./moveComponentRequest.js";
import { parseDeleteComponentRequest } from "./deleteComponentRequest.js";
import { parseCreateRouteRequest } from "./createRouteRequest.js";
import { parseCreateModelRequest } from "./createModelRequest.js";

export function parsePlannerRequest(
    request: string,
): PlannerTask {
    const normalized = request.trim();

    if (!normalized) {
        throw new Error("Request cannot be empty.");
    }

    return (
        parseCreateComponentRequest(normalized) ??
        parseCreateRouteRequest(normalized) ??
        parseCreateModelRequest(normalized) ??
        parseUpdateComponentRequest(normalized) ??
        parseMoveComponentRequest(normalized) ??
        parseDeleteComponentRequest(normalized) ??
        parseRenameRequest(normalized)
    );
}
