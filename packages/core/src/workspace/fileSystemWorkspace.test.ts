// path: packages\core\src\workspace\fileSystemWorkspace.test.ts

import {
    chmod,
    mkdtemp,
    readFile,
    readdir,
    rename,
    rm,
    stat,
    symlink,
    writeFile,
    mkdir,
    rmdir,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { FileSystemWorkspace } from "./fileSystemWorkspace.js";
import { WorkspaceApplyError } from "./types.js";

describe("FileSystemWorkspace", () => {
    it("restores completed edits when a later write fails", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const file = path.join(directory, "example.ts");
        const existingFile = path.join(directory, "existing.ts");

        await writeFile(file, "before", "utf8");
        await writeFile(existingFile, "existing", "utf8");

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: file,
                        original: "before",
                        updated: "after",
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "new content",
                        create: true,
                    },
                ]),
            ).rejects.toThrow();

            expect(await readFile(file, "utf8")).toBe("before");
            expect(await readFile(existingFile, "utf8")).toBe("existing");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("does not overwrite an existing file during creation", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const file = path.join(directory, "Component.tsx");

        await writeFile(file, "existing", "utf8");

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: file,
                        original: "",
                        updated: "new component",
                        create: true,
                    },
                ]),
            ).rejects.toThrow();

            expect(await readFile(file, "utf8")).toBe("existing");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("creates a new file exclusively", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const file = path.join(directory, "Component.tsx");

        try {
            const result = await new FileSystemWorkspace(directory).apply([
                {
                    path: file,
                    original: "",
                    updated: "export default function Component() {}\n",
                    create: true,
                },
            ]);

            expect(result.applied).toBe(1);
            expect(await readFile(file, "utf8")).toBe(
                "export default function Component() {}\n",
            );
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("deletes a file and restores it when a later edit fails", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const file = path.join(directory, "Component.tsx");
        const existingFile = path.join(directory, "existing.ts");

        await writeFile(file, "before", "utf8");
        await writeFile(existingFile, "existing", "utf8");

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: file,
                        original: "before",
                        updated: "",
                        delete: true,
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "new content",
                        create: true,
                    },
                ]),
            ).rejects.toThrow();

            expect(await readFile(file, "utf8")).toBe("before");
            expect(await readFile(existingFile, "utf8")).toBe("existing");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("rejects conflicting edits before changing a file", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const file = path.join(directory, "Component.tsx");

        await writeFile(file, "before", "utf8");

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: file,
                        original: "before",
                        updated: "after one",
                    },
                    {
                        path: file,
                        original: "before",
                        updated: "after two",
                    },
                ]),
            ).rejects.toThrow(`Duplicate file edit path: ${file}`);

            expect(await readFile(file, "utf8")).toBe("before");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("rejects an edit when its source changed after planning", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const file = path.join(directory, "Component.tsx");

        await writeFile(file, "current", "utf8");

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: file,
                        original: "planned",
                        updated: "updated",
                    },
                ]),
            ).rejects.toThrow(`File changed since planning: ${file}`);

            expect(await readFile(file, "utf8")).toBe("current");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("rejects edits nested inside a file created by the same plan", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const file = path.join(directory, "Component.tsx");

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: file,
                        original: "",
                        updated: "component",
                        create: true,
                    },
                    {
                        path: path.join(file, "nested.ts"),
                        original: "",
                        updated: "nested",
                        create: true,
                    },
                ]),
            ).rejects.toThrow(
                "File edit path is nested inside a created file",
            );

            await expect(stat(file)).rejects.toThrow();
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("creates missing parent directories for a new file", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const file = path.join(
            directory,
            "src",
            "components",
            "Component.tsx",
        );

        try {
            await new FileSystemWorkspace(directory).apply([
                {
                    path: file,
                    original: "",
                    updated: "export default function Component() {}\n",
                    create: true,
                },
            ]);

            expect(await readFile(file, "utf8")).toBe(
                "export default function Component() {}\n",
            );
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("removes directories it created when a later edit fails", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const generatedDirectory = path.join(
            directory,
            "src",
            "components",
        );
        const file = path.join(generatedDirectory, "Component.tsx");
        const existingFile = path.join(directory, "existing.ts");

        await writeFile(existingFile, "existing", "utf8");

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: file,
                        original: "",
                        updated: "export default function Component() {}\n",
                        create: true,
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "new content",
                        create: true,
                    },
                ]),
            ).rejects.toThrow();

            await expect(stat(generatedDirectory)).rejects.toThrow();
            expect(await readFile(existingFile, "utf8")).toBe("existing");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("rejects edits outside the project root", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const outsideDirectory = await mkdtemp(
            path.join(tmpdir(), "forge-outside-"),
        );

        try {
            const outsideFile = path.join(outsideDirectory, "outside.ts");
            const original = "const value = 1;";

            await writeFile(outsideFile, original, "utf8");

            const workspace = new FileSystemWorkspace(directory);

            await expect(
                workspace.apply([
                    {
                        path: outsideFile,
                        original,
                        updated: "const value = 2;",
                    },
                ]),
            ).rejects.toThrow(/outside the project/i);

            expect(await readFile(outsideFile, "utf8")).toBe(original);
        } finally {
            await rm(directory, { recursive: true, force: true });
            await rm(outsideDirectory, { recursive: true, force: true });
        }
    });

    it("rejects edits that escape the project root through a symlink", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const outsideDirectory = await mkdtemp(
            path.join(tmpdir(), "forge-outside-"),
        );

        try {
            const outsideFile = path.join(outsideDirectory, "outside.ts");
            const link = path.join(directory, "external");
            const original = "const value = 1;";

            await writeFile(outsideFile, original, "utf8");
            await symlink(outsideDirectory, link, "junction");

            const workspace = new FileSystemWorkspace(directory);

            await expect(
                workspace.apply([
                    {
                        path: path.join(link, "outside.ts"),
                        original,
                        updated: "const value = 2;",
                    },
                ]),
            ).rejects.toThrow(/symlink/i);

            expect(await readFile(outsideFile, "utf8")).toBe(original);
        } finally {
            await rm(directory, { recursive: true, force: true });
            await rm(outsideDirectory, { recursive: true, force: true });
        }
    });

    it("rejects an edit marked as both create and delete", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: path.join(directory, "invalid.ts"),
                        original: "",
                        updated: "",
                        create: true,
                        delete: true,
                    },
                ]),
            ).rejects.toThrow(
                "File edit cannot be both a creation and a deletion.",
            );
        } finally {
            await rm(directory, { recursive: true, force: true });
        }
    });

    it("rejects creation with non-empty original content", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: path.join(directory, "invalid.ts"),
                        original: "existing",
                        updated: "new",
                        create: true,
                    },
                ]),
            ).rejects.toThrow(
                "Created file must have empty original content.",
            );
        } finally {
            await rm(directory, { recursive: true, force: true });
        }
    });

    it("rejects deletion with non-empty updated content", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: path.join(directory, "invalid.ts"),
                        original: "existing",
                        updated: "new",
                        delete: true,
                    },
                ]),
            ).rejects.toThrow(
                "Deleted file must have empty updated content.",
            );
        } finally {
            await rm(directory, { recursive: true, force: true });
        }
    });

    it("rejects an empty edit path", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: "",
                        original: "",
                        updated: "",
                    },
                ]),
            ).rejects.toThrow(
                "File edit path must be a non-empty string.",
            );
        } finally {
            await rm(directory, { recursive: true, force: true });
        }
    });

    it("updates an existing file safely", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const file = path.join(directory, "example.ts");

        await writeFile(file, "before", "utf8");

        try {
            const result = await new FileSystemWorkspace(directory).apply([
                {
                    path: file,
                    original: "before",
                    updated: "after",
                },
            ]);

            expect(result.applied).toBe(1);
            expect(await readFile(file, "utf8")).toBe("after");

            const files = await readdir(directory);
            expect(files).toEqual(["example.ts"]);
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("serializes concurrent applications and rejects stale edits", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );
        const file = path.join(directory, "example.ts");

        await writeFile(file, "before", "utf8");

        try {
            const workspace = new FileSystemWorkspace(directory);

            const first = workspace.apply([
                {
                    path: file,
                    original: "before",
                    updated: "first",
                },
            ]);

            const second = workspace.apply([
                {
                    path: file,
                    original: "before",
                    updated: "second",
                },
            ]);

            const results = await Promise.allSettled([
                first,
                second,
            ]);

            expect(results[0].status).toBe("fulfilled");
            expect(results[1].status).toBe("rejected");

            expect(await readFile(file, "utf8")).toBe("first");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });
    it("rolls back multiple completed edits when a later write fails", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const firstFile = path.join(directory, "first.ts");
        const secondFile = path.join(directory, "second.ts");
        const existingFile = path.join(directory, "existing.ts");

        await writeFile(firstFile, "first-before", "utf8");
        await writeFile(secondFile, "second-before", "utf8");
        await writeFile(existingFile, "existing", "utf8");

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: firstFile,
                        original: "first-before",
                        updated: "first-after",
                    },
                    {
                        path: secondFile,
                        original: "second-before",
                        updated: "second-after",
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "new content",
                        create: true,
                    },
                ]),
            ).rejects.toThrow();

            expect(await readFile(firstFile, "utf8")).toBe("first-before");
            expect(await readFile(secondFile, "utf8")).toBe("second-before");
            expect(await readFile(existingFile, "utf8")).toBe("existing");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });
    it("preserves file permissions when rolling back a deletion", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const deletedFile = path.join(directory, "deleted.ts");
        const existingFile = path.join(directory, "existing.ts");

        await writeFile(deletedFile, "original content", "utf8");
        await chmod(deletedFile, 0o640);
        const originalMode =
            (await stat(deletedFile)).mode & 0o777;
        await writeFile(existingFile, "existing content", "utf8");

        try {
            await expect(
                new FileSystemWorkspace(directory).apply([
                    {
                        path: deletedFile,
                        original: "original content",
                        updated: "",
                        delete: true,
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "new content",
                        create: true,
                    },
                ]),
            ).rejects.toThrow();

            expect(await readFile(deletedFile, "utf8")).toBe(
                "original content",
            );

            const restoredMode =
                (await stat(deletedFile)).mode & 0o777;

            expect(restoredMode).toBe(originalMode);
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("continues rollback and reports errors when one rollback fails", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const firstFile = path.join(directory, "first.ts");
        const secondFile = path.join(directory, "second.ts");
        const existingFile = path.join(directory, "existing.ts");

        await writeFile(firstFile, "first-before", "utf8");
        await writeFile(secondFile, "second-before", "utf8");
        await writeFile(existingFile, "existing", "utf8");

        let renameCalls = 0;

        const controlledRename: typeof rename = async (
            source,
            destination,
        ) => {
            renameCalls++;

            if (renameCalls === 3) {
                throw new Error("Rollback rename failed");
            }

            return rename(source, destination);
        };

        try {
            let caughtError: unknown;

            try {
                await new FileSystemWorkspace(
                    directory,
                    controlledRename,
                ).apply([
                    {
                        path: firstFile,
                        original: "first-before",
                        updated: "first-after",
                    },
                    {
                        path: secondFile,
                        original: "second-before",
                        updated: "second-after",
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "new content",
                        create: true,
                    },
                ]);
            } catch (error) {
                caughtError = error;
            }

            expect(caughtError).toBeInstanceOf(WorkspaceApplyError);

            const workspaceError = caughtError as WorkspaceApplyError;

            expect(workspaceError.applyError).toBeInstanceOf(Error);

            expect(workspaceError.recoveryFailures).toHaveLength(1);

            expect(workspaceError.recoveryFailures[0]).toMatchObject({
                operation: "restore-file",
                path: secondFile,
                error: {
                    message: "Rollback rename failed",
                },
            });

            expect(workspaceError.potentiallyUnrecoveredPaths).toEqual([
                secondFile,
            ]);

            expect(await readFile(secondFile, "utf8")).toBe("second-after");
            expect(await readFile(firstFile, "utf8")).toBe("first-before");
            expect(await readFile(existingFile, "utf8")).toBe("existing");
            expect(renameCalls).toBe(4);
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("preserves rollback and directory cleanup errors together", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const firstFile = path.join(directory, "first.ts");
        const existingFile = path.join(directory, "existing.ts");
        const nestedFile = path.join(
            directory,
            "generated",
            "nested.ts",
        );
        const generatedDirectory = path.dirname(nestedFile);

        await writeFile(firstFile, "before", "utf8");
        await writeFile(existingFile, "existing", "utf8");

        let renameCalls = 0;

        const controlledRename: typeof rename = async (
            source,
            destination,
        ) => {
            renameCalls++;

            if (renameCalls === 2) {
                throw new Error("Rollback rename failed");
            }

            return rename(source, destination);
        };

        const controlledRemoveDirectory = async (
            directoryPath: string,
        ): Promise<void> => {
            if (directoryPath === generatedDirectory) {
                throw new Error("Directory cleanup failed");
            }
        };

        try {
            let caughtError: unknown;

            try {
                await new FileSystemWorkspace(
                    directory,
                    controlledRename,
                    controlledRemoveDirectory,
                ).apply([
                    {
                        path: firstFile,
                        original: "before",
                        updated: "after",
                    },
                    {
                        path: nestedFile,
                        original: "",
                        updated: "new file",
                        create: true,
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "duplicate",
                        create: true,
                    },
                ]);
            } catch (error) {
                caughtError = error;
            }

            expect(caughtError).toBeInstanceOf(WorkspaceApplyError);

            const workspaceError = caughtError as WorkspaceApplyError;

            expect(workspaceError.applyError).toBeInstanceOf(Error);

            expect(workspaceError.recoveryFailures).toHaveLength(2);

            expect(
                workspaceError.recoveryFailures.map((failure) => ({
                    operation: failure.operation,
                    path: failure.path,
                    message:
                        failure.error instanceof Error
                            ? failure.error.message
                            : String(failure.error),
                })),
            ).toEqual(
                expect.arrayContaining([
                    {
                        operation: "remove-directory",
                        path: generatedDirectory,
                        message: "Directory cleanup failed",
                    },
                    {
                        operation: "restore-file",
                        path: firstFile,
                        message: "Rollback rename failed",
                    },
                ]),
            );

            expect(workspaceError.potentiallyUnrecoveredPaths).toEqual(
                expect.arrayContaining([
                    generatedDirectory,
                    firstFile,
                ]),
            );

            // The first file could not be restored.
            expect(await readFile(firstFile, "utf8")).toBe("after");

            // The created file was removed, but its directory remains.
            await expect(readFile(nestedFile, "utf8")).rejects.toThrow();
            await expect(stat(generatedDirectory)).resolves.toBeDefined();

            expect(await readFile(existingFile, "utf8")).toBe("existing");
            expect(renameCalls).toBe(2);
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("reports directory creation and cleanup failures together", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const nestedFile = path.join(
            directory,
            "generated",
            "nested",
            "new.ts",
        );

        const generatedDirectory = path.join(
            directory,
            "generated",
        );

        let createCalls = 0;

        const controlledCreateDirectory = async (
            directoryPath: string,
        ): Promise<void> => {
            createCalls++;

            if (createCalls === 2) {
                throw new Error("Directory creation failed");
            }

            await mkdir(directoryPath);
        };

        const controlledRemoveDirectory = async (
            directoryPath: string,
        ): Promise<void> => {
            if (directoryPath === generatedDirectory) {
                throw new Error("Directory cleanup failed");
            }

            await rmdir(directoryPath);
        };

        try {
            let caughtError: unknown;

            try {
                await new FileSystemWorkspace(
                    directory,
                    rename,
                    controlledRemoveDirectory,
                    controlledCreateDirectory,
                ).apply([
                    {
                        path: nestedFile,
                        original: "",
                        updated: "new file",
                        create: true,
                    },
                ]);
            } catch (error) {
                caughtError = error;
            }

            expect(caughtError).toBeInstanceOf(WorkspaceApplyError);

            const workspaceError = caughtError as WorkspaceApplyError;

            expect(workspaceError.applyError).toBeInstanceOf(Error);
            expect(
                (workspaceError.applyError as Error).message,
            ).toBe("Directory creation failed");

            expect(workspaceError.recoveryFailures).toHaveLength(1);
            expect(workspaceError.recoveryFailures[0]).toMatchObject({
                operation: "remove-directory",
                path: generatedDirectory,
            });

            expect(workspaceError.potentiallyUnrecoveredPaths).toEqual([
                generatedDirectory,
            ]);

            expect(await stat(generatedDirectory)).toBeDefined();
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("detects external changes during a multi-file apply and rolls back", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const firstFile = path.join(directory, "first.ts");
        const secondFile = path.join(directory, "second.ts");

        await writeFile(firstFile, "first-before", "utf8");
        await writeFile(secondFile, "second-before", "utf8");

        let externalChangeMade = false;

        const controlledRename: typeof rename = async (
            source,
            destination,
        ) => {
            await rename(source, destination);

            if (
                destination === firstFile &&
                !externalChangeMade
            ) {
                externalChangeMade = true;

                // Simulate another process modifying the second file.
                await writeFile(secondFile, "external-change", "utf8");
            }
        };

        try {
            await expect(
                new FileSystemWorkspace(
                    directory,
                    controlledRename,
                ).apply([
                    {
                        path: firstFile,
                        original: "first-before",
                        updated: "first-after",
                    },
                    {
                        path: secondFile,
                        original: "second-before",
                        updated: "second-after",
                    },
                ]),
            ).rejects.toThrow(
                `File changed since planning: ${secondFile}`,
            );

            // The first edit must be rolled back.
            expect(await readFile(firstFile, "utf8")).toBe(
                "first-before",
            );

            // The external change must be preserved.
            expect(await readFile(secondFile, "utf8")).toBe(
                "external-change",
            );
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("rejects a file path replaced by a symlink during apply", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const targetDirectory = path.join(directory, "target");
        const outsideDirectory = await mkdtemp(
            path.join(tmpdir(), "forge-outside-"),
        );

        const movedDirectory = path.join(directory, "target-original");
        const firstFile = path.join(directory, "first.ts");
        const secondFile = path.join(targetDirectory, "second.ts");
        const outsideFile = path.join(outsideDirectory, "second.ts");

        await mkdir(targetDirectory);
        await writeFile(firstFile, "first-before", "utf8");
        await writeFile(secondFile, "second-before", "utf8");
        await writeFile(outsideFile, "second-before", "utf8");

        let symlinkCreated = false;

        const controlledRename: typeof rename = async (
            source,
            destination,
        ) => {
            await rename(source, destination);

            if (destination === firstFile && !symlinkCreated) {
                symlinkCreated = true;

                await rename(targetDirectory, movedDirectory);
                await symlink(
                    outsideDirectory,
                    targetDirectory,
                    "junction",
                );
            }
        };

        try {
            await expect(
                new FileSystemWorkspace(
                    directory,
                    controlledRename,
                ).apply([
                    {
                        path: firstFile,
                        original: "first-before",
                        updated: "first-after",
                    },
                    {
                        path: secondFile,
                        original: "second-before",
                        updated: "second-after",
                    },
                ]),
            ).rejects.toThrow(/symlink/i);

            expect(await readFile(firstFile, "utf8")).toBe("first-before");
            expect(await readFile(outsideFile, "utf8")).toBe("second-before");
            expect((await stat(targetDirectory)).isDirectory()).toBe(true);
        } finally {
            await rm(directory, { recursive: true, force: true });
            await rm(outsideDirectory, { recursive: true, force: true });
        }
    });

    it("rejects a file replaced by a directory during apply and rolls back", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const firstFile = path.join(directory, "first.ts");
        const secondFile = path.join(directory, "second.ts");
        const movedFile = path.join(directory, "second-original.ts");

        await writeFile(firstFile, "first-before", "utf8");
        await writeFile(secondFile, "second-before", "utf8");

        let directoryCreated = false;

        const controlledRename: typeof rename = async (
            source,
            destination,
        ) => {
            await rename(source, destination);

            if (destination === firstFile && !directoryCreated) {
                directoryCreated = true;

                await rename(secondFile, movedFile);
                await mkdir(secondFile);
            }
        };

        try {
            await expect(
                new FileSystemWorkspace(
                    directory,
                    controlledRename,
                ).apply([
                    {
                        path: firstFile,
                        original: "first-before",
                        updated: "first-after",
                    },
                    {
                        path: secondFile,
                        original: "second-before",
                        updated: "second-after",
                    },
                ]),
            ).rejects.toThrow();

            expect(await readFile(firstFile, "utf8")).toBe("first-before");
            expect(await readFile(movedFile, "utf8")).toBe("second-before");
            expect((await stat(secondFile)).isDirectory()).toBe(true);
        } finally {
            await rm(directory, { recursive: true, force: true });
        }
    });

    it("preserves external changes to a created file during rollback", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const createdFile = path.join(directory, "created.ts");
        const updatedFile = path.join(directory, "updated.ts");
        const existingFile = path.join(directory, "existing.ts");

        await writeFile(updatedFile, "before", "utf8");
        await writeFile(existingFile, "existing", "utf8");

        let externalChangeMade = false;

        const controlledRename: typeof rename = async (
            source,
            destination,
        ) => {
            await rename(source, destination);

            if (
                destination === updatedFile &&
                !externalChangeMade
            ) {
                externalChangeMade = true;

                // Simulate another process modifying Forge's created file.
                await writeFile(createdFile, "external-change", "utf8");
            }
        };

        try {
            await expect(
                new FileSystemWorkspace(
                    directory,
                    controlledRename,
                ).apply([
                    {
                        path: createdFile,
                        original: "",
                        updated: "created-by-forge",
                        create: true,
                    },
                    {
                        path: updatedFile,
                        original: "before",
                        updated: "after",
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "new-content",
                        create: true,
                    },
                ]),
            ).rejects.toThrow();

            // Rollback must preserve the external modification.
            expect(await readFile(createdFile, "utf8")).toBe(
                "external-change",
            );

            // The completed update must still be rolled back.
            expect(await readFile(updatedFile, "utf8")).toBe("before");

            expect(await readFile(existingFile, "utf8")).toBe("existing");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });
    it("preserves external changes to an updated file during rollback", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const updatedFile = path.join(directory, "updated.ts");
        const existingFile = path.join(directory, "existing.ts");

        await writeFile(updatedFile, "before", "utf8");
        await writeFile(existingFile, "existing", "utf8");

        let externalChangeMade = false;

        const controlledRename: typeof rename = async (
            source,
            destination,
        ) => {
            await rename(source, destination);

            if (
                destination === updatedFile &&
                !externalChangeMade
            ) {
                externalChangeMade = true;
                await writeFile(updatedFile, "external-change", "utf8");
            }
        };

        try {
            await expect(
                new FileSystemWorkspace(
                    directory,
                    controlledRename,
                ).apply([
                    {
                        path: updatedFile,
                        original: "before",
                        updated: "after",
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "new-content",
                        create: true,
                    },
                ]),
            ).rejects.toThrow();

            expect(await readFile(updatedFile, "utf8")).toBe(
                "external-change",
            );

            expect(await readFile(existingFile, "utf8")).toBe("existing");
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("reports deleted-file restoration failure when an external file exists", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const deletedFile = path.join(directory, "deleted.ts");
        const updatedFile = path.join(directory, "updated.ts");
        const existingFile = path.join(directory, "existing.ts");

        await writeFile(deletedFile, "original-content", "utf8");
        await writeFile(updatedFile, "before", "utf8");
        await writeFile(existingFile, "existing-content", "utf8");

        let externalChangeMade = false;

        const controlledRename: typeof rename = async (
            source,
            destination,
        ) => {
            await rename(source, destination);

            if (
                destination === updatedFile &&
                !externalChangeMade
            ) {
                externalChangeMade = true;

                await writeFile(
                    deletedFile,
                    "external-content",
                    "utf8",
                );
            }
        };

        try {
            let caughtError: unknown;

            try {
                await new FileSystemWorkspace(
                    directory,
                    controlledRename,
                ).apply([
                    {
                        path: deletedFile,
                        original: "original-content",
                        updated: "",
                        delete: true,
                    },
                    {
                        path: updatedFile,
                        original: "before",
                        updated: "after",
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "new-content",
                        create: true,
                    },
                ]);
            } catch (error) {
                caughtError = error;
            }

            expect(caughtError).toBeInstanceOf(WorkspaceApplyError);

            if (!(caughtError instanceof WorkspaceApplyError)) {
                throw new Error("Expected WorkspaceApplyError");
            }

            expect(caughtError.recoveryFailures).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        operation: "restore-file",
                        path: deletedFile,
                    }),
                ]),
            );

            expect(caughtError.potentiallyUnrecoveredPaths).toContain(
                deletedFile,
            );

            // External file must remain untouched.
            expect(await readFile(deletedFile, "utf8")).toBe(
                "external-content",
            );

            // Updated file must be rolled back.
            expect(await readFile(updatedFile, "utf8")).toBe("before");

            // Existing file must remain unchanged.
            expect(await readFile(existingFile, "utf8")).toBe(
                "existing-content",
            );
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("continues rollback when deleted-file restoration fails", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const deletedFile = path.join(directory, "deleted.ts");
        const firstFile = path.join(directory, "first.ts");
        const secondFile = path.join(directory, "second.ts");
        const existingFile = path.join(directory, "existing.ts");

        await writeFile(deletedFile, "original-content", "utf8");
        await writeFile(firstFile, "first-before", "utf8");
        await writeFile(secondFile, "second-before", "utf8");
        await writeFile(existingFile, "existing-content", "utf8");

        let externalChangeMade = false;

        const controlledRename: typeof rename = async (
            source,
            destination,
        ) => {
            await rename(source, destination);

            if (
                destination === firstFile &&
                !externalChangeMade
            ) {
                externalChangeMade = true;

                await writeFile(
                    deletedFile,
                    "external-content",
                    "utf8",
                );
            }
        };

        try {
            let caughtError: unknown;

            try {
                await new FileSystemWorkspace(
                    directory,
                    controlledRename,
                ).apply([
                    {
                        path: deletedFile,
                        original: "original-content",
                        updated: "",
                        delete: true,
                    },
                    {
                        path: firstFile,
                        original: "first-before",
                        updated: "first-after",
                    },
                    {
                        path: secondFile,
                        original: "second-before",
                        updated: "second-after",
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "new-content",
                        create: true,
                    },
                ]);
            } catch (error) {
                caughtError = error;
            }

            expect(caughtError).toBeInstanceOf(WorkspaceApplyError);

            if (!(caughtError instanceof WorkspaceApplyError)) {
                throw new Error("Expected WorkspaceApplyError");
            }

            // Deleted-file restoration must be reported.
            expect(caughtError.recoveryFailures).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        operation: "restore-file",
                        path: deletedFile,
                    }),
                ]),
            );

            expect(caughtError.potentiallyUnrecoveredPaths).toContain(
                deletedFile,
            );

            // External file must remain untouched.
            expect(await readFile(deletedFile, "utf8")).toBe(
                "external-content",
            );

            // Rollback must continue restoring the other files.
            expect(await readFile(firstFile, "utf8")).toBe("first-before");
            expect(await readFile(secondFile, "utf8")).toBe("second-before");

            // Failed creation must not affect the existing file.
            expect(await readFile(existingFile, "utf8")).toBe(
                "existing-content",
            );
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("rolls back completed edits in reverse application order", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const firstFile = path.join(directory, "first.ts");
        const secondFile = path.join(directory, "second.ts");
        const existingFile = path.join(directory, "existing.ts");

        await writeFile(firstFile, "first-before", "utf8");
        await writeFile(secondFile, "second-before", "utf8");
        await writeFile(existingFile, "existing", "utf8");

        let renameCalls = 0;
        const rollbackOrder: string[] = [];

        const controlledRename: typeof rename = async (
            source,
            destination,
        ) => {
            renameCalls++;

            if (renameCalls > 2) {
                rollbackOrder.push(String(destination));
            }

            return rename(source, destination);
        };

        try {
            await expect(
                new FileSystemWorkspace(
                    directory,
                    controlledRename,
                ).apply([
                    {
                        path: firstFile,
                        original: "first-before",
                        updated: "first-after",
                    },
                    {
                        path: secondFile,
                        original: "second-before",
                        updated: "second-after",
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "duplicate",
                        create: true,
                    },
                ]),
            ).rejects.toThrow();

            expect(rollbackOrder).toEqual([
                secondFile,
                firstFile,
            ]);

            expect(await readFile(firstFile, "utf8")).toBe(
                "first-before",
            );

            expect(await readFile(secondFile, "utf8")).toBe(
                "second-before",
            );

            expect(await readFile(existingFile, "utf8")).toBe(
                "existing",
            );
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("preserves external files inside directories created during apply", async () => {
        const directory = await mkdtemp(
            path.join(tmpdir(), "forge-workspace-"),
        );

        const updatedFile = path.join(directory, "updated.ts");

        const nestedFile = path.join(
            directory,
            "generated",
            "nested",
            "new.ts",
        );

        const nestedDirectory = path.dirname(nestedFile);

        const externalFile = path.join(
            nestedDirectory,
            "external.ts",
        );

        const existingFile = path.join(directory, "existing.ts");

        await writeFile(updatedFile, "before", "utf8");
        await writeFile(existingFile, "existing", "utf8");

        let externalFileCreated = false;

        const controlledRename: typeof rename = async (
            source,
            destination,
        ) => {
            await rename(source, destination);

            if (
                destination === updatedFile &&
                !externalFileCreated
            ) {
                externalFileCreated = true;

                await writeFile(
                    externalFile,
                    "external-content",
                    "utf8",
                );
            }
        };

        try {
            await expect(
                new FileSystemWorkspace(
                    directory,
                    controlledRename,
                ).apply([
                    {
                        path: nestedFile,
                        original: "",
                        updated: "created-by-forge",
                        create: true,
                    },
                    {
                        path: updatedFile,
                        original: "before",
                        updated: "after",
                    },
                    {
                        path: existingFile,
                        original: "",
                        updated: "duplicate",
                        create: true,
                    },
                ]),
            ).rejects.toThrow();

            // Forge must restore the updated file.
            expect(await readFile(updatedFile, "utf8")).toBe(
                "before",
            );

            // Forge must remove its own created file.
            await expect(
                readFile(nestedFile, "utf8"),
            ).rejects.toThrow();

            // The external file must remain untouched.
            expect(await readFile(externalFile, "utf8")).toBe(
                "external-content",
            );

            // Non-empty directories must not be removed.
            await expect(stat(nestedDirectory)).resolves.toBeDefined();

            expect(await readFile(existingFile, "utf8")).toBe(
                "existing",
            );
        } finally {
            await rm(directory, {
                recursive: true,
                force: true,
            });
        }
    });

});