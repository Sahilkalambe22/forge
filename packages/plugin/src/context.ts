// path: packages\plugin\src\context.ts

import type { ForgeCapability } from "./capability.js";

/**
 * The API exposed by the Forge Engine to plugins.
 */
export interface PluginContext {
    /**
     * Register a capability provided by this plugin.
     */
    registerCapability(capability: ForgeCapability): void;
}