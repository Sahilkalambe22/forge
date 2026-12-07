import type { ExecutorExtension } from "../../pluginManager/extensions/index.js";
import type { Operation } from "../../operations/index.js";
import type { ExecutionContext } from "../context.js";
import type { EditResult } from "../types.js";
import type { Executor } from "./executor.js";

export class PluginExecutor implements Executor {
    constructor(
        private readonly context: ExecutionContext,
        private readonly extension: ExecutorExtension,
    ) { }

    supports(
        operation: Operation,
    ): boolean {
        return this.extension.supports(
            this.context,
            operation,
        );
    }

    execute(
        operation: Operation,
    ): EditResult {
        return this.extension.execute(this.context, operation);
    }
}
