// path: packages\core\src\pluginManager\extensions\executor.ts

import type { Operation } from "../../operations/index.js";
import type { ExecutionContext } from "../../editor/context.js";
import type { EditResult } from "../../editor/types.js";

export interface ExecutorExtension {
    supports(
        context: ExecutionContext,
        operation: Operation,
    ): boolean;

    execute(
        context: ExecutionContext,
        operation: Operation,
    ): EditResult;
}