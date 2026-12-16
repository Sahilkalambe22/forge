// path: packages\core\src\editor\tests\editor.test.ts

import { describe, expect, it } from "vitest";

import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { CreateOperation } from "../../operations/index.js";
import {
    ExecutorRegistry,
    RenameHandlerRegistry,
} from "../../pluginManager/registries/index.js";
import type { Resolver } from "../../resolver/index.js";
import { Editor } from "../editor.js";

describe("Editor", () => {
    it("dispatches plugin-provided executors", () => {
        const executors = new ExecutorRegistry();
        const resolver = {} as Resolver;
        const intelligence = {} as RepositoryIntelligence;

        executors.register({
            supports(_context, operation) {
                return operation.kind === "create";
            },

            execute(context, operation) {
                expect(context.resolver).toBe(resolver);
                expect(context.intelligence).toBe(intelligence);
                expect(operation.kind).toBe("create");

                return {
                    success: true,
                    edits: [],
                    diagnostics: [],
                };
            },
        });

        const editor = new Editor(
            "repo",
            resolver,
            intelligence,
            new RenameHandlerRegistry(),
            executors,
        );

        const operation: CreateOperation = {
            kind: "create",
            data: {},
        };

        expect(editor.execute(operation)).toEqual({
            success: true,
            edits: [],
            diagnostics: [],
        });
    });

    it("rejects operations claimed by multiple executors", () => {
        const executors = new ExecutorRegistry();
        const resolver = {} as Resolver;
        const intelligence = {} as RepositoryIntelligence;

        const executor = {
            supports: (_context: unknown, operation: { kind: string }) =>
                operation.kind === "create",
            execute: () => ({
                success: true,
                edits: [],
                diagnostics: [],
            }),
        };

        executors.register(executor as never);
        executors.register({ ...executor } as never);

        const editor = new Editor(
            "repo",
            resolver,
            intelligence,
            new RenameHandlerRegistry(),
            executors,
        );

        const result = editor.execute({
            kind: "create",
            data: {},
        });

        expect(result.success).toBe(false);
        expect(result.edits).toHaveLength(0);
        expect(result.diagnostics[0]).toContain(
            "Ambiguous operation",
        );
    });

    it("returns a failure when no executor supports an operation", () => {
        const editor = new Editor(
            "repo",
            {} as Resolver,
            {} as RepositoryIntelligence,
            new RenameHandlerRegistry(),
            new ExecutorRegistry(),
        );

        const result = editor.execute({
            kind: "create",
            data: {},
        });

        expect(result).toEqual({
            success: false,
            edits: [],
            diagnostics: [
                "Unsupported operation: create",
            ],
        });
    });

});
