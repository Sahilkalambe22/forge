// packages/core/src/engine/builder.ts

import { buildRepository } from "../repository/index.js";
import { createEngine } from "./factory.js";

import {
    ExtensionRegistry,
    PluginManager,
} from "../pluginManager/index.js";

export async function createForgeEngine(
    projectRoot?: string,
) {

    const registry =
        new ExtensionRegistry();

    const pluginManager =
        new PluginManager(registry);

    //
    // Plugins will be registered here.
    //

    await pluginManager.activate();

    const graph =
        await buildRepository(
            registry,
            projectRoot,
        );

    return createEngine(graph);
}