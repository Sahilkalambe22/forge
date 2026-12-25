// path: packages\core\src\ai\planning\planValidator.test.ts

import { describe, expect, it } from "vitest";

import type { AIPlanProposal } from "../contracts/response.js";
import { Planner } from "../../planner/index.js";
import {
    createComponentEntity,
    createGraphNode,
    createRepositoryGraph,
    createRepositoryIntelligence,
} from "../../testing/fixtures.js";
import {
    AIPlanValidationError,
    validateAIPlanProposal,
} from "./planValidator.js";
import type { PlannerExtension } from "../../pluginManager/extensions/index.js";

function createProposal(
    name = "App",
): AIPlanProposal {
    return {
        summary: "Rename a component.",
        tasks: [
            {
                id: "task-1",
                description: "Rename App to Dashboard.",
                dependsOn: [],
                task: {
                    intent: "rename",
                    target: {
                        type: "component",
                        name,
                    },
                    parameters: {
                        newName: "Dashboard",
                    },
                },
            },
        ],
    };
}

function createIntelligence(names: string[]) {
    const node = createGraphNode("src/App.tsx", {
        entities: names.map(name =>
            createComponentEntity({
                file: "src/App.tsx",
                name,
            }),
        ),
    });

    const graph = createRepositoryGraph([node]);

    return createRepositoryIntelligence(graph);
}

describe("validateAIPlanProposal", () => {
    it("accepts a plan whose target exists exactly once", () => {
        const intelligence = createIntelligence(["App"]);
        const planner = new Planner(intelligence);

        expect(() =>
            validateAIPlanProposal(
                createProposal("App"),
                intelligence,
                planner,
            ),
        ).not.toThrow();
    });

    it("rejects a plan whose target does not exist", () => {
        const intelligence = createIntelligence(["App"]);
        const planner = new Planner(intelligence);

        expect(() =>
            validateAIPlanProposal(
                createProposal("Dashboard"),
                intelligence,
                planner,
            ),
        ).toThrow(
            'Task "task-1" references a missing component target "Dashboard".',
        );
    });

    it("rejects an ambiguous target", () => {
        const appOne = createGraphNode("src/App.tsx", {
            entities: [
                createComponentEntity({
                    file: "src/App.tsx",
                    name: "App",
                }),
            ],
        });

        const appTwo = createGraphNode("src/components/App.tsx", {
            entities: [
                createComponentEntity({
                    file: "src/components/App.tsx",
                    name: "App",
                }),
            ],
        });

        const intelligence = createRepositoryIntelligence(
            createRepositoryGraph([appOne, appTwo]),
        );
        const planner = new Planner(intelligence);

        expect(() =>
            validateAIPlanProposal(
                createProposal("App"),
                intelligence,
                planner,
            ),
        ).toThrow(
            'Task "task-1" has an ambiguous component target "App".',
        );
    });

    it("matches targets by both name and entity type", () => {
        const node = createGraphNode("src/App.tsx", {
            entities: [
                createComponentEntity({
                    file: "src/App.tsx",
                    name: "App",
                }),
                {
                    ...createComponentEntity({
                        file: "src/App.tsx",
                        name: "App",
                    }),
                    id: "model-App",
                    type: "model",
                },
            ],
        });

        const intelligence = createRepositoryIntelligence(
            createRepositoryGraph([node]),
        );
        const planner = new Planner(intelligence);

        expect(() =>
            validateAIPlanProposal(
                createProposal("App"),
                intelligence,
                planner,
            ),
        ).not.toThrow();
    });

    it("validates every task in the proposal", () => {
        const intelligence = createIntelligence(["App"]);
        const planner = new Planner(intelligence);

        const proposal = createProposal();

        proposal.tasks.push({
            id: "task-2",
            description: "Rename missing component.",
            dependsOn: ["task-1"],
            task: {
                intent: "rename",
                target: {
                    type: "component",
                    name: "Missing",
                },
                parameters: {
                    newName: "MissingTest",
                },
            },
        });

        expect(() =>
            validateAIPlanProposal(proposal, intelligence, planner),
        ).toThrow(AIPlanValidationError);
    });

    it("accepts rename tasks supported by the built-in planner", () => {
        const intelligence = createIntelligence(["App"]);
        const planner = new Planner(intelligence);

        const proposal: AIPlanProposal = {
            summary: "Rename App",
            tasks: [
                {
                    id: "task-1",
                    description: "Rename App",
                    dependsOn: [],
                    task: {
                        intent: "rename",
                        target: { type: "component", name: "App" },
                        parameters: { newName: "NewApp" },
                    },
                },
            ],
        };

        expect(() =>
            validateAIPlanProposal(proposal, intelligence, planner),
        ).not.toThrow();
    });

    it("rejects move tasks when no planner extension supports them", () => {
        const intelligence = createIntelligence(["App"]);
        const planner = new Planner(intelligence);

        const proposal: AIPlanProposal = {
            summary: "Move App",
            tasks: [
                {
                    id: "task-1",
                    description: "Move App",
                    dependsOn: [],
                    task: {
                        intent: "move",
                        target: { type: "component", name: "App" },
                        parameters: {
                            destination: "src/components/NewApp.tsx",
                        },
                    },
                },
            ],
        };

        expect(() =>
            validateAIPlanProposal(proposal, intelligence, planner),
        ).toThrow("Unsupported planner intent: move");
    });

    it("accepts move tasks supported by a planner extension", () => {
        const intelligence = createIntelligence(["App"]);

        const extension: PlannerExtension = {
            supports: task => task.intent === "move",
            plan: () => [],
        };

        const planner = new Planner(intelligence, [extension]);

        const proposal: AIPlanProposal = {
            summary: "Move App",
            tasks: [
                {
                    id: "task-1",
                    description: "Move App",
                    dependsOn: [],
                    task: {
                        intent: "move",
                        target: { type: "component", name: "App" },
                        parameters: {
                            destination: "src/components/NewApp.tsx",
                        },
                    },
                },
            ],
        };

        expect(() =>
            validateAIPlanProposal(proposal, intelligence, planner),
        ).not.toThrow();
    });
});
