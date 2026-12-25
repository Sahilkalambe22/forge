// path: packages\core\src\ai\llm\providers\openai\openAIProvider.test.ts

import { beforeEach, describe, expect, it, vi } from "vitest";

const { createMock } = vi.hoisted(() => ({
    createMock: vi.fn(),
}));

vi.mock("openai", () => ({
    default: class OpenAI {
        responses = {
            create: createMock,
        };

        constructor() {}
    },
}));

import { OpenAIProvider } from "./openAIProvider.js";
import { LLMProviderError } from "../../types.js";
import type { LLMRequest } from "../../types.js";

const config = {
    model: "test-model",
    timeoutMs: 5000,
};

const request: LLMRequest = {
    messages: [
        {
            role: "system",
            content: "Return valid JSON.",
        },
        {
            role: "user",
            content: "Create a calculator.",
        },
    ],
    responseFormat: {
        name: "test_response",
        schema: {
            type: "object",
            properties: {
                result: { type: "string" },
            },
            required: ["result"],
            additionalProperties: false,
        },
    },
};

function createResponse(
    outputText = '{"result":"success"}',
    usage = {
        input_tokens: 10,
        output_tokens: 20,
    },
) {
    return {
        output_text: outputText,
        usage,
    };
}

describe("OpenAIProvider", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should initialize with an API key", () => {
        const provider = new OpenAIProvider(
            config,
            "test-api-key",
        );

        expect(provider).toBeInstanceOf(OpenAIProvider);
    });

    it("should reject missing API keys", () => {
        expect(
            () => new OpenAIProvider(config, ""),
        ).toThrowError(
            expect.objectContaining({
                name: "LLMProviderError",
                code: "authentication",
            }),
        );
    });

    it("should return generated content and usage", async () => {
        createMock.mockResolvedValue(
            createResponse(),
        );

        const provider = new OpenAIProvider(
            config,
            "test-api-key",
        );

        const result = await provider.generate(request);

        expect(result).toEqual({
            content: '{"result":"success"}',
            usage: {
                inputTokens: 10,
                outputTokens: 20,
            },
        });
    });

    it("should send the expected request to OpenAI", async () => {
        createMock.mockResolvedValue(createResponse());

        const provider = new OpenAIProvider(
            config,
            "test-api-key",
        );

        await provider.generate(request);

        expect(createMock).toHaveBeenCalledWith({
            model: "test-model",
            input: [
                {
                    role: "system",
                    content: "Return valid JSON.",
                },
                {
                    role: "user",
                    content: "Create a calculator.",
                },
            ],
            text: {
                format: {
                    type: "json_schema",
                    name: "test_response",
                    schema: request.responseFormat.schema,
                    strict: true,
                },
            },
        });
    });

    it("should reject empty responses", async () => {
        createMock.mockResolvedValue(
            createResponse(""),
        );

        const provider = new OpenAIProvider(
            config,
            "test-api-key",
        );

        await expect(
            provider.generate(request),
        ).rejects.toMatchObject({
            name: "LLMProviderError",
            code: "invalid_response",
        });
    });

    it("should normalize authentication errors", async () => {
        const error = Object.assign(
            new Error("Invalid API key"),
            { status: 401 },
        );

        createMock.mockRejectedValue(error);

        const provider = new OpenAIProvider(
            config,
            "test-api-key",
        );

        await expect(
            provider.generate(request),
        ).rejects.toMatchObject({
            name: "LLMProviderError",
            code: "authentication",
        });
    });

    it("should normalize rate-limit errors", async () => {
        const error = Object.assign(
            new Error("Rate limit exceeded"),
            { status: 429 },
        );

        createMock.mockRejectedValue(error);

        const provider = new OpenAIProvider(
            config,
            "test-api-key",
        );

        await expect(
            provider.generate(request),
        ).rejects.toMatchObject({
            name: "LLMProviderError",
            code: "rate_limit",
        });
    });

    it("should normalize timeout errors", async () => {
        const error = new Error("Request timed out");
        error.name = "APIConnectionTimeoutError";

        createMock.mockRejectedValue(error);

        const provider = new OpenAIProvider(
            config,
            "test-api-key",
        );

        await expect(
            provider.generate(request),
        ).rejects.toMatchObject({
            name: "LLMProviderError",
            code: "timeout",
        });
    });

    it("should normalize network errors", async () => {
        const error = new Error("Connection failed");
        error.name = "APIConnectionError";

        createMock.mockRejectedValue(error);

        const provider = new OpenAIProvider(
            config,
            "test-api-key",
        );

        await expect(
            provider.generate(request),
        ).rejects.toMatchObject({
            name: "LLMProviderError",
            code: "network",
        });
    });

    it("should preserve the original error as cause", async () => {
        const originalError = new Error("Provider failure");

        createMock.mockRejectedValue(originalError);

        const provider = new OpenAIProvider(
            config,
            "test-api-key",
        );

        try {
            await provider.generate(request);
            expect.fail("Expected provider error");
        } catch (error) {
            expect(error).toBeInstanceOf(LLMProviderError);
            expect((error as LLMProviderError).cause)
                .toBe(originalError);
        }
    });
});
