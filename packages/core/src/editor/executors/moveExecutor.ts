// path: packages\core\src\editor\executors\moveExecutor.ts

import path from "node:path";

import {
    parseAst,
    generateCode,
    traverse,
} from "../../parser/ast/index.js";

import type { ParsedDocument } from "../../parser/types.js";

import type {
    MoveOperation,
    Operation,
} from "../../operations/index.js";

import type { ExecutionContext } from "../context.js";
import type { EditResult } from "../types.js";
import type { Executor } from "./executor.js";

function getImportSpecifier(
    importerPath: string,
    destinationPath: string,
    originalSpecifier: string,
): string {
    const relative = path.relative(
        path.dirname(importerPath),
        destinationPath,
    ).replaceAll("\\", "/");

    const destinationExtension = path.extname(destinationPath);
    const originalExtension = path.extname(originalSpecifier);

    const withoutDestinationExtension = destinationExtension
        ? relative.slice(0, -destinationExtension.length)
        : relative;

    const result =
        withoutDestinationExtension + originalExtension;

    return result.startsWith(".")
        ? result
        : `./${result}`;
}

function rewriteImports(
    document: ParsedDocument,
    sourceTargets: Map<string, string>,
    importerPath = document.file.path,
): string | null {
    const ast = parseAst(document);

    if (!ast) {
        return null;
    }

    const updatedSources = new Set<string>();

    function updateSource(source: string): string | null {
        const targetPath = sourceTargets.get(source);

        if (!targetPath) {
            return null;
        }

        updatedSources.add(source);

        return getImportSpecifier(
            importerPath,
            targetPath,
            source,
        );
    }

    traverse(ast, {
        ImportDeclaration(astPath) {
            const source = astPath.node.source.value;

            if (!sourceTargets.has(source)) {
                return;
            }

            const updated = updateSource(source);

            if (updated !== null) {
                astPath.node.source.value = updated;
            }
        },

        ExportNamedDeclaration(astPath) {
            const sourceNode = astPath.node.source;

            if (!sourceNode || !sourceTargets.has(sourceNode.value)) {
                return;
            }

            const updated = updateSource(sourceNode.value);

            if (updated !== null) {
                sourceNode.value = updated;
            }
        },

        ExportAllDeclaration(astPath) {
            const source = astPath.node.source.value;

            if (!sourceTargets.has(source)) {
                return;
            }

            const updated = updateSource(source);

            if (updated !== null) {
                astPath.node.source.value = updated;
            }
        },
    });

    for (const source of sourceTargets.keys()) {
        if (!updatedSources.has(source)) {
            return null;
        }
    }

    return generateCode(ast, document.content);
}

export class MoveExecutor implements Executor {
    constructor(
        private readonly context: ExecutionContext,
    ) { }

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

        if (
            this.context.intelligence.entryPoints.has(
                resolved.node.document.file.relativePath,
            )
        ) {
            return this.failure(
                "Cannot move an entry point file.",
            );
        }
        if (resolved.node.entities.length > 1) {
            return this.failure(
                `Cannot move a file containing multiple entities: ${sourcePath}`,
            );
        }

        const edits: EditResult["edits"] = [];

        // Update imports made by the file being moved.
        const sourceResolved =
            this.context.resolver.resolveNode(resolved.node);
        if (
            sourceResolved.imports.some(
                imported => imported.target === null,
            )
        ) {
            return this.failure(
                "Cannot safely move a file with unresolved relative imports.",
            );
        }

        const sourceImportTargets = new Map(
            sourceResolved.imports.map(imported => [
                imported.source,
                imported.target!.document.file.path,
            ]),
        );

        let content = resolved.node.document.content;

        if (sourceImportTargets.size > 0) {
            const updatedContent = rewriteImports(
                resolved.node.document,
                sourceImportTargets,
                destinationPath,
            );

            if (updatedContent === null) {
                return this.failure(
                    "Unable to safely update imports in the moved file.",
                );
            }

            content = updatedContent;
        }

        // Update files that import the file being moved.
        const dependents =
            this.context.intelligence.dependencies.findFileDependents(
                sourcePath,
            );

        for (const dependent of dependents) {
            // Self-imports are already handled above.
            if (dependent.document.file.path === sourcePath) {
                continue;
            }

            const resolvedNode =
                this.context.resolver.resolveNode(dependent);

            const matchingImports = resolvedNode.imports.filter(
                imported =>
                    imported.target?.document.file.path === sourcePath,
            );

            const sourceTargets = new Map(
                matchingImports.map(imported => [
                    imported.source,
                    destinationPath,
                ]),
            );

            if (sourceTargets.size === 0) {
                return this.failure(
                    `Unable to resolve imports from ${dependent.document.file.path}.`,
                );
            }

            const updatedContent = rewriteImports(
                dependent.document,
                sourceTargets,
            );

            if (updatedContent === null) {
                return this.failure(
                    `Unable to safely update imports in ${dependent.document.file.path}.`,
                );
            }

            edits.push({
                path: dependent.document.file.path,
                original: dependent.document.content,
                updated: updatedContent,
            });
        }

        // Create the destination file.
        edits.unshift({
            path: destinationPath,
            original: "",
            updated: content,
            create: true,
        });

        // Delete the original source file.
        edits.push({
            path: sourcePath,
            original: resolved.node.document.content,
            updated: "",
            delete: true,
        });

        return {
            success: true,
            edits,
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
