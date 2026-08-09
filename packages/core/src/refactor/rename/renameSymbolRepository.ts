// path: packages\core\src\refactor\rename\renameSymbolRepository.ts

import type { FileEdit } from "../../editor/types.js";
import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { RenameOperation } from "../../operations/index.js";
import type { ParsedDocument } from "../../parser/index.js";
import type { ResolvedReference } from "../../resolver/index.js";
import { renameSymbol } from "./renameSymbol.js";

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

    const references = intelligence.entities.findReferences(
        entity.id,
    );

    const affectedDocuments = new Map<
        string,
        {
            document: ParsedDocument;
            references: ResolvedReference[];
        }
    >();

    // Always rename the declaration file.
    affectedDocuments.set(node.document.file.path, {
        document: node.document,
        references: [],
    });

    // Rename every file containing references.
    for (const reference of references) {
        const document = reference.node.document;
        const existing = affectedDocuments.get(document.file.path);

        if (existing) {
            existing.references.push(reference);
        } else {
            affectedDocuments.set(document.file.path, {
                document,
                references: [reference],
            });
        }
    }

    const edits: FileEdit[] = [];

    for (const { document, references } of affectedDocuments.values()) {
        edits.push(
            renameSymbol(
                document,
                document.file.path === node.document.file.path
                    ? symbol
                    : null,
                references,
                operation.data.newName,
            ),
        );
    }

    return edits;
}
