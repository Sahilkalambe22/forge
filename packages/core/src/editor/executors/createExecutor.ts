// path: packages\core\src\editor\executors\createExecutor.ts

import path from "node:path";

import type {
    CreateOperation,
    Operation,
} from "../../operations/index.js";

import type { ExecutionContext } from "../context.js";
import type { EditResult } from "../types.js";
import type { Executor } from "./executor.js";

export class CreateExecutor implements Executor {
    constructor(
        private readonly context: ExecutionContext,
    ) { }

    supports(operation: Operation): boolean {
        return (
            operation.kind === "create" &&
            typeof operation.data.path === "string" &&
            typeof operation.data.content === "string"
        );
    }

    execute(operation: Operation): EditResult {
        if (operation.kind !== "create") {
            throw new Error(
                "CreateExecutor received an unsupported operation.",
            );
        }

        const create: CreateOperation = operation;
        const { path: relativePath, content } = create.data;

        if (
            typeof relativePath !== "string" ||
            !relativePath.trim() ||
            path.isAbsolute(relativePath) ||
            relativePath.split(/[\\/]/).includes("..")
        ) {
            return this.failure(
                `Invalid create path: ${String(relativePath)}`,
            );
        }

        if (typeof content !== "string") {
            return this.failure(
                "Create operation requires valid string content.",
            );
        }

        return {
            success: true,
            edits: [
                {
                    path: path.resolve(
                        this.context.projectRoot,
                        relativePath,
                    ),
                    original: "",
                    updated: content,
                    create: true,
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
