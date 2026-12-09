// path: packages/core/src/editor/executors/renameExecutor.ts


import * as t from "@babel/types";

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

        if (!t.isValidIdentifier(operation.data.newName)) {
            return this.failure(
                `Invalid rename target: "${operation.data.newName}".`,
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

        const handler = this.context.renameHandlers.get(
            resolved.entity.type,
        );

        if (!handler) {
            return this.failure(
                `Rename is not supported for entity type: ${resolved.entity.type}`,
            );
        }

        return handler(executionContext, rename);
    }

    private failure(diagnostic: string): EditResult {
        return {
            success: false,
            edits: [],
            diagnostics: [diagnostic],
        };
    }
}
