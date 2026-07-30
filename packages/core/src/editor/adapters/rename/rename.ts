// path : packages/core/src/editor/adapters/rename/rename.ts

import type { RenameOperation } from "../../../operations/index.js";
import type { EntityExecutionContext } from "../../context.js";
import type { EditResult } from "../../types.js";

import { renameSymbolRepository } from "../../../refactor/rename/index.js";

export function rename(
    context: EntityExecutionContext,
    operation: RenameOperation,
): EditResult {

    const edits = renameSymbolRepository(
        operation,
        context.intelligence,
    );

    return {
        success: true,
        edits,
        diagnostics: [],
    };
}