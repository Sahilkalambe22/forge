import type { PlannerTask } from "../../core/src/planner/index.js";
import { parseCreateComponentRequest } from "./createComponentRequest.js";
import { parseRenameRequest } from "./renameRequest.js";

export function parsePlannerRequest(
    request: string,
): PlannerTask {
    return parseCreateComponentRequest(request) ??
        parseRenameRequest(request);
}
