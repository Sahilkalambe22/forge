// path: packages\core\src\workspace\fileSystemWorkspace.ts

import { randomUUID } from "node:crypto";

import {
    chmod,
    lstat,
    mkdir,
    open,
    realpath,
    rename,
    rmdir,
    readFile,
    stat,
    unlink,
} from "node:fs/promises";
import path from "node:path";

import type { Workspace, WorkspaceResult } from "./types.js";
import type { FileEdit } from "../editor/types.js";

export class FileSystemWorkspace implements Workspace {
    private queue: Promise<void> = Promise.resolve();

    constructor(private readonly root: string) { }

    apply(
        edits: readonly FileEdit[],
    ): Promise<WorkspaceResult> {
        const result = this.queue.then(() => this.applyEdits(edits));

        this.queue = result.then(
            () => undefined,
            () => undefined,
        );

        return result;
    }

    private async applyEdits(
        edits: readonly FileEdit[],
    ): Promise<WorkspaceResult> {
        await validateEdits(this.root, edits);

        const applied: AppliedEdit[] = [];
        let current: AppliedEdit | undefined;

        try {
            for (const edit of edits) {
                const appliedEdit: AppliedEdit = {
                    edit,
                    directories: [],
                    createdFile: false,
                    updatedFile: false,
                    deletedFile: false,
                };

                current = appliedEdit;

                if (edit.create) {
                    appliedEdit.directories = await createParentDirectories(
                        edit.path,
                    );
                }

                await write(edit, appliedEdit);

                applied.push(appliedEdit);
                current = undefined;
            }
        } catch (error) {
            const rollbackErrors: unknown[] = [];

            const pending = [
                ...applied,
                ...(current ? [current] : []),
            ].reverse();

            for (const item of pending) {
                try {
                    await rollback(item);
                } catch (rollbackError) {
                    rollbackErrors.push(rollbackError);
                }
            }

            if (rollbackErrors.length > 0) {
                throw new AggregateError(
                    [error, ...rollbackErrors],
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
    rootPath: string,
    edits: readonly FileEdit[],
): Promise<void> {
    const root = await realpath(rootPath);
    const paths = new Map<string, FileEdit>();

    for (const edit of edits) {
        validateEditShape(edit);

        if (!path.isAbsolute(edit.path)) {
            throw new Error(`File edit path must be absolute: ${edit.path}`);
        }

        const resolved = path.resolve(edit.path);

        if (!isPathInside(root, resolved)) {
            throw new Error(`File edit path is outside the project: ${edit.path}`);
        }

        const realPath = await resolveRealPath(resolved);

        if (!isPathInside(root, realPath)) {
            throw new Error(
                `File edit path escapes the project through a symlink: ${edit.path}`,
            );
        }

        if (paths.has(realPath)) {
            throw new Error(`Duplicate file edit path: ${edit.path}`);
        }

        paths.set(realPath, edit);
    }

    for (const [createdPath, edit] of paths) {
        if (!edit.create) continue;

        for (const otherPath of paths.keys()) {
            if (
                otherPath !== createdPath &&
                isNestedPath(createdPath, otherPath)
            ) {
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

function validateEditShape(edit: FileEdit): void {
    if (
        typeof edit.path !== "string" ||
        !edit.path.trim()
    ) {
        throw new Error("File edit path must be a non-empty string.");
    }

    if (
        typeof edit.original !== "string" ||
        typeof edit.updated !== "string"
    ) {
        throw new Error("File edit content must be strings.");
    }

    if (
        edit.create !== undefined &&
        typeof edit.create !== "boolean"
    ) {
        throw new Error("File edit create flag must be a boolean.");
    }

    if (
        edit.delete !== undefined &&
        typeof edit.delete !== "boolean"
    ) {
        throw new Error("File edit delete flag must be a boolean.");
    }

    if (edit.create && edit.delete) {
        throw new Error(
            "File edit cannot be both a creation and a deletion.",
        );
    }

    if (edit.create && edit.original !== "") {
        throw new Error(
            "Created file must have empty original content.",
        );
    }

    if (edit.delete && edit.updated !== "") {
        throw new Error(
            "Deleted file must have empty updated content.",
        );
    }
}

function isPathInside(root: string, target: string): boolean {
    const relative = path.relative(root, target);

    return relative === "" ||
        (!relative.startsWith(`..${path.sep}`) &&
            relative !== ".." &&
            !path.isAbsolute(relative));
}

async function resolveRealPath(filePath: string): Promise<string> {
    let current = filePath;
    const remaining: string[] = [];

    while (true) {
        try {
            return path.join(
                await realpath(current),
                ...remaining.reverse(),
            );
        } catch (error) {
            if (!isError(error, "ENOENT")) throw error;
        }

        try {
            const entry = await lstat(current);

            if (entry.isSymbolicLink()) {
                throw new Error(`Cannot resolve symbolic link: ${current}`);
            }
        } catch (error) {
            if (!isError(error, "ENOENT")) throw error;
        }

        const parent = path.dirname(current);

        if (parent === current) {
            throw new Error(`Cannot resolve file path: ${filePath}`);
        }

        remaining.push(path.basename(current));
        current = parent;
    }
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
    updatedFile: boolean;
    deletedFile: boolean;
    originalMode?: number;
}

async function replaceFile(
    filePath: string,
    content: string,
): Promise<void> {
    const temporaryPath = path.join(
        path.dirname(filePath),
        `.${path.basename(filePath)}.${randomUUID()}.tmp`,
    );

    const mode = (await stat(filePath)).mode & 0o777;

    let handle;

    try {
        handle = await open(temporaryPath, "wx", mode);

        await handle.writeFile(content, "utf8");
        await handle.close();
        handle = undefined;

        await chmod(temporaryPath, mode);
        await rename(temporaryPath, filePath);
    } catch (error) {
        if (handle) {
            await handle.close().catch(() => undefined);
        }

        await unlink(temporaryPath).catch(() => undefined);

        throw error;
    }
}

async function write(
    edit: FileEdit,
    applied: AppliedEdit,
): Promise<void> {
    if (edit.create) {
        const handle = await open(edit.path, "wx");

        applied.createdFile = true;

        try {
            await handle.writeFile(edit.updated, "utf8");
        } finally {
            await handle.close();
        }

        return;
    }

    if (edit.delete) {
        applied.originalMode = (await stat(edit.path)).mode & 0o777;

        await unlink(edit.path);
        applied.deletedFile = true;
        return;
    }

    await replaceFile(edit.path, edit.updated);
    applied.updatedFile = true;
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

        if (edit.delete && applied.deletedFile) {
            let handle: Awaited<ReturnType<typeof open>> | undefined;
            let createdFile = false;

            try {
                handle = await open(
                    edit.path,
                    "wx",
                    applied.originalMode,
                );

                createdFile = true;

                await handle.writeFile(edit.original, "utf8");
                await handle.close();
                handle = undefined;

                if (applied.originalMode !== undefined) {
                    await chmod(edit.path, applied.originalMode);
                }
            } catch (error) {
                if (handle) {
                    await handle.close().catch(() => undefined);
                }

                if (createdFile) {
                    await unlink(edit.path).catch(() => undefined);
                }

                throw error;
            }

            return;
        }

        if (applied.updatedFile) {
            await replaceFile(edit.path, edit.original);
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
