// path : packages/core/src/editor/adapters/react/rename.ts

import type { RenameOperation } from "../../../operations/index.js";
import type { EntityExecutionContext } from "../../context.js";
import type { EditResult } from "../../types.js";

import { renameComponentRepository } from "../../../refactor/react/index.js";

export function rename(
    context: EntityExecutionContext,
    operation: RenameOperation,
): EditResult {

    const edits = renameComponentRepository(
        operation,
        context.intelligence,
    );

    return {
        success: true,
        edits,
        diagnostics: [],
    };
}