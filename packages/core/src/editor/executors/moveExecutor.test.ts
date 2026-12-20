// path: packages\core\src\editor\executors\moveExecutor.test.ts

import { describe, it, expect, vi, beforeEach } from "vitest";
import path from "node:path";

import { MoveExecutor } from "./moveExecutor.js";

import type { ExecutionContext } from "../context.js";
import type { MoveOperation } from "../../operations/index.js";
import type { GraphNode } from "../../graph/index.js";
import type { ResolvedImport } from "../../resolver/index.js";

const projectRoot = path.resolve("/test/project");

const sourcePath = path.join(
    projectRoot,
    "src",
    "unused.ts",
);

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

function createNode(
    filePath: string,
    relativePath: string,
    content: string,
    language: "typescript" | "tsx" = "typescript",
): GraphNode {
    return {
        document: {
            file: {
                path: filePath,
                relativePath,
                extension: path.extname(filePath),
                size: content.length,
            },
            content,
            language,
            imports: [],
            exports: [],
            metadata: {},
            ast: {} as never,
        },
        entities: [],
        symbols: {} as never,
        references: {} as never,
    } as unknown as GraphNode;
}

function createContext(
    options: {
        resolved?: boolean;
        existingDestination?: boolean;
        isEntryPoint?: boolean;
        multipleEntities?: boolean;
        dependents?: GraphNode[];
        sourceImports?: ResolvedImport[];
        dependentImports?: ResolvedImport[];
    } = {},
): ExecutionContext {
    const {
        resolved = true,
        existingDestination = false,
        isEntryPoint = false,
        multipleEntities = false,
        dependents = [],
        sourceImports = [],
        dependentImports = [],
    } = options;

    const sourceNode = createNode(
        sourcePath,
        "src/unused.ts",
        content,
    );

    sourceNode.entities = [
        {
            id: "entity-1",
            type: "file",
            name: "unused.ts",
            file: sourcePath,
        },
    ];

    if (multipleEntities) {
        sourceNode.entities.push({
            id: "entity-2",
            type: "component",
            name: "Other",
            file: sourcePath,
        });
    }

    return {
        projectRoot,

        resolver: {
            resolveEntity: vi.fn(() =>
                resolved
                    ? {
                        node: sourceNode,
                        entity: sourceNode.entities[0],
                        symbol: null,
                    }
                    : null,
            ),

            resolveNode: vi.fn((node: GraphNode) => ({
                node,
                imports:
                    node.document.file.path === sourcePath
                        ? sourceImports
                        : dependentImports,
                references: [],
            })),
        } as unknown as ExecutionContext["resolver"],

        intelligence: {
            findFile: vi.fn((filePath: string) =>
                existingDestination &&
                    filePath === destinationPath
                    ? {}
                    : undefined,
            ),

            dependencies: {
                findFileDependents: vi.fn(() => dependents),
            },

            entryPoints: {
                has: vi.fn(() => isEntryPoint),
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
        context = createContext({
            resolved: false,
        });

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

    it("rejects entry point files", () => {
        context = createContext({
            isEntryPoint: true,
        });

        executor = new MoveExecutor(context);

        const result = executor.execute(createOperation());

        expect(result.success).toBe(false);
        expect(result.edits).toEqual([]);

        expect(result.diagnostics).toContain(
            "Cannot move an entry point file.",
        );
    });

    it("rejects moving a file to its current directory", () => {
        const result = executor.execute(
            createOperation("src"),
        );

        expect(result.success).toBe(false);
        expect(result.edits).toEqual([]);
    });

    it("updates relative imports in dependent files", () => {
        const dependentPath = path.join(
            projectRoot,
            "src",
            "Home.tsx",
        );

        const dependentNode = createNode(
            dependentPath,
            "src/Home.tsx",
            'import Button from "./unused";',
            "tsx",
        );

        const resultSourceNode = createNode(
            sourcePath,
            "src/unused.ts",
            content,
        );

        context = createContext({
            dependents: [dependentNode],
            dependentImports: [
                {
                    source: "./unused",
                    target: resultSourceNode,
                },
            ],
        });

        executor = new MoveExecutor(context);

        const result = executor.execute(createOperation());

        expect(result.success).toBe(true);

        const importerEdit = result.edits.find(
            edit => edit.path === dependentPath,
        );

        expect(importerEdit?.updated).toContain(
            'import Button from "../archive/unused";',
        );
    });

    it("updates relative imports inside the moved file", () => {
        const movedContent =
            'import { helper } from "./helper";\nexport { helper };';

        const helperNode = createNode(
            path.join(projectRoot, "src", "helper.ts"),
            "src/helper.ts",
            "export const helper = true;",
        );

        const sourceNode = createNode(
            sourcePath,
            "src/unused.ts",
            movedContent,
        );

        sourceNode.entities = [
            {
                id: "entity-1",
                type: "file",
                name: "unused.ts",
                file: sourcePath,
            },
        ];

        context = createContext({
            sourceImports: [
                {
                    source: "./helper",
                    target: helperNode,
                },
            ],
        });

        vi.mocked(
            context.resolver.resolveEntity,
        ).mockReturnValue({
            node: sourceNode,
            entity: sourceNode.entities[0],
            symbol: null,
        });

        executor = new MoveExecutor(context);

        const result = executor.execute(createOperation());

        expect(result.success).toBe(true);

        const destinationEdit = result.edits.find(
            edit => edit.path === destinationPath,
        );

        expect(destinationEdit?.updated).toContain(
            'from "../src/helper"',
        );
    });
    it("rejects files with unresolved relative imports", () => {
        context = createContext({
            sourceImports: [
                { source: "./missing", target: null },
            ],
        });

        executor = new MoveExecutor(context);

        const result = executor.execute(createOperation());

        expect(result.success).toBe(false);
        expect(result.edits).toEqual([]);
        expect(result.diagnostics).toContain(
            "Cannot safely move a file with unresolved relative imports.",
        );
    });
    it("rejects moving a file containing multiple entities", () => {
        context = createContext({
            multipleEntities: true,
        });

        executor = new MoveExecutor(context);

        const result = executor.execute(createOperation());

        expect(result.success).toBe(false);
        expect(result.edits).toEqual([]);
        expect(result.diagnostics).toContain(
            `Cannot move a file containing multiple entities: ${sourcePath}`,
        );
    });
});
