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
import { renameAdapters } from "../adapters/index.js";

export class RenameExecutor implements Executor {

    constructor(
        private readonly context: ExecutionContext,
    ) { }

    supports(operation: Operation): boolean {
        return operation.kind === "rename";
    }

    execute(operation: Operation): EditResult {

        const rename = operation as RenameOperation;

        const resolved = this.context.resolver.resolveEntity(
            rename.entityId,
        );

        if (!resolved) {
            return {
                success: false,
                edits: [],
                diagnostics: [
                    `Unable to resolve entity: ${rename.entityId}`,
                ],
            };
        }

        const executionContext: EntityExecutionContext = {
            resolver: this.context.resolver,
            node: resolved.node,
            entity: resolved.entity,
        };

        const adapter = renameAdapters[resolved.entity.type];

        if (!adapter) {
            return {
                success: false,
                edits: [],
                diagnostics: [
                    `Rename is not supported for entity type: ${resolved.entity.type}`,
                ],
            };
        }

        return adapter(executionContext, rename);
    }
}