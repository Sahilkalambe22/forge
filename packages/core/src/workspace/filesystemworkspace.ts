// path: packages\core\src\workspace\fileSystemWorkspace.ts

import { writeFile } from "node:fs/promises";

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

                await writeFile(
                    edit.path,
                    edit.updated,
                    "utf8",
                );

                applied.push(edit);
                current = undefined;
            }
        } catch (error) {
            const rollbacks = await Promise.allSettled(
                [...applied, ...(current ? [current] : [])]
                    .reverse()
                    .map((edit) =>
                        writeFile(edit.path, edit.original, "utf8"),
                    ),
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
