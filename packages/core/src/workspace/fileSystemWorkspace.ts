// path: packages\core\src\workspace\fileSystemWorkspace.ts

import {
    mkdir,
    open,
    rmdir,
    readFile,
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
        await validateEdits(edits);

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

async function validateEdits(
    edits: readonly FileEdit[],
): Promise<void> {
    const paths = new Map<string, FileEdit>();

    for (const edit of edits) {
        if (!path.isAbsolute(edit.path)) {
            throw new Error(`File edit path must be absolute: ${edit.path}`);
        }

        const resolved = path.resolve(edit.path);

        if (paths.has(resolved)) {
            throw new Error(`Duplicate file edit path: ${edit.path}`);
        }

        paths.set(resolved, edit);
    }

    for (const [createdPath, edit] of paths) {
        if (!edit.create) {
            continue;
        }

        for (const otherPath of paths.keys()) {
            if (otherPath !== createdPath && isNestedPath(createdPath, otherPath)) {
                throw new Error(
                    `File edit path is nested inside a created file: ${otherPath}`,
                );
            }
        }
    }

    await Promise.all(
        [...paths.entries()]
            .filter(([, edit]) => !edit.create)
            .map(async ([filePath, edit]) => {
                const current = await readFile(filePath, "utf8");

                if (current !== edit.original) {
                    throw new Error(`File changed since planning: ${filePath}`);
                }
            }),
    );
}

function isNestedPath(
    parentPath: string,
    childPath: string,
): boolean {
    const relative = path.relative(parentPath, childPath);

    return relative !== "" &&
        !relative.startsWith(`..${path.sep}`) &&
        relative !== ".." &&
        !path.isAbsolute(relative);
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

    if (edit.delete) {
        await unlink(edit.path);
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

        if (edit.delete) {
            const handle = await open(edit.path, "wx");

            try {
                await handle.writeFile(edit.original, "utf8");
            } finally {
                await handle.close();
            }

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
