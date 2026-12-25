// path: packages\core\src\ai\contracts\responseSchema.ts

import type { LLMResponseFormat } from "../llm/types.js";

const targetSchema = {
    type: "object",
    properties: {
        type: { type: "string" },
        name: { type: "string" },
    },
    required: ["type", "name"],
    additionalProperties: false,
};

const plannerTaskSchema = {
    anyOf: [
        {
            type: "object",
            properties: {
                intent: { type: "string", enum: ["rename"] },
                target: targetSchema,
                parameters: {
                    type: "object",
                    properties: {
                        newName: { type: "string" },
                    },
                    required: ["newName"],
                    additionalProperties: false,
                },
            },
            required: ["intent", "target", "parameters"],
            additionalProperties: false,
        },
        {
            type: "object",
            properties: {
                intent: { type: "string", enum: ["create"] },
                target: targetSchema,
                parameters: {
                    type: "object",
                    properties: {},
                    required: [],
                    additionalProperties: false,
                },
            },
            required: ["intent", "target", "parameters"],
            additionalProperties: false,
        },
        {
            type: "object",
            properties: {
                intent: { type: "string", enum: ["update"] },
                target: targetSchema,
                parameters: {
                    type: "object",
                    properties: {},
                    required: [],
                    additionalProperties: false,
                },
            },
            required: ["intent", "target", "parameters"],
            additionalProperties: false,
        },
        {
            type: "object",
            properties: {
                intent: { type: "string", enum: ["move"] },
                target: targetSchema,
                parameters: {
                    type: "object",
                    properties: {
                        destination: { type: "string" },
                    },
                    required: ["destination"],
                    additionalProperties: false,
                },
            },
            required: ["intent", "target", "parameters"],
            additionalProperties: false,
        },
        {
            type: "object",
            properties: {
                intent: { type: "string", enum: ["delete"] },
                target: targetSchema,
            },
            required: ["intent", "target"],
            additionalProperties: false,
        },
    ],
};

const taskSchema = {
    type: "object",
    properties: {
        id: { type: "string" },
        description: { type: "string" },
        dependsOn: {
            type: "array",
            items: { type: "string" },
        },
        task: plannerTaskSchema,
    },
    required: ["id", "description", "dependsOn", "task"],
    additionalProperties: false,
};

const querySchemas = [
    {
        type: "object",
        properties: {
            kind: { type: "string", enum: ["entity_by_name"] },
            name: { type: "string" },
            entityType: { type: ["string", "null"] },
        },
        required: ["kind", "name", "entityType"],
        additionalProperties: false,
    },
    {
        type: "object",
        properties: {
            kind: { type: "string", enum: ["entities_by_type"] },
            entityType: { type: "string" },
        },
        required: ["kind", "entityType"],
        additionalProperties: false,
    },
    {
        type: "object",
        properties: {
            kind: { type: "string", enum: ["file_by_path"] },
            path: { type: "string" },
        },
        required: ["kind", "path"],
        additionalProperties: false,
    },
    {
        type: "object",
        properties: {
            kind: { type: "string", enum: ["file_dependencies"] },
            path: { type: "string" },
        },
        required: ["kind", "path"],
        additionalProperties: false,
    },
    {
        type: "object",
        properties: {
            kind: { type: "string", enum: ["file_dependents"] },
            path: { type: "string" },
        },
        required: ["kind", "path"],
        additionalProperties: false,
    },
    {
        type: "object",
        properties: {
            kind: { type: "string", enum: ["symbol_by_name"] },
            name: { type: "string" },
        },
        required: ["kind", "name"],
        additionalProperties: false,
    },
    {
        type: "object",
        properties: {
            kind: { type: "string", enum: ["symbols_by_kind"] },
            symbolKind: {
                type: "string",
                enum: [
                    "class",
                    "function",
                    "variable",
                    "interface",
                    "type",
                    "enum",
                ],
            },
        },
        required: ["kind", "symbolKind"],
        additionalProperties: false,
    },
    {
        type: "object",
        properties: {
            kind: { type: "string", enum: ["references_by_name"] },
            name: { type: "string" },
        },
        required: ["kind", "name"],
        additionalProperties: false,
    },
    {
        type: "object",
        properties: {
            kind: { type: "string", enum: ["references_by_file"] },
            path: { type: "string" },
        },
        required: ["kind", "path"],
        additionalProperties: false,
    },
    {
        type: "object",
        properties: {
            kind: { type: "string", enum: ["imports_for_file"] },
            path: { type: "string" },
        },
        required: ["kind", "path"],
        additionalProperties: false,
    },
    {
        type: "object",
        properties: {
            kind: { type: "string", enum: ["exports_for_file"] },
            path: { type: "string" },
        },
        required: ["kind", "path"],
        additionalProperties: false,
    },
    {
        type: "object",
        properties: {
            kind: { type: "string", enum: ["entry_points"] },
        },
        required: ["kind"],
        additionalProperties: false,
    },
];

export const AI_RESPONSE_SCHEMA = {
    type: "object",
    properties: {
        kind: {
            type: "string",
            enum: [
                "inspection_request",
                "plan_proposal",
                "clarification",
            ],
        },
        inspection: {
            anyOf: [
                {
                    type: "object",
                    properties: {
                        reason: { type: "string" },
                        queries: {
                            type: "array",
                            items: {
                                anyOf: querySchemas,
                            },
                        },
                    },
                    required: ["reason", "queries"],
                    additionalProperties: false,
                },
                { type: "null" },
            ],
        },
        proposal: {
            anyOf: [
                {
                    type: "object",
                    properties: {
                        summary: { type: "string" },
                        tasks: {
                            type: "array",
                            items: taskSchema,
                        },
                    },
                    required: ["summary", "tasks"],
                    additionalProperties: false,
                },
                { type: "null" },
            ],
        },
        clarification: {
            anyOf: [
                {
                    type: "object",
                    properties: {
                        question: { type: "string" },
                        reason: { type: "string" },
                    },
                    required: ["question", "reason"],
                    additionalProperties: false,
                },
                { type: "null" },
            ],
        },
    },
    required: [
        "kind",
        "inspection",
        "proposal",
        "clarification",
    ],
    additionalProperties: false,
} as const;

export const AI_RESPONSE_FORMAT: LLMResponseFormat = {
    name: "forge_ai_response",
    schema: AI_RESPONSE_SCHEMA,
    strict: true,
};
