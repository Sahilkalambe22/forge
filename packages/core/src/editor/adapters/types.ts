// path: packages/core/src/editor/adapters/types.ts

import type { RenameOperation } from "../../operations/index.js";
import type { EntityExecutionContext } from "../context.js";
import type { EditResult } from "../types.js";

export type RenameAdapter = (
    context: EntityExecutionContext,
    operation: RenameOperation,
) => EditResult;