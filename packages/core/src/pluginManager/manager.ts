// path: packages\core\src\pluginManager\manager.ts

import type { ForgePlugin } from "./plugin.js";
import type { PluginContext } from "./context.js";

import { ExtensionRegistry } from "./registries/index.js";

export class PluginManager {
    private readonly plugins: ForgePlugin[] = [];
    private activated = false;

    private activationPromise: Promise<void> | null = null;
    private deactivationPromise: Promise<void> | null = null;

    constructor(
        private readonly registry: ExtensionRegistry,
    ) { }

    register(plugin: ForgePlugin): void {
        if (
            this.activated ||
            this.activationPromise ||
            this.deactivationPromise
        ) {
            throw new Error(
                "Cannot register plugins during or after activation.",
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
        if (this.deactivationPromise) {
            await this.deactivationPromise;
            return this.activate();
        }

        if (this.activationPromise) {
            await this.activationPromise;
            return;
        }

        if (this.activated) {
            return;
        }

        const activation = Promise.resolve().then(
            () => this.activatePlugins(),
        );

        this.activationPromise = activation;

        try {
            await activation;
        } finally {
            this.activationPromise = null;
        }
    }

    private async activatePlugins(): Promise<void> {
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

            registerSymbolUsageProvider: provider => {
                this.registry.symbolUsageProviders.register(provider);
            },
            registerDeadCodeProvider: provider => {
                this.registry.deadCodeProviders.register(provider);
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
        if (this.deactivationPromise) {
            await this.deactivationPromise;
            return;
        }

        const deactivation = Promise.resolve().then(
            () => this.deactivatePlugins(),
        );

        this.deactivationPromise = deactivation;

        try {
            await deactivation;
        } finally {
            this.deactivationPromise = null;
        }
    }

    private async deactivatePlugins(): Promise<void> {
        if (this.activationPromise) {
            try {
                await this.activationPromise;
            } catch {
                // Activation already rolled back its changes.
                return;
            }
        }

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
