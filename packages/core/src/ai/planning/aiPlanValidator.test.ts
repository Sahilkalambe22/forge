// path: packages\core\src\ai\planning\aiPlanValidator.test.ts

import { describe, expect, it } from "vitest";

import { Planner } from "../../planner/index.js";
import {
    createComponentEntity,
    createGraphNode,
    createRepositoryGraph,
    createRepositoryIntelligence,
} from "../../testing/fixtures.js";
import {
    AIPlanValidationError,
    validateAIPlan,
} from "./index.js";

function createIntelligence() {
    const node = createGraphNode("src/App.tsx", {
        entities: [
            createComponentEntity({
                file: "src/App.tsx",
                name: "App",
            }),
        ],
    });

    return createRepositoryIntelligence(
        createRepositoryGraph([node]),
    );
}

function createResponse(kind: string) {
    const proposal = {
        summary: "Rename App.",
        tasks: [
            {
                id: "task-1",
                description: "Rename App to Dashboard.",
                dependsOn: [],
                task: {
                    intent: "rename",
                    target: {
                        type: "component",
                        name: "App",
                    },
                    parameters: {
                        newName: "Dashboard",
                    },
                },
            },
        ],
    };

    return JSON.stringify({
        kind,
        inspection:
            kind === "inspection_request"
                ? {
                    reason: "Need repository information.",
                    queries: [
                        { kind: "entry_points" },
                    ],
                }
                : null,
        proposal:
            kind === "plan_proposal"
                ? proposal
                : null,
        clarification:
            kind === "clarification"
                ? {
                    question: "Which component should be changed?",
                    reason: "The target is unclear.",
                }
                : null,
    });
}

describe("validateAIPlan", () => {
    it("returns a validated plan proposal", () => {
        const intelligence = createIntelligence();
        const planner = new Planner(intelligence);

        const proposal = validateAIPlan(
            createResponse("plan_proposal"),
            intelligence,
            planner,
        );

        expect(proposal.summary).toBe("Rename App.");
        expect(proposal.tasks).toHaveLength(1);
    });

    it("rejects inspection responses", () => {
        const intelligence = createIntelligence();
        const planner = new Planner(intelligence);

        expect(() =>
            validateAIPlan(
                createResponse("inspection_request"),
                intelligence,
                planner,
            ),
        ).toThrow(AIPlanValidationError);
    });

    it("rejects clarification responses", () => {
        const intelligence = createIntelligence();
        const planner = new Planner(intelligence);

        expect(() =>
            validateAIPlan(
                createResponse("clarification"),
                intelligence,
                planner,
            ),
        ).toThrow(AIPlanValidationError);
    });

    it("rejects malformed JSON", () => {
        const intelligence = createIntelligence();
        const planner = new Planner(intelligence);

        expect(() =>
            validateAIPlan(
                "{invalid-json",
                intelligence,
                planner,
            ),
        ).toThrow();
    });

    it("rejects plans with missing repository targets", () => {
        const intelligence = createIntelligence();
        const planner = new Planner(intelligence);

        const response = JSON.parse(
            createResponse("plan_proposal"),
        );

        response.proposal.tasks[0].task.target.name = "Missing";

        expect(() =>
            validateAIPlan(
                JSON.stringify(response),
                intelligence,
                planner,
            ),
        ).toThrow(
            'Task "task-1" references a missing component target "Missing".',
        );
    });
});