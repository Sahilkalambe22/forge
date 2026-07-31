// path: packages/core/src/editor/executors/renameExecutor.ts

import type {
    Operation,
    RenameOperation,
} from "../../operations/index.js";

import type {
    EntityExecutionContext,
    ExecutionContext,
} from "../context.js";
import type { EditResult } from "../types.js";
import type { Executor } from "./executor.js";
import { getRenameAdapter } from "../adapters/index.js";

export class RenameExecutor implements Executor {

    constructor(
        private readonly context: ExecutionContext,
    ) { }

    supports(operation: Operation): boolean {
        return operation.kind === "rename";
    }

    execute(operation: Operation): EditResult {

        if (operation.kind !== "rename") {
            throw new Error(
                "RenameExecutor received an unsupported operation.",
            );
        }

        const rename: RenameOperation = operation;

        const resolved = this.context.resolver.resolveEntity(
            rename.entityId,
        );

        if (!resolved) {
            return this.failure(
                `Unable to resolve entity: ${rename.entityId}`,
            );
        }

        const executionContext: EntityExecutionContext = {
            resolver: this.context.resolver,
            intelligence: this.context.intelligence,
            node: resolved.node,
            entity: resolved.entity,
        };

        const adapter = getRenameAdapter(resolved.entity.type);

        if (!adapter) {
            return this.failure(
                `Rename is not supported for entity type: ${resolved.entity.type}`,
            );
        }

        return adapter(executionContext, rename);
    }

    private failure(
        diagnostic: string,
    ): EditResult {
        return {
            success: false,
            edits: [],
            diagnostics: [diagnostic],
        };
    }
}