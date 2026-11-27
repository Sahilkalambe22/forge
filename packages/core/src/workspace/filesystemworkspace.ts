// path: packages\core\src\workspace\fileSystemWorkspace.ts

import { unlink, writeFile } from "node:fs/promises";

import type { Workspace, WorkspaceResult } from "./types.js";
import type { FileEdit } from "../editor/types.js";

export class FileSystemWorkspace implements Workspace {
    async apply(
        edits: readonly FileEdit[],
    ): Promise<WorkspaceResult> {
        const applied: FileEdit[] = [];
        let current: FileEdit | undefined;

        try {
            for (const edit of edits) {
                current = edit;

                await write(edit);

                applied.push(edit);
                current = undefined;
            }
        } catch (error) {
            const rollbacks = await Promise.allSettled(
                [...applied, ...(current && !current.create ? [current] : [])]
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

async function write(
    edit: FileEdit,
): Promise<void> {
    if (edit.create) {
        await writeFile(
            edit.path,
            edit.updated,
            {
                encoding: "utf8",
                flag: "wx",
            },
        );
        return;
    }

    await writeFile(edit.path, edit.updated, "utf8");
}

async function rollback(
    edit: FileEdit,
): Promise<void> {
    if (edit.create) {
        await unlink(edit.path);
        return;
    }

    await writeFile(edit.path, edit.original, "utf8");
}
