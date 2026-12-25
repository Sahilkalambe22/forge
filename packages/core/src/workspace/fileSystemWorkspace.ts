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

import type {
    Workspace,
    WorkspaceResult,
    WorkspaceRecoveryFailure,
} from "./types.js";
import { WorkspaceApplyError } from "./types.js";
import type { FileEdit } from "../editor/types.js";

type RemoveDirectory = (
    directory: string,
) => Promise<void>;

type CreateDirectory = (
    directory: string,
) => Promise<void>;

export class FileSystemWorkspace implements Workspace {
    private queue: Promise<void> = Promise.resolve();

    constructor(
        private readonly root: string,
        private readonly renameFile: typeof rename = rename,
        private readonly removeDirectoryFn: RemoveDirectory =
            removeDirectory,
        private readonly createDirectoryFn: CreateDirectory =
            async (directory) => {
                await mkdir(directory);
            },
    ) { }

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
                        this.createDirectoryFn,
                        this.removeDirectoryFn,
                    );
                }
                if (!edit.create) {
                    const root = await realpath(this.root);
                    const realPath = await resolveRealPath(edit.path);

                    if (!isPathInside(root, realPath)) {
                        throw new Error(
                            `File edit path escapes the project through a symlink: ${edit.path}`,
                        );
                    }

                    const currentContent = await readFile(edit.path, "utf8");

                    if (currentContent !== edit.original) {
                        throw new Error(
                            `File changed since planning: ${edit.path}`,
                        );
                    }
                }

                await write(edit, appliedEdit, this.renameFile);

                applied.push(appliedEdit);
                current = undefined;
            }
        } catch (error) {
            const recoveryFailures: WorkspaceRecoveryFailure[] = [
                ...(error instanceof WorkspaceApplyError
                    ? error.recoveryFailures
                    : []),
            ];

            const pending = [
                ...applied,
                ...(current ? [current] : []),
            ].reverse();

            for (const item of pending) {
                recoveryFailures.push(
                    ...await rollback(
                        item,
                        this.renameFile,
                        this.removeDirectoryFn,
                    ),
                );
            }

            if (recoveryFailures.length > 0) {
                throw new WorkspaceApplyError(
                    "Failed to apply edits and fully recover the workspace.",
                    error instanceof WorkspaceApplyError
                        ? error.applyError
                        : error,
                    recoveryFailures,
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
    renameFile: typeof rename = rename,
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
        await renameFile(temporaryPath, filePath);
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
    renameFile: typeof rename,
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

    await replaceFile(edit.path, edit.updated, renameFile);
    applied.updatedFile = true;
}

async function rollback(
    applied: AppliedEdit,
    renameFile: typeof rename,
    removeDirectoryFn: RemoveDirectory,
): Promise<WorkspaceRecoveryFailure[]> {
    const { edit } = applied;
    const failures: WorkspaceRecoveryFailure[] = [];

    try {
        if (edit.create && applied.createdFile) {
            const entry = await lstat(edit.path);

            if (!entry.isFile()) {
                throw new Error(
                    `Created file was replaced before rollback: ${edit.path}`,
                );
            }

            const currentContent = await readFile(edit.path, "utf8");

            if (currentContent !== edit.updated) {
                throw new Error(
                    `Created file changed before rollback: ${edit.path}`,
                );
            }

            await unlink(edit.path);
        } else if (edit.delete && applied.deletedFile) {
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
        } else if (applied.updatedFile) {
            const entry = await lstat(edit.path);

            if (!entry.isFile()) {
                throw new Error(
                    `Updated file was replaced before rollback: ${edit.path}`,
                );
            }

            const currentContent = await readFile(edit.path, "utf8");

            if (currentContent !== edit.updated) {
                throw new Error(
                    `Updated file changed before rollback: ${edit.path}`,
                );
            }

            await replaceFile(edit.path, edit.original, renameFile);
        }
    } catch (error) {
        failures.push({
            operation: edit.create
                ? "remove-created-file"
                : "restore-file",
            path: edit.path,
            error,
        });
    }

    for (const directory of [...applied.directories].reverse()) {
        try {
            await removeDirectoryFn(directory);
        } catch (error) {
            failures.push({
                operation: "remove-directory",
                path: directory,
                error,
            });
        }
    }

    return failures;
}

async function createParentDirectories(
    filePath: string,
    createDirectory: CreateDirectory,
    removeDirectoryFn: RemoveDirectory,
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
                await createDirectory(missingDirectory);
                created.push(missingDirectory);
            } catch (error) {
                if (!isError(error, "EEXIST")) {
                    throw error;
                }
            }
        }
    } catch (error) {
        const recoveryFailures: WorkspaceRecoveryFailure[] = [];

        for (const directory of [...created].reverse()) {
            try {
                await removeDirectoryFn(directory);
            } catch (cleanupError) {
                recoveryFailures.push({
                    operation: "remove-directory",
                    path: directory,
                    error: cleanupError,
                });
            }
        }

        if (recoveryFailures.length > 0) {
            throw new WorkspaceApplyError(
                "Failed to create parent directories and fully clean up.",
                error,
                recoveryFailures,
            );
        }

        throw error;
    }

    return created;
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

async function removeDirectory(directory: string): Promise<void> {
    try {
        await rmdir(directory);
    } catch (error) {
        if (!isError(error, "ENOENT") && !isError(error, "ENOTEMPTY")) {
            throw error;
        }
    }
}
