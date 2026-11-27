import type { FileEdit } from "../editor/types.js";
import type { Workspace, WorkspaceResult } from "./types.js";

export class TestWorkspace implements Workspace {
    readonly appliedEdits: FileEdit[] = [];

    async apply(
        edits: readonly FileEdit[],
    ): Promise<WorkspaceResult> {
        this.appliedEdits.push(...edits);

        return {
            applied: edits.length,
        };
    }
}
