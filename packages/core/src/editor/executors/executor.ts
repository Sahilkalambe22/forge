// path: packages/core/src/editor/executors/executor.ts

import type { Operation } from "../../operations/index.js";
import type { EditResult } from "../types.js";

export interface Executor {
    supports(operation: Operation): boolean;

    execute(operation: Operation): EditResult;
}