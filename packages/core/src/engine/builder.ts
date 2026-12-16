// packages/core/src/engine/builder.ts

import { buildRepository } from "../repository/index.js";
import { createEngine } from "./factory.js";
import {
    ExtensionRegistry,
    PluginManager,
    type ForgePlugin,
} from "../pluginManager/index.js";
import type { Workspace } from "../workspace/index.js";

export async function createForgeEngine(
    projectRoot?: string,
    plugins: readonly ForgePlugin[] = [],
    workspace?: Workspace,
) {
    const registry = new ExtensionRegistry();
    const pluginManager = new PluginManager(registry);

    for (const plugin of plugins) {
        pluginManager.register(plugin);
    }

    await pluginManager.activate();

    try {
        const repository = await buildRepository(
            registry,
            projectRoot,
        );

        return createEngine(
            repository,
            registry,
            workspace,
            pluginManager,
        );
    } catch (error) {
        try {
            await pluginManager.deactivate();
        } catch (cleanupError) {
            throw new AggregateError(
                [error, cleanupError],
                "Engine creation failed and plugin cleanup also failed.",
            );
        }

        throw error;
    }
}
