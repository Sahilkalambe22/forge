// path: packages/core/src/editor/editor.ts

import { PluginExecutor, RenameExecutor } from "./executors/index.js";
import type { ExecutionContext } from "./context.js";
import type { Operation } from "../operations/index.js";
import type { EditResult } from "./types.js";
import { Executor } from "./executors/executor.js";
import { Resolver } from "../resolver/index.js";
import { RepositoryIntelligence } from "../intelligence/index.js"
import {
    ExecutorRegistry,
    RenameHandlerRegistry,
} from "../pluginManager/index.js";

export class Editor {
    private readonly context: ExecutionContext;

    private readonly executors: readonly Executor[];

    constructor(
        projectRoot: string,
        resolver: Resolver,
        intelligence: RepositoryIntelligence,
        renameHandlers: RenameHandlerRegistry,
        pluginExecutors: ExecutorRegistry,
    ) {
        
        this.context = {
            projectRoot,
            resolver,
            intelligence,
            renameHandlers,
        };

        this.executors = [
            new RenameExecutor(this.context),
            ...pluginExecutors.getAll().map(
                (executor) => new PluginExecutor(this.context, executor),
            ),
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
