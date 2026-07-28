// packages/core/src/engine/builder.ts

import { RepositoryGraph } from "../graph/index.js";
import { RepositoryIntelligence } from "../intelligence/index.js";
import { Analyzer } from "../analyzer/index.js";
import { Planner } from "../planner/index.js";
import { Editor } from "../editor/index.js";
import { Resolver } from "../resolver/index.js";
import { ForgeEngine } from "./engine.js";

export function createForgeEngine(
    graph: RepositoryGraph,
): ForgeEngine {
    const resolver =
    new Resolver(graph);

const intelligence =
    new RepositoryIntelligence(
        graph,
        resolver,
    );

const analyzer =
    new Analyzer(intelligence);

const planner =
    new Planner(intelligence);

const editor =
    new Editor(resolver);

    return new ForgeEngine(
        graph,
        intelligence,
        analyzer,
        planner,
        editor,
    );
}