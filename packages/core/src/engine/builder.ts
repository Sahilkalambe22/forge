// packages/core/src/engine/builder.ts

import type { ParserCapability }
    from "../../../plugin/src/capabilities/parser.js";

import type { EntityBuilder }
    from "../graph/entities/entityBuilder.js";

import { buildRepository } from "../repository/index.js";
import { createEngine } from "./factory.js";

export async function createForgeEngine(
    parserCapabilities: readonly ParserCapability[],
    entityBuilders: readonly EntityBuilder[],
    projectRoot?: string,
) {
    const graph = await buildRepository(
        parserCapabilities,
        entityBuilders,
        projectRoot,
    );

    return createEngine(graph);
}