// path: packages/core/src/editor/executors/renameExecutor.ts

import type { Operation, RenameOperation } from "../../operations/index.js";

import { renameComponent } from "../../refactor/react/index.js";

import type { ExecutionContext } from "../context.js";
import type { Executor } from "./executor.js";
import type { EditResult } from "../types.js";

export class RenameExecutor implements Executor {

    constructor(
        private readonly context: ExecutionContext,
    ) { }

    supports(operation: Operation): boolean {
        return operation.kind === "rename";
    }

    execute(operation: Operation): EditResult {

        const rename = operation as RenameOperation;

        const graph = this.context.graph;

        const entity =
            graph.findEntityById(rename.entityId);

        if (!entity) {
            return {
                success: false,
                edits: [],
                diagnostics: [
                    `Entity not found: ${rename.entityId}`,
                ],
            };
        }

        const node =
            graph.findNodeByEntityId(rename.entityId);

        if (!node) {
            return {
                success: false,
                edits: [],
                diagnostics: [
                    `Node not found for entity: ${rename.entityId}`,
                ],
            };
        }

        switch (entity.type) {

            case "component": {

                const edit = renameComponent(
                    node.document,
                    entity.name,
                    rename.data.newName,
                );

                return {
                    success: true,
                    edits: [edit],
                    diagnostics: [],
                };
            }

            default:
                return {
                    success: false,
                    edits: [],
                    diagnostics: [
                        `Rename is not supported for entity type: ${entity.type}`,
                    ],
                };
        }
    }

}