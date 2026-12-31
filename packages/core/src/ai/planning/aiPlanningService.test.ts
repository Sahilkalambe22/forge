// path: packages\core\src\ai\planning\aiPlanningService.test.ts

import { describe, expect, it, vi } from "vitest";

import {
    AIPlanningError,
    understandIntent,
} from "./aiPlanningService.js";
import { AI_RESPONSE_FORMAT } from "../contracts/responseSchema.js";
import type { LLMProvider } from "../llm/provider.js";

const inspectionResponse = {
    kind: "inspection_request",
    inspection: {
        reason: "I need to locate the component.",
        queries: [
            {
                kind: "entity_by_name",
                name: "App",
                entityType: "component",
            },
        ],
    },
    proposal: null,
    clarification: null,
};

const clarificationResponse = {
    kind: "clarification",
    inspection: null,
    proposal: null,
    clarification: {
        question: "Which component should be changed?",
        reason: "Multiple components could match.",
    },
};

function createProvider(content: string) {
    const generate = vi.fn().mockResolvedValue({
        content,
    });

    return {
        provider: { generate } as unknown as LLMProvider,
        generate,
    };
}

describe("AI planning service", () => {
    it("should return an inspection request", async () => {
        const { provider } = createProvider(
            JSON.stringify(inspectionResponse),
        );

        const result = await understandIntent(
            provider,
            "Rename App to Dashboard.",
        );

        expect(result).toEqual(inspectionResponse);
    });

    it("should return a clarification", async () => {
        const { provider } = createProvider(
            JSON.stringify(clarificationResponse),
        );

        const result = await understandIntent(
            provider,
            "Change the component.",
        );

        expect(result).toEqual(clarificationResponse);
    });

    it("should send the developer request and response schema", async () => {
        const { provider, generate } = createProvider(
            JSON.stringify(inspectionResponse),
        );

        await understandIntent(provider, "  Rename App.  ");

        expect(generate).toHaveBeenCalledWith({
            messages: [
                expect.objectContaining({
                    role: "system",
                }),
                {
                    role: "user",
                    content: "Rename App.",
                },
            ],
            responseFormat: AI_RESPONSE_FORMAT,
        });
    });

    it("should reject an empty request without calling the provider", async () => {
        const { provider, generate } = createProvider("{}");

        await expect(
            understandIntent(provider, "   "),
        ).rejects.toThrow(AIPlanningError);

        expect(generate).not.toHaveBeenCalled();
    });

    it("should reject plan proposals before inspection", async () => {
        const proposal = {
            kind: "plan_proposal",
            inspection: null,
            proposal: {
                summary: "Rename App.",
                tasks: [
                    {
                        id: "task-1",
                        description: "Rename App.",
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
            },
            clarification: null,
        };

        const { provider } = createProvider(
            JSON.stringify(proposal),
        );

        await expect(
            understandIntent(provider, "Rename App."),
        ).rejects.toThrow(
            "Plan proposals are not allowed before repository inspection",
        );
    });

    it("should propagate invalid structured responses", async () => {
        const { provider } = createProvider("{invalid");

        await expect(
            understandIntent(provider, "Rename App."),
        ).rejects.toThrow("AI response is not valid JSON");
    });

    it("should include previous conversation history", async () => {
        const { provider, generate } = createProvider(
            JSON.stringify(inspectionResponse),
        );

        const history = [
            {
                role: "user" as const,
                content: "Create a calculator.",
            },
            {
                role: "assistant" as const,
                content: "Which framework should I use?",
            },
        ];

        await understandIntent(
            provider,
            "Use React.",
            history,
        );

        expect(generate).toHaveBeenCalledWith({
            messages: [
                expect.objectContaining({
                    role: "system",
                }),
                ...history,
                {
                    role: "user",
                    content: "Use React.",
                },
            ],
            responseFormat: AI_RESPONSE_FORMAT,
        });
    });

    it("should work without conversation history", async () => {
        const { provider, generate } = createProvider(
            JSON.stringify(inspectionResponse),
        );

        await understandIntent(provider, "Rename App.");

        const request = generate.mock.calls[0][0];

        expect(request.messages).toHaveLength(2);
        expect(request.messages[1]).toEqual({
            role: "user",
            content: "Rename App.",
        });
    });
});
