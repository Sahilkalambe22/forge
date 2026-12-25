// path: packages\core\src\ai\planning\planValidator.ts

import type { AIPlanProposal } from "../contracts/response.js";
import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { Planner } from "../../planner/index.js";

export class AIPlanValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "AIPlanValidationError";
    }
}

export function validateAIPlanProposal(
    proposal: AIPlanProposal,
    intelligence: RepositoryIntelligence,
    planner: Planner,
): void {
    for (const proposedTask of proposal.tasks) {
        const { id, task } = proposedTask;
        const { type, name } = task.target;

        const matches = intelligence.entities
            .findByName(name)
            .filter(entity => entity.type === type);

        if (matches.length === 0) {
            throw new AIPlanValidationError(
                `Task "${id}" references a missing ${type} target "${name}".`,
            );
        }

        if (matches.length > 1) {
            throw new AIPlanValidationError(
                `Task "${id}" has an ambiguous ${type} target "${name}".`,
            );
        }
        planner.assertCanPlan(task);
    }
}