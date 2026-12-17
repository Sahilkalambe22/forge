// path: packages\core\src\editor\executors\moveExecutor.ts

import path from "node:path";

import type {
    MoveOperation,
    Operation,
} from "../../operations/index.js";

import type { ExecutionContext } from "../context.js";
import type { EditResult } from "../types.js";
import type { Executor } from "./executor.js";

export class MoveExecutor implements Executor {
    constructor(
        private readonly context: ExecutionContext,
    ) {}

    supports(operation: Operation): boolean {
        return (
            operation.kind === "move" &&
            operation.data.type === "file"
        );
    }

    execute(operation: Operation): EditResult {
        if (!this.supports(operation)) {
            return this.failure(
                "MoveExecutor received an unsupported operation.",
            );
        }

        const move = operation as MoveOperation;
        const resolved = this.context.resolver.resolveEntity(
            move.entityId,
        );

        if (!resolved) {
            return this.failure(
                `Unable to resolve entity: ${move.entityId}`,
            );
        }

        const sourcePath = resolved.node.document.file.path;
        const destination = move.data.destination;

        if (
            !destination.trim() ||
            path.isAbsolute(destination) ||
            destination.split(/[\\/]/).includes("..")
        ) {
            return this.failure(
                `Invalid move destination: ${destination}`,
            );
        }

        const destinationDirectory = path.resolve(
            this.context.projectRoot,
            destination,
        );

        const relativeDirectory = path.relative(
            this.context.projectRoot,
            destinationDirectory,
        );

        if (
            relativeDirectory === ".." ||
            relativeDirectory.startsWith(`..${path.sep}`) ||
            path.isAbsolute(relativeDirectory)
        ) {
            return this.failure(
                "Move destination must stay inside the project.",
            );
        }

        const destinationPath = path.join(
            destinationDirectory,
            path.basename(sourcePath),
        );

        if (sourcePath === destinationPath) {
            return this.failure(
                "File is already in that destination.",
            );
        }

        if (this.context.intelligence.findFile(destinationPath)) {
            return this.failure(
                `Move destination already exists: ${destinationPath}`,
            );
        }

        if (!this.context.intelligence.files.isUnused(sourcePath)) {
            return this.failure(
                "Cannot move a file that is imported or is an entry point.",
            );
        }

        const content = resolved.node.document.content;

        return {
            success: true,
            edits: [
                {
                    path: destinationPath,
                    original: "",
                    updated: content,
                    create: true,
                },
                {
                    path: sourcePath,
                    original: content,
                    updated: "",
                    delete: true,
                },
            ],
            diagnostics: [],
        };
    }

    private failure(diagnostic: string): EditResult {
        return {
            success: false,
            edits: [],
            diagnostics: [diagnostic],
        };
    }
}
