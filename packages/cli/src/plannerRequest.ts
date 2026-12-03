import type { PlannerTask } from "../../core/src/planner/index.js";
import { parseCreateComponentRequest } from "./createComponentRequest.js";
import { parseRenameRequest } from "./renameRequest.js";
import { parseUpdateComponentRequest } from "./updateComponentRequest.js";
import { parseMoveComponentRequest } from "./moveComponentRequest.js";
import { parseDeleteComponentRequest } from "./deleteComponentRequest.js";
import { parseCreateRouteRequest } from "./createRouteRequest.js";

export function parsePlannerRequest(
    request: string,
): PlannerTask {
    return parseCreateComponentRequest(request) ??
        parseCreateRouteRequest(request) ??
        parseUpdateComponentRequest(request) ??
        parseMoveComponentRequest(request) ??
        parseDeleteComponentRequest(request) ??
        parseRenameRequest(request);
}
