// path: packages\core\src\ai\llm\config.test.ts

import { describe, expect, it } from "vitest";

import { loadLLMConfig } from "./config.js";

describe("loadLLMConfig", () => {
    it("should use default configuration", () => {
        expect(loadLLMConfig({})).toEqual({
            model: "gpt-4.1-mini",
            timeoutMs: 30_000,
        });
    });

    it("should read custom model and timeout", () => {
        expect(
            loadLLMConfig({
                OPENAI_MODEL: "custom-model",
                FORGE_LLM_TIMEOUT_MS: "60000",
            }),
        ).toEqual({
            model: "custom-model",
            timeoutMs: 60_000,
        });
    });

    it("should use the default model when the value is empty", () => {
        expect(
            loadLLMConfig({
                OPENAI_MODEL: " ",
            }).model,
        ).toBe("gpt-4.1-mini");
    });

    it("should reject invalid timeout values", () => {
        expect(() =>
            loadLLMConfig({
                FORGE_LLM_TIMEOUT_MS: "invalid",
            }),
        ).toThrow(
            "FORGE_LLM_TIMEOUT_MS must be a positive number.",
        );
    });

    it("should reject zero or negative timeout values", () => {
        expect(() =>
            loadLLMConfig({
                FORGE_LLM_TIMEOUT_MS: "0",
            }),
        ).toThrow();

        expect(() =>
            loadLLMConfig({
                FORGE_LLM_TIMEOUT_MS: "-100",
            }),
        ).toThrow();
    });
});