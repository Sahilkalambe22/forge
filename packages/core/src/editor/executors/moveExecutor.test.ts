// path: packages\core\src\editor\executors\moveExecutor.test.ts

import { describe, it, expect, vi, beforeEach } from "vitest";
import path from "node:path";

import { MoveExecutor } from "./moveExecutor.js";
import type { ExecutionContext } from "../context.js";
import type { MoveOperation } from "../../operations/index.js";

const projectRoot = path.resolve("/test/project");
const sourcePath = path.join(projectRoot, "src", "unused.ts");
const destinationPath = path.join(
    projectRoot,
    "archive",
    "unused.ts",
);

const content = "export const value = 42;";

function createOperation(
    destination = "archive",
    type = "file",
): MoveOperation {
    return {
        kind: "move",
        entityId: "entity-1",
        data: {
            type,
            destination,
        },
    };
}

function createContext(
    options: {
        resolved?: boolean;
        existingDestination?: boolean;
        isUnused?: boolean;
    } = {},
): ExecutionContext {
    const {
        resolved = true,
        existingDestination = false,
        isUnused = true,
    } = options;

    return {
        projectRoot,
        resolver: {
            resolveEntity: vi.fn(() =>
                resolved
                    ? {
                          node: {
                              document: {
                                  file: {
                                      path: sourcePath,
                                  },
                                  content,
                              },
                          },
                          entity: {
                              id: "entity-1",
                              type: "file",
                              name: "unused.ts",
                              file: sourcePath,
                          },
                          symbol: null,
                      }
                    : null,
            ),
        } as unknown as ExecutionContext["resolver"],

        intelligence: {
            findFile: vi.fn((filePath: string) =>
                existingDestination &&
                filePath === destinationPath
                    ? {}
                    : undefined,
            ),
            files: {
                isUnused: vi.fn(() => isUnused),
            },
        } as unknown as ExecutionContext["intelligence"],

        renameHandlers: {} as ExecutionContext["renameHandlers"],
    };
}

describe("MoveExecutor", () => {
    let context: ExecutionContext;
    let executor: MoveExecutor;

    beforeEach(() => {
        context = createContext();
        executor = new MoveExecutor(context);
    });

    it("supports generic file move operations", () => {
        expect(
            executor.supports(createOperation()),
        ).toBe(true);
    });

    it("does not support React component moves", () => {
        expect(
            executor.supports(
                createOperation("components", "react-component"),
            ),
        ).toBe(false);
    });

    it("does not support Express route moves", () => {
        expect(
            executor.supports(
                createOperation("routes.js", "express-route"),
            ),
        ).toBe(false);
    });

    it("creates the destination file with the original content", () => {
        const result = executor.execute(createOperation());

        expect(result.success).toBe(true);
        expect(result.edits).toContainEqual({
            path: destinationPath,
            original: "",
            updated: content,
            create: true,
        });
    });

    it("deletes the original source file", () => {
        const result = executor.execute(createOperation());

        expect(result.success).toBe(true);
        expect(result.edits).toContainEqual({
            path: sourcePath,
            original: content,
            updated: "",
            delete: true,
        });
    });

    it("resolves the source entity", () => {
        executor.execute(createOperation());

        expect(
            context.resolver.resolveEntity,
        ).toHaveBeenCalledWith("entity-1");
    });

    it("fails when the entity cannot be resolved", () => {
        context = createContext({ resolved: false });
        executor = new MoveExecutor(context);

        const result = executor.execute(createOperation());

        expect(result.success).toBe(false);
        expect(result.edits).toEqual([]);
        expect(result.diagnostics).toContain(
            "Unable to resolve entity: entity-1",
        );
    });

    it("rejects absolute destinations", () => {
        const result = executor.execute(
            createOperation(path.resolve("/outside")),
        );

        expect(result.success).toBe(false);
        expect(result.edits).toEqual([]);
    });

    it("rejects destinations containing parent traversal", () => {
        const result = executor.execute(
            createOperation("../outside"),
        );

        expect(result.success).toBe(false);
        expect(result.edits).toEqual([]);
    });

    it("rejects empty destinations", () => {
        const result = executor.execute(
            createOperation("   "),
        );

        expect(result.success).toBe(false);
        expect(result.edits).toEqual([]);
    });

    it("rejects an existing destination file", () => {
        context = createContext({
            existingDestination: true,
        });
        executor = new MoveExecutor(context);

        const result = executor.execute(createOperation());

        expect(result.success).toBe(false);
        expect(result.edits).toEqual([]);
    });

    it("rejects files that are imported or entry points", () => {
        context = createContext({ isUnused: false });
        executor = new MoveExecutor(context);

        const result = executor.execute(createOperation());

        expect(result.success).toBe(false);
        expect(result.edits).toEqual([]);
        expect(result.diagnostics).toContain(
            "Cannot move a file that is imported or is an entry point.",
        );
    });

    it("rejects moving a file to its current directory", () => {
        context = createContext();
        executor = new MoveExecutor(context);

        const result = executor.execute(
            createOperation("src"),
        );

        expect(result.success).toBe(false);
        expect(result.edits).toEqual([]);
    });
});
