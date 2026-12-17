// path: packages\core\src\editor\executors\deleteExecutor.ts

import type {
    DeleteOperation,
    Operation,
} from "../../operations/index.js";

import type { ExecutionContext } from "../context.js";
import type { EditResult } from "../types.js";
import type { Executor } from "./executor.js";

export class DeleteExecutor implements Executor {
    constructor(
        private readonly context: ExecutionContext,
    ) {}

    supports(operation: Operation): boolean {
        return (
            operation.kind === "delete" &&
            operation.data?.type === "file"
        );
    }

    execute(operation: Operation): EditResult {
        if (
            operation.kind !== "delete" ||
            operation.data?.type !== "file"
        ) {
            return this.failure(
                "DeleteExecutor received an unsupported operation.",
            );
        }

        const deletion: DeleteOperation = operation;

        const resolved = this.context.resolver.resolveEntity(
            deletion.entityId,
        );

        if (!resolved) {
            return this.failure(
                `Unable to resolve entity: ${deletion.entityId}`,
            );
        }

        const document = resolved.node.document;

        return {
            success: true,
            edits: [
                {
                    path: document.file.path,
                    original: document.content,
                    updated: "",
                    delete: true,
                },
            ],
            diagnostics: [],
        };
    }

    private failure(diagnostic: string): EditResult {
        return {
            success: false,
            edits: [],
            diagnostics: [diagnostic],
        };
    }
}
