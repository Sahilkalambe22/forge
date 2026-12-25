// path: packages\core\src\ai\planning\buildAIPlan.test.ts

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
    buildAIPlan,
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

function createResponse(tasks: {
    id: string;
    description: string;
    dependsOn: string[];
    task: {
        intent: string;
        target: {
            type: string;
            name: string;
        };
        parameters: {
            newName: string;
        };
    };
}[] = [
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
]) {
    return JSON.stringify({
        kind: "plan_proposal",
        inspection: null,
        proposal: {
            summary: "Rename App.",
            tasks,
        },
        clarification: null,
    });
}

describe("buildAIPlan", () => {
    it("returns a normalized AI plan", () => {
        const intelligence = createIntelligence();
        const planner = new Planner(intelligence);

        const plan = buildAIPlan(
            createResponse(),
            intelligence,
            planner,
        );

        expect(plan.id).toBeTruthy();
        expect(plan.version).toBe(1);
        expect(plan.summary).toBe("Rename App.");
        expect(plan.tasks).toHaveLength(1);
    });

    it("preserves proposal task data", () => {
        const intelligence = createIntelligence();
        const planner = new Planner(intelligence);

        const tasks = [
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
        ];

        const plan = buildAIPlan(
            createResponse(tasks),
            intelligence,
            planner,
        );

        expect(plan.tasks).toEqual(tasks);
    });

    it("orders tasks according to dependencies", () => {
        const intelligence = createIntelligence();
        const planner = new Planner(intelligence);

        const tasks = [
            {
                id: "task-2",
                description: "Second task.",
                dependsOn: ["task-1"],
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
            {
                id: "task-1",
                description: "First task.",
                dependsOn: [],
                task: {
                    intent: "rename",
                    target: {
                        type: "component",
                        name: "App",
                    },
                    parameters: {
                        newName: "MainApp",
                    },
                },
            },
        ];

        const plan = buildAIPlan(
            createResponse(tasks),
            intelligence,
            planner,
        );

        expect(
            plan.tasks.map(task => task.id),
        ).toEqual(["task-1", "task-2"]);
    });

    it("rejects non-plan responses", () => {
        const intelligence = createIntelligence();
        const planner = new Planner(intelligence);

        const response = JSON.stringify({
            kind: "clarification",
            inspection: null,
            proposal: null,
            clarification: {
                question: "Which component?",
                reason: "The target is unclear.",
            },
        });

        expect(() =>
            buildAIPlan(response, intelligence, planner),
        ).toThrow(AIPlanValidationError);
    });

    it("rejects plans with missing repository targets", () => {
        const intelligence = createIntelligence();
        const planner = new Planner(intelligence);

        const response = JSON.parse(createResponse());

        response.proposal.tasks[0].task.target.name = "Missing";

        expect(() =>
            buildAIPlan(
                JSON.stringify(response),
                intelligence,
                planner,
            ),
        ).toThrow(
            'Task "task-1" references a missing component target "Missing".',
        );
    });
});
