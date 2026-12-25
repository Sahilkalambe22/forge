// path: packages\core\src\ai\llm\config.ts

import type { LLMConfig } from "./types.js";

const DEFAULT_MODEL = "gpt-4.1-mini";
const DEFAULT_TIMEOUT_MS = 30_000;

export function loadLLMConfig(
    env: NodeJS.ProcessEnv = process.env,
): LLMConfig {
    const model = env.OPENAI_MODEL?.trim() || DEFAULT_MODEL;

    const timeoutMs = env.FORGE_LLM_TIMEOUT_MS === undefined
        ? DEFAULT_TIMEOUT_MS
        : Number(env.FORGE_LLM_TIMEOUT_MS);

    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
        throw new Error(
            "FORGE_LLM_TIMEOUT_MS must be a positive number.",
        );
    }

    return {
        model,
        timeoutMs,
    };
}