// path: packages\core\src\editor\handlers\types.ts

import type { RenameOperation } from "../../operations/index.js";
import type { EntityExecutionContext } from "../context.js";
import type { EditResult } from "../types.js";

export type RenameHandler = (
    context: EntityExecutionContext,
    operation: RenameOperation,
) => EditResult;