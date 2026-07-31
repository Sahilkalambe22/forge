// path: packages/core/src/editor/editor.ts

import { RenameExecutor } from "./executors/index.js";
import type { ExecutionContext } from "./context.js";
import type { Operation } from "../operations/index.js";
import type { EditResult } from "./types.js";
import { Executor } from "./executors/executor.js";
import { Resolver } from "../resolver/index.js";
import { RepositoryIntelligence } from "../intelligence/index.js"
import { registerBuiltinHandlers } from "./handlers/index.js";

export class Editor {
    private readonly context: ExecutionContext;

    private readonly executors: readonly Executor[];

    constructor(
        resolver: Resolver,
        intelligence: RepositoryIntelligence,
    ) {
        registerBuiltinHandlers();
        
        this.context = {
            resolver,
            intelligence,
        };

        this.executors = [
            new RenameExecutor(this.context),
        ];
    }

    execute(
        operation: Operation,
    ): EditResult {
        for (const executor of this.executors) {
            if (executor.supports(operation)) {
                return executor.execute(operation);
            }
        }

        throw new Error(
            `Unsupported operation: ${operation.kind}`,
        );
    }
}