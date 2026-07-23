// path: packages/core/src/editor/editor.ts

import { RenameExecutor } from "./executors/index.js";
import type { ExecutionContext } from "./context.js";
import type { RepositoryGraph } from "../graph/index.js";
import type { Operation } from "../operations/index.js";
import type { EditResult } from "./types.js";

export class Editor {

    private readonly context: ExecutionContext;

    private readonly renameExecutor: RenameExecutor;

    constructor(graph: RepositoryGraph) {

        this.context = {
            graph,
        };

        this.renameExecutor =
            new RenameExecutor(this.context);
    }

    execute(operation: Operation): EditResult {

        switch (operation.kind) {

            case "rename":
                return this.renameExecutor.execute(operation);

            default:
                throw new Error(
                    `Unsupported operation: ${operation.kind}`,
                );
        }
    }
}