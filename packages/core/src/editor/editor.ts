// path: packages/core/src/editor/editor.ts

import { PluginExecutor, RenameExecutor, CreateExecutor, UpdateExecutor, DeleteExecutor, MoveExecutor } from "./executors/index.js";
import type { ExecutionContext } from "./context.js";
import type { Operation } from "../operations/index.js";
import type { EditResult } from "./types.js";
import type { Executor } from "./executors/executor.js";
import { Resolver } from "../resolver/index.js";
import { RepositoryIntelligence } from "../intelligence/index.js";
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
            new CreateExecutor(this.context),
            new UpdateExecutor(this.context),
            new DeleteExecutor(this.context),
            new MoveExecutor(this.context),
            ...pluginExecutors.getAll().map(
                (executor) => new PluginExecutor(this.context, executor),
            ),
        ];
    }

    execute(operation: Operation): EditResult {
        try {
            const matchingExecutors = this.executors.filter(
                (executor) => executor.supports(operation),
            );

            if (matchingExecutors.length === 0) {
                return {
                    success: false,
                    edits: [],
                    diagnostics: [
                        `Unsupported operation: ${operation.kind}`,
                    ],
                };
            }

            if (matchingExecutors.length > 1) {
                return {
                    success: false,
                    edits: [],
                    diagnostics: [
                        `Ambiguous operation: ${operation.kind} is supported by ${matchingExecutors.length} executors.`,
                    ],
                };
            }

            return matchingExecutors[0]!.execute(operation);
        } catch (error) {
            return {
                success: false,
                edits: [],
                diagnostics: [
                    `Editor execution failed: ${
                        error instanceof Error
                            ? error.message
                            : String(error)
                    }`,
                ],
            };
        }
    }
}
