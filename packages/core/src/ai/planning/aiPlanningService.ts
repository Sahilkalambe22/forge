// path: packages\core\src\ai\planning\aiPlanningService.ts

import type { LLMProvider, LLMMessage, LLMRequest } from "../llm/index.js";
import { AI_RESPONSE_FORMAT } from "../contracts/index.js";
import {
    parseAIResponse,
} from "../contracts/responseValidator.js";
import type { AIResponse } from "../contracts/response.js";

export type AIIntentResponse = Exclude<
    AIResponse,
    { kind: "plan_proposal" }
>;

const SYSTEM_PROMPT = `
You are the intent understanding layer of Forge, a repository-aware
coding agent.

Your responsibility is to understand the developer's request and
determine what repository information is needed before planning.

Return exactly one of these response kinds:

1. inspection_request:
   Request relevant repository information using supported queries.
   Explain why the information is needed.

2. clarification:
   Ask a focused question if the request is ambiguous or missing
   essential information.

Do not return plan_proposal at this stage.

Rules:
- Never invent repository files, symbols, entities, or dependencies.
- Do not assume repository structure.
- Request only information relevant to the developer's request.
- Prefer a small number of focused inspection queries.
- Ask for clarification when the target or requested behavior is unclear.
- Do not propose implementation changes yet.

Supported inspection query kinds:
entity_by_name, entities_by_type, file_by_path,
file_dependencies, file_dependents, symbol_by_name,
symbols_by_kind, references_by_name, references_by_file,
imports_for_file, exports_for_file, entry_points.
`;

export class AIPlanningError extends Error {
    constructor(message: string, options?: ErrorOptions) {
        super(message, options);
        this.name = "AIPlanningError";
    }
}

export async function understandIntent(
    provider: LLMProvider,
    request: string,
    history: readonly LLMMessage[] = [],
): Promise<AIIntentResponse> {
    if (!request.trim()) {
        throw new AIPlanningError(
            "Developer request must not be empty.",
        );
    }

    const llmRequest: LLMRequest = {
        messages: [
            {
                role: "system",
                content: SYSTEM_PROMPT,
            },
            ...history,
            {
                role: "user",
                content: request.trim(),
            },
        ],
        responseFormat: AI_RESPONSE_FORMAT,
    };

    const response = await provider.generate(llmRequest);
    const result = parseAIResponse(response.content);

    if (result.kind === "plan_proposal") {
        throw new AIPlanningError(
            "Plan proposals are not allowed before repository inspection.",
        );
    }

    return result;
}
