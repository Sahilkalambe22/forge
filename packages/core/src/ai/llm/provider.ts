// path: packages\core\src\ai\llm\provider.ts

import type {
    LLMRequest,
    LLMResponse,
} from "./types.js";

export interface LLMProvider {
    generate(
        request: LLMRequest,
    ): Promise<LLMResponse>;
}