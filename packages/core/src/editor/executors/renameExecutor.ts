// path: packages/core/src/editor/executors/renameExecutor.ts

import type { RenameOperation } from "../../operations/index.js";
import type { ExecutionContext } from "../context.js";
import type { EditResult } from "../types.js";

export class RenameExecutor {

    constructor(
        private readonly context: ExecutionContext,
    ) {}

    execute(
        operation: RenameOperation,
    ): EditResult {

        const entity =
            this.context.graph.findEntityById(
                operation.entityId,
            );

        if (!entity) {
            return {
                success: false,
                edits: [],
                diagnostics: [
                    `Entity not found: ${operation.entityId}`,
                ],
            };
        }

        return {
            success: true,
            edits: [],
            diagnostics: [],
        };
    }
}