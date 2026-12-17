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
        if (!this.supports(operation)) {
            return this.failure(
                "DeleteExecutor received an unsupported operation.",
            );
        }

        const deletion = operation as DeleteOperation;
        const resolved = this.context.resolver.resolveEntity(
            deletion.entityId,
        );

        if (!resolved) {
            return this.failure(
                `Unable to resolve entity: ${deletion.entityId}`,
            );
        }

        const { entity, node } = resolved;
        const document = node.document;
        const filePath = document.file.path;

        if (!this.context.intelligence.entities.isUnused(entity.id)) {
            return this.failure(
                `Cannot delete entity while it is referenced: ${entity.name}`,
            );
        }

        if (!this.context.intelligence.files.isUnused(filePath)) {
            return this.failure(
                `Cannot delete file while it has dependents or is an entry point: ${filePath}`,
            );
        }

        if (node.entities.length !== 1) {
            return this.failure(
                `Cannot delete file containing multiple entities: ${filePath}`,
            );
        }

        return {
            success: true,
            edits: [{
                path: filePath,
                original: document.content,
                updated: "",
                delete: true,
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
