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

        const activatedPlugins: ForgePlugin[] = [];

        const context: PluginContext = {
            registerParser: parser => {
                this.registry.parsers.register(parser);
            },

            registerEntityBuilder: builder => {
                this.registry.entityBuilders.register(builder);
            },

            registerRelationshipBuilder: builder => {
                this.registry.relationshipBuilders.register(builder);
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
                this.registry.projectDetectors.register(detector);
            },

            registerRenameHandler: (type, handler) => {
                this.registry.renameHandlers.register({
                    type,
                    handler,
                });
            },
        };

        try {
            for (const plugin of this.plugins) {
                await plugin.activate(context);
                activatedPlugins.push(plugin);
            }

            this.activated = true;
        } catch (error) {
            for (const plugin of activatedPlugins.reverse()) {
                try {
                    await plugin.deactivate?.();
                } catch {
                    // Preserve the original activation error.
                }
            }

            this.registry.clear();
            this.activated = false;

            throw error;
        }
    }

    async deactivate(): Promise<void> {
        if (!this.activated) {
            return;
        }

        const errors: unknown[] = [];

        try {
            for (const plugin of [...this.plugins].reverse()) {
                try {
                    await plugin.deactivate?.();
                } catch (error) {
                    errors.push(error);
                }
            }
        } finally {
            this.registry.clear();
            this.activated = false;
        }

        if (errors.length > 0) {
            throw new AggregateError(
                errors,
                "One or more plugins failed to deactivate.",
            );
        }
    }

    registeredPlugins(): readonly ForgePlugin[] {
        return [...this.plugins];
    }

}
