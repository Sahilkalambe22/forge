// packages/core/src/engine/factory.ts

import { Analyzer } from "../analyzer/index.js";
import { Editor } from "../editor/index.js";
import { RepositoryGraph } from "../graph/index.js";
import { RepositoryIntelligence } from "../intelligence/index.js";
import { Planner } from "../planner/index.js";
import { Resolver } from "../resolver/index.js";
import {
    FileSystemWorkspace,
    type Workspace,
} from "../workspace/index.js";
import { ForgeEngine } from "./engine.js";

export function createEngine(
    graph: RepositoryGraph,
    workspace: Workspace = new FileSystemWorkspace(),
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
        new Editor(resolver,intelligence);

    return new ForgeEngine(
        graph,
        analyzer,
        planner,
        editor,
        workspace,
    );
}