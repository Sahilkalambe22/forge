// path: packages/core/src/editor/executors/renameExecutor.ts

import * as t from "@babel/types";

import type {
    Operation,
    RenameOperation,
} from "../../operations/index.js";

import type {
    EntityExecutionContext,
    ExecutionContext,
} from "../context.js";
import type { EditResult } from "../types.js";
import type { Executor } from "./executor.js";
import { traverse } from "../../parser/ast/index.js";
import type { CodeSymbol } from "../../symbols/index.js";
import type { ResolvedReference } from "../../resolver/index.js";

function hasSameScopeCollision(
    ast: Parameters<typeof traverse>[0],
    symbol: CodeSymbol,
    newName: string,
): boolean {
    let collision = false;

    traverse(ast, {
        Identifier(path) {
            const location = path.node.loc;

            if (
                !location ||
                location.start.line !== symbol.location.start.line ||
                location.start.column !== symbol.location.start.column
            ) {
                return;
            }

            const binding = path.scope.getBinding(symbol.name);

            if (!binding) {
                return;
            }

            collision = Boolean(
                binding.scope.bindings[newName] &&
                binding.scope.bindings[newName] !== binding,
            );

            path.stop();
        },
    });

    return collision;
}

function hasImportedBindingCollision(
    references: readonly ResolvedReference[],
    oldName: string,
    newName: string,
): boolean {
    const documents = new Map<
        string,
        {
            ast: Parameters<typeof traverse>[0];
            references: Map<string, ResolvedReference>;
        }
    >();

    for (const reference of references) {
        const location = reference.reference.location;

        if (!location) {
            continue;
        }

        const file = reference.node.document.file.path;
        let entry = documents.get(file);

        if (!entry) {
            entry = {
                ast: reference.node.document.ast,
                references: new Map(),
            };
            documents.set(file, entry);
        }

        entry.references.set(
            `${location.start.line}:${location.start.column}`,
            reference,
        );
    }

    for (const { ast, references: selected } of documents.values()) {
        let collision = false;

        const checkBinding = (
            path: { node: t.Node; scope: { getBinding(name: string): any } },
        ) => {
            const location = path.node.loc;

            if (!location) {
                return;
            }

            const reference = selected.get(
                `${location.start.line}:${location.start.column}`,
            );

            if (!reference) {
                return;
            }

            const binding = path.scope.getBinding(
                reference.reference.name,
            );

            if (!binding) {
                return;
            }

            const importPath = binding.path;
            const isRenamedImport =
                (
                    t.isImportDefaultSpecifier(importPath.node) ||
                    t.isImportSpecifier(importPath.node)
                ) &&
                binding.identifier.name === oldName;

            if (!isRenamedImport) {
                return;
            }

            const existing = binding.scope.bindings[newName];

            if (existing && existing !== binding) {
                collision = true;
            }
        };

        traverse(ast, {
            Identifier(path) {
                checkBinding(path);
                if (collision) path.stop();
            },
            JSXIdentifier(path) {
                checkBinding(path);
                if (collision) path.stop();
            },
        });

        if (collision) {
            return true;
        }
    }

    return false;
}

export class RenameExecutor implements Executor {
    constructor(
        private readonly context: ExecutionContext,
    ) { }

    supports(operation: Operation): boolean {
        return operation.kind === "rename";
    }

    execute(operation: Operation): EditResult {
        if (operation.kind !== "rename") {
            throw new Error(
                "RenameExecutor received an unsupported operation.",
            );
        }

        const rename: RenameOperation = operation;

        const resolved = this.context.resolver.resolveEntity(
            rename.entityId,
        );

        if (!resolved) {
            return this.failure(
                `Unable to resolve entity: ${rename.entityId}`,
            );
        }

        if (
            resolved.entity.type === "component" &&
            !t.isValidIdentifier(rename.data.newName)
        ) {
            return this.failure(
                `Invalid rename target: "${rename.data.newName}".`,
            );
        }

        if (resolved.symbol) {
            if (
                hasSameScopeCollision(
                    resolved.node.document.ast,
                    resolved.symbol,
                    rename.data.newName,
                )
            ) {
                return this.failure(
                    `Cannot rename "${resolved.symbol.name}" to "${rename.data.newName}": target already exists in the same scope.`,
                );
            }

            const references =
                this.context.intelligence?.entities?.findReferences(
                    rename.entityId,
                ) ?? [];

            if (
                hasImportedBindingCollision(
                    references,
                    resolved.symbol.name,
                    rename.data.newName,
                )
            ) {
                return this.failure(
                    `Cannot rename "${resolved.symbol.name}" to "${rename.data.newName}": target already exists in an importing file.`,
                );
            }
        }

        const executionContext: EntityExecutionContext = {
            resolver: this.context.resolver,
            intelligence: this.context.intelligence,
            node: resolved.node,
            entity: resolved.entity,
        };

        const handler = this.context.renameHandlers.get(
            resolved.entity.type,
        );

        if (!handler) {
            return this.failure(
                `Rename is not supported for entity type: ${resolved.entity.type}`,
            );
        }

        return handler(executionContext, rename);
    }

    private failure(diagnostic: string): EditResult {
        return {
            success: false,
            edits: [],
            diagnostics: [diagnostic],
        };
    }
}
