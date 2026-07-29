// path: packages\core\src\refactor\react\renameComponentRepository.ts

import type { FileEdit } from "../../editor/types.js";
import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { RenameOperation } from "../../operations/index.js";
import type { ParsedDocument } from "../../parser/index.js";
import { renameComponent } from "./renameComponent.js";

export function renameComponentRepository(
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

    const { entity, node } = resolved;

    const references = intelligence.findReferences(
        entity.id,
    );

    const affectedDocuments = new Map<string, ParsedDocument>();

    // Always rename the declaration file.
    affectedDocuments.set(
        node.document.file.path,
        node.document,
    );

    // Rename every file containing references.
    for (const reference of references) {
        const document = reference.node.document;

        affectedDocuments.set(
            document.file.path,
            document,
        );
    }

    const edits: FileEdit[] = [];

    for (const document of affectedDocuments.values()) {
        edits.push(
            renameComponent(
                document,
                entity.name,
                operation.data.newName,
            ),
        );
    }

    return edits;
}