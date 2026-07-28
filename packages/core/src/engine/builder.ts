// packages/core/src/engine/builder.ts

import { buildRepository } from "../repository/index.js";
import { createEngine } from "./factory.js";

export async function createForgeEngine(
    projectRoot?: string,
) {
    const graph =
        await buildRepository(projectRoot);

    return createEngine(graph);
}