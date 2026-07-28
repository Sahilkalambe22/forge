// path: packages\core\src\refactor\rename.ts

import type { RenameOperation } from "../operations/index.js";
import type { RepositoryIntelligence } from "../intelligence/index.js";
import type { FileEdit } from "../editor/types.js";

import { renameComponentRepository } from "./react/renameComponentRepository.js";

export function rename(
    operation: RenameOperation,
    intelligence: RepositoryIntelligence,
): FileEdit[] {

    switch (operation.entityType) {

        case "component":
            return renameComponentRepository(
                operation,
                intelligence,
            );

        default:
            throw new Error(
                `Unsupported rename operation for "${operation.entityType}".`,
            );
    }
}