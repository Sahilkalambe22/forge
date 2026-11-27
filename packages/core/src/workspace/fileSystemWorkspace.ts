// path: packages\core\src\workspace\fileSystemWorkspace.ts

import {
    mkdir,
    open,
    rmdir,
    stat,
    unlink,
    writeFile,
} from "node:fs/promises";
import path from "node:path";

import type { Workspace, WorkspaceResult } from "./types.js";
import type { FileEdit } from "../editor/types.js";

export class FileSystemWorkspace implements Workspace {
    async apply(
        edits: readonly FileEdit[],
    ): Promise<WorkspaceResult> {
        const applied: AppliedEdit[] = [];
        let current: AppliedEdit | undefined;

        try {
            for (const edit of edits) {
                current = {
                    edit,
                    directories: [],
                    createdFile: false,
                };

                if (edit.create) {
                    current.directories = await createParentDirectories(
                        edit.path,
                    );
                }

                await write(edit, () => {
                    current!.createdFile = true;
                });

                applied.push(current);
                current = undefined;
            }
        } catch (error) {
            const rollbacks = await Promise.allSettled(
                [...applied, ...(current ? [current] : [])]
                    .reverse()
                    .map(rollback),
            );

            const rollbackFailure = rollbacks.find(
                (rollback) => rollback.status === "rejected",
            );

            if (rollbackFailure?.status === "rejected") {
                throw new AggregateError(
                    [error, rollbackFailure.reason],
                    "Failed to apply edits and roll back the workspace.",
                );
            }

            throw error;
        }

        return {
            applied: edits.length,
        };
    }
}

interface AppliedEdit {
    edit: FileEdit;
    directories: string[];
    createdFile: boolean;
}

async function write(
    edit: FileEdit,
    onCreate: () => void,
): Promise<void> {
    if (edit.create) {
        const handle = await open(edit.path, "wx");

        onCreate();

        try {
            await handle.writeFile(edit.updated, "utf8");
        } finally {
            await handle.close();
        }

        return;
    }

    await writeFile(edit.path, edit.updated, "utf8");
}

async function rollback(
    applied: AppliedEdit,
): Promise<void> {
    const { edit } = applied;

    try {
        if (edit.create && applied.createdFile) {
            await unlink(edit.path);
            return;
        }

        if (!edit.create) {
            await writeFile(edit.path, edit.original, "utf8");
        }
    } finally {
        await removeDirectories(applied.directories);
    }
}

async function createParentDirectories(
    filePath: string,
): Promise<string[]> {
    const missing: string[] = [];
    let directory = path.dirname(filePath);

    while (true) {
        try {
            await stat(directory);
            break;
        } catch (error) {
            if (!isError(error, "ENOENT")) {
                throw error;
            }

            missing.push(directory);

            const parent = path.dirname(directory);

            if (parent === directory) {
                throw error;
            }

            directory = parent;
        }
    }

    const created: string[] = [];

    try {
        for (const missingDirectory of missing.reverse()) {
            try {
                await mkdir(missingDirectory);
                created.push(missingDirectory);
            } catch (error) {
                if (!isError(error, "EEXIST")) {
                    throw error;
                }
            }
        }
    } catch (error) {
        await removeDirectories(created);
        throw error;
    }

    return created;
}

async function removeDirectories(
    directories: readonly string[],
): Promise<void> {
    for (const directory of [...directories].reverse()) {
        try {
            await rmdir(directory);
        } catch (error) {
            if (!isError(error, "ENOENT") && !isError(error, "ENOTEMPTY")) {
                throw error;
            }
        }
    }
}

function isError(
    error: unknown,
    code: string,
): boolean {
    return typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === code;
}
