// path : packages/core/src/editor/adapters/react/rename.ts

import type { RenameOperation } from "../../../operations/index.js";
import type { EntityExecutionContext } from "../../context.js";
import type { EditResult } from "../../types.js";

import { renameComponent } from "../../../refactor/react/index.js";

export function rename(
    context: EntityExecutionContext,
    operation: RenameOperation,
): EditResult {

    const edit = renameComponent(
        context.node.document,
        context.entity.name,
        operation.data.newName,
    );

    return {
        success: true,
        edits: [edit],
        diagnostics: [],
    };
}