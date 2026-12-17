// path: packages\core\src\editor\executors\updateExecutor.ts

import type {
    Operation,
    UpdateOperation,
} from "../../operations/index.js";

import type { ExecutionContext } from "../context.js";
import type { EditResult } from "../types.js";
import type { Executor } from "./executor.js";

const SOURCE_LANGUAGES = new Set([
    "javascript",
    "jsx",
    "typescript",
    "tsx",
]);

export class UpdateExecutor implements Executor {
    constructor(
        private readonly context: ExecutionContext,
    ) { }

    supports(operation: Operation): boolean {
        return (
            operation.kind === "update" &&
            operation.data.type === "file-content" &&
            typeof operation.data.content === "string"
        );
    }

    execute(operation: Operation): EditResult {
        if (
            operation.kind !== "update" ||
            operation.data.type !== "file-content"
        ) {
            return this.failure(
                "UpdateExecutor received an unsupported operation.",
            );
        }

        const update = operation as UpdateOperation;
        const content = update.data.content;

        if (typeof content !== "string") {
            return this.failure(
                "Update operation requires valid string content.",
            );
        }

        const resolved = this.context.resolver.resolveEntity(
            update.entityId,
        );

        if (!resolved) {
            return this.failure(
                `Unable to resolve entity: ${update.entityId}`,
            );
        }

        const { document } = resolved.node;

        if (SOURCE_LANGUAGES.has(document.language)) {
            return this.failure(
                `Generic file-content updates are not allowed for source files (${document.language}). Use an AST-based operation instead.`,
            );
        }

        return {
            success: true,
            edits: [{
                path: document.file.path,
                original: document.content,
                updated: content,
            }],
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
