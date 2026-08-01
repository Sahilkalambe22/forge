// path: packages\core\src\pluginManager\manager.ts

import type { ForgePlugin } from "./plugin.js";
import type { PluginContext } from "./context.js";

import { ExtensionRegistry } from "./extensionRegistry.js";

export class PluginManager {

    private readonly plugins: ForgePlugin[] = [];
    private activated = false;

    constructor(
        private readonly registry: ExtensionRegistry,
    ) { }

    register(
        plugin: ForgePlugin,
    ): void {

        if (this.plugins.includes(plugin)) {
            return;
        }

        this.plugins.push(plugin);

    }

    async activate(): Promise<void> {

        if (this.activated) {
            return;
        }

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
        this.activated = true;
    }

    async deactivate(): Promise<void> {

        if (!this.activated) {
            return;
        }

        for (const plugin of this.plugins) {

            if (plugin.deactivate) {
                await plugin.deactivate();
            }

        }

        this.registry.clear();

        this.activated = false;
    }

    registeredPlugins(): readonly ForgePlugin[] {
        return [...this.plugins];
    }

}