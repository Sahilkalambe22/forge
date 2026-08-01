// path: packages\core\src\pluginManager\plugin.ts

import type { PluginContext } from "./context.js";

export interface ForgePlugin {
    readonly id: string;
    readonly name: string;
    readonly version: string;

    activate(context: PluginContext): void | Promise<void>;

    deactivate?(): void | Promise<void>;
}