// path: packages\core\src\ai\contracts\responseValidator.test.ts

import { describe, expect, it } from "vitest";

import {
    AIResponseValidationError,
    parseAIResponse,
    validateAIResponse,
} from "./responseValidator.js";

const validInspection = {
    kind: "inspection_request",
    inspection: {
        reason: "Need to inspect the target component.",
        queries: [
            {
                kind: "entity_by_name",
                name: "App",
                entityType: "component",
            },
            {
                kind: "file_by_path",
                path: "src/App.tsx",
            },
        ],
    },
    proposal: null,
    clarification: null,
};

const validRenameTask = {
    intent: "rename",
    target: {
        type: "component",
        name: "App",
    },
    parameters: {
        newName: "Dashboard",
    },
};

const validProposal = {
    kind: "plan_proposal",
    inspection: null,
    proposal: {
        summary: "Rename the component.",
        tasks: [
            {
                id: "task-1",
                description: "Rename App to Dashboard.",
                dependsOn: [],
                task: validRenameTask,
            },
            {
                id: "task-2",
                description: "Update related references.",
                dependsOn: ["task-1"],
                task: {
                    intent: "rename",
                    target: {
                        type: "component",
                        name: "Header",
                    },
                    parameters: {
                        newName: "DashboardHeader",
                    },
                },
            },
        ],
    },
    clarification: null,
};

const validClarification = {
    kind: "clarification",
    inspection: null,
    proposal: null,
    clarification: {
        question: "Which component should be renamed?",
        reason: "Multiple matching components were found.",
    },
};

describe("AI response validator", () => {
    it("should accept an inspection request", () => {
        expect(validateAIResponse(validInspection))
            .toEqual(validInspection);
    });

    it("should accept a plan proposal", () => {
        expect(validateAIResponse(validProposal))
            .toEqual(validProposal);
    });

    it("should accept a clarification", () => {
        expect(validateAIResponse(validClarification))
            .toEqual(validClarification);
    });

    it("should reject malformed JSON", () => {
        expect(() => parseAIResponse("{invalid"))
            .toThrow(AIResponseValidationError);
    });

    it("should reject unknown response kinds", () => {
        expect(() =>
            validateAIResponse({
                ...validClarification,
                kind: "unknown",
            }),
        ).toThrow("Unsupported AI response kind");
    });

    it("should reject unrelated response payloads", () => {
        expect(() =>
            validateAIResponse({
                ...validProposal,
                clarification: {
                    question: "Unexpected question",
                    reason: "Unexpected payload",
                },
            }),
        ).toThrow("unrelated payloads");
    });

    it("should reject duplicate task IDs", () => {
        expect(() =>
            validateAIResponse({
                ...validProposal,
                proposal: {
                    summary: "Invalid plan",
                    tasks: [
                        {
                            ...validProposal.proposal.tasks[0],
                            id: "task-1",
                        },
                        {
                            ...validProposal.proposal.tasks[1],
                            id: "task-1",
                        },
                    ],
                },
            }),
        ).toThrow("duplicate task IDs");
    });

    it("should reject unknown task dependencies", () => {
        expect(() =>
            validateAIResponse({
                ...validProposal,
                proposal: {
                    summary: "Invalid plan",
                    tasks: [
                        {
                            ...validProposal.proposal.tasks[0],
                            dependsOn: ["missing-task"],
                        },
                    ],
                },
            }),
        ).toThrow("depends on unknown task");
    });

    it("should reject dependency cycles", () => {
        expect(() =>
            validateAIResponse({
                ...validProposal,
                proposal: {
                    summary: "Invalid plan",
                    tasks: [
                        {
                            ...validProposal.proposal.tasks[0],
                            dependsOn: ["task-2"],
                        },
                        {
                            ...validProposal.proposal.tasks[1],
                            dependsOn: ["task-1"],
                        },
                    ],
                },
            }),
        ).toThrow("dependency cycle");
    });

    it("should reject unsupported inspection queries", () => {
        expect(() =>
            validateAIResponse({
                ...validInspection,
                inspection: {
                    reason: "Inspect something.",
                    queries: [
                        {
                            kind: "execute_arbitrary_query",
                            query: "anything",
                        },
                    ],
                },
            }),
        ).toThrow("Unsupported inspection query kind");
    });

    it("should reject unexpected properties", () => {
        expect(() =>
            validateAIResponse({
                ...validClarification,
                unexpected: true,
            }),
        ).toThrow("missing or unexpected properties");
    });

    it("should parse valid JSON content", () => {
        expect(parseAIResponse(JSON.stringify(validProposal)))
            .toEqual(validProposal);
    });

    it("should reject unsupported planner task intents", () => {
        expect(() =>
            validateAIResponse({
                ...validProposal,
                proposal: {
                    summary: "Invalid plan",
                    tasks: [
                        {
                            ...validProposal.proposal.tasks[0],
                            task: {
                                ...validRenameTask,
                                intent: "execute",
                            },
                        },
                    ],
                },
            }),
        ).toThrow("Unsupported planner task intent");
    });

    it("should reject rename tasks with missing parameters", () => {
        expect(() =>
            validateAIResponse({
                ...validProposal,
                proposal: {
                    summary: "Invalid plan",
                    tasks: [
                        {
                            ...validProposal.proposal.tasks[0],
                            task: {
                                intent: "rename",
                                target: {
                                    type: "component",
                                    name: "App",
                                },
                                parameters: {},
                            },
                        },
                    ],
                },
            }),
        ).toThrow("Rename parameters has missing or unexpected properties");
    });

    it("should reject planner tasks with unexpected target properties", () => {
        expect(() =>
            validateAIResponse({
                ...validProposal,
                proposal: {
                    summary: "Invalid plan",
                    tasks: [
                        {
                            ...validProposal.proposal.tasks[0],
                            task: {
                                ...validRenameTask,
                                target: {
                                    ...validRenameTask.target,
                                    file: "src/App.tsx",
                                },
                            },
                        },
                    ],
                },
            }),
        ).toThrow("Planner task target has missing or unexpected properties");
    });

    it("should reject create planner tasks", () => {
        expect(() =>
            validateAIResponse({
                ...validProposal,
                proposal: {
                    summary: "Invalid plan",
                    tasks: [
                        {
                            ...validProposal.proposal.tasks[0],
                            task: {
                                intent: "create",
                                target: {
                                    type: "component",
                                    name: "Dashboard",
                                },
                                parameters: {},
                            },
                        },
                    ],
                },
            }),
        ).toThrow("Unsupported planner task intent");
    });

    it("should reject update planner tasks", () => {
        expect(() =>
            validateAIResponse({
                ...validProposal,
                proposal: {
                    summary: "Invalid plan",
                    tasks: [
                        {
                            ...validProposal.proposal.tasks[0],
                            task: {
                                intent: "update",
                                target: {
                                    type: "component",
                                    name: "App",
                                },
                                parameters: {},
                            },
                        },
                    ],
                },
            }),
        ).toThrow("Unsupported planner task intent");
    });

    it("should accept a valid move planner task", () => {
        const response = {
            ...validProposal,
            proposal: {
                summary: "Move the component.",
                tasks: [
                    {
                        ...validProposal.proposal.tasks[0],
                        task: {
                            intent: "move",
                            target: {
                                type: "file",
                                name: "App.tsx",
                            },
                            parameters: {
                                destination: "src/components/App.tsx",
                            },
                        },
                    },
                ],
            },
        };

        expect(validateAIResponse(response)).toEqual(response);
    });

    it("should accept a valid delete planner task", () => {
        const response = {
            ...validProposal,
            proposal: {
                summary: "Delete the component.",
                tasks: [
                    {
                        ...validProposal.proposal.tasks[0],
                        task: {
                            intent: "delete",
                            target: {
                                type: "component",
                                name: "UnusedComponent",
                            },
                        },
                    },
                ],
            },
        };

        expect(validateAIResponse(response)).toEqual(response);
    });

});
