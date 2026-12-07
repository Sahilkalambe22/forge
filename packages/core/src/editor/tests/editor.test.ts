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
});
