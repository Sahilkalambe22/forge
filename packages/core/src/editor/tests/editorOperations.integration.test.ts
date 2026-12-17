// path: packages\core\src\editor\tests\editorOperations.integration.test.ts

import {
    mkdtemp,
    readFile,
    rm,
    writeFile,
    stat,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

import type { Operation } from "../../operations/index.js";
import type { Resolver } from "../../resolver/index.js";
import type { RepositoryIntelligence } from "../../intelligence/index.js";
import {
    ExecutorRegistry,
    RenameHandlerRegistry,
} from "../../pluginManager/registries/index.js";
import { Editor } from "../editor.js";
import { FileSystemWorkspace } from "../../workspace/fileSystemWorkspace.js";

describe("Editor operation integration", () => {
    it("executes and applies create, update, delete and move operations", async () => {
        const root = await mkdtemp(
            path.join(tmpdir(), "forge-editor-"),
        );

        const updatePath = path.join(root, "update.ts");
        const deletePath = path.join(root, "delete.ts");
        const movePath = path.join(root, "move.ts");

        const originalUpdate = "export const value = 1;";
        const updatedContent = "export const value = 2;";
        const deleteContent = "export const obsolete = true;";
        const moveContent = "export const unused = true;";

        try {
            await Promise.all([
                writeFile(updatePath, originalUpdate, "utf8"),
                writeFile(deletePath, deleteContent, "utf8"),
                writeFile(movePath, moveContent, "utf8"),
            ]);

            const documents = new Map([
                [
                    "update-entity",
                    {
                        file: {
                            path: updatePath,
                            relativePath: "update.ts",
                        },
                        content: originalUpdate,
                        imports: [],
                    },
                ],
                [
                    "delete-entity",
                    {
                        file: {
                            path: deletePath,
                            relativePath: "delete.ts",
                        },
                        content: deleteContent,
                        imports: [],
                    },
                ],
                [
                    "move-entity",
                    {
                        file: {
                            path: movePath,
                            relativePath: "move.ts",
                        },
                        content: moveContent,
                        imports: [],
                    },
                ],
            ]);

            const resolver = {
                resolveEntity: vi.fn((entityId: string) => {
                    const document = documents.get(entityId);

                    if (!document) {
                        return null;
                    }

                    const entity = {
                        id: entityId,
                        type: "file",
                        name: path.basename(document.file.path),
                        file: document.file.path,
                    };

                    return {
                        node: {
                            document,
                            entities: [entity],
                        },
                        entity,
                        symbol: null,
                    };
                }),

                resolveNode: vi.fn((node) => ({
                    node,
                    imports: [],
                    references: [],
                })),
            } as unknown as Resolver;

            const intelligence = {
                findFile: vi.fn(() => undefined),

                entities: {
                    isUnused: vi.fn(() => true),
                },

                files: {
                    isUnused: vi.fn(() => true),
                },

                entryPoints: {
                    has: vi.fn(() => false),
                },

                dependencies: {
                    findFileDependents: vi.fn(() => []),
                },
            } as unknown as RepositoryIntelligence;

            const editor = new Editor(
                root,
                resolver,
                intelligence,
                new RenameHandlerRegistry(),
                new ExecutorRegistry(),
            );

            const operations: Operation[] = [
                {
                    kind: "create",
                    data: {
                        path: "created.ts",
                        content: "export const created = true;",
                    },
                },
                {
                    kind: "update",
                    entityId: "update-entity",
                    data: {
                        type: "file-content",
                        content: updatedContent,
                    },
                },
                {
                    kind: "delete",
                    entityId: "delete-entity",
                    data: {
                        type: "file",
                    },
                },
                {
                    kind: "move",
                    entityId: "move-entity",
                    data: {
                        type: "file",
                        destination: "archive",
                    },
                },
            ];

            const results = operations.map((operation) =>
                editor.execute(operation),
            );

            for (const result of results) {
                expect(result.success).toBe(true);
                expect(result.diagnostics).toEqual([]);
            }

            const edits = results.flatMap((result) => result.edits);

            expect(edits).toHaveLength(5);

            const workspace = new FileSystemWorkspace(root);
            const applied = await workspace.apply(edits);

            expect(applied.applied).toBe(5);

            // Create
            expect(
                await readFile(
                    path.join(root, "created.ts"),
                    "utf8",
                ),
            ).toBe("export const created = true;");

            // Update
            expect(
                await readFile(updatePath, "utf8"),
            ).toBe(updatedContent);

            // Delete
            await expect(stat(deletePath)).rejects.toThrow();

            // Move
            expect(
                await readFile(
                    path.join(root, "archive", "move.ts"),
                    "utf8",
                ),
            ).toBe(moveContent);

            await expect(stat(movePath)).rejects.toThrow();
        } finally {
            await rm(root, {
                recursive: true,
                force: true,
            });
        }
    });
});
