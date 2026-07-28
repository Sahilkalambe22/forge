// path: packages\core\src\refactor\react\renameComponentRepository.ts

import type { FileEdit } from "../../editor/types.js";
import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { RenameOperation } from "../../operations/index.js";

export function renameComponentRepository(
    operation: RenameOperation,
    intelligence: RepositoryIntelligence,
): FileEdit[] {

    const entity = intelligence.findEntityById(
        operation.entityId,
    );

    if (!entity) {
        throw new Error(
            `Entity not found: ${operation.entityId}`,
        );
    }

    const references = intelligence.findReferences(
        entity.id,
    );

    const affectedFiles = new Set<string>();

    for (const reference of references) {
        affectedFiles.add(
            reference.node.document.file.path,
        );
    }

    const edits: FileEdit[] = [];

    return edits;
}