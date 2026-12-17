// path: packages\core\src\editor\executors\updateExecutor.test.ts

import { describe, expect, it, vi } from "vitest";

import type { Operation } from "../../operations/index.js";
import type { ExecutionContext } from "../context.js";
import type { Resolver } from "../../resolver/index.js";
import { UpdateExecutor } from "./updateExecutor.js";

function createContext(
    resolved: ReturnType<Resolver["resolveEntity"]> = {
        node: {
            document: {
                file: {
                    path: "/project/config.json",
                },
                content: '{"name":"forge"}',
                language: "json",
            },
        },
    } as ReturnType<Resolver["resolveEntity"]>,
): ExecutionContext {
    return {
        projectRoot: "/project",
        resolver: {
            resolveEntity: vi.fn(() => resolved),
        } as unknown as Resolver,
        intelligence: {} as ExecutionContext["intelligence"],
        renameHandlers: {} as ExecutionContext["renameHandlers"],
    };
}

describe("UpdateExecutor", () => {
    it("supports file-content update operations", () => {
        const executor = new UpdateExecutor(createContext());

        const operation = {
            kind: "update",
            entityId: "component:App",
            data: {
                type: "file-content",
                content: "updated content",
            },
        } as Operation;

        expect(executor.supports(operation)).toBe(true);
    });

    it("does not support plugin-specific update operations", () => {
        const executor = new UpdateExecutor(createContext());

        const expressOperation = {
            kind: "update",
            entityId: "route:GET:/users",
            data: {
                type: "express-route",
                method: "POST",
                path: "/users",
            },
        } as Operation;

        const reactOperation = {
            kind: "update",
            entityId: "component:Button",
            data: {
                type: "react-component-prop",
                prop: "status: string",
            },
        } as Operation;

        expect(executor.supports(expressOperation)).toBe(false);
        expect(executor.supports(reactOperation)).toBe(false);
    });

    it("does not support update operations with invalid content", () => {
        const executor = new UpdateExecutor(createContext());

        const operation = {
            kind: "update",
            entityId: "component:App",
            data: {
                type: "file-content",
                content: 123,
            },
        } as Operation;

        expect(executor.supports(operation)).toBe(false);
    });

    it("uses the resolved document path", () => {
        const executor = new UpdateExecutor(createContext());

        const result = executor.execute({
            kind: "update",
            entityId: "component:App",
            data: {
                type: "file-content",
                content: "updated content",
            },
        } as Operation);

        expect(result.edits[0]?.path).toBe("/project/config.json");
    });

    it("preserves the original document content", () => {
        const executor = new UpdateExecutor(createContext());

        const result = executor.execute({
            kind: "update",
            entityId: "component:App",
            data: {
                type: "file-content",
                content: "updated content",
            },
        } as Operation);

        expect(result.edits[0]?.original).toBe('{"name":"forge"}');
    });

    it("uses the requested updated content", () => {
        const executor = new UpdateExecutor(createContext());

        const result = executor.execute({
            kind: "update",
            entityId: "component:App",
            data: {
                type: "file-content",
                content: "updated content",
            },
        } as Operation);

        expect(result.edits[0]?.updated).toBe("updated content");
    });

    it("rejects an unknown entity", () => {
        const executor = new UpdateExecutor(createContext(null));

        const result = executor.execute({
            kind: "update",
            entityId: "unknown",
            data: {
                type: "file-content",
                content: "updated content",
            },
        } as Operation);

        expect(result.success).toBe(false);
        expect(result.edits).toHaveLength(0);
        expect(result.diagnostics[0]).toContain(
            "Unable to resolve entity",
        );
    });

    it("rejects invalid content", () => {
        const executor = new UpdateExecutor(createContext());

        const result = executor.execute({
            kind: "update",
            entityId: "component:App",
            data: {
                type: "file-content",
                content: 123,
            },
        } as Operation);

        expect(result.success).toBe(false);
        expect(result.diagnostics[0]).toContain(
            "valid string content",
        );
    });

    it("rejects generic updates to source files", () => {
        const context = createContext({
            node: {
                document: {
                    file: {
                        path: "/project/src/App.tsx",
                    },
                    content: "const App = () => <div />;",
                    language: "tsx",
                },
            },
        } as ReturnType<Resolver["resolveEntity"]>);

        const result = new UpdateExecutor(context).execute({
            kind: "update",
            entityId: "component:App",
            data: {
                type: "file-content",
                content: "const App = () => null;",
            },
        } as Operation);

        expect(result.success).toBe(false);
        expect(result.edits).toHaveLength(0);
        expect(result.diagnostics[0]).toContain(
            "AST-based operation",
        );
    });
});
