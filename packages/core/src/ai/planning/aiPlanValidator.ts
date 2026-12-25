// path: packages\core\src\ai\planning\aiPlanValidator.ts

import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { Planner } from "../../planner/index.js";
import type { AIPlanProposal } from "../contracts/response.js";
import { parseAIResponse } from "../contracts/responseValidator.js";
import {
    AIPlanValidationError,
    validateAIPlanProposal,
} from "./planValidator.js";

export function validateAIPlan(
    content: string,
    intelligence: RepositoryIntelligence,
    planner: Planner,
): AIPlanProposal {
    const response = parseAIResponse(content);

    if (response.kind !== "plan_proposal") {
        throw new AIPlanValidationError(
            `Expected a plan proposal, received "${response.kind}".`,
        );
    }

    validateAIPlanProposal(
        response.proposal,
        intelligence,
        planner,
    );

    return response.proposal;
}