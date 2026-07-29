// path: packages\core\src\workspace\fileSystemWorkspace.ts

import { writeFile } from "node:fs/promises";

import type { Workspace, WorkspaceResult } from "./types.js";
import type { FileEdit } from "../editor/types.js";

export class FileSystemWorkspace implements Workspace {
    async apply(
        edits: readonly FileEdit[],
    ): Promise<WorkspaceResult> {

        for (const edit of edits) {
            await writeFile(
                edit.path,
                edit.updated,
                "utf8",
            );
        }

        return {
            applied: edits.length,
            failed: 0,
            diagnostics: [],
        };
    }
}