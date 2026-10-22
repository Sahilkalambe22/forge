// packages/core/src/engine/builder.ts

import { buildRepository } from "../repository/index.js";
import { createEngine } from "./factory.js";
import {
    ExtensionRegistry,
    PluginManager,
    type ForgePlugin,
} from "../pluginManager/index.js";

export async function createForgeEngine(
    projectRoot?: string,
    plugins: readonly ForgePlugin[] = [],
) {
    const registry = new ExtensionRegistry();
    const pluginManager = new PluginManager(registry);

    for (const plugin of plugins) {
        pluginManager.register(plugin);
    }

    await pluginManager.activate();

    const repository = await buildRepository(
        registry,
        projectRoot,
    );

    return createEngine(repository, registry);
}