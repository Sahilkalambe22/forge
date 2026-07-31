// path: packages/core/src/editor/adapters/registry.ts

import type { RenameAdapter } from "./types.js";
import type { RepositoryEntity } from "../../graph/index.js";

const renameAdapters = new Map<
    RepositoryEntity["type"],
    RenameAdapter
>();

export function registerRenameAdapter(
    type: RepositoryEntity["type"],
    adapter: RenameAdapter,
): void {
    renameAdapters.set(type, adapter);
}

export function getRenameAdapter(
    type: RepositoryEntity["type"],
): RenameAdapter | undefined {
    return renameAdapters.get(type);
}