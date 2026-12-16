// path: packages\core\src\editor\executors\renameExecutor.test.ts


import { describe, expect, it, vi } from "vitest";

import { RenameExecutor } from "./renameExecutor.js";
import type { ExecutionContext } from "../context.js";
import { parseDocument } from "../../parser/parser.js";
import { traverse } from "../../parser/ast/index.js";
import type { CodeSymbol } from "../../symbols/index.js";
import type { Document } from "../../parser/types.js";
import {
    createComponentEntity,
    createGraphNode,
    createRepositoryGraph,
    createRepositoryIntelligence,
} from "../../testing/fixtures.js";
import { Resolver } from "../../resolver/index.js";

function createExecutor(source: string) {
    const document: Document = {
        file: {
            path: "/project/App.tsx",
            relativePath: "App.tsx",
            extension: ".tsx",
            size: source.length,
        },
        content: source,
        language: "tsx",
    };

    const parsed = parseDocument(document);

    if (!parsed) {
        throw new Error("Failed to parse test document.");
    }

    let location: CodeSymbol["location"] | undefined;

    traverse(parsed.ast, {
        VariableDeclarator(path) {
            if (
                path.node.id.type === "Identifier" &&
                path.node.id.name === "App"
            ) {
                location = path.node.id.loc ?? undefined;
            }
        },
    });

    if (!location) {
        throw new Error("Could not find App declaration.");
    }

    const symbol: CodeSymbol = {
        id: "App",
        name: "App",
        kind: "variable",
        exported: false,
        defaultExport: false,
        location,
    };

    const handler = vi.fn(() => ({
        success: true,
        edits: [],
        diagnostics: [],
    }));

    const context = {
        resolver: {
            resolveEntity: vi.fn().mockReturnValue({
                node: { document: parsed },
                entity: {
                    id: "App",
                    type: "component",
                    name: "App",
                    file: "App.tsx",
                },
                symbol,
            }),
        },
        intelligence: {},
        renameHandlers: {
            get: vi.fn().mockReturnValue(handler),
        },
    } as unknown as ExecutionContext;

    return {
        executor: new RenameExecutor(context),
        handler,
    };
}

describe("RenameExecutor", () => {
    it("rejects a rename when the target already exists in the same scope", () => {
        const { executor, handler } = createExecutor(`
            const App = {};
            const AppTest = {};
        `);

        const result = executor.execute({
            kind: "rename",
            entityId: "App",
            data: {
                newName: "AppTest",
            },
        });

        expect(result.success).toBe(false);
        expect(result.edits).toHaveLength(0);
        expect(result.diagnostics[0]).toContain("already exists");
        expect(handler).not.toHaveBeenCalled();
    });

    it("allows a rename when the target is unused in the same scope", () => {
        const { executor, handler } = createExecutor(`
            const App = {};
        `);

        const result = executor.execute({
            kind: "rename",
            entityId: "App",
            data: {
                newName: "NewApp",
            },
        });

        expect(result.success).toBe(true);
        expect(handler).toHaveBeenCalledOnce();
    });
    it("allows a rename when the target exists only in a nested scope", () => {
        const { executor, handler } = createExecutor(`
            const App = {};

            function Example() {
                const AppTest = {};
            }
        `);

        const result = executor.execute({
            kind: "rename",
            entityId: "App",
            data: {
                newName: "AppTest",
            },
        });

        expect(result.success).toBe(true);
        expect(handler).toHaveBeenCalledOnce();
    });

    it("rejects a rename that collides with an imported binding in another file", () => {
        const entity = createComponentEntity({
            name: "App",
            file: "src/App.tsx",
        });

        const appNode = createGraphNode("src/App.tsx", {
            content: `export const App = {};`,
            entities: [entity],
        });

        const homeNode = createGraphNode("src/Home.tsx", {
            content: `
            import { App } from "./App";

            const Dashboard = {};

            console.log(App, Dashboard);
        `,
        });

        const graph = createRepositoryGraph([appNode, homeNode]);
        const intelligence = createRepositoryIntelligence(graph);
        const resolver = new Resolver(graph);

        const handler = vi.fn(() => ({
            success: true,
            edits: [],
            diagnostics: [],
        }));

        const context = {
            resolver,
            intelligence,
            renameHandlers: {
                get: vi.fn().mockReturnValue(handler),
            },
        } as unknown as ExecutionContext;

        const executor = new RenameExecutor(context);

        const result = executor.execute({
            kind: "rename",
            entityId: entity.id,
            data: {
                newName: "Dashboard",
            },
        });

        expect(result.success).toBe(false);
        expect(result.edits).toHaveLength(0);
        expect(result.diagnostics[0]).toContain("already exists");
        expect(handler).not.toHaveBeenCalled();
    });

});