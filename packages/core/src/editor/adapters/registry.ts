// path: packages/core/src/editor/adapters/registry.ts

import * as react from "./react/index.js";

import type { RenameAdapter } from "./types.js";

export const renameAdapters: Record<string, RenameAdapter> = {
    component: react.rename,
};