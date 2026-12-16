// path: packages\core\src\pluginManager\manager.ts

import type { ForgePlugin } from "./plugin.js";
import type { PluginContext } from "./context.js";

import { ExtensionRegistry } from "./registries/index.js";

export class PluginManager {

    private readonly plugins: ForgePlugin[] = [];
    private activated = false;

    constructor(
        private readonly registry: ExtensionRegistry,
    ) { }

    register(
        plugin: ForgePlugin,
    ): void {
        if (this.activated) {
            throw new Error(
                "Cannot register plugins after activation.",
            );
        }

        const existing = this.plugins.find(
            registered => registered.id === plugin.id,
        );

        if (existing === plugin) {
            return;
        }

        if (existing) {
            throw new Error(
                `Plugin "${plugin.id}" is already registered.`,
            );
        }

        this.plugins.push(plugin);
    }

    async activate(): Promise<void> {

        if (this.activated) {
            return;
        }

        const context: PluginContext = {

            registerParser: parser => {
                this.registry.parsers.register(parser);

            },


            registerEntityBuilder: builder => {
                this.registry.entityBuilders.register(builder);
            },

            registerRelationshipBuilder: builder => {

                this.registry.relationshipBuilders.register(
                    builder,
                );

            },

            registerAnalyzer: analyzer => {
                this.registry.analyzers.register(analyzer);
            },

            registerExecutor: executor => {
                this.registry.executors.register(executor);
            },

            registerPlanner: planner => {
                this.registry.planners.register(planner);
            },

            registerProjectDetector: detector => {

                this.registry.projectDetectors.register(
                    detector,
                );

            },

            registerRenameHandler: (type, handler) => {

                this.registry.renameHandlers.register({
                    type,
                    handler,
                });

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
