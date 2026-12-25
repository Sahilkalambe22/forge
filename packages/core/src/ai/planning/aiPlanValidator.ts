// path: packages\core\src\ai\planning\aiPlanValidator.ts

import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { Planner } from "../../planner/index.js";
import type { AIPlanProposal } from "../contracts/index.js";
import { parseAIResponse } from "../contracts/index.js";
import {
    AIPlanValidationError,
    validateAIPlanProposal,
} from "./index.js";
import type { AIPlan } from "./index.js";
import { normalizeAIPlan } from "./index.js";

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

export function buildAIPlan(
    content: string,
    intelligence: RepositoryIntelligence,
    planner: Planner,
): AIPlan {
    const proposal = validateAIPlan(
        content,
        intelligence,
        planner,
    );

    return normalizeAIPlan(proposal);
}