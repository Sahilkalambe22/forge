// path: packages\core\src\ai\llm\providers\openai\openAIProvider.ts

import OpenAI from "openai";

import type { LLMProvider } from "../../provider.js";
import {
    LLMProviderError,
    type LLMConfig,
    type LLMProviderErrorCode,
    type LLMRequest,
    type LLMResponse,
} from "../../types.js";

export class OpenAIProvider implements LLMProvider {
    private readonly client: OpenAI;

    constructor(
        config: LLMConfig,
        apiKey = process.env.OPENAI_API_KEY,
    ) {
        if (!apiKey) {
            throw new LLMProviderError(
                "OPENAI_API_KEY is not configured.",
                "authentication",
            );
        }

        this.client = new OpenAI({
            apiKey,
            timeout: config.timeoutMs,
        });

        this.model = config.model;
    }

    private readonly model: string;

    async generate(
        request: LLMRequest,
    ): Promise<LLMResponse> {
        try {
            const response = await this.client.responses.create({
                model: this.model,
                input: request.messages.map(
                    ({ role, content }) => ({
                        role,
                        content,
                    }),
                ),
                text: {
                    format: {
                        type: "json_schema",
                        name: request.responseFormat.name,
                        schema: request.responseFormat.schema,
                        strict: request.responseFormat.strict ?? true,
                    },
                },
            });

            if (!response.output_text) {
                throw new LLMProviderError(
                    "OpenAI returned an empty response.",
                    "invalid_response",
                );
            }

            return {
                content: response.output_text,
                usage: response.usage
                    ? {
                        inputTokens: response.usage.input_tokens,
                        outputTokens: response.usage.output_tokens,
                    }
                    : undefined,
            };
        } catch (error) {
            if (error instanceof LLMProviderError) {
                throw error;
            }

            throw this.normalizeError(error);
        }
    }

    private normalizeError(error: unknown): LLMProviderError {
        if (!(error instanceof Error)) {
            return new LLMProviderError(
                "Unknown OpenAI provider error.",
                "provider",
            );
        }

        const status = (
            error as Error & { status?: number }
        ).status;

        let code: LLMProviderErrorCode = "provider";

        if (status === 401 || status === 403) {
            code = "authentication";
        } else if (status === 429) {
            code = "rate_limit";
        } else if (error.name.includes("Timeout")) {
            code = "timeout";
        } else if (error.name.includes("Connection")) {
            code = "network";
        }

        return new LLMProviderError(
            error.message,
            code,
            { cause: error },
        );
    }
}
