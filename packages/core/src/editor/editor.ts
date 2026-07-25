// path: packages/core/src/editor/editor.ts

import { RenameExecutor } from "./executors/index.js";
import type { ExecutionContext } from "./context.js";
import type { RepositoryGraph } from "../graph/graph.js";
import type { Operation } from "../operations/index.js";
import type { EditResult } from "./types.js";
import { Executor } from "./executors/executor.js";
import { Resolver } from "../resolver/index.js";

export class Editor {

    private readonly context: ExecutionContext;

    private readonly executors: readonly Executor[];
    

    constructor(graph: RepositoryGraph) {
        const resolver = new Resolver(graph);

        this.context = {
            resolver,
        };

        this.executors = [
            new RenameExecutor(this.context),
        ];
    }

    execute(operation: Operation): EditResult {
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