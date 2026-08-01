// path: packages\plugin\src\manager.ts

import type { ForgePlugin } from "./plugin.js";
import type { PluginContext } from "./context.js";

import { CapabilityRegistry } from "./registry.js";

export class PluginManager {

    private readonly plugins: ForgePlugin[] = [];

    constructor(
        private readonly registry: CapabilityRegistry,
    ) {}

    register(
        plugin: ForgePlugin,
    ): void {
        this.plugins.push(plugin);
    }

    async activate(): Promise<void> {

        const context: PluginContext = {

            registerParser: parser => {
                this.registry.registerParser(parser);
            },

            registerEntityBuilder: builder => {
                this.registry.registerEntityBuilder(builder);
            },

        };

        for (const plugin of this.plugins) {
            await plugin.activate(context);
        }
    }

    async deactivate(): Promise<void> {

        for (const plugin of this.plugins) {
            if (plugin.deactivate) {
                await plugin.deactivate();
            }
        }
    }

    getPlugins(): readonly ForgePlugin[] {
        return this.plugins;
    }

}