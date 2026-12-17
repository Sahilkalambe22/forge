// path: packages\core\src\editor\executors\deleteExecutor.test.ts

import { describe, expect, it, vi } from "vitest";

import type { Resolver } from "../../resolver/index.js";
import type { Operation } from "../../operations/index.js";
import type { ExecutionContext } from "../context.js";
import { DeleteExecutor } from "./deleteExecutor.js";

function createContext(
    resolved: ReturnType<Resolver["resolveEntity"]> = {
        node: {
            document: {
                file: {
                    path: "/project/src/App.tsx",
                },
                content: "const App = () => <div />;",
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

describe("DeleteExecutor", () => {
    it("supports file deletion operations", () => {
        const executor = new DeleteExecutor(createContext());

        const operation = {
            kind: "delete",
            entityId: "file:App",
            data: {
                type: "file",
            },
        } as Operation;

        expect(executor.supports(operation)).toBe(true);
    });

    it("does not support plugin-specific delete operations", () => {
        const executor = new DeleteExecutor(createContext());

        const operation = {
            kind: "delete",
            entityId: "component:App",
        } as Operation;

        expect(executor.supports(operation)).toBe(false);
    });

    it("does not support delete operations with an unknown type", () => {
        const executor = new DeleteExecutor(createContext());

        const operation = {
            kind: "delete",
            entityId: "file:App",
            data: {
                type: "unknown",
            },
        } as Operation;

        expect(executor.supports(operation)).toBe(false);
    });

    it("uses the resolved document path", () => {
        const executor = new DeleteExecutor(createContext());

        const result = executor.execute({
            kind: "delete",
            entityId: "file:App",
            data: {
                type: "file",
            },
        } as Operation);

        expect(result.success).toBe(true);
        expect(result.edits[0]?.path).toBe(
            "/project/src/App.tsx",
        );
    });

    it("preserves original content for rollback", () => {
        const executor = new DeleteExecutor(createContext());

        const result = executor.execute({
            kind: "delete",
            entityId: "file:App",
            data: {
                type: "file",
            },
        } as Operation);

        expect(result.edits[0]?.original).toBe(
            "const App = () => <div />;",
        );
    });

    it("marks the edit as a deletion", () => {
        const executor = new DeleteExecutor(createContext());

        const result = executor.execute({
            kind: "delete",
            entityId: "file:App",
            data: {
                type: "file",
            },
        } as Operation);

        expect(result.edits[0]?.delete).toBe(true);
        expect(result.edits[0]?.updated).toBe("");
    });

    it("rejects an unknown entity", () => {
        const executor = new DeleteExecutor(createContext(null));

        const result = executor.execute({
            kind: "delete",
            entityId: "unknown",
            data: {
                type: "file",
            },
        } as Operation);

        expect(result.success).toBe(false);
        expect(result.edits).toHaveLength(0);
        expect(result.diagnostics[0]).toContain(
            "Unable to resolve entity",
        );
    });

    it("rejects unsupported delete operations", () => {
        const executor = new DeleteExecutor(createContext());

        const result = executor.execute({
            kind: "delete",
            entityId: "component:App",
        } as Operation);

        expect(result.success).toBe(false);
        expect(result.edits).toHaveLength(0);
    });
});
