// path: packages\core\src\editor\handlers\registry.ts

import type { RenameHandler } from "./types.js";
import type { RepositoryEntity } from "../../graph/index.js";

const renameHandlers = new Map<
    RepositoryEntity["type"],
    RenameHandler
>();

export function registerRenameHandler(
    type: RepositoryEntity["type"],
    handler: RenameHandler,
): void {
    renameHandlers.set(type, handler);
}

export function getRenameHandler(
    type: RepositoryEntity["type"],
): RenameHandler | undefined {
    return renameHandlers.get(type);
}