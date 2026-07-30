// path: packages\plugin\src\manager.ts

import type { ForgePlugin } from "./plugin.js";
import type { RepositoryContext } from "./types/repository.js";

import { CapabilityRegistry } from "./registry.js";

export class PluginManager {

    private readonly plugins: ForgePlugin[] = [];

    private readonly registry =
        new CapabilityRegistry();

    register(
        plugin: ForgePlugin,
    ): void {
        this.plugins.push(plugin);
    }

    async activate(
        repository: RepositoryContext,
    ): Promise<void> {

        for (const plugin of this.plugins) {

            if (!plugin.supports(repository)) {
                continue;
            }

            await plugin.activate({
                registerCapability: capability =>
                    this.registry.register(capability),
            });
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

    getRegistry(): CapabilityRegistry {
        return this.registry;
    }
}