// path: packages\plugin\src\plugin.ts

import type { PluginContext } from "./context.js";
import type { RepositoryContext } from "./types/repository.js";

export interface ForgePlugin {
    readonly id: string;
    readonly name: string;
    readonly version: string;

    supports(repository: RepositoryContext): boolean;

    activate(context: PluginContext): void | Promise<void>;

    deactivate?(): void | Promise<void>;
}