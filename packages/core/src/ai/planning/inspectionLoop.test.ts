// path: packages\core\src\ai\planning\inspectionLoop.test.ts

import { describe, expect, it, vi } from "vitest";

import type { LLMProvider, LLMMessage } from "../llm/index.js";
import {
    createRepositoryGraph,
    createRepositoryIntelligence,
} from "../../testing/fixtures.js";
import { runInspectionLoop } from "./inspectionLoop.js";

function createProvider(responses: string[]) {
    const generate = vi.fn().mockImplementation(async () => {
        const content = responses.shift();

        if (content === undefined) {
            throw new Error("No mock response available.");
        }

        return { content };
    });

    return {
        provider: { generate } as unknown as LLMProvider,
        generate,
    };
}

function createIntelligence() {
    return createRepositoryIntelligence(
        createRepositoryGraph([]),
    );
}

function inspectionRequest(path = "src/App.tsx") {
    return JSON.stringify({
        kind: "inspection_request",
        inspection: {
            reason: "Inspect the requested file.",
            queries: [
                {
                    kind: "file_by_path",
                    path,
                },
            ],
        },
        proposal: null,
        clarification: null,
    });
}

function clarification() {
    return JSON.stringify({
        kind: "clarification",
        inspection: null,
        proposal: null,
        clarification: {
            question: "Which file should be updated?",
            reason: "The target is unclear.",
        },
    });
}

function planProposal() {
    return JSON.stringify({
        kind: "plan_proposal",
        inspection: null,
        proposal: {
            summary: "Rename the requested component.",
            tasks: [
                {
                    id: "task-1",
                    description: "Rename App to AppTest.",
                    dependsOn: [],
                    task: {
                        intent: "rename",
                        target: {
                            type: "component",
                            name: "App",
                        },
                        parameters: {
                            newName: "AppTest",
                        },
                    },
                },
            ],
        },
        clarification: null,
    });
}

describe("runInspectionLoop", () => {
    it("returns initial clarification without inspecting", async () => {
        const { provider, generate } = createProvider([
            clarification(),
        ]);

        const result = await runInspectionLoop(
            provider,
            createIntelligence(),
            "Update the component.",
        );

        expect(result.status).toBe("completed");
        expect(result.response?.kind).toBe("clarification");
        expect(result.inspections).toHaveLength(0);
        expect(generate).toHaveBeenCalledTimes(1);
    });

    it("returns a plan after one inspection round", async () => {
        const { provider, generate } = createProvider([
            inspectionRequest(),
            planProposal(),
        ]);

        const result = await runInspectionLoop(
            provider,
            createIntelligence(),
            "Rename App to AppTest.",
        );

        expect(result.status).toBe("completed");
        expect(result.response?.kind).toBe("plan_proposal");
        expect(result.inspections).toHaveLength(1);
        expect(generate).toHaveBeenCalledTimes(2);
    });

    it("preserves previous inspection history across rounds", async () => {
        const { provider, generate } = createProvider([
            inspectionRequest("src/App.tsx"),
            inspectionRequest("src/components/Header.tsx"),
            planProposal(),
        ]);

        const result = await runInspectionLoop(
            provider,
            createIntelligence(),
            "Rename the App component.",
        );

        expect(result.status).toBe("completed");
        expect(result.response?.kind).toBe("plan_proposal");
        expect(result.inspections).toHaveLength(2);
        expect(generate).toHaveBeenCalledTimes(3);

        const secondFollowUp = generate.mock.calls[2]?.[0];

        expect(secondFollowUp).toBeDefined();

        const conversation = secondFollowUp!.messages
            .map((message: { content: any; }) => message.content)
            .join("\n");

        expect(conversation).toContain("src/App.tsx");
        expect(conversation).toContain("src/components/Header.tsx");
        expect(conversation).toContain("Rename the App component.");
    });

    it("stops after the maximum inspection rounds", async () => {
        const responses = [
            inspectionRequest(),
            inspectionRequest(),
            inspectionRequest(),
            inspectionRequest(),
            inspectionRequest(),
            inspectionRequest(),
        ];

        const { provider, generate } = createProvider(responses);

        const result = await runInspectionLoop(
            provider,
            createIntelligence(),
            "Inspect the repository.",
        );

        expect(result.status).toBe("inspection_limit");
        expect(result.response).toBeNull();
        expect(result.inspections).toHaveLength(5);
        expect(generate).toHaveBeenCalledTimes(6);
    });

    it("rejects invalid LLM responses", async () => {
        const { provider } = createProvider([
            inspectionRequest(),
            JSON.stringify({
                kind: "invalid_response",
            }),
        ]);

        await expect(
            runInspectionLoop(
                provider,
                createIntelligence(),
                "Inspect the repository.",
            ),
        ).rejects.toThrow();
    });

    it("rejects an empty developer request", async () => {
        const { provider, generate } = createProvider([]);

        await expect(
            runInspectionLoop(
                provider,
                createIntelligence(),
                "   ",
            ),
        ).rejects.toThrow(
            "Developer request must not be empty.",
        );

        expect(generate).not.toHaveBeenCalled();
    });

    it("includes previous conversation history", async () => {
        const { provider, generate } = createProvider([
            inspectionRequest(),
            planProposal(),
        ]);

        const history: LLMMessage[] = [
            {
                role: "user",
                content: "Create a calculator.",
            },
            {
                role: "assistant",
                content: "Use React?",
            },
        ];

        await runInspectionLoop(
            provider,
            createIntelligence(),
            "Use React.",
            history,
        );

        const initialCall = generate.mock.calls[0]?.[0];

        expect(initialCall.messages).toContainEqual(history[0]);
        expect(initialCall.messages).toContainEqual(history[1]);

        const inspectionCall = generate.mock.calls[1]?.[0];

        expect(inspectionCall.messages).toContainEqual(history[0]);
        expect(inspectionCall.messages).toContainEqual(history[1]);
        expect(inspectionCall.messages).toContainEqual({
            role: "user",
            content: "Use React.",
        });
    });

    it("works without conversation history", async () => {
        const { provider, generate } = createProvider([
            inspectionRequest(),
            planProposal(),
        ]);

        await runInspectionLoop(
            provider,
            createIntelligence(),
            "Rename App to AppTest.",
        );

        const initialCall = generate.mock.calls[0]?.[0];

        expect(initialCall.messages).toHaveLength(2);
    });
});
