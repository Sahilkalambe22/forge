// path: packages\core\src\ai\llm\types.ts

export type LLMMessageRole =
    | "system"
    | "developer"
    | "user"
    | "assistant";

export interface LLMMessage {
    role: LLMMessageRole;
    content: string;
}

export interface LLMResponseFormat {
    name: string;
    schema: Record<string, unknown>;
    strict?: boolean;
}

export interface LLMRequest {
    messages: readonly LLMMessage[];
    responseFormat: LLMResponseFormat;
}

export interface LLMUsage {
    inputTokens: number;
    outputTokens: number;
}

export interface LLMResponse {
    content: string;
    usage?: LLMUsage;
}

export interface LLMConfig {
    model: string;
    timeoutMs: number;
}

export type LLMProviderErrorCode =
    | "authentication"
    | "rate_limit"
    | "timeout"
    | "network"
    | "invalid_response"
    | "provider";

export class LLMProviderError extends Error {
    constructor(
        message: string,
        readonly code: LLMProviderErrorCode,
        options?: ErrorOptions,
    ) {
        super(message, options);
        this.name = "LLMProviderError";
    }
}