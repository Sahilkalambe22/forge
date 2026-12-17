// path: packages\core\src\refactor\rename\renameSymbolRepository.ts

import type { FileEdit } from "../../editor/types.js";
import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { RenameOperation } from "../../operations/index.js";
import type { ParsedDocument } from "../../parser/index.js";
import type { ResolvedReference } from "../../resolver/index.js";
import { renameSymbol } from "./renameSymbol.js";

interface AffectedDocument {
    document: ParsedDocument;
    references: ResolvedReference[];
    exportedNames: Set<string>;
}

export function renameSymbolRepository(
    operation: RenameOperation,
    intelligence: RepositoryIntelligence,
): FileEdit[] {
    const resolved = intelligence.resolveEntity(
        operation.entityId,
    );

    if (!resolved) {
        throw new Error(
            `Entity not found: ${operation.entityId}`,
        );
    }

    const { entity, node, symbol } = resolved;

    if (!symbol) {
        throw new Error(
            `Unable to resolve a unique symbol for entity: ${entity.id}`,
        );
    }

    const affectedDocuments = new Map<
        string,
        AffectedDocument
    >();

    // Always include the original declaration.
    affectedDocuments.set(node.document.file.path, {
        document: node.document,
        references: [],
        exportedNames: new Set(),
    });

    // Include files containing resolved references.
    for (const reference of intelligence.entities.findReferences(
        entity.id,
    )) {
        const document = reference.node.document;
        const existing = affectedDocuments.get(
            document.file.path,
        );

        if (existing) {
            existing.references.push(reference);
        } else {
            affectedDocuments.set(document.file.path, {
                document,
                references: [reference],
                exportedNames: new Set(),
            });
        }
    }

    // Find re-exports that resolve to this exact declaration.
    for (const document of intelligence.documents.getAll()) {
        if (document.file.path === node.document.file.path) {
            continue;
        }

        for (const exported of document.exports) {
            // export * is forwarded unchanged.
            if (
                exported.exported === "*" ||
                exported.exported === "default" && !exported.local
            ) {
                continue;
            }

            const resolvedExport =
                intelligence.resolveExportedSymbol(
                    document.file.path,
                    exported.exported,
                );

            if (
                resolvedExport?.symbol.id !== symbol.id ||
                resolvedExport.owner.document.file.path !==
                    node.document.file.path
            ) {
                continue;
            }

            const existing = affectedDocuments.get(
                document.file.path,
            );

            if (existing) {
                existing.exportedNames.add(exported.exported);
            } else {
                affectedDocuments.set(document.file.path, {
                    document,
                    references: [],
                    exportedNames: new Set([exported.exported]),
                });
            }
        }
    }

    const edits: FileEdit[] = [];

    for (const affected of affectedDocuments.values()) {
        const isDeclaration =
            affected.document.file.path === node.document.file.path;

        edits.push(
            renameSymbol(
                affected.document,
                isDeclaration ? symbol : null,
                affected.references,
                operation.data.newName,
                symbol.name,
                [...affected.exportedNames],
            ),
        );
    }

    return edits;
}
